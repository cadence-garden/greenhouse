// When the small way runs, and the lists of `acts` and `evidence`. Written from card-small-way.md, draft 2 (card.md).
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { BAD, FAULTS, NODES, box, clash, lacks } from "./shapes.help.mjs";
import { HALL, holds, noIds } from "./chain.help.mjs";
import { ID, REFUSED } from "./world.help.mjs";
import { FORTY_SIX, LIST, NINE, SIXTY_ONE, STATE, all, answers, boxes, brief, crooked, cut, fails, inSmall, looked, no, orderOf, program, tooManyNote, v1, whole } from "./small.help.mjs";

const alone = (number) => Array(number).fill(0);
const asked = (one) => { const { ask, pairs, ...question } = JSON.parse(one.given.prompt); return pairs?.map(({ pair: _pair, ...rest }) => rest) ?? [question]; };

// ---------- W: when it runs ----------
["Small", "", " small", null, true, ["small"], 1].forEach((way, index) => test(`W1-${index + 1} way ${JSON.stringify(way)}: refused before the first file, in the words of the card`, inSmall(async (w) => {
  const answer = await w.begin(program, orderOf(way)); deepStrictEqual([answer, w.calls.length, String(w.error).includes('packet: fields.way is "small" or "chain"')], [REFUSED, 0, true]);
})));
for (const [name, way] of [["without the field", undefined], ['with "chain"', "chain"]]) test(`W1-as before, ${name}: the calls, letter for letter, and the results are those of version 1`, inSmall(async (w) => {
  const say = { "conflict D1/D2": [BAD.conflict, clash], "conflict D2/L1": [lacks], [`acts ${HALL}`]: [BAD.acts, undefined] }; const run = async (by, id, fields) => {
    Object.assign(w.say, say); w.say[`acts ${HALL}`] = [BAD.acts, w.goodOf("acts")]; w.forget();
    const answer = await whole(w, orderOf(way, { id, fields: { perCall: 1, ...fields } }), by); const { state, next, station, questions, toRead, rules, limits, lines, cost, counts: { lookedThrough: _new, ...counts } = {} } = answer ?? {};
    return [{ state, next, station, questions: noIds({ questions }), toRead, rules, limits, lines, cost, counts }, w.calls.map(({ given }) => given), answers(w.record(id)), answer];
  };
  const [now, calls, pairs, answer] = await run(program, "job-1"); const [then, before, right] = await run(v1, "job-2");
  deepStrictEqual([now, calls, pairs], [then, before, right]); deepStrictEqual([answer.looked, answer.counts.lookedThrough, answer.state, w.of("look")], [null, 0, "questions", []]);
}));
test("W2-1 45 pairs: the small way, all of them in one look", inSmall(async (w) => {
  const answer = await w.small({ brief: boxes(9, 5) }); deepStrictEqual([brief(answer), w.sizes("look"), w.sizes("conflict"), answer?.looked], [STATE, [45], [], looked(45, 0, 45)]);
}));
test("W2-2 46 pairs: the chain with a note, no look; each pair is examined and read, then `ready`", inSmall(async (w) => {
  const first = await w.small({ brief: FORTY_SIX }); const note = (answer) => answer?.notes?.filter(({ type }) => type === "way");
  deepStrictEqual([brief(first), first?.toRead?.length, w.sizes("look"), w.sizes("conflict"), w.sizes("acts"), first?.looked, note(first)], ["to-read", 46, [], [6, 6, 6, 6, 6, 6, 6, 4], [7], null, [tooManyNote(46)]]);
  const last = await w.read(program, holds(first.toRead)); deepStrictEqual([brief(last), last?.looked, last?.counts?.lookedThrough, note(last)], ["ready", null, 0, [tooManyNote(46)]]);
}));
test("W2-5 61 pairs, more than the old limit, and `maxPairs` 10: no `hold`, the chain runs with the note", inSmall(async (w) => {
  const answer = await w.small({ brief: SIXTY_ONE, fields: { maxPairs: 10 } }); deepStrictEqual([brief(answer), answer?.toRead?.length, w.sizes("look"), answer?.notes?.filter(({ type }) => type === "way")], ["to-read", 61, [], [tooManyNote(61)]]);
}));
test("W2-3 65 pairs: nothing stops, the chain runs", inSmall(async (w) => {
  const answer = await w.small({ brief: boxes(13, 5) }); deepStrictEqual([brief(answer), answer?.toRead?.length, w.sizes("look"), answer?.notes?.filter(({ type }) => type === "way")], ["to-read", 65, [], [tooManyNote(65)]]);
}));
test("W2-4 only pairs that have to be asked count: 50 in all, 45 taken over", inSmall(async (w) => {
  w.marked = "all"; await w.small({ brief: boxes(9, 5) }); w.forget(); w.marked = [];
  const answer = await w.small({ id: "job-2", previous: ID, base: ID, brief: boxesMore(10) }); deepStrictEqual([brief(answer), w.sizes("look"), answer?.looked], [STATE, [5], looked(50, 45, 5)]);
}));
const boxesMore = (...numbers) => ({ messages: numbers.map((number) => ({ by: "owner", text: `${box(number)}.` })) });
test("W3-1 46 pairs, stopped when 40 are still open: `continue` stays with the chain", inSmall(async (w) => {
  w.at = { 7: fails() }; const first = await w.small({ brief: FORTY_SIX, fields: { perCall: 6 } }); const before = w.sizes("conflict"); w.at = {};
  const last = await w.go(program); deepStrictEqual([brief(first), before, brief(last), last?.toRead?.length, last?.looked, w.sizes("look")], ["waiting", [6, 6], "to-read", 46, null, []]);
}));
test("W3-2 a call fails, whichever it is: `continue` keeps the small way, asks only this one again, and the end is the same", async () => {
  const marked = ["D1/D2", "D2/L1", "D3/L2"]; const run = async (at) => { let seen; await inSmall(async (w) => {
    Object.assign(w, { marked, at: at ? { [at]: fails() } : {} }); const first = await w.small({ fields: { perCall: 2 } }); w.at = {}; const last = at ? await w.go(program) : first;
    seen = { first: brief(first), state: brief(last), calls: w.calls.length, record: w.bytes("record", "conflict"), looked: last?.looked, cost: last?.cost, before: first?.looked };
  })(); return seen; };
  const goal = await run(0); deepStrictEqual([goal.state, goal.calls, goal.looked], [STATE, 6, looked(9, 3, 6)]);
  for (let at = 1; at <= 6; at += 1) {
    const { first, before, ...seen } = await run(at); const { first: _first, before: _before, ...right } = goal;
    // The time stands in no record, so the two are the same letter for letter.
    deepStrictEqual([at, first, before, seen], [at, "waiting", at <= 4 ? null : looked(9, at === 5 ? 0 : 2, 6), { ...right, calls: 7 }]);
  }
});
const TWO_DUTIES = { messages: NINE.messages.filter(({ text }) => !text.includes("hall") && !text.includes("letter")) };
for (const [name, at] of [["in `acts`", 3], ["in `evidence`", 5], ["at the second pair", 7]]) test(`W4 begun with version 1, stopped ${name}, the packet says "small": it goes on as the chain`, inSmall(async (w) => {
  w.at = { [at]: fails() }; const first = await w.small({ brief: TWO_DUTIES }, v1); w.at = {}; const next = await w.go(program); const last = await w.read(program, holds(next?.toRead ?? []));
  deepStrictEqual([brief(first), brief(next), brief(last), last?.looked, w.sizes("look"), [...w.sizes("acts"), ...w.sizes("evidence")].every((size) => size === 0), [...new Set(w.keysOf("conflict"))]], ["waiting", "to-read", "ready", null, [], true, ["D1/D2", "D1/L1", "D2/L1"]]);
}));
// What version 1 leaves behind if it ends between two units: the record of `intent`, and nothing of `evidence`.
test('W4 begun with version 1, stopped after `intent` and before `evidence`, the packet says "small": it goes on as the chain', inSmall(async (w) => {
  w.at = { 2: fails() }; const first = await w.small({ brief: TWO_DUTIES }, v1); w.at = {}; w.forget();
  for (const [name] of w.files(".local/botanist/evidence")) w.remove(name);
  const left = [[...w.files(".local/botanist/evidence")].length, w.value("record", "intent")?.requestId]; const next = await w.go(program); const last = await w.read(program, holds(next?.toRead ?? []));
  deepStrictEqual([brief(first), left], ["waiting", [0, ID]]);
  deepStrictEqual([brief(next), brief(last), last?.looked, w.of("intent"), w.sizes("look"), [...w.sizes("acts"), ...w.sizes("evidence")], [...new Set(w.keysOf("conflict"))]], ["to-read", "ready", null, [], [], [0, 0, 0, 0], ["D1/D2", "D1/L1", "D2/L1"]]);
}));

