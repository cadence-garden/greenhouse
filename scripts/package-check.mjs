// Looks whether each assistant is ready as an npm package: names, versions, places and commands fit together.
// Start: node scripts/package-check.mjs          checks all packages
//        node scripts/package-check.mjs tag      also finds the package of the tag in GITHUB_REF, such as botanist-v1.1.2, and prints its name
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const home = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assistants");
const json = (name, file) => JSON.parse(fs.readFileSync(path.join(home, name, file), "utf8"));
const names = fs.readdirSync(home).sort();

for (const name of names) {
  const one = json(name, "package.json");
  assert.equal(one.name, `@cadence-garden/${name}`);
  assert.match(one.version, /^\d+\.\d+\.\d+$/, `${name}: version`);
  assert.equal(one.version, json(name, "integrity.json").version, `${name}: package.json and integrity.json name different versions`);
  if (fs.existsSync(path.join(home, name, "sums.json"))) assert.equal(one.version, json(name, "sums.json").version, `${name}: package.json and sums.json name different versions`);
  assert(fs.readFileSync(path.join(home, name, "README.md"), "utf8").split("\n")[0].endsWith(` ${one.version}`), `${name}: the first line of the README names another version`);
  assert(!one.private, `${name}: cannot be published`);
  assert.equal(one.license, "Apache-2.0");
  assert.equal(one.repository.url, "git+https://github.com/cadence-garden/greenhouse.git");
  assert.equal(one.repository.directory, `assistants/${name}`);
  // Nothing is loaded from elsewhere, and nothing runs while it is installed.
  for (const field of ["dependencies", "peerDependencies", "optionalDependencies", "scripts"]) assert.equal(one[field], undefined, `${name}: ${field}`);
  for (const file of Object.values(one.bin)) assert(fs.readFileSync(path.join(home, name, file), "utf8").startsWith("#!/usr/bin/env node\n"), `${name}: ${file} cannot be a command, its first line is another one`);
}

if (process.argv[2] === "tag") {
  const ref = process.env.GITHUB_REF;
  const name = names.find((one) => ref === `refs/tags/${one}-v${json(one, "package.json").version}`);
  assert(name, `${ref}: expected a tag <package>-v<version> with the version of its package.json`);
  if (process.env.GITHUB_EVENT_NAME === "release") assert.equal(ref, `refs/tags/${process.env.RELEASE_TAG}`);
  console.log(name);
} else {
  assert.equal(process.argv[2], undefined, "the only word is: tag");
  console.log(`packages ok: ${names.map((name) => `${name} ${json(name, "package.json").version}`).join(", ")}`);
}
