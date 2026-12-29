// node run-tests.mjs: every *.test.mjs of the current folder against reference.mjs. Only slow tests may start processes, and only Node.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { here, limited } from "./limits.mjs";
const files = readdirSync(here).filter((name) => name.endsWith(".test.mjs"));
if (!files.length) { console.log("no *.test.mjs in this folder"); process.exit(2); }
for (const file of files) {
  const { status, stdout, stderr, error } = limited(["--test-reporter=tap", join(here, file)], { subject: join(here, "reference.mjs"), children: /\.slow\.test\.mjs$/.test(file) });
  const lines = `${stdout}${stderr}`.split("\n").filter((line) => /^\s*(not ok|# (pass|fail))|error|Error/.test(line)).slice(0, 30);
  console.log(`${file}: ${status === 0 ? "green" : "RED"}${error ? ` (${error.code})` : ""}\n${lines.join("\n")}`);
  if (status !== 0) process.exitCode = 1;
}
