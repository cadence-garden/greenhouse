// What a joined call costs, seen from the entry `chain` beside the program. Written from card-per-call.md: "Cost", N6 and the interface.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { BAD, SAVE, SEND, box, clash } from "./shapes.help.mjs";
import { CASE, CHANGE, NO_NOTE, holds, sentences } from "./chain.help.mjs";
import { ID, REFUSED, USAGE, fails } from "./world.help.mjs";
import { T, brief, entry, inChain, one, v1Entry, plain } from "./per.help.mjs";

const SIX = ["D1/D2", "D1/D3", "D1/L1", "D2/D3", "D2/L1", "D3/L1"]; // three duties and a limit
const order = (perCall) => ({ brief: sentences(SAVE, SEND, box(4), NO_NOTE), fields: { ...(perCall !== undefined && { perCall }) } });
const paid = (calls, repeated) => ({ calls, repeated, carried: 0, input: calls * USAGE.input_tokens, output: calls * USAGE.output_tokens });
const joint = (w) => w.asked().filter((key) => /^(conflict|together)/.test(key)).sort();

// Before `conflict` stand eight calls: one for `intent`, three for `acts`, four for `evidence`.
test("N6-1 a joined call is one call, and its tokens are counted once", inChain(async (w) => {
  const answer = await w.begin(entry, order(6)); deepStrictEqual([brief(answer), joint(w), w.calls.length, answer?.cost], ["to-read", [T(...SIX)], 9, paid(9, 0)]);
}));
test("N6-2 one of six refused: one call and one second attempt more", inChain(async (w) => {
  w.say["conflict D1/L1"] = [BAD.conflict, clash]; const answer = await w.begin(entry, order(6)); deepStrictEqual([brief(answer), joint(w), answer?.cost], ["to-read", [...one("D1/L1"), T(...SIX)], paid(10, 1)]);
}));
test("N6-3 the list was refused: this call was paid for all the same, and the six alone are first attempts", inChain(async (w) => {
  w.list = { 1: (entries) => entries.slice(1) }; const answer = await w.begin(entry, order(6)); deepStrictEqual([brief(answer), joint(w), answer?.cost], ["to-read", [...one(...SIX), T(...SIX)], paid(15, 0)]);
}));
test("N6-4 the joined call does not say what it used: the tokens are not known, the calls are", inChain(async (w) => {
  w.used = null; const answer = await w.begin(entry, order(6)); deepStrictEqual([brief(answer), answer?.cost], ["to-read", { calls: 9, repeated: 0, carried: 0, input: null, output: null }]);
}));
test("N6-5 stopped at the second joined call: what was paid until then, and afterwards one call more", inChain(async (w) => {
  w.at = { 10: fails() }; const answer = await w.begin(entry, order(4)); w.at = {}; const next = await w.go(entry);
  deepStrictEqual([brief(answer), answer?.cost, brief(next), next?.cost, w.calls.length], ["waiting", paid(9, 0), "to-read", paid(10, 0), 11]);
}));
test("N6-6 a second order: as many are taken over as with version 1, only the new calls are paid; `status` says the same", async () => {
  const seen = [];
  for (const [program, fields] of [[entry, { perCall: 6 }], [v1Entry, {}]]) await inChain(async (w) => {
    w.say["conflict D6/L2"] = [clash]; const first = await w.begin(program, { fields, brief: CASE }); await w.read(program, holds(first?.toRead ?? [])); w.forget();
    const answer = await w.begin(program, { id: "job-2", previous: ID, base: ID, brief: CHANGE, fields }); const again = await w.status(program, "job-2");
    const { calls, input, carried, repeated } = answer?.cost ?? {};
    seen.push([brief(answer), carried, repeated, calls === w.calls.length, input === calls * USAGE.input_tokens, again?.cost?.calls === calls, answer?.toRead?.map(({ a, b }) => `${a}/${b}`)]);
  })();
  deepStrictEqual([seen[0][0], seen[0][1] > 0, ...seen[0].slice(3, 6)], ["to-read", true, true, true, true]); deepStrictEqual(seen[0], seen[1]);
});
// Only what N4 speaks of: questions, results, number of calls. Other parts of the answer may grow with other cards.
const ofConflict = (answer) => { const { state, cost, counts, toRead, rules, files } = plain(answer) ?? {}; return { state, cost, counts, toRead, rules, files }; };
test("N4-3 `perCall` 1: seen from the entry, calls, cost, results and the digests of the records are those of version 1", async () => {
  const seen = [];
  for (const program of [entry, v1Entry]) await inChain(async (w) => {
    w.say["conflict D1/L1"] = [BAD.conflict, clash]; const first = await w.begin(program, order(1)); const answer = await w.read(program, holds(first?.toRead ?? []));
    seen.push([ofConflict(first), ofConflict(answer), w.calls.map(({ given }) => given)]);
  })();
  deepStrictEqual([brief(seen[0][0]), seen[0][2].length], ["to-read", 15]); deepStrictEqual(seen[0], seen[1]);
});
for (const [index, wrong] of [0, 7, "6", null].entries()) test(`I1-${index + 9} \`perCall\` ${JSON.stringify(wrong)} in the order of the whole chain: refused before anything is paid or saved`, inChain(async (w) => {
  const answer = await w.begin(entry, order(wrong)); deepStrictEqual([answer, String(w.error).includes("packet: fields.perCall is a whole number from 1 to 6")], [REFUSED, true]);
}));
