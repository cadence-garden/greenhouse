// What the tests of "up to six pairs in a call" need beside the world of `run`: a stand-in that knows the joined question, and the forms of the card.
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Chain } from "./chain.help.mjs";
import { DIGESTS, GOOD, NODES, PAIRS, digestOf } from "./shapes.help.mjs";
import { ID, USAGE, World, brief, readAll } from "./world.help.mjs";
import { inFirstOrder } from "../first-order.help.mjs";
import { v1 } from "./version-1.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to run/index.mjs of the program");
export const SUBJECT = resolve(process.env.SUBJECT);
export const program = await import(pathToFileURL(SUBJECT));
// The entry of the whole chain stands beside `run`.
export const entry = await import(pathToFileURL(join(dirname(SUBJECT), "..", "chain", "index.mjs")));
export const v1Entry = v1;

// The frame, word for word from card-six-pairs.md, with the blank before the form. Its sum with the proved text and form is the one of the card.
export const FRAME = 'You are one judgment step inside a program. You get pairs: a list of separate questions, each with its number. Judge each pair by itself, as if it were the only one: rules and facts of another pair count for nothing here. Answer with one JSON object and nothing else: {"answers": [{"pair", "answer"}]}, exactly one entry for each pair, in the order given. Each answer is an object in exactly the form described here for a single question. ';
export const JOINED = "95354de83e4cdd79cb9f45e915fa7a6cd454300db58d25203ae72846e074aad0";
if (digestOf({ frame: FRAME, ...NODES.conflict }) !== JOINED) throw new Error("the frame in this set is not the one of the card");
export const CONFLICT = DIGESTS.conflict;
export const nameOf = ({ rules }) => rules.map(({ ref }) => ref).join("/");
export const T = (...names) => `together ${names.join(" ")}`;
export const one = (...names) => names.map((name) => `conflict ${name}`);
export const keyOf = (name) => name.replace("/", "_");
export const together = (name) => `conflict-together-${keyOf(name)}-1`;
export const single = (name, number = 1) => `conflict-${keyOf(name)}-${number}`;

// The stand-in for the joined question. "say" works as before, for each pair, and "at" too.
// "list" changes the entries of a joined answer: { 1: change } for the first one. "used" is what each joined call says about its use.
const joinable = (Base) => class extends Base {
  list = {};
  joined = 0;
  used = USAGE;
  get call() {
    const alone = super.call;
    return async (asked) => {
      const given = inFirstOrder(asked);
      const { ask, pairs } = JSON.parse(given.prompt);
      if (pairs === undefined) return alone(given);
      if (ask !== NODES.conflict.text) throw new Error("the stand-in does not know this node");
      const names = pairs.map(nameOf);
      this.calls.push({ node: "together", key: T(...names), given: structuredClone(given), saved: this.names() });
      const instead = this.at[this.calls.length];
      if (instead) return instead(pairs, this);
      const entries = pairs.map(({ pair, ...question }, index) => ({ pair, answer: (this.say[`conflict ${names[index]}`]?.[0] ?? GOOD.conflict)(question) }));
      this.joined += 1;
      const said = this.list[this.joined]?.(entries) ?? entries;
      return { text: typeof said === "string" ? said : JSON.stringify(Array.isArray(said) ? { answers: said } : said), usage: this.used };
    };
  }
};
export class Per extends joinable(World) {}
export class PerChain extends joinable(Chain) {}

const made = new Map();
// A world in which `evidence` is finished, by the program under test. Where a test compares with version 1.0, its record made the evidence,
// and both get the same world, byte for byte.
export async function ready(order, id = ID, w = new Per(), previous = null, by = program) {
  await w.order({ id, ...order });
  const key = JSON.stringify([by === v1, ...w.files(".")]);
  if (!made.has(key)) {
    const before = w.calls.length;
    await w.start(by, { id, previous }); if (!w.names("evidence", id).includes("record")) throw new Error(`the test world is wrong: ${w.error}`);
    made.set(key, w.files(`.local/botanist/evidence/${id}`)); w.calls.length = before;
  }
  for (const [name, text] of made.get(key)) w.write(name, text);
  [w.unit, w.id] = ["conflict", id];
  return w;
}
export const readyBy1 = (order) => ready(order, ID, new Per(), null, v1);
export const orderWith = (perCall, order = {}) => ({ ...order, fields: { ...order.fields, ...(perCall !== undefined && { perCall }) } });
export const here = (run, perCall, order) => async () => { const w = await ready(orderWith(perCall, order)); try { return await run(w); } finally { w.end(); } };
export const inChain = (run) => async () => { const w = new PerChain(); try { return await run(w); } finally { w.end(); } };

const UNIT = { unit: "conflict" };
export const start = (w, options, by = program) => w.start(by, { ...UNIT, ...options });
export const go = (w, options, by = program) => w.go(by, { ...UNIT, ...options });
export const status = (w, options, by = program) => w.status(by, { ...UNIT, ...options });
export const read = (w, answer, options, by = program) => (brief(answer) === "to-read" ? w.read(by, readAll(answer.toRead), { ...UNIT, ...options }) : answer);
export const whole = async (w, options, by = program) => read(w, await start(w, options, by), options, by);
// Goes on after a stop. A stop before the first file needs "start" again.
export const goOn = async (w) => read(w, w.names("conflict").includes("order") ? await go(w) : await start(w));
export const results = (answer) => Object.fromEntries(answer?.record?.pairs?.map((pair) => [`${pair.a}/${pair.b}`, pair.answer]) ?? []);
export const each = (value, more, names = PAIRS) => ({ ...Object.fromEntries(names.map((name) => [name, value])), ...more });
// The note of the answer that counts, with its pair: a mark at a neighbour shows here, also if the result is the same.
export const notes = (answer) => Object.fromEntries(answer?.record?.pairs?.map((pair) => [`${pair.a}/${pair.b}`, pair.tries.at(-1)?.note]) ?? []);
// Two fields that every answer may have since the card of the small way: `looked`, null in the chain, and `counts.lookedThrough`, 0 in the chain. Any other value stays and is compared.
export const plain = (answer) => {
  if (!answer || typeof answer !== "object") return answer;
  const { looked, ...rest } = answer; const { lookedThrough, ...counts } = rest.counts ?? {};
  return { ...rest, ...(looked !== null && looked !== undefined && { looked }), ...(rest.counts && { counts: { ...counts, ...(lookedThrough && { lookedThrough }) } }) };
};
export const without = ({ digest: _digest, nodeDigests: _nodes, ...record } = {}) => record;
export const bodyOf = (w, name, id) => { const { unit: _unit, ...rest } = w.value(name, "conflict", id) ?? {}; return rest; };
// A missing fact passes the check at every pair with the same first rule, so only the note says whether it stands at the right one.
export const missing = ({ rules: [first, other] }) => ({ result: "fact", lines: [], cases: [], asks: [{ ref: first.ref, words: first.text }], note: `Missing for ${first.ref} and ${other.ref}.` });
export const lost = (name) => `Missing for ${name.split("/").join(" and ")}.`;
export { brief, v1 };
