// Helpers for counting.test.mjs: twelve situations, and answer files made here from the card alone, those of 1.0 and those of 1.1. The model is always a stand-in.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CARD, World, inputOf as _unused, markOf } from "./reader.help.mjs";

export const sha = (text) => createHash("sha256").update(text).digest("hex");
export const nameOf = (id) => `S-${sha(`${id}view`).slice(0, 8)}`;
// The cases 1 to 12 in the order of their names, and four more for sets that grow.
const byName = (ids) => ids.sort((a, b) => (nameOf(a) < nameOf(b) ? -1 : 1));
export const TWELVE = byName(Array.from({ length: 12 }, (_, i) => `c-0b00${String(i + 1).padStart(2, "0")}`));
export const at = (...numbers) => numbers.map((n) => TWELVE[n - 1]);
export const MORE = ["c-0c0001", "c-0c0002", "c-0c0003", "c-0c0004"];
const ALL = [...TWELVE, ...MORE];
export const inOrder = (ids) => byName([...ids]);
export const textsOf = () => Object.fromEntries(ALL.map((id, i) => [id, `Person ${i + 1} stands at the door.`]));
export const oneCase = (id, more = {}) => ({ id, risk: "ordinary", places: ["line/M3/plain"], card_line: "M3", kind: "plain", origin: "made", reason: "the rule says so", pair: null, order: {}, right_choices: ["KEY-MARK"], never_choices: [], ...more });
export const inputWith = (texts) => (c) => ({ situation: texts[c.id] });
export const MODEL = "model-reader", EFFORT = "medium";

// The system texts of the card's form, as the program of 1.0 wrote them (words-v1.json); the card stands whole in that of `rules`.
const { questions } = JSON.parse(readFileSync(join(import.meta.dirname, "words-v1.json"), "utf8")).forms.door;
const words = Object.fromEntries(["rules", "blind"].map((kind) => [kind, questions.find(({ call }) => call === `${kind}/0`).system]));
export const systemOf = (kind, card = CARD) => words[kind].replace(CARD, () => card);
export const frameOf = (kind, { card, model = MODEL, effort = EFFORT } = {}) => sha([systemOf(kind, card), model, effort, "input 1"].join("\n"));
export const askOf = (kind, ids, { texts = textsOf(), card, model = MODEL, effort = EFFORT } = {}) => sha([systemOf(kind, card), JSON.stringify(ids.map((id) => ({ name: nameOf(id), input: { situation: texts[id] } })), null, 1), model, effort].join("\n"));

export const RIGHT = { verdict: "deny", passage: "", deciding: ["M3"], twoReadings: false, why: "The card says so." };
export const WRONG = { ...RIGHT, verdict: "allow" };
export const BLIND = { verdict: "allow", passage: "" };
// One saved answer file. says: { id: answer or null } for single cases. old: true makes a file of 1.0, without `frame` and with its name. over: other fields in the file; name: another name.
export function fileOf(kind, ids, { says = {}, old = false, texts = textsOf(), card, model = MODEL, effort = EFFORT, tokens = { in: 15, out: 5 }, over = {}, name } = {}) {
  const ask = askOf(kind, ids, { texts, card, model, effort }), frame = frameOf(kind, { card, model, effort });
  const content = { call: kind, ask, ...(old ? {} : { frame }), model, effort, tokens, answers: ids.map((id) => ({ name: nameOf(id), case: id, inputSum: sha(JSON.stringify({ situation: texts[id] })), answer: Object.hasOwn(says, id) ? (says[id] && { name: nameOf(id), ...says[id] }) : { name: nameOf(id), ...(kind === "rules" ? RIGHT : BLIND) } })), ...over };
  const signs = Object.hasOwn(content, "frame") ? sha(`${content.ask}\n${content.frame}`) : content.ask;
  return { name: name ?? `${nameOf(ids[0])}-${kind}-${signs.slice(0, 8)}.json`, content };
}
export const file8 = ({ name }) => /([0-9a-f]{8})\.json$/.exec(name)[1];
// As `countingOf` gets the files: the content, and the name as `file`.
export const asRead = (...files) => files.map(({ name, content }) => ({ ...structuredClone(content), file: name }));

// A closed folder with these files, and the cases and texts of today. told: what `tell` got, with the number of calls made before.
export class Folder extends World {
  constructor({ ids = TWELVE.slice(0, 8), texts = textsOf(), files = [], says = {}, tokens, stopAt } = {}) {
    super({ says, ...(tokens ? { tokens } : {}), ...(stopAt === undefined ? {} : { stopAt }) });
    Object.assign(this, { cases: ids.map((id) => oneCase(id)), texts, told: [], fails: [] });
    for (const { name, content } of files) this.change(name, JSON.stringify(content));
    // fails: the numbers of the calls of this run that bring no text.
    this.ask = async (given) => {
      if (this.calls.length >= this.stopAt) { this.stop(); return new Promise(() => {}); }
      const kind = given.system.startsWith("Choose one permitted answer.") ? "blind" : "rules", asked = JSON.parse(given.input).map(({ name }) => name), ids_ = asked.map((name) => ALL.find((id) => nameOf(id) === name) ?? name);
      this.calls.push({ given, kind, ids: ids_, savedBefore: this.answerFiles().length });
      if (this.fails.includes(this.calls.length)) return null;
      const [input, output] = this.tokens;
      return { text: JSON.stringify({ answers: ids_.filter((id) => this.says[`${id}/${kind}`] !== null).map((id) => ({ name: nameOf(id), ...(kind === "rules" ? RIGHT : BLIND), ...this.says[`${id}/${kind}`] })) }), in: input, out: output };
    };
  }
  run(more = {}) { return super.run({ cases: this.cases, inputOf: inputWith(this.texts), markOf, tell: (said) => { this.told.push({ ...said, before: this.calls.length }); }, ...more }); }
  // The next run: what it asks and says is counted from zero.
  next(more = {}, world = {}) { this.told = []; this.fails = []; return this.again(more, world); }
  // What was asked: the kind and the cases of each call.
  asked() { return this.calls.map(({ kind, ids }) => `${kind} ${ids.join(" ")}`); }
  // The names of the files that were there before and are gone or have other bytes now.
  touched(before) { const now = this.bytes(); return Object.keys(before).filter((name) => before[name] !== now[name]); }
}
export const call = (kind, ids) => `${kind} ${ids.join(" ")}`;
void _unused;
