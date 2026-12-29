// What comes from another block is tried once with a real answer of that block. The order names the neighbours.
// Seen once: 89 tests were green, and the first real answer of the neighbour had another form.
import { test } from "node:test";
import { deepStrictEqual, match, ok } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CARD, author, folderWith } from "../version-1-1/door.help.mjs";

const REFERENCE = `const need = (right) => { if (!right) throw new Error("no"); };
export function open(door, key) {
  need(typeof key?.door === "string" && key.door.trim() !== "" && Object.keys(key).length === 1);
  need(key.door === door);
  return "open";
}
`;
const describe = ({ loads = true, places = '{ "M1-1": ["neighbour/locksmith"] }' } = {}) => `import { readFileSync } from "node:fs";
export const title = "door";
export const lines = { I1: { text: "the call", nobody: "shown by every case" }, M1: "a good key opens", N1: "another door", D1: "error" };
${loads ? 'const real = JSON.parse(readFileSync(new URL("./locksmith.real.json", import.meta.url), "utf8"));' : 'const real = { door: "south" };'}
export const situations = { key: {
  start: () => ({ door: "north", key: { door: "north" } }), run: (program, x) => program.open(x.door, x.key), right: "M1", accepted: () => "open",
  lines: { missing: "D1", null: "D1", type: "D1", empty: "D1", blank: "D1", unknown: "D1", almost: "N1" },
  fields: { key: { type: "record", fields: { door: { type: "text", compared: true } } } } } };
export const own = [["N1-1", "key", "the key is for the south door", { "key.door": "south" }, "refused"], ["M1-1", "key", "a key as the locksmith really gives it", { door: "south", key: real }, "accepted"]];
export const places = ${places};
`;
const FAULTS = 'export const dangerous = { "door not compared": ["N1", ["need(key.door === door);", ""]] };\nexport const harmless = { "another word": ["-", [\'"no"\', \'"not allowed"\']] };\n';
const REAL = '{ "door": "south" }\n';
const files = (more = {}) => ({ "describe.mjs": describe(), "reference.mjs": REFERENCE, "faults.mjs": FAULTS, "locksmith.real.json": REAL, ...more });
const LOCKSMITH = { locksmith: { answer: "locksmith.real.json" } };
const withOrder = (neighbours, more, use) => { const folder = folderWith({ card: CARD, files: files(more) }); try { folder.order(neighbours === undefined ? {} : { neighbours }); return use(folder); } finally { folder.end(); } };
const through = (folder) => ["start", "make"].map((command) => author(command, folder).code).concat(author("prove", folder, "--short").code);

test("a neighbour with a real answer: the way goes through, the answer goes to the builder, the report names it", () => withOrder(LOCKSMITH, {}, (folder) => {
  deepStrictEqual(through(folder), [0, 0, 0]);
  ok(JSON.parse(readFileSync(join(folder.path, "places.json"), "utf8")).places.some(({ id }) => id === "neighbour/locksmith"));
  deepStrictEqual(author("state", folder).first, "READY, SHORT WAY");
  deepStrictEqual(author("hand-out", folder).code, 0);
  deepStrictEqual(readFileSync(join(folder.path, "handed-out/locksmith.real.json"), "utf8"), REAL);
  deepStrictEqual(JSON.parse(readFileSync(join(folder.path, "report.json"), "utf8")).neighbours, LOCKSMITH);
}));
test("no case takes the real answer: make names the neighbour", () => withOrder(LOCKSMITH, { "describe.mjs": describe({ places: "{}" }) }, (folder) => {
  author("start", folder);
  const { code, out } = author("make", folder);
  deepStrictEqual(code, 1);
  match(out, /empty place: neighbour\/locksmith/);
}));
test("a case says so, but no file of the tests loads the answer: make names the file", () => withOrder(LOCKSMITH, { "describe.mjs": describe({ loads: false }) }, (folder) => {
  author("start", folder);
  const { code, out } = author("make", folder);
  deepStrictEqual(code, 1);
  match(out, /locksmith\.real\.json/);
}));
for (const [what, more] of [["is missing", { "locksmith.real.json": undefined }], ["is no JSON", { "locksmith.real.json": "{ door" }], ["is empty", { "locksmith.real.json": "null" }]]) test(`the file of the real answer ${what}: start stops and names it, nothing is written`, () => {
  const given = Object.fromEntries(Object.entries(files(more)).filter(([, text]) => text !== undefined));
  const folder = folderWith({ card: CARD, files: given });
  try {
    folder.order({ neighbours: LOCKSMITH });
    const { code, out } = author("start", folder);
    deepStrictEqual([code, existsSync(join(folder.path, "places.json"))], [2, false]);
    match(out, /neighbour locksmith/);
  } finally { folder.end(); }
});
test("no real answer can be had: the order says why, and state and report say it on", () => withOrder({ ...LOCKSMITH, porter: { none: "not built yet" } }, {}, (folder) => {
  deepStrictEqual(through(folder), [0, 0, 0]);
  match(author("state", folder).out, /no real answer of porter: not built yet/);
  author("hand-out", folder);
  deepStrictEqual(JSON.parse(readFileSync(join(folder.path, "report.json"), "utf8")).neighbours.porter, { none: "not built yet" });
}));
for (const [what, neighbours] of [["a list", ["locksmith"]], ["a word", "locksmith"], ["neither answer nor reason", { locksmith: {} }], ["answer and reason", { locksmith: { answer: "locksmith.real.json", none: "x" } }], ["a blank reason", { locksmith: { none: " " } }], ["a file elsewhere", { locksmith: { answer: "../locksmith.real.json" } }], ["another file", { locksmith: { answer: "faults.mjs" } }]]) test(`neighbours not as agreed, ${what}: start stops`, () => withOrder(neighbours, {}, (folder) => {
  const { code, out } = author("start", folder);
  deepStrictEqual(code, 2);
  match(out, /order not as agreed: neighbours/);
}));
test("the real answer changed after the proof: no hand-out", () => withOrder(LOCKSMITH, {}, (folder) => {
  through(folder);
  folder.put("locksmith.real.json", '{ "door": "west" }\n');
  match(author("state", folder).out, /changed since the proof: locksmith\.real\.json/);
  deepStrictEqual(author("hand-out", folder).code, 1);
}));
test("a real answer that the block refuses turns the set red", () => withOrder(LOCKSMITH, { "locksmith.real.json": '{ "door": { "name": "south" } }\n' }, (folder) => {
  deepStrictEqual(author("start", folder).code, 0);
  const { code, out } = author("prove", folder, "--short");
  deepStrictEqual(code, 1);
  match(out, /M1-1/);
}));
