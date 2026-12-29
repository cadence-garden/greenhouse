// Runs the sets of tests one after the other, each from inside its own folder.
// Start: node scripts/run-tests.mjs [<assistant>/<set>...]     without a word: all sets
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const home = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assistants");
// The program that each set tests, seen from the folder of the assistant; null: the set finds it by itself
const SETS = {
  "test-author/start": "program/start.mjs",
  "test-author/start-files": "program/start.mjs",
  "test-author/hand-out": "program/hand-out.mjs",
  "test-author/make-blank": "program/make.mjs",
  "test-author/prove-blank": "program/prove.mjs",
  "test-author/proof": "author.mjs",
  "test-author/version-1-1": null,
  "test-author/version-1-2": null,
  "case-author/places": "units/places.mjs",
  "case-author/marking": "units/marking.mjs",
  "case-author/hold-out": "units/hold-out.mjs",
  "case-author/run": "units/run.mjs",
  "case-author/second-reader": "units/second-reader.mjs",
  "case-author/state": "units/state.mjs",
  "case-author/sum": "sum.mjs",
  "case-author/command": "author.mjs",
  "case-author/no-adapter": "author.mjs",
};

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !Object.hasOwn(SETS, name));
if (unknown.length) {
  console.error(`Unknown: ${unknown.join(", ")}. The sets: ${Object.keys(SETS).join(", ")}`);
  process.exit(2);
}

const red = [];
for (const name of wanted.length ? wanted : Object.keys(SETS)) {
  const [assistant, set] = name.split("/");
  const folder = path.join(home, assistant, "tests", set);
  const files = fs.readdirSync(folder).filter((file) => file.endsWith(".test.mjs")).sort();
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.SUBJECT;
  if (SETS[name]) env.SUBJECT = path.join(home, assistant, SETS[name]);
  console.log(`\n== ${name}: ${files.join(", ")}`);
  const run = spawnSync(process.execPath, ["--test", "--test-concurrency=1", ...files], { cwd: folder, env, stdio: "inherit" });
  if (run.status !== 0 || !files.length) red.push(name);
}
console.log(red.length ? `\nRED: ${red.join(", ")}` : "\nAll sets are green.");
process.exitCode = red.length ? 1 : 0;
