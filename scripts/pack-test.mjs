// Packs each assistant as npm does, installs it with Assistant Base in an empty project whose path has blanks, and starts its commands there.
// No model is called. One thing is loaded from the network, once: the released Assistant Base below. Start: node --test scripts/pack-test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assistants");
const room = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), "pack test "));
after(() => fs.rmSync(room, { recursive: true, force: true }));

const windows = process.platform === "win32";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const json = (...place) => JSON.parse(fs.readFileSync(path.join(...place), "utf8"));
const filesIn = (folder) => fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter((one) => !one.isDirectory())
  .map((one) => path.relative(folder, path.join(one.parentPath, one.name)).replaceAll("\\", "/")).sort();
const env = { ...process.env };
for (const name of ["NODE_TEST_CONTEXT", "SUBJECT"]) delete env[name];

// Windows starts npm and the commands of a package only through its shell. A name without a path stays bare there: in quotation marks npm.cmd looks for itself in the wrong folder
function run(program, words, cwd) {
  const quoted = (word) => (/^[\w-]+$/.test(word) ? word : `"${word}"`);
  const { status, stdout, stderr, error } = windows
    ? spawnSync([program, ...words].map(quoted).join(" "), { cwd, env, encoding: "utf8", timeout: 120_000, shell: true })
    : spawnSync(program, words, { cwd, env, encoding: "utf8", timeout: 120_000 });
  assert.equal(error, undefined);
  return { status, stdout, stderr };
}
function npm(words, cwd) {
  const done = run("npm", words, cwd);
  assert.equal(done.status, 0, `npm ${words[0]}: ${done.stdout}${done.stderr}`);
  return done.stdout;
}

// The released base that the assistants stand on, taken from npm and compared with the sum that npm published for it
const BASE = { name: "@cadence-garden/assistant-base", version: "0.6.0", integrity: "sha512-+eZ2G52xYhWqxXGTrUIYlxiXLfr3kEPbBHN9M839BexVVvaCfSsSDx+uF/6F5DREkk60HvRzlsgLM8gdLHbgQw==" };
let base;
before(() => {
  const [packed] = Object.values(JSON.parse(npm(["pack", `${BASE.name}@${BASE.version}`, "--json", "--ignore-scripts"], room)));
  base = path.join(room, packed.filename);
  assert.equal(`sha512-${createHash("sha512").update(fs.readFileSync(base)).digest("base64")}`, BASE.integrity, "another Assistant Base than the released one");
});

// A new project with the base and one installed assistant
function install(name) {
  const project = path.join(room, `${name} project`);
  fs.mkdirSync(project);
  const [packed] = Object.values(JSON.parse(npm(["pack", path.join(source, name), "--json", "--ignore-scripts"], project)));
  fs.writeFileSync(path.join(project, "package.json"), `${JSON.stringify({ name: "project", version: "1.0.0", private: true })}\n`);
  npm(["install", "--save-dev", "--offline", "--no-audit", "--no-fund", base, `./${packed.filename}`], project);
  const folder = path.join(project, "node_modules", "@cadence-garden", name);
  // Without this first line Windows would open the file in an editor instead of running it
  for (const file of Object.values(json(folder, "package.json").bin)) assert(fs.readFileSync(path.join(folder, file), "utf8").startsWith("#!/usr/bin/env node\n"), `${name}: ${file} cannot be a command`);
  return { name, project, folder, command: (command, ...words) => run(path.join(project, "node_modules", ".bin", windows ? `${command}.cmd` : command), words, project) };
}

