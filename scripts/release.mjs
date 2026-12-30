// Publishes the package of the tag in GITHUB_REF. Runs only in .github/workflows/publish.yml.
// Start: node scripts/release.mjs                 publishes
//        node scripts/release.mjs --rehearse      goes the same way for every package, with the tag it would get, and publishes nothing
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const top = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLISH = ["publish", "--ignore-scripts", "--provenance", "--access", "public"];

function packageOf(env) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(top, "scripts/package-check.mjs"), "tag"], { env: { ...process.env, ...env }, encoding: "utf8" });
  return status === 0 ? stdout.trim() : assert.fail(stderr);
}
function npm(name, words) {
  console.log(`\n== ${name}: npm ${words.join(" ")}`);
  const { status, error } = spawnSync("npm", words, { cwd: path.join(top, "assistants", name), stdio: "inherit" });
  assert.equal(error, undefined);
  assert.equal(status, 0, `${name}: npm publish ended with ${status}`);
}

const words = process.argv.slice(2);
if (words.length === 0) npm(packageOf({}), PUBLISH);
else {
  assert.deepEqual(words, ["--rehearse"], "the only word is: --rehearse");
  const release = (tag) => ({ GITHUB_REF: `refs/tags/${tag}`, GITHUB_EVENT_NAME: "release", RELEASE_TAG: tag });
  for (const name of fs.readdirSync(path.join(top, "assistants")).sort()) {
    const { version } = JSON.parse(fs.readFileSync(path.join(top, "assistants", name, "package.json"), "utf8"));
    assert.equal(packageOf(release(`${name}-v${version}`)), name);
    assert.throws(() => packageOf(release(`${name}-v${version}0`)), /expected a tag/, `${name}: a tag with another version has to be refused`);
    assert.throws(() => packageOf({ ...release(`${name}-v${version}`), RELEASE_TAG: "another" }), `${name}: a release with another tag has to be refused`);
    // --force only passes over "this version is on npm already"; with --dry-run nothing leaves this machine
    npm(name, [...PUBLISH, "--dry-run", "--force"]);
  }
  console.log("\nRehearsed. Nothing was published.");
}
