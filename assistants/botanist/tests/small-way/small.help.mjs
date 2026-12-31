// What the tests of the small way need: a stand-in that knows the look and the lists, the briefs, and THE AGREED: every form
// that may still change stands once, here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Chain, HALL, holds, sentences } from "./chain.help.mjs";
import { GOOD, NODES, ROOM, SAVE, box, extra, say, sum } from "./shapes.help.mjs";
import { ID, USAGE, fails } from "./world.help.mjs";
import { inFirstOrder } from "../first-order.help.mjs";
import { main, program, v1 } from "./units.help.mjs";

const file = (name) => readFileSync(join(import.meta.dirname, name), "utf8");
export const LOOK = file("look.txt");
export const LIST = file("list-frame.txt");
if (!sum(LOOK).startsWith("34f231db31ac") || !sum(LIST).startsWith("9e3fdf8be65e")) throw new Error("the two texts of this set are not those of the card");
const SIX = 'You are one judgment step inside a program. You get pairs: a list of separate questions, each with its number. Judge each pair by itself, as if it were the only one: rules and facts of another pair count for nothing here. Answer with one JSON object and nothing else: {"answers": [{"pair", "answer"}]}, exactly one entry for each pair, in the order given. Each answer is an object in exactly the form described here for a single question. ';

// ---------- THE AGREED: another answer is one edit here ----------
export const EXIT = 6; // 3
export const USUAL = 6; // 12: marked pairs in one call if the packet names no number
export const STATE = "looked-through";
export const LINE = "arrived"; // 2: what "view" says of such a duty
export const counted = (duties, limits, ready, through, waiting = 0, blocked = 0) => ({ duties, limits, ready, waiting, blocked, lookedThrough: through }); // 1
export const dutiesLine = ({ duties, limits, ready, waiting, blocked, lookedThrough }) => `Duties ${duties}: ${ready} ready, ${lookedThrough ? `${lookedThrough} looked through, ` : ""}${waiting} waiting, ${blocked} blocked. Limits ${limits}.`; // 1
export const looked = (all, closely, notClosely) => ({ all, closely, notClosely }); // 5
export const lookedLine = ({ all, closely, notClosely }) => `Looked through: ${all} pairs, ${closely} closely, ${notClosely} by nobody`;
export const isTakenOver = (answer) => answer !== "clear"; // 4: which pairs of an earlier order are not looked at again
export const nextOf = ({ all, notClosely }, unread) => `Build from rules and limits. ${notClosely ? `${notClosely} of ${all} pairs were examined closely by nobody.` : `All ${all} pairs were examined closely, ${unread} of them read by nobody.`}`;
export const tooManyNote = (pairs) => ({ type: "way", for: [], text: `${pairs} pairs are more than the small way was tried with (45), so each pair is examined and read.` });
export const clearPair = (a, b, questionDigest, why) => ({ a, b, answer: "clear", questionDigest, tries: [], reading: null, why });

// The prices of the forecast (F1); `evidence` and `share`, the part of the pairs that is marked, are estimates of the card.
export const PRICE = { acts: 800, evidence: 1700, look: 120, share: 1 / 4, closely: 1000 };
export const pricePair = PRICE.look + PRICE.share * PRICE.closely;
export const forecastOf = (duties, atMost) => duties * (PRICE.acts + PRICE.evidence) + atMost * pricePair;
export const steps = (duties, atMost) => 2 + Math.ceil(duties / 7) + Math.ceil(duties / 3) + Math.ceil(atMost / 24); // F2

// ---------- the briefs ----------
export const no = (thing) => `Delete no ${thing}`;
const THINGS = ["note", "letter", "list", "plan", "key"];
// The hall is a place that a source names, another one than for the notes: so two pairs call different texts "S1".
extra.push((point, step) => (point.asks === "the exact place or thing it takes hold of" && step.target[0] === "the hall" ? say.source(ROOM, "s2") : undefined));
// Three duties and two limits: nine pairs.
export const NINE = sentences(SAVE, HALL, box(4), no("note"), no("letter"));
export const NINE_PAIRS = ["D1/D2", "D1/D3", "D1/L1", "D1/L2", "D2/D3", "D2/L1", "D2/L2", "D3/L1", "D3/L2"];
const LIVES_IN = "Meeting notes live in docs/notes";
export const FACTS = ["Dana lives in the house.", "The Archivist works for the Gardener.", LIVES_IN, ROOM];
// Duties that only read: no two of them are compared, so there are boxes × limits pairs.
export const boxes = (number, limits = 1) => sentences(...Array.from({ length: number }, (_, index) => box(index + 1)), ...THINGS.slice(0, limits).map(no));
export const FORTY_SIX = sentences(SAVE, HALL, ...[1, 2, 3, 4, 5].map((number) => box(number)), ...THINGS.map(no));
// 1 + 2 × 6 pairs of duties and 8 × 6 of duties with limits.
export const SIXTY_ONE = sentences(SAVE, HALL, ...[1, 2, 3, 4, 5, 6].map((number) => box(number)), ...[...THINGS, "card"].map(no));
// L1 stands in L2, so the pair of L1 is held back until somebody says whether both hold (card-forecast.md).
export const NESTED = sentences(SAVE, no("note"), no("note or letter"));
export const stay = { stay: [{ limits: ["L1", "L2"], source: "answers.json, Q1, owner: Dana" }] };