function isWhole({ name, project, folder }) {
  const manifest = json(folder, "integrity.json");
  const wanted = [...Object.keys(manifest.files).filter((file) => !file.startsWith("tests/")), "integrity.json"].sort();
  assert.deepEqual(filesIn(folder), wanted, "exactly the files of the assistant, without its tests");
  assert.deepEqual(wanted.filter((file) => file !== "integrity.json" && sha(fs.readFileSync(path.join(folder, file))) !== manifest.files[file]), [], "changed files");
  assert.deepEqual(Object.keys(json(project, "package.json").devDependencies).sort(), [BASE.name, `@cadence-garden/${name}`].sort());
  assert.deepEqual(fs.readdirSync(path.join(project, "node_modules")).filter((one) => !one.startsWith(".")), ["@cadence-garden"], "nothing else is installed with it");
  assert.deepEqual(fs.readdirSync(path.join(project, "node_modules", "@cadence-garden")).sort(), ["assistant-base", name].sort(), "nothing else is installed with it");
}
// Assistant Base finds the assistant whole, and gives its role with the rules of the base and only the text that the operation needs
// Which text belongs to which operation, written out by hand: the package itself could name the wrong one
const TEXTS = {
  botanist: { "botanist-order": "order", "botanist.order.requested": "order", "botanist-read-pairs": "read-pairs", "botanist.reading.requested": "read-pairs" },
  "test-author": { "test-author-short-way": "short-way", "test-author.tests.requested": "short-way", "test-author-lead": "lead", "test-author.lead.requested": "lead" },
  "case-author": { "case-author-cases": "cases", "case-author.cases.requested": "cases", "case-author-second-look": "second-look", "case-author.look.requested": "second-look" },
};
const LOOK = `
  const [, , name, ...operations] = process.argv, one = require(name), id = name.split("/")[1];
  const texts = (contexts) => { const found = one.resolveContext({ consumer: process.cwd(), roleId: id, contexts }); return { base: found.inheritance?.chain?.map((layer) => [layer.id, (layer.pin ?? layer).status]), files: found.resources.filter((file) => file.owner === name).map((file) => file.path).sort() }; };
  console.log(JSON.stringify({ version: one.version, problems: one.verify().problems, roles: one.roles().map((role) => [role.id, role.owner]).sort(), manifest: require(name + "/manifest").name, operations: operations.map((operation) => texts([operation])) }));
`;
function standsOnTheBase({ name, project, folder }) {
  const { modules, core } = json(folder, "payload", "agents", name, "context-map.json"), operations = modules.flatMap(({ triggers }) => triggers);
  assert.deepEqual(operations.toSorted(), Object.keys(TEXTS[name]).sort());
  fs.writeFileSync(path.join(project, "look.cjs"), LOOK);
  const { status, stdout, stderr } = run(process.execPath, ["look.cjs", `@cadence-garden/${name}`, ...operations], project);
  assert.equal(status, 0, stderr);
  const seen = JSON.parse(stdout);
  assert.deepEqual([seen.version, seen.problems, seen.manifest], [json(folder, "package.json").version, [], `@cadence-garden/${name}`]);
  assert.deepEqual(seen.roles, [["base-assistant", BASE.name], [name, `@cadence-garden/${name}`]].sort());
  assert.deepEqual(seen.operations, operations.map((operation) => ({ base: [["base-assistant", "current"]], files: [...core, `agents/${name}/modules/${TEXTS[name][operation]}.md`].sort() })));
}
// A page of the package leads only to files that are in the package, or to an address
function linksHold({ folder }) {
  const dead = filesIn(folder).filter((file) => file.endsWith(".md")).flatMap((file) => {
    const page = fs.readFileSync(path.join(folder, file), "utf8").replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
    return [...page.matchAll(/\]\(([^)\s]+)\)/g)].map(([, link]) => link.split("#")[0]).filter((link) => link && !/^[a-z]+:/i.test(link))
      .filter((link) => !fs.existsSync(path.resolve(folder, path.dirname(file), decodeURIComponent(link)))).map((link) => `${file}: ${link}`);
  });
  assert.deepEqual(dead, []);
}
// The form that the pages show: npx with the name of the package. Offline, so that only the installed copy can answer
function asThePagesSay({ name, project, folder, command }) {
  for (const short of Object.keys(json(folder, "package.json").bin)) {
    const viaNpx = run("npx", ["--offline", "--package", `@cadence-garden/${name}`, short], project), { status, stdout, stderr } = command(short);
    assert.deepEqual([viaNpx.status, viaNpx.stdout, viaNpx.stderr], [status, stdout, stderr], short);
  }
  // On its own pages a command is started under its own name, on the first page of the repository under the name of any assistant
  const names = fs.readdirSync(source).join("|");
  assert.deepEqual([...fs.readFileSync(path.join(source, "..", "README.md"), "utf8").matchAll(/npx --package @cadence-garden\/([\w-]+)/g)].filter(([, found]) => !names.split("|").includes(found)), []);
  assert.deepEqual(filesIn(folder).filter((file) => file.endsWith(".md")).filter((file) => new RegExp(`npx --package @cadence-garden/(?!${name}[^\\w-])`).test(fs.readFileSync(path.join(folder, file), "utf8"))), [], "npx with the name of another package");
  const bins = Object.fromEntries(names.split("|").map((one) => [one, Object.keys(json(source, one, "package.json").bin)]));
  const pages = [path.join(source, "..", "README.md"), ...filesIn(folder).filter((file) => file.endsWith(".md")).map((file) => path.join(folder, file))];
  assert.deepEqual(pages.filter((page) => /npx (?!--package @cadence-garden\/)[\w@-]/.test(fs.readFileSync(page, "utf8").replaceAll("`npx` ", ""))), [], "npx without the name of the package");
  const shown = pages.flatMap((page) => [...fs.readFileSync(page, "utf8").matchAll(/npx --package @cadence-garden\/([\w-]+) ([\w-]+)/g)].map(([, from, short]) => [from, short]));
  assert(shown.length > 0);
  assert.deepEqual(shown.filter(([from, short]) => !bins[from]?.includes(short)), [], "a command that this package does not have");
}
// The programs load nothing of the base: without it they still answer as before
function worksWithoutTheBase({ name, project, folder }) {
  const alone = path.join(room, `${name} alone`);
  fs.cpSync(folder, alone, { recursive: true });
  for (const file of Object.values(json(folder, "package.json").bin)) {
    const [here, there] = [folder, alone].map((home) => run(process.execPath, [path.join(home, file)], project));
    assert.deepEqual([there.status, there.stdout, there.stderr], [here.status, here.stdout, here.stderr], file);
  }
  // Without a word a command ends early, so what it would load later is searched for
  const files = filesIn(alone).filter((file) => file.endsWith(".mjs"));
  assert(files.length > 0);
  assert.deepEqual(files.filter((file) => fs.readFileSync(path.join(alone, file), "utf8").includes("assistant-base")), []);
}
// The installed command answers as the program in the repository does, in a project of the same content
function same(installed, direct, places) {
  const plain = ({ status, stdout, stderr }) => {
    const text = (one) => places.reduce((all, place) => all.replaceAll(place, "<place>"), one).replaceAll("\r\n", "\n");
    return { status, stdout: text(stdout), stderr: text(stderr) };
  };
  assert.deepEqual(plain(installed), plain(direct));
}
const direct = (program, words, cwd) => run(process.execPath, [path.join(source, program), ...words], cwd);

