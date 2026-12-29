// A normal order on the short way: no "reader" in order.json. It goes through, and says what was not done.
import { test } from "node:test";
import { deepStrictEqual, match, ok } from "node:assert";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { CARD, author, folderWith } from "./door.help.mjs";

const REFERENCE = `const need = (right) => { if (!right) throw new Error("no"); };
export function open(door, key) {
  need(typeof key?.door === "string" && key.door.trim() !== "" && Object.keys(key).length === 1);
  need(key.door === door);
  return "open";
}
`;
const describe = (never = "N1", more = "") => `export const title = "door";
export const lines = { I1: { text: "the call", nobody: "shown by every case" }, M1: "a good key opens", ${never}: "another door", D1: "error" };
export const situations = { key: {
  start: () => ({ door: "north", key: { door: "north" } }), run: (program, x) => program.open(x.door, x.key), right: "M1", accepted: () => "open",
  lines: { missing: "D1", null: "D1", type: "D1", empty: "D1", blank: "D1", unknown: "D1", almost: "${never}" },
  fields: { key: { type: "record", fields: { door: { type: "text", compared: true } } } } } };
export const own = [["${never}-1", "key", "the key is for the south door", { "key.door": "south" }, "refused"]];
${more}`;
const faults = (never = "N1", text = "need(key.door === door);") => `export const dangerous = { "door not compared": ["${never}", ["${text}", ""]] };
export const harmless = { "another word": ["-", ['"no"', '"not allowed"']] };
`;
const set = (more = {}) => ({ "describe.mjs": describe(), "reference.mjs": REFERENCE, "faults.mjs": faults(), ...more });
const withFolder = (given, use) => { const folder = folderWith({ card: CARD, files: set(), ...given }); try { return use(folder); } finally { folder.end(); } };
const through = (folder) => ["start", "make"].map((command) => author(command, folder).code).concat(author("prove", folder, "--short").code);

