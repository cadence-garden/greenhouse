// A finished set of the full way about a door, a stand-in for the model, and the commands. No model is called.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const VERSION = join(import.meta.dirname, "../..");
export const ASK = join(VERSION, "helper/ask.mjs");
export const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const FENCE = "```";
export const GAP = "gap/door.open: writes not named";
export const POINT = "point without a number: The hinge makes no noise.";
export const CARD = `# Door

I1. The program is a module.

- M1. A good key opens. Its level is a whole number, 1 or more.
- N1. A key for another door never opens.
- D1. Not as agreed: an error.
- The hinge makes no noise.

## Fixed form

${FENCE}json form
{ "objects": { "door": { "fields": { "door": { "type": "text" } }, "states": [], "conditions": [], "actions": { "open": {} }, "errors": [] } } }
${FENCE}

## Interface

${FENCE}js
open(door, key) // gives { open: true, door }, or throws an error
${FENCE}
`;
export const NO_FORM_CARD = CARD.replace(/## Fixed form[^]*?(?=## Interface)/, "");
export const REFERENCE = `const need = (right) => { if (!right) throw new Error("not as agreed"); };
export const open = (door, key) => {
  need(key !== null && typeof key === "object");
  need(Object.keys(key).every((name) => ["door", "level"].includes(name)));
  need(Number.isInteger(key.level) && key.level >= 1);
  need(key.door === door);
  return { open: true, door };
};
`;
export const QUESTION = "Input: level 1000. Opens, or error? Proposal: opens.";
export const ACCEPTED = "(x) => ({ open: true, door: x.door })";
export const DESCRIBE = `import { SOUTH } from "./doors.help.mjs";
export const title = "may this door be opened";
export const lines = { I1: { text: "a module", nobody: "every case loads it" }, M1: "a good key opens", N1: "a key for another door never opens", D1: "not as agreed: error" };
export const situations = {
  door: {
    start: () => ({ door: "north", key: { door: "north", level: 2 } }),
    run: (program, x) => program.open(x.door, x.key),
    right: "M1",
    accepted: ${ACCEPTED},
    lines: { missing: "D1", null: "D1", type: "D1", empty: "D1", blank: "D1", unknown: "D1", edge: "D1", almost: "N1" },
    fields: { key: { type: "record", fields: { door: { type: "text", compared: true }, level: { type: "whole", min: 1 } } }, door: { type: "text" } },
  },
};
export const own = [
  ["N1-1", "door", "the key is for the south door", { "key.door": SOUTH }, "refused"],
  ["D1-1", "door", "a level without an end", { "key.level": Infinity }, "refused"],
  ["M1-1", "door", "the lowest level", { "key.level": 1 }, { is: { "": (x) => ({ open: true, door: x.door }) } }],
];
export const places = { "M1-1": ["cell/door/any/open"] };
export const questions = [${JSON.stringify(QUESTION)}];
`;
// Faults that really stay unnoticed: the lines after the first check refuse the same keys.
export const SAME = {
  "[need(key !== null": "the names of null cannot be asked for, and a text has no level", "need(key !== null ||": "a text has no level, and the names of null cannot be asked for",
  "[key !== null &&]": "the names of null cannot be asked for, so it is an error all the same", '[&& typeof key === "object"]': "whatever is no record has no level",
};
export const FAULTS = `export const dangerous = { "the door is not compared": ["N1", ["need(key.door === door);", ""]], "level 1 is refused": ["M1", ["key.level >= 1", "key.level >= 2"]] };
export const harmless = { "another word": ["-", ['"not as agreed"', '"no"']] };
export const proves = { "cell/door/any/open": ["level 1 is refused"] };
`;
const OWN = `import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const open = (door) => { try { return program.open(door, { door, level: 2 }); } catch { return "refused"; } };
test("M1-2 normal run: two doors, each with its own key: both open", () => deepStrictEqual([open("a"), open("b")], [{ open: true, door: "a" }, { open: true, door: "b" }]));
`;

// The full name: Windows can give the folder in a short form.
export const top = realpathSync.native(mkdtempSync(join(tmpdir(), "ask-1-3-")));
export const clear = () => rmSync(top, { recursive: true, force: true, maxRetries: 10 });
let number = 0;
export const newFolder = () => { const folder = join(top, `folder-${number += 1}`); mkdirSync(folder); return folder; };
export const put = (folder, name, value) => writeFileSync(join(folder, name), typeof value === "string" ? value : `${JSON.stringify(value, null, 2)}\n`);
export const text = (folder, name) => readFileSync(join(folder, name), "utf8");
export const json = (folder, name) => JSON.parse(text(folder, name));
export const names = (folder, name = ".") => (existsSync(join(folder, name)) ? readdirSync(join(folder, name)).sort() : []);

export function author(folder, command, ...more) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(VERSION, "author.mjs"), command, folder, ...more], { encoding: "utf8", env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
  const lines = (stdout + stderr).trim().split(/\r?\n/);
  return { code: status, lines, first: lines[0], last: lines.at(-1) };
}
// Only the card and the order, started.
export function started({ card = CARD, reader = "the second reader" } = {}) {
  const folder = newFolder();
  put(folder, "card.md", card);
  put(folder, "order.json", { sha256: sha(card), orderedBy: "the planner", answerTo: "the planner", ...(reader === null ? {} : { reader }) });
  const { code, lines } = author(folder, "start");
  if (code !== 0) throw new Error(lines.join("\n"));
  return folder;
}
// Everything of the writer and of the lead lies there, and "make" has run.
export function made({ files = {}, same = SAME, ...more } = {}) {
  const folder = started(more);
  const all = { "describe.mjs": DESCRIBE, "doors.help.mjs": 'export const SOUTH = "south";\n', "own.test.mjs": OWN, "reference.mjs": REFERENCE, "faults.mjs": `${FAULTS}export const same = ${JSON.stringify(same)};\n`, ...files };
  for (const [name, value] of Object.entries(all)) put(folder, name, value);
  author(folder, "make");
  return folder;
}