describe("botanist", () => {
  let one;
  before(() => { one = install("botanist"); }); // in the body of the group an error would not turn the run red
  test("the installed copy is whole", () => isWhole(one));
  test("it stands on Assistant Base", () => standsOnTheBase(one));
  test("its commands need nothing of the base", () => worksWithoutTheBase(one));
  test("its pages lead nowhere outside", () => linksHold(one));
  test("npx with the name of the package starts the installed copy", () => asThePagesSay(one));
  test("a call without a word shows the commands and ends with 2", () => {
    const answer = one.command("cadence-botanist");
    assert.equal(answer.status, 2);
    assert.match(answer.stderr, /commands: start, continue, read, status, answer, review/);
    same(answer, direct("botanist/program/botanist.mjs", [], one.project), []);
  });
  test("an order that is not there, and a request that nobody knows: the same refusals", () => {
    for (const words of [["start", "no order.json"], ["status", "nobody-1"], ["read", "nobody-1"]]) {
      const answer = one.command("cadence-botanist", ...words);
      assert.notEqual(answer.status, 0, words.join(" "));
      assert.match(answer.stderr, /^botanist: /, words.join(" "));
      same(answer, direct("botanist/program/botanist.mjs", words, one.project), [one.folder, path.join(source, "botanist")]);
    }
  });
});