test("start, make, prove --short, state, hand-out: no halt", () => withFolder({}, (folder) => {
  deepStrictEqual(through(folder), [0, 0, 0]);
  const { first, out } = author("state", folder);
  deepStrictEqual(first, "READY, SHORT WAY");
  match(out, /nobody has read the right answers a second time/);
  match(out, /only the dangerous faults were tried/);
  deepStrictEqual(author("hand-out", folder).code, 0);
  deepStrictEqual(readdirSync(join(folder.path, "handed-out")).filter((name) => /reference|faults|list|proof/.test(name)), []);
  const report = JSON.parse(readFileSync(join(folder.path, "report.json"), "utf8"));
  match(report.way, /nobody has read/);
  match(report.tried, /only the dangerous faults/);
}));
test("a card whose lines have two letters goes the same way, and HN1 needs a dangerous fault like N1", () => {
  const card = CARD.replace("N1.", "HN1.");
  withFolder({ card, files: set({ "describe.mjs": describe("HN1"), "faults.mjs": faults("HN1") }) }, (folder) => { deepStrictEqual(through(folder), [0, 0, 0]); deepStrictEqual(author("state", folder).first, "READY, SHORT WAY"); });
  withFolder({ card, files: set({ "describe.mjs": describe("HN1"), "faults.mjs": faults("D1") }) }, (folder) => { author("start", folder); const { code, out } = author("prove", folder, "--short"); deepStrictEqual(code, 1); match(out, /HN1/); });
});
test("a line HN1 without a case is named by make", () => withFolder({ card: CARD.replace("N1.", "HN1.") }, (folder) => { author("start", folder); match(author("make", folder).out, /HN1/); }));
test("a line that cannot be read stops start and make", () => withFolder({ card: `${CARD}\nM123. More.\n` }, (folder) => {
  const { code, out } = author("start", folder);
  deepStrictEqual(code, 2);
  match(out, /cannot be read: M123\./);
}));
test("without a proof, after a change, or with a fault nobody noticed it is not ready, and nothing goes out", () => {
  const refused = (folder) => { ok(!author("state", folder).first.startsWith("READY")); deepStrictEqual(author("hand-out", folder).code, 1); ok(!existsSync(join(folder.path, "handed-out"))); };
  withFolder({}, (folder) => { author("start", folder); author("make", folder); refused(folder); });
  withFolder({}, (folder) => { through(folder); folder.put("describe.mjs", describe("N1", "// changed\n")); refused(folder); });
  withFolder({}, (folder) => { through(folder); folder.put("faults.mjs", faults("N1", " && Object.keys(key).length === 1").replace("harmless = {", "harmless = { ")); author("prove", folder, "--short"); folder.put("faults.mjs", faults()); refused(folder); });
});
test("a run that finds something takes an older green one away", () => withFolder({}, (folder) => {
  through(folder);
  folder.put("reference.mjs", REFERENCE.replace("need(key.door === door);", "need(key.door === door || true);"));
  folder.put("faults.mjs", faults("N1", "need(key.door === door || true);"));
  deepStrictEqual(author("prove", folder, "--short").code, 1);
  ok(!author("state", folder).first.startsWith("READY"));
}));
test("the whole proof counts on the short way too", () => withFolder({}, (folder) => {
  author("start", folder);
  const { code, out } = author("prove", folder);
  ok(code === 0 || /planted faults not noticed/.test(out), out);
  const { first, out: said } = author("state", folder);
  deepStrictEqual(first, code === 0 ? "READY, SHORT WAY" : "NOT PROVED");
  ok(!/only the dangerous faults/.test(said));
}));
test("with a reader named the full way stays as strict as before", () => {
  withFolder({ reader: "somebody" }, (folder) => { deepStrictEqual(through(folder), [0, 0, 0]); ok(!existsSync(join(folder.path, "proof.json"))); deepStrictEqual(author("state", folder).first, "NOT PROVED"); deepStrictEqual(author("hand-out", folder).code, 1); });
  withFolder({}, (folder) => { through(folder); folder.order({ reader: "somebody" }); const { first, out } = author("state", folder); deepStrictEqual(first, "NOT PROVED"); match(out, /only the dangerous faults were tried: run prove/); });
});
test("a blank reader is still refused", () => withFolder({ reader: " " }, (folder) => deepStrictEqual(author("start", folder).code, 2)));

const FORM = { objects: { door: { fields: {}, states: ["shut"], conditions: [], actions: { open: { variants: [], writes: ["book"], key: ["door"] } }, errors: [] } } };
FORM.objects.door.fields = { door: { type: "text", compared: true } };
const FORMED = `${CARD}\n\`\`\`json form\n${JSON.stringify(FORM)}\n\`\`\`\n`;
test("card with a fixed form: stops in the middle of writing are named as not tested, the other places need a case", () => {
  withFolder({ card: FORMED }, (folder) => {
    author("start", folder);
    const { out } = author("make", folder);
    match(out, /empty place: cell\/door\/shut\/open/);
    match(out, /empty place: repeat\/door\/open/);
    ok(!/empty place: stop/.test(out), out);
  });
  const places = 'export const places = { "N1-1": ["cell/door/shut/open", "repeat/door/open", "other/door/open"] };\n';
  withFolder({ card: FORMED, files: set({ "describe.mjs": describe("N1", places) }) }, (folder) => {
    deepStrictEqual(through(folder), [0, 0, 0]);
    const { first, out } = author("state", folder);
    deepStrictEqual(first, "READY, SHORT WAY");
    match(out, /not tested, for a later level: 2 stops/);
    deepStrictEqual(author("hand-out", folder).code, 0);
    deepStrictEqual(JSON.parse(readFileSync(join(folder.path, "report.json"), "utf8")).notTested, ["stop/door/open/book/half", "stop/door/open/book/after"]);
  });
  withFolder({ card: FORMED, reader: "somebody" }, (folder) => { author("start", folder); match(author("make", folder).out, /empty place: stop\/door/); });
});
