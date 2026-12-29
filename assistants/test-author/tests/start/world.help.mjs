// Made cards and small helpers for the tests of `card` and `places`. Names and texts that stand on the card stand here once.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const FENCE = "```";
export const LINES = "M1. A saved record is read back.\n\nN5. A `previous` has two successors.";
// The example of interface.md.
export const FORM = { objects: { chain: {
  fields: { previous: { type: "digest", orNull: true }, value: { type: "json" } },
  states: ["previous unknown", "previous free", "previous taken"],
  conditions: [],
  actions: { append: { variants: ["same value as the successor", "other value"], writes: ["record"], key: ["previous"] } },
  errors: ["unknown previous", "already has a successor"],
} } };
export const PLACES = [
  "line/M1", "line/N5", "field/chain.previous", "field/chain.value",
  "cell/chain/previous unknown/append/same value as the successor", "cell/chain/previous unknown/append/other value",
  "cell/chain/previous free/append/same value as the successor", "cell/chain/previous free/append/other value",
  "cell/chain/previous taken/append/same value as the successor", "cell/chain/previous taken/append/other value",
  "stop/chain/append/record/half", "stop/chain/append/record/after", "repeat/chain/append", "other/chain/append",
  "error/chain/unknown previous", "error/chain/already has a successor",
];
// The interface of the made card stands in fenced code, so that no paragraph is a point without a number.
export const FACE = `${FENCE}js\nappend({ previous, value })\n${FENCE}`;
export const NO_FORM = "no fixed form: states, stops and repeats have no places";

const block = (form) => `${FENCE}json form\n${typeof form === "string" ? form : JSON.stringify(form, null, 2)}\n${FENCE}`;
// form: a record, the text of the block, or null for none. face: the section "Interface", or "" for none.
export const card = ({ lines = LINES, form = FORM, face = `## Interface\n\n${FACE}`, more = "" } = {}) =>
  `# A made card\n\n${lines}\n\n## Fixed form\n\n${form === null ? "" : block(form)}\n\n${face}\n\n## Examples\n\n${more}`;
// The example with one thing changed: change(chain, form).
export const formWith = (change) => { const form = structuredClone(FORM); change(form.objects.chain, form); return form; };
export const textWith = (from, to) => { const text = JSON.stringify(FORM); if (text.split(from).length !== 2) throw new Error(`not once in the form: ${from}`); return text.replace(from, () => to); };
// One object "door" with nothing but what is given.
export const door = (given, name = "door") => ({ objects: { [name]: { fields: {}, states: [], conditions: [], actions: {}, errors: [], ...given } } });

// An error of the program becomes an answer.
export const attempt = (run) => { try { return run(); } catch (error) { return { error: String(error?.message ?? error) }; } };
export const read = (program, given) => attempt(() => program.readCard(typeof given === "string" ? given : card(given)));
export const list = (program, given) => attempt(() => program.placesOf(program.readCard(typeof given === "string" ? given : card(given))));
export const ids = (program, given, kind) => {
  const found = list(program, given);
  return Array.isArray(found) ? found.map((place) => String(place?.id)).filter((id) => !kind || id.startsWith(`${kind}/`)) : found;
};
// The list of today's make.mjs.
export const VAGUE = ["suitable", "appropriate", "if needed", "as needed", "if necessary", "some", "several", "usually", "normally", "reasonable", "relevant", "incomplete", "damaged", "invalid", "correct", "properly", "quickly", "soon", "recent", "too many", "too long", "etc", "and so on", "similar"];
export const only = (found, right) => (Array.isArray(found) ? found.filter(right) : found);
export const sorted = (found) => (Array.isArray(found) ? [...found].sort() : found);
export const gaps = (program, given) => { const found = read(program, given); return found?.error ? found : found?.gaps; };
// The gaps for points without a number in a card with these lines, without their beginning; all other gaps make the answer wrong.
export const points = (program, lines) => { const found = gaps(program, { lines: `M1. First.\n\n${lines}` }); return Array.isArray(found) ? found.map((gap) => (gap.startsWith("point without a number: ") ? gap.slice(24) : `other gap: ${gap}`)) : found; };
export const lineTexts = (found) => (Array.isArray(found?.lines) ? found.lines.map((line) => [line?.id, line?.text]) : found);
export const lineIds = (found) => (Array.isArray(found?.lines) ? found.lines.map((line) => line?.id) : found);
export const face = (found) => (typeof found?.interface === "string" ? found.interface : found);
// Table [what, form or text of the form, beginning of the error]; gives the rows that answer otherwise.
export const errors = (program, table) => table.map(([what, form, begins]) => {
  const found = list(program, { form });
  return typeof found?.error === "string" && found.error.startsWith(begins) ? undefined : [what, begins, found?.error ?? "no error"];
}).filter(Boolean);
// Table [what, given, expected]; gives the rows that answer otherwise.
export const others = (table, look) => table.map(([what, given, expected]) => [what, look(given), expected]).filter(([, found, expected]) => JSON.stringify(found) !== JSON.stringify(expected));

export const sha = (data) => createHash("sha256").update(data).digest("hex");
export const RESULT = ["card.json", "places.json", "kit.mjs", "watch.help.mjs"];
export const ORDER = { orderedBy: "the planner", answerTo: "the planner", reader: "second reader" };
// A folder with card and order, removed afterwards. order: changes to the order, or its whole text, or null for none.
export function inFolder(run, { text = card(), order = {} } = {}) {
  const folder = mkdtempSync(join(tmpdir(), "start-"));
  try {
    if (text !== null) writeFileSync(join(folder, "card.md"), text);
    if (order !== null) writeFileSync(join(folder, "order.json"), typeof order === "string" ? order : JSON.stringify({ sha256: sha(text ?? ""), ...ORDER, ...order }));
    return run(folder);
  } finally { rmSync(folder, { recursive: true, force: true }); }
}
export const there = (folder) => RESULT.filter((name) => existsSync(join(folder, name)));
export const names = (folder) => readdirSync(folder).sort();
export const sumOf = (folder, name) => attempt(() => sha(readFileSync(join(folder, name))));
export const textOf = (folder, name) => String(attempt(() => readFileSync(join(folder, name), "utf8")));
export const bytes = (folder) => RESULT.map((name) => [name, sumOf(folder, name)]);
export const json = (folder, name) => attempt(() => JSON.parse(readFileSync(join(folder, name), "utf8")));
export const put = (folder, name, text) => writeFileSync(join(folder, name), text);
export const putFolder = (folder, name) => mkdirSync(join(folder, name));
export const remove = (folder, name) => rmSync(join(folder, name), { force: true });
const LONG_AGO = new Date("2020-01-01T00:00:00.000Z");
export const makeOld = (folder) => { for (const name of names(folder)) utimesSync(join(folder, name), LONG_AGO, LONG_AGO); };
export const touched = (folder) => names(folder).filter((name) => statSync(join(folder, name)).mtimeMs !== LONG_AGO.getTime());
// The error of `start`, cut to the beginning that is expected, and which files of the result are there afterwards.
export const refusal = (program, folder, begins) => {
  const found = attempt(() => program.start(folder));
  return { says: typeof found?.error === "string" && found.error.startsWith(begins) ? begins : found?.error ?? "no error", there: there(folder) };
};
// Table [what, card and order, beginning of the error]; gives the rows that say something else or leave a file of the result.
export const refused = (program, table) => table.map(([what, given, begins]) => [what, begins, inFolder((folder) => refusal(program, folder, begins), given)])
  .filter(([, begins, found]) => found.says !== begins || found.there.length);