describe("test-author", () => {
  let one;
  before(() => { one = install("test-author"); }); // in the body of the group an error would not turn the run red
  const order = (name) => {
    const folder = path.join(one.project, name);
    fs.mkdirSync(folder);
    const card = fs.readFileSync(path.join(one.folder, "card-empty.md"));
    fs.writeFileSync(path.join(folder, "card.md"), card);
    fs.writeFileSync(path.join(folder, "order.json"), JSON.stringify({ sha256: sha(card), orderedBy: "the planner", answerTo: "the planner" }));
    return folder;
  };
  test("the installed copy is whole", () => isWhole(one));
  test("it stands on Assistant Base", () => standsOnTheBase(one));
  test("its commands need nothing of the base", () => worksWithoutTheBase(one));
  test("its pages lead nowhere outside", () => linksHold(one));
  test("npx with the name of the package starts the installed copy", () => asThePagesSay(one));
  test("a call without a word shows the commands and ends with 2", () => {
    const answer = one.command("cadence-test-author");
    assert.equal(answer.status, 2);
    assert.match(answer.stderr, /author\.mjs hand-out <folder>/);
  });
  test("a card is started, made and looked at; answers and files are those of the program in the repository", () => {
    const [mine, theirs] = [order("block one"), order("block two")];
    for (const command of ["start", "state", "make", "check", "prove", "hand-out"]) {
      const answer = one.command("cadence-test-author", command, mine);
      if (command === "start") assert.equal(answer.status, 0, answer.stderr);
      same(answer, direct("test-author/author.mjs", [command, theirs], one.project), [mine, theirs, "block one", "block two"]);
    }
    const sums = (folder) => filesIn(folder).map((file) => `${file} ${sha(fs.readFileSync(path.join(folder, file)))}`);
    assert(filesIn(mine).includes("places.json") && filesIn(mine).includes("kit.mjs"));
    assert.deepEqual(sums(mine), sums(theirs));
  });
});

describe("case-author", () => {
  let one;
  before(() => { one = install("case-author"); }); // in the body of the group an error would not turn the run red
  test("the installed copy is whole", () => isWhole(one));
  test("it stands on Assistant Base", () => standsOnTheBase(one));
  test("its commands need nothing of the base", () => worksWithoutTheBase(one));
  test("its pages lead nowhere outside", () => linksHold(one));
  test("npx with the name of the package starts the installed copy", () => asThePagesSay(one));
  test("a call without a word is refused as the program does it", () => {
    const answer = one.command("cadence-case-author");
    assert.notEqual(answer.status, 0);
    assert.match(answer.stdout + answer.stderr, /missing: command/);
    same(answer, direct("case-author/author.mjs", [], one.project), []);
  });
  test("the example of the package runs up to the first call of the model", () => {
    fs.cpSync(path.join(one.folder, "example"), path.join(one.project, "try"), { recursive: true });
    fs.mkdirSync(path.join(one.project, "keeper"));
    const command = (...words) => one.command("cadence-case-author", ...words);
    const close = command("close", "try/order.json", "keeper/closed", "keeper/closed.json");
    assert.equal(close.status, 0, close.stdout + close.stderr);
    const start = command("start", "try/order.json");
    assert.equal(start.status, 0, start.stdout + start.stderr);
    fs.copyFileSync(path.join(one.project, "try", "cases.json"), path.join(one.project, "keeper", "closed", "cases.json"));
    const words = ["state", "try/order.json", "--full", "--closed", "keeper/closed.json"], state = command(...words);
    assert.equal(state.status, 1, state.stdout + state.stderr);
    assert.match(state.stdout, /RED/);
    assert.match(state.stdout, /not read/);
    same(state, direct("case-author/author.mjs", words, one.project), []);
  });
  test("the sums of a note", () => {
    const answer = one.command("cadence-case-author-sum", "text", "a reason with blanks");
    assert.deepEqual([answer.status, answer.stdout.trim()], [0, sha("a reason with blanks")]);
    assert.equal(one.command("cadence-case-author-sum").status, 2);
  });
});
