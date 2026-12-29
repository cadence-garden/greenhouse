// The two tests of the mend: Node stops counting the calls of a small function. Taken over from today's tool.
import { test } from "node:test";
import { deepStrictEqual, match, ok } from "node:assert";
import { folderWith, author, CARD } from "./door.help.mjs";

const REFERENCE = `const need = (right) => { if (!right) throw new Error("no"); };
export function open(door, key) {
  need(typeof key === "object" && key !== null && !Array.isArray(key));
  need(Object.keys(key).join() === "door");
  need(typeof key.door === "string" && key.door.trim() !== "");
  need(key.door === door);
  return "open";
}
`;
const DESCRIBE = `export const title = "door";
export const lines = { M1: "a good key opens", N1: "another door", D1: "error" };
const all = { missing: "D1", null: "D1", type: "D1", empty: "D1", blank: "D1", unknown: "D1", almost: "N1" };
export const situations = { key: {
  start: () => ({ door: "north", key: { door: "north" } }), run: (program, x) => program.open(x.door, x.key),
  right: "M1", accepted: () => "open", keeps: "M1", lines: all,
  fields: { key: { type: "record", fields: { door: { type: "text", compared: true } } } } } };
export const own = [["N1-1", "key", "the key is for the south door", { "key.door": "south" }, "refused"]];
`;
const FAULTS = `export const dangerous = { "door not compared": ["N1", ["need(key.door === door);", ""]] };
export const harmless = { "other order": ["-", ["need(key.door === door);\\n  return", "need(door === key.door);\\n  return"]] };
export const same = {
  "typeof key === \\"object\\"": "the check of the fields refuses it", "[&& key !== null]": "it crashes", "[&& !Array.isArray(key)]": "the check of the fields refuses it", "key !== null || !Array": "the check of the fields refuses it",
  "[need(typeof key ===": "the check of the fields refuses it", "[typeof key.door === \\"string\\" &&]": "another type is not the same door",
  "key.door.trim() !== \\"\\");": "an empty text is not the door", "key.door !== \\"\\"": "a blank text is not the door", "[&& key.door.trim() !== \\"\\"]": "a blank text is not the door",
  "[need(typeof key.door ===": "another value is not the same door",
};
`;


const OWN = (name, body) => `import { test } from "node:test";\nimport { deepStrictEqual } from "node:assert";\nimport { pathToFileURL } from "node:url";\nconst program = await import(pathToFileURL(process.env.SUBJECT));\nconst ask = (key) => { try { return program.open("north", key); } catch { return "refused"; } };\ntest("${name}", () => ${body});\n`;
const SWEEP = OWN("N1-2 another door in any place: refused", `deepStrictEqual([ask({ door: "west" }), ask({ door: "north" })], ["refused", "open"])`);

const run = async (command, files) => {
  const folder = folderWith({ card: CARD.replace(/## Interface[^|]*/, ""), reader: "somebody", files: { "describe.mjs": DESCRIBE, "reference.mjs": REFERENCE, "faults.mjs": FAULTS, ...files } });
  try { author("start", folder); return { out: author(command, folder).out }; } finally { folder.end(); }
};
// Node optimises a small function that is called often, and then no longer counts its calls. The cases after that seemed not to reach it.
const HOT = REFERENCE.replace("export function open(door, key) {", `function fits(one) { return one !== "rust"; }
export function all(list) { for (const one of list) need(fits(one)); return "all"; }
export function open(door, key) {
  need(fits(door));`);
const WARM = OWN("M1-2 many doors, each fits", `deepStrictEqual(program.all(Array.from({ length: 20000 }, (_none, at) => "door " + at)), "all")`);
const LATE = `${WARM}for (let number = 3; number < 9; number += 1) test(\`M1-\${number} once more\`, () => deepStrictEqual(program.all(Array.from({ length: 20000 }, (_none, at) => "door " + at)), "all"));\n`;
test("large set: a fault in a function that is called very often is noticed by a late case", async () => {
  const late = `${LATE}test("N1-3 rust never fits", () => { let answer; try { answer = program.all(Array.from({ length: 20000 }, (_none, at) => (at === 19999 ? ["ru", "st"].join("") : "door " + at))); } catch { answer = "refused"; } deepStrictEqual(answer, "refused"); });\n`;
  const { out } = await run("prove", { "reference.mjs": HOT, "more.test.mjs": late, "own.sweep.test.mjs": SWEEP, "faults.mjs": FAULTS.replace("dangerous = {", `dangerous = { "rust fits": ["N1", [\`one !== "rust"\`, "true"]],`) });
  match(out, /Large set/);
  ok(!/^ {2}rust fits$/m.test(out), out);
});
test("large set: an own case is not useful because the good example seemed not to reach a function that is called very often", async () => {
  const same = `${LATE.replace("test(\"M1-2", `test("M1-1 a good key opens, once more", () => deepStrictEqual(ask({ door: "north" }), "open"));\ntest("M1-2`)}`;
  const { out } = await run("prove", { "reference.mjs": HOT, "more.test.mjs": same, "own.sweep.test.mjs": SWEEP, "faults.mjs": FAULTS.replace("dangerous = {", `dangerous = { "nothing fits": ["N1", [\`one !== "rust"\`, "false"]],`) });
  match(out, /Large set/);
  match(out, /no planted fault turned red[^:]*: [^\n]*M1-1/);
});
