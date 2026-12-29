// A small card, a small order and a folder of its own for each call. All names are inventions.
import { createHash } from "node:crypto";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const sha = (text) => createHash("sha256").update(text).digest("hex");

export const PROSE = [
  "# Card for a node",
  "M1. A clear wish is an errand. N1. Never make an errand out of news.",
  "D1. Between errand and anything else: open.",
];
export const LINES = [
  { id: "M1", text: "A clear wish is an errand." },
  { id: "N1", text: "Never make an errand out of news." },
  { id: "D1", text: "Between errand and anything else: open." },
];
export const FORM = () => ({
  fields: {
    kind: { kind: "choice", values: ["errand", "news"], empty: false },
    words: { kind: "quote", empty: false },
    note: { kind: "sentence", empty: true },
  },
  weights: [{ field: "kind", right: "errand", instead: "news", weight: "dangerous", why: "an errand disappears" }],
  refuses: ["words that do not stand in the passage"],
  open: {},
});
// The 24 places of the example, written by hand from the table of the card.
export const PLACES = [
  "line/M1/plain", "line/M1/near", "line/N1/plain", "line/N1/near",
  "doubt/D1/missing", "doubt/D1/contradictory",
  "answer/kind/errand/right", "answer/kind/errand/tempts", "answer/kind/news/right", "answer/kind/news/tempts",
  "weight/kind/errand/news",
  "wrong/kind/missing", "wrong/kind/too-much",
  "wrong/words/missing", "wrong/words/too-much", "wrong/words/other-place", "wrong/words/shortened",
  "wrong/note/missing", "wrong/note/too-much", "wrong/note/other-place", "wrong/note/shortened",
  "hand/note",
  "always/order-in-text", "always/other-form",
];

// x: { prose: [lines], form: record or not there, raw: text in place of the form, fence: first line of the block, more: [lines after the block] }
export function cardText({ prose, form, raw, fence = "```json form", more = [] }) {
  const inside = raw ?? (form === undefined ? undefined : JSON.stringify(form, null, 1));
  return [...prose, "", ...(inside === undefined ? [] : [fence, inside, "```", ""]), ...more, ""].join("\n");
}

// The beginning of an error text, as the card names it; what follows it is free.
const TEXTS = ["no order: ", "order not as agreed: no JSON", "order not as agreed: ", "no card: ", "card does not match the order", "card not confirmed", "already there with other content: ", "fenced code not closed: line ",
  ...["no JSON", "more than one", "unknown word", "wrong type", "name not allowed", "unknown field", "unknown value", "unknown line", "wrong bounds", "no list ", "a list in a list ", "stands twice", "not as agreed, line ", "a name stands twice"].map((text) => `fixed form: ${text}`)];
export function told(run) {
  try { return run(); } catch (error) {
    const message = String(error?.message);
    const known = TEXTS.find((text) => message.startsWith(text));
    // where: the first word behind the text of the card, a path or the number of a line; behind "no list" and "a list in a list" the name and the path.
    return { error: known ?? `another error: ${message}`, where: known && message.slice(known.length).trim().split(/[\s,;]/).slice(0, known.endsWith(" list ") ? 2 : 1).join(" ") };
  }
}

// One call of start in a new folder. x: { prose, form, ..., order, orderText, yes: [lines], there: { file: text }, times, noCard, noOrder }
// In the order "CARD", "YES" and "OUT" stand for the real places and "SUM" for the sum of the card; "SUM" in yes as well.
export function world(x, use) {
  const dir = fs.mkdtempSync(join(tmpdir(), "places-"));
  try {
    const text = x.text ?? cardText(x);
    const places = { CARD: join(dir, "node card.md"), YES: join(dir, "chat.md"), OUT: join(dir, "out") };
    const real = (value) => value.replace(/^(CARD|YES|OUT)/, (name) => places[name]).replaceAll("SUM", sha(text));
    const filled = (value) => (typeof value === "string" ? real(value) : Array.isArray(value) ? value.map(filled)
      : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([name, inner]) => [name, filled(inner)])) : value);
    if (!x.noCard) fs.writeFileSync(places.CARD, text);
    fs.writeFileSync(places.YES, x.yes.map(real).join(x.lineEnd ?? "\n"));
    if (!x.noOrder) fs.writeFileSync(join(dir, "order.json"), x.orderText ?? JSON.stringify(filled(x.order)));
    if (!x.noOut) fs.mkdirSync(places.OUT);
    for (const [name, content] of Object.entries(x.there ?? {})) fs.writeFileSync(join(places.OUT, name), content);
    return use({ order: join(dir, "order.json"), card: places.CARD, sum: sha(text), files: () => read(places.OUT) });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