// ---------- C1, C2: the lists ----------
for (let number = 1; number <= 9; number += 1) test(`C1-${number} ${number} dut${number === 1 ? "y" : "ies"}: up to 7 in a call of \`acts\`, up to 3 in one of \`evidence\`, one that is left over alone, all in order`, inSmall(async (w) => {
  const answer = await w.small({ brief: boxes(number) }); const names = Array.from({ length: number }, (_, index) => index + 1);
  deepStrictEqual([brief(answer), w.sizes("acts"), w.sizes("evidence"), w.keysOf("acts"), w.keysOf("evidence")], [STATE, cut(number, 7), cut(number, 3), names.map((one) => box(one)), names.map((one) => `count box ${one}`)]);
}));
test("C1-form the text, the questions with their numbers, model and effort of a list, and nothing else", inSmall(async (w) => {
  await w.small(); const list = [w.of("acts")[0], w.of("evidence")[0]]; const old = []; w.forget(); await w.begin(v1, orderOf(undefined, { id: "job-2" }));
  for (const node of ["acts", "evidence"]) old.push({ system: LIST + NODES[node].form, prompt: JSON.stringify({ ask: NODES[node].text, pairs: w.of(node).flatMap(asked).map((question, index) => ({ pair: index + 1, ...question })) }, null, 1), model: "claude-opus-5-6", effort: "medium" });
  deepStrictEqual(list.map(({ given }) => given), old);
}));
for (const node of ["acts", "evidence"]) for (const [what, change] of Object.entries(crooked)) test(`C2-${node}, ${what}: the list counts for nothing, each question is asked alone, without faults`, inSmall(async (w) => {
  w.lists = { [node]: [change] }; const answer = await w.small(); const calls = w.of(node);
  deepStrictEqual([brief(answer), calls.map(({ size }) => size), calls.slice(1).flatMap(({ keys }) => keys), calls.map(({ faults }) => faults), answer?.cost?.repeated], [STATE, [3, ...alone(3)], calls[0].keys, Array(4).fill(undefined), 0]);
}));
for (const [node, key] of [["acts", HALL], ["evidence", "print the list in the hall"]]) test(`C2-${node}, one answer is refused by the check: only this one is asked again, alone, with its faults`, inSmall(async (w) => {
  w.say = { [`${node} ${key}`]: [BAD[node], w.goodOf(node)] }; const answer = await w.small(); const calls = w.of(node);
  deepStrictEqual([brief(answer), calls.map(({ size, keys }) => [size, keys.length]), calls[1]?.keys, calls[1]?.faults, answer?.cost?.repeated], [STATE, [[3, 3], [0, 1]], [key], FAULTS[node], 1]);
}));
test("C2-8 answers of an earlier order stay out of the lists, whichever way gave them", inSmall(async (w) => {
  for (const [first, id, then] of [["small", "job-1", "job-2"], ["chain", "job-3", "job-4"]]) {
    w.forget(); await w.begin(program, orderOf(first, { id, brief: boxes(3) })); w.forget();
    if (first === "chain") await w.read(program, holds((await w.status(program, id)).toRead), id);
    const answer = await w.small({ id: then, previous: id, base: id, brief: boxesMore(7, 8) });
    deepStrictEqual([first, brief(answer), w.sizes("acts"), w.keysOf("acts"), w.keysOf("evidence"), answer?.counts?.duties], [first, STATE, [2], [box(7), box(8)], ["count box 7", "count box 8"], 5]);
  }
}));
test("C2-8 the other way: what a list answered is not paid for again in the chain", inSmall(async (w) => {
  await w.small({ brief: boxes(3) }); w.forget(); const answer = await w.begin(program, orderOf("chain", { id: "job-2", previous: ID, base: ID, brief: boxesMore(7), fields: { perCall: 1 } }));
  deepStrictEqual([brief(answer), w.keysOf("acts"), w.keysOf("evidence"), w.sizes("acts")], ["to-read", [box(7)], ["count box 7"], [0]]);
}));