// What can be wrong with a list, for the lists and for the look.
export const crooked = {
  "one is missing": (rows) => rows.toSpliced(1, 1), "the last is missing": (rows) => rows.slice(0, -1), "one stands twice": (rows) => [rows[0], rows[0], ...rows.slice(2)], "one too many": (rows) => [...rows, { ...rows[0], pair: rows.length + 1 }],
  "another order": (rows) => [rows[1], rows[0], ...rows.slice(2)], "an unknown number": (rows) => rows.map((row, index) => (index ? row : { ...row, pair: 9 })), "no JSON": () => "I cannot say.", "an empty list": () => [],
};
// The sizes of the calls for so many questions; 0 is one asked alone.
export const cut = (number, most) => Array.from({ length: Math.ceil(number / most) }, (_, index) => Math.min(most, number - index * most)).map((size) => (size === 1 ? 0 : size));

// ---------- the stand-in ----------
const KEYS = { intent: () => "", acts: (q) => q.duty.words, evidence: (q) => q.step.effect[0], conflict: (q) => q.rules.map(({ ref }) => ref).join("/") };
const FRAMES = { acts: LIST, evidence: LIST, conflict: SIX };
export class Small extends Chain {
  marked = []; // the pairs the look marks, "D1/L1", or "all"
  looks = []; // what the look says instead: functions of the right rows, the first for the first look
  lists = {}; // "acts": functions of the right entries, for the first, second … list of this step
  // Each call: { node: "look" | step, size: 0 for a question asked alone, keys, given }
  get call() {
    return async (asked) => {
      const given = inFirstOrder(asked);
      const { ask, ...rest } = JSON.parse(given.prompt);
      const isLook = ask === undefined;
      const node = isLook ? "look" : Object.keys(NODES).find((name) => NODES[name].text === ask);
      const list = !isLook && Array.isArray(rest.pairs) ? rest.pairs : null;
      const right = isLook ? LOOK : list ? FRAMES[node] + NODES[node]?.form : `You are one judgment step inside a program. ${NODES[node]?.form}`;
      if (!node || given.system !== right) throw new Error("the stand-in does not know this question");
      const keys = isLook ? rest.pairs.map(({ a, b }) => `${a}/${b}`) : (list ?? [rest]).map(KEYS[node]);
      this.calls.push({ node, size: list || isLook ? keys.length : 0, keys, given: structuredClone(given), faults: rest.faults });
      const instead = this.at[this.calls.length];
      if (instead) return instead(rest, this);
      const say = (key, question) => (this.say[`${node} ${key}`] ?? [GOOD[node], GOOD[node]])[question.faults ? 1 : 0](question);
      if (isLook) return this.give2("rows", this.looks.shift(), rest.pairs.map(({ pair, a, b }) => ({ pair, ...(this.marked === "all" || this.marked.includes(`${a}/${b}`) ? { result: "look", why: `Look at ${a} and ${b}.` } : { result: "clear", why: `${a} and ${b} never meet.` }) })));
      if (list) return this.give2("answers", this.lists[node]?.shift(), list.map(({ pair, ...question }, index) => ({ pair, answer: say(keys[index], question) })));
      return { text: JSON.stringify(say(keys[0], rest)), usage: USAGE };
    };
  }
  give2(name, change, rows) {
    const said = change ? change(rows) : rows;
    return { text: typeof said === "string" ? said : JSON.stringify({ [name]: said }), usage: USAGE };
  }
  of(node) { return this.calls.filter((one) => one.node === node); }
  // The sizes of the calls of a step; 0 is a question asked alone.
  sizes(node) { return this.of(node).map(({ size }) => size); }
  keysOf(node) { return this.of(node).flatMap(({ keys }) => keys); }
  record(id = ID) { return this.value("record", "conflict", id); }
  small(order = {}, by = program) { return this.begin(by, orderOf("small", order)); }
  // The command, with the stand-in in place of the model.
  async command(...argv) {
    const [out, err] = [[], []];
    const code = await main({ argv, root: this.root, now: "2026-12-28T09:30:00.125Z", out: (text) => out.push(text), err: (text) => err.push(text), chain: (given) => program.chain({ ...given, call: this.call }) });
    return { code, out, err };
  }
}
export const orderOf = (way, { fields, ...order } = {}) => ({ brief: NINE, ...order, fields: { ...(way !== undefined && { way }), ...fields } });
export const inSmall = (run) => async () => { const w = new Small(); try { return await run(w); } finally { w.end(); } };
export const whole = async (w, order, by = program) => { const answer = await w.begin(by, order); return answer?.state === "to-read" ? w.read(by, holds(answer.toRead), order.id) : answer; };
export const answers = (record) => Object.fromEntries(record?.pairs?.map(({ a, b, answer }) => [`${a}/${b}`, answer]) ?? []);
export const all = (pairs, value, more = {}) => ({ ...Object.fromEntries(pairs.map((pair) => [pair, value])), ...more });
export const next = (id, order = {}) => ({ id, previous: ID, base: ID, ...order });
export const brief = (answer) => (typeof answer === "string" ? answer : answer?.state);
export { fails, holds, main, program, v1 };
