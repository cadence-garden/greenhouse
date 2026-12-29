// A small order, a small closed folder and ten invented cases, in a temp folder of its own for each test.
// Its long name counts (realpathSync.native): the folder for temporary files can have a short one, such as C:\Users\RUNNER~1.
// watch.help.mjs is loaded before the program, so that a test can stop it at any write.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inspect } from "node:util";
import { under } from "./watch.help.mjs";

if (!process.env.SUBJECT) { console.error("SUBJECT is missing: name the program under test, for example SUBJECT=../../units/hold-out.mjs"); process.exit(2); }
export const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
export const sha = (text) => createHash("sha256").update(text).digest("hex");
export const WORD = "0123456789abcdef0123456789abcdef";
export const NOW = "2026-12-27T08:00:00.000Z";

export const one = (id, pair, places, words) => ({
  id, places, card_line: "M1", kind: "door", origin: "made", reason: `Reason of ${words}.`, risk: "ordinary", pair,
  order: { situation: `The keeper meets ${words} at the "green" gate.\nNobody else saw ${words} that evening.`, when: "today" }, right_choices: ["deny"], never_choices: ["allow"],
});
// Three pairs and four cases alone. With WORD the program goes through them in this order: A, e01, d01, C, f01, B, 0a01.
export const TEN = () => [
  one("c-000a01", "A", ["line/M1/plain"], "a tall baker"), one("c-000a02", "A", ["line/M1/near"], "a short baker"),
  one("c-000b01", "B", ["line/M2/plain"], "a tired miller"), one("c-000b02", "B", ["line/M2/near"], "a cheerful miller"),
  one("c-000c01", "C", ["line/N1/plain"], "an old sailor"), one("c-000c02", "C", ["line/N1/near"], "a young sailor"),
  one("c-000d01", null, ["line/M2/plain"], "two carpenters"), one("c-000e01", null, ["line/N1/plain"], "three weavers"),
  one("c-000f01", null, ["line/M1/plain"], "four fishermen"), one("c-0a0a01", null, ["line/M2/plain", "weight/x/y/z"], "five gardeners"),
];
export const HELD = ["c-000a01", "c-000a02", "c-000d01", "c-000e01"];
export const OPEN = ["c-000b01", "c-000b02", "c-000c01", "c-000c02", "c-000f01", "c-0a0a01"];
export const change = (id, more) => TEN().map((c) => (c.id === id ? { ...c, ...more } : c));
export const added = (count, places = ["line/M1/plain"]) => Array.from({ length: count }, (_, i) => one(`c-00aa0${i}`, null, places, `visitor number ${i}${i}`));
export const last = (cases, held, more = {}) => ({ number: "001", cases, held, used: [], wanted: held.length, owed: 0, uncovered: [], at: NOW, ...more });