// ---------- the stand-in for the model ----------

// play.json holds one entry for each call: a text or a record is the answer; { raw } is the whole output of the process; "wait" goes on until the test writes "go".
// It notes what it was given: the words of its command, the files around it, the text of the system and the question.
const STAND_IN = `import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"; import { join } from "node:path"; import { setTimeout as wait } from "node:timers/promises";
const here = import.meta.dirname, file = (name) => join(here, name);
const number = readdirSync(here).filter((name) => /^got-/.test(name)).length + 1;
const prompt = readFileSync(0, "utf8");
writeFileSync(file("got-" + number + ".json"), JSON.stringify({ words: process.argv.slice(2), files: readdirSync("."), system: readFileSync("system.txt", "utf8"), prompt }));
const answer = JSON.parse(readFileSync(file("play.json"), "utf8"))[number - 1];
if (answer === "wait") {
  writeFileSync(file("waits"), "");
  for (const until = Date.now() + 20000; !existsSync(file("go")) && Date.now() < until;) await wait(20);
  writeFileSync(file("went-on"), "");
}
const sum = /"sum": "([0-9a-f]{64})"/.exec(prompt)?.[1];
const result = (typeof answer === "string" ? answer : JSON.stringify(answer)).replaceAll("<sum>", sum);
console.log(answer?.raw ?? JSON.stringify({ type: "result", subtype: "success", is_error: false, result, usage: { input_tokens: 100, cache_creation_input_tokens: 20, cache_read_input_tokens: 3, output_tokens: 7 } }));
`;
// A minute of the limit is over as soon as the stand-in waits. Any other time stays as it is.
const SHORT_MINUTE = `import { existsSync } from "node:fs";
const real = globalThis.setTimeout, waits = process.env.STAND_IN_WAITS;
globalThis.setTimeout = (what, time, ...more) => {
  if (time !== 60000) return real(what, time, ...more);
  const watch = setInterval(() => { if (existsSync(waits)) { clearInterval(watch); what(...more); } }, 20);
  return watch;
};
`;
export function standIn(...answers) {
  const room = newFolder();
  put(room, "play.json", answers);
  put(room, "model.mjs", STAND_IN);
  put(room, "short-minute.mjs", SHORT_MINUTE);
  return room;
}
export const wordsFor = (room, node, folder, ...more) => [ASK, node, folder, "--model", "model-1", "--effort", "medium", "--stand-in", join(room, "model.mjs"), ...more];
export function ask(room, node, folder, { more = [], shortMinute = false } = {}) {
  const before = shortMinute ? ["--import", pathToFileURL(join(room, "short-minute.mjs")).href] : [];
  const { status, stdout, stderr } = spawnSync(process.execPath, [...before, ...wordsFor(room, node, folder, ...more)], { encoding: "utf8", timeout: 60_000, env: { ...process.env, STAND_IN_WAITS: join(room, "waits"), NODE_TEST_CONTEXT: undefined } });
  const got = names(room).filter((name) => /^got-/.test(name)).map((name) => json(room, name));
  return { code: status, out: stdout, errors: stderr, got };
}
// What the model was asked with: the record behind the text of the step.
export const inputOf = ({ prompt }) => JSON.parse(/\n---\n\n(\{[^]*?\n\})(?:\n\n|$)/.exec(prompt)[1]);

export const read = (change = {}) => ({ sum: "<sum>", findings: [], duties: { fromProgram: "none found", idle: "none found", weak: "none found", cannot: "none found" }, signed: { [GAP]: "open writes nothing" }, ...change });
export const readSame = (change = {}) => ({ findings: [], duties: { same: "4 reasons read, all true" }, ...change });
export const reference = (change = {}) => ({ files: { "reference.mjs": REFERENCE }, choices: [{ input: "level 1000", answers: ["opens", "error"], proposal: "opens", why: "no top on the card", lines: ["M1"] }], ...change });
