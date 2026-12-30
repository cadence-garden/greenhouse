// Runs the sets of tests one after the other, each from inside its own folder.
// Start: node scripts/run-tests.mjs [<assistant>/<set>[:<file>]...]     without a word: all sets
import { spawnSync } from "node:child_process";
import path from "node:path";
import { SETS, filesOf, folderOf, home } from "./sets.mjs";

const wanted = process.argv.slice(2);
const isKnown = (name) => { const [set, file, more] = name.split(":"); return Object.hasOwn(SETS, set) && more === undefined && (file === undefined || filesOf(set).includes(file)); };
const unknown = wanted.filter((name) => !isKnown(name));
if (unknown.length) {
  console.error(`Unknown: ${unknown.join(", ")}. The sets: ${Object.keys(SETS).join(", ")}`);
  process.exit(2);
}

const red = [];
for (const name of wanted.length ? wanted : Object.keys(SETS)) {
  const [set, file] = name.split(":");
  const files = file ? [file] : filesOf(set);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.SUBJECT;
  if (SETS[set]) env.SUBJECT = path.join(home, set.split("/")[0], SETS[set]);
  console.log(`\n== ${name}: ${files.join(", ")}`);
  const run = spawnSync(process.execPath, ["--test", "--test-concurrency=1", ...files], { cwd: folderOf(set), env, stdio: "inherit" });
  if (run.status !== 0 || !files.length) red.push(name);
}
console.log(red.length ? `\nRED: ${red.join(", ")}` : "\nAll sets are green.");
process.exitCode = red.length ? 1 : 0;