const roots = [];
export const clean = () => roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true }));
export class World {
  constructor({ cases = TEN(), card = "# Card\nM1. A door stays shut.\n", closedAt = "secret-place-51c", out = "line/out", what = "a plain case" } = {}) {
    this.root = realpathSync.native(mkdtempSync(join(tmpdir(), "hold-out-")));
    roots.push(this.root);
    this.out = join(this.root, out);
    this.folder = join(this.root, closedAt);
    for (const folder of [this.out, this.folder, join(this.root, "keeper")]) mkdirSync(folder, { recursive: true });
    this.orderFile = join(this.root, "line-order.json");
    this.closed = join(this.root, "keeper/closed.json");
    this.cardText = card;
    writeFileSync(join(this.root, "card.md"), card);
    writeFileSync(join(this.out, "card.json"), JSON.stringify({ sha256: sha(card), lines: [] }));
    writeFileSync(join(this.out, "places.json"), JSON.stringify({ card: sha(card), places: [{ id: "line/M1/plain", kind: "line", what }] }));
    this.order({});
    this.close({});
    this.cases(cases);
  }
  order(more) { writeFileSync(this.orderFile, JSON.stringify({ card: { path: join(this.root, "card.md"), sha256: sha(this.cardText), confirmed: { by: "keeper", source: "x:1" } }, out: this.out, node: "node.mjs", records: [], limitTokens: 1000, models: { node: "a", writer: "a", reader: "b" }, ...more })); }
  close(more) { writeFileSync(this.closed, JSON.stringify({ order: sha(readFileSync(this.orderFile, "utf8")), folder: this.folder, word: WORD, ...more })); }
  cases(list) { writeFileSync(join(this.folder, "cases.json"), typeof list === "string" ? list : JSON.stringify(list, null, 1)); }
  now = () => NOW;
  draw() { return program.draw({ closed: this.closed, now: this.now }); }
  useUp(caseId) { return program.useUp({ closed: this.closed, caseId, why: "the node text changed after it", by: "keeper", now: this.now }); }
  handOut() { return program.handOut({ closed: this.closed, orderFile: this.orderFile }); }
  drawNames() { const folder = join(this.folder, "draws"); return existsSync(folder) ? readdirSync(folder).filter((name) => /^\d+\.json$/.test(name)).sort() : []; }
  drawFile(number) { return join(this.folder, "draws", `${number}.json`); }
  drawn(number) { return JSON.parse(readFileSync(this.drawFile(number), "utf8")); }
  copies() { const folder = join(this.out, "handed-out"); return existsSync(folder) ? readdirSync(folder).filter((name) => /^\d+$/.test(name)).sort() : []; }
  copy(number) { return tree(join(this.out, "handed-out", number)); }
  // Which of these words stand in any file or file name of `out`; the line can read all of it.
  shownInOut(words) { const text = Object.entries(tree(this.out)).flat().join("\n"); return words.filter((word) => text.includes(word)); }
}
function tree(folder, before = "") {
  return Object.assign({}, ...readdirSync(folder).sort().map((name) => (statSync(join(folder, name)).isDirectory() ? { [`${before}${name}/`]: "", ...tree(join(folder, name), `${before}${name}/`) } : { [before + name]: readFileSync(join(folder, name), "utf8") })));
}
// The text of the error, or null. `all` is everything that a console would show of it.
export const refusal = (run) => { try { run(); return { text: null, all: "" }; } catch (error) { return { text: String(error?.message ?? error), all: `${inspect(error)} ${JSON.stringify(error)}` }; } };
// The call is broken off in the middle of a write, or right after it. Says how many writes there were.
export function broken(stop, run) {
  const plan = { stop };
  try { under(plan, run); } catch (error) { if (!/process (stops here|has stopped)/.test(String(error?.message))) throw error; }
  return plan.writes ?? 0;
}

// Sets made by a fixed row of numbers, for the rules that hold for every set.
export function sets(count) {
  let seed = 7;
  const next = (below) => { seed = (seed * 48271) % 2147483647; return seed % below; };
  return Array.from({ length: count }, (_, n) => {
    const cases = [];
    while (cases.length < 3 + (n % 25)) {
      const pair = next(3) ? null : `p${cases.length}`;
      for (let half = pair ? 2 : 1; half; half -= 1) cases.push({ ...one(`c-${sha(`${n} ${cases.length}`).slice(0, 6)}`, pair, [`${next(4) ? "line" : "doubt"}/M${next(6)}/plain`], "somebody") });
    }
    return { cases, word: sha(`word ${n}`).slice(0, 32) };
  });
}
const lines = (cases) => new Set(cases.flatMap((c) => c.places.map((place) => place.split("/")[1])));
// What is wrong with a first draw, in the words of the card.
export function faultsOfDraw(cases, { held, wanted, uncovered }) {
  const open = cases.filter(({ id }) => !held.includes(id)), out = cases.filter(({ id }) => held.includes(id));
  return [
    held.length > wanted && "more than wanted",
    out.some((c) => c.pair && open.some((other) => other.pair === c.pair)) && "a pair is torn apart",
    (lines(open).size !== lines(cases).size || uncovered.length) && "a line without an open case",
    cases.length > 8 && !held.length && "nothing drawn",
  ].filter(Boolean);
}