const read = (folder) => (!fs.existsSync(folder) ? {} : Object.fromEntries(fs.readdirSync(folder).sort().map((name) => [name, fs.readFileSync(join(folder, name), "utf8")])));
const parsed = (text) => { try { return JSON.parse(text); } catch { return undefined; } };

export function begin(program, x) {
  return world(x, ({ order, card: cardFile, sum, files }) => {
    const answers = Array.from({ length: x.times ?? 1 }, () => { const answer = told(() => program.start(order)); return { answer, files: files() }; });
    const last = answers.at(-1);
    const card = parsed(last.files["card.json"]);
    const places = parsed(last.files["places.json"]);
    return {
      error: null, ...last.answer, files: Object.keys(last.files), left: last.files,
      card, cardOfOrder: card?.sha256 === sum, ids: places?.places?.map((place) => place.id), placesOfOrder: places?.card === sum,
      again: answers.every((one) => JSON.stringify(one) === JSON.stringify(answers[0])),
      cardKept: x.noCard === true || sha(fs.readFileSync(cardFile, "utf8")) === sum,
    };
  });
}

// Only the question whether the card is confirmed; files: what lies in the folder out afterwards.
export const asked = (program, x) => world(x, ({ order, files }) => ({ confirmed: told(() => program.isConfirmed(order)), files: Object.keys(files()) }));

// Flushing is noted. Where Node runs with --permission, as in the prover, it refuses every flush; there it is only noted.
const steps = [];
const flushed = () => steps.push("flush");
for (const name of ["fsyncSync", "fdatasyncSync"]) {
  const real = fs[name];
  fs[name] = (...given) => { flushed(); return process.permission ? undefined : real(...given); };
}
const realWrite = fs.writeFileSync;
fs.writeFileSync = (path, text, options) => {
  if (!options?.flush) return realWrite(path, text, options);
  flushed();
  return realWrite(path, text, process.permission ? { ...options, flush: false } : options);
};
for (const name of ["linkSync", "renameSync"]) {
  const real = fs[name];
  fs[name] = (...given) => { steps.push("name"); return real(...given); };
}
syncBuiltinESMExports();
// How often something was flushed, and whether a file got its name before as many were flushed.
export function flushes(run) {
  steps.length = 0;
  const answer = told(run);
  let ready = 0;
  const early = steps.some((step) => { ready += step === "flush" ? 1 : -1; return ready < 0; });
  return { places: answer?.places, twice: steps.filter((step) => step === "flush").length >= 2, early };
}

// The moments at which something is written. "stop": from this moment on nothing is written any more, as if the process had ended.
// "fail": this one step fails, the program lives on. "middle": half of the text is already there.
const CHANGES = ["writeFileSync", "appendFileSync", "writeSync", "openSync", "renameSync", "linkSync", "copyFileSync", "cpSync", "mkdirSync", "mkdtempSync", "rmSync", "unlinkSync", "rmdirSync", "fsyncSync", "truncateSync", "ftruncateSync"];
const HALVED = ["writeFileSync", "appendFileSync", "writeSync"];
export function disturbed(run, { at = 0, when = "before", kind = "stop" } = {}) {
  const right = Object.fromEntries(CHANGES.map((name) => [name, fs[name]]));
  let count = 0;
  let dead = false;
  const halt = () => { if (kind === "stop") dead = true; throw Object.assign(new Error("no space left"), { code: "ENOSPC" }); };
  for (const name of CHANGES) {
    fs[name] = (...given) => {
      if (name === "openSync" && (given[1] ?? "r") === "r") return right[name](...given);
      if (dead) return halt();
      count += 1;
      if (count !== at) return right[name](...given);
      if (when === "middle" && HALVED.includes(name)) { const text = String(given[1]); right[name](given[0], text.slice(0, Math.floor(text.length / 2)), ...given.slice(2)); }
      if (when === "after") right[name](...given);
      return halt();
    };
  }
  syncBuiltinESMExports();
  let answer;
  try { answer = { value: run() }; } catch (error) { answer = { error: String(error?.message) }; } finally { Object.assign(fs, right); syncBuiltinESMExports(); }
  return { ...answer, count };
}
