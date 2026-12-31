// What comes out of the small way: states, numbers, the record, the next order, the command. Written from card-small-way.md, draft 2 (card.md).
import { deepStrictEqual, ok } from "node:assert";
import { test } from "node:test";
import { SAVE, box, clash, digestOf, lacks } from "./shapes.help.mjs";
import { NOTHING_NEW, PRINT, holds, lines, sentences } from "./chain.help.mjs";
import { ID, REFUSED } from "./world.help.mjs";
import { EXIT, FORTY_SIX, LINE, NESTED, NINE_PAIRS, STATE, all, answers, boxes, brief, clearPair, counted, dutiesLine, fails, forecastOf, inSmall, isTakenOver, looked, lookedLine, next, nextOf, no, orderOf, pricePair, program, stay, steps } from "./small.help.mjs";

const again = (way, order) => orderOf(way, { ...next("job-2", { brief: NOTHING_NEW }), ...order });
const states = (answer) => Object.fromEntries(answer?.rules?.map(({ id, state }) => [id, state]) ?? []);
const seen = (answer) => [brief(answer), answer?.next, answer?.looked, answer?.counts];

// ---------- the state, the numbers ----------
for (const [name, marked] of [["nothing is marked", []], ["one pair is marked", ["D1/L2"]], ["four pairs are marked", ["D1/D2", "D1/L2", "D2/D3", "D3/L2"]], ["everything is marked", "all"]]) test(`O2 O3 O4 O5 ${name}: \`${STATE}\`, never \`ready\`, with the right numbers in the answer, in \`next\` and in the command`, inSmall(async (w) => {
  w.marked = marked; const closely = marked === "all" ? 9 : marked.length; const right = [STATE, nextOf(looked(9, closely, 9 - closely), 9), looked(9, closely, 9 - closely), counted(3, 2, 0, 3)];
  const answer = await w.small(); deepStrictEqual([seen(answer), states(answer), lines(answer), answer?.toRead, answer?.questions], [right, { D1: STATE, D2: STATE, D3: STATE }, { D1: LINE, D2: LINE, D3: LINE, L1: "arrived", L2: "arrived" }, [], []]);
  const before = w.all(); const { calls } = w; w.calls = []; const status = await w.status(program); const { code, out, err } = await w.command("status", ID);
  deepStrictEqual([status, w.all() === before, w.calls], [answer, true, []]); w.calls = calls;
  deepStrictEqual([code, err, out[0], out.filter((line) => /^Looked/.test(line)), out.filter((line) => /^Duties/.test(line))], [EXIT, [], `${STATE}: ${right[1]}`, [lookedLine(right[2])], [dutiesLine(right[3])]]);
  ok(!/ready: |[1-9] ready/.test(out.join("\n")));
}));
test("O3 the command: exit code 0 only for `ready`; the chain prints nothing of the look", inSmall(async (w) => {
  const first = await w.begin(program, orderOf("chain", { brief: boxes(2) })); await w.read(program, holds(first.toRead)); const ready = await w.command("continue", ID);
  deepStrictEqual([ready.code, ready.out[0], ready.out.filter((line) => /look/i.test(line))], [0, "ready: Build from rules and limits.", []]);
  w.write("order.json", JSON.stringify(w.give(orderOf("small", { id: "job-2" })))); const small = await w.command("start", "order.json"); w.at = { [w.calls.length + 1]: fails() };
  w.write("order.json", JSON.stringify(w.give(orderOf("small", { id: "job-3" })))); const waiting = await w.command("start", "order.json"); deepStrictEqual([small.code, waiting.code], [EXIT, 4]);
}));
test("O4 while it waits: `null` before the look, then only the pairs that have their answer count as closely", inSmall(async (w) => {
  Object.assign(w, { marked: ["D1/D2", "D2/L1", "D3/L1"], at: { 4: fails() } }); const order = { fields: { perCall: 1 } }; const first = await w.small(order); w.at = { [w.calls.length + 3]: fails() }; const second = await w.go(program);
  deepStrictEqual([brief(first), first?.looked, brief(second), second?.looked, (await w.status(program))?.looked], ["waiting", null, "waiting", looked(9, 1, 6), looked(9, 1, 6)]);
}));
test("O6 each look is a call, the second one repeated, and both count with their tokens", inSmall(async (w) => {
  Object.assign(w, { looks: [() => "?"], marked: ["D1/L1"] }); const answer = await w.small(); deepStrictEqual([w.calls.length, answer?.cost], [6, { calls: 6, repeated: 1, carried: 0, input: 12000, output: 4200 }]);
}));
test("C7 no pair at all: no look, `ready`", inSmall(async (w) => {
  const answer = await w.small({ brief: sentences(SAVE) }); deepStrictEqual([seen(answer), w.sizes("look")], [["ready", "Build from rules and limits.", looked(0, 0, 0), counted(1, 0, 1, 0)], []]);
}));

// ---------- the record ----------
test("O1 the entries of the pairs, and which of them stand in `keeps` and `joins`", inSmall(async (w) => {
  w.marked = ["D1/D2", "D1/L2"]; await w.small(); const { pairs = [], rules = [], toRead } = w.record() ?? {}; const [examined, clear] = [pairs[0], pairs[1]];
  deepStrictEqual(clear, clearPair("D1", "D3", clear?.questionDigest, "D1 and D3 never meet.")); ok(/^[0-9a-f]{64}$/.test(clear.questionDigest));
  const { tries, questionDigest: _sum, ...rest } = examined; deepStrictEqual([rest, tries.length, tries[0].result], [{ a: "D1", b: "D2", answer: "examined", reading: null }, 1, "compatible"]);
  deepStrictEqual([toRead, rules.map(({ keeps, joins }) => [keeps.map(({ limit }) => limit), joins.map(({ duty }) => duty)])], [[], [[["L2"], ["D2"]], [[], ["D1"]], [[], []]]]);
}));
test("Files: the look and its check are saved, the lists too, and `nodeDigests` names them", inSmall(async (w) => {
  w.looks = [() => "?"]; await w.small(); const has = (unit, ...names) => names.filter((name) => !w.names(unit).includes(name));
  deepStrictEqual([has("conflict", "look", "look-1", "look-1-check", "look-2", "look-2-check", "record"), has("evidence", "acts-together-D1-1", "evidence-together-D1.A1-1")], [[], []]);
  deepStrictEqual([w.value("look-1", "conflict").text, w.value("record", "conflict").nodeDigests["conflict-look"] !== undefined, ["acts-together", "evidence-together"].filter((name) => !w.value("record", "evidence").nodeDigests[name])], ["?", true, []]);
}));
test("O7 a contradiction and a missing fact that the close examination finds become the questions of the chain", inSmall(async (w) => {
  const say = { "conflict D1/D2": [clash], "conflict D3/L1": [lacks] }; Object.assign(w, { marked: ["D1/D2", "D3/L1", "D3/L2"], say }); const answer = await w.small(); w.forget();
  const first = await w.begin(program, orderOf("chain", { id: "job-2" })); const chain = await w.read(program, holds(first.toRead), "job-2");
  deepStrictEqual([seen(answer), answer?.questions, states(answer)], [["questions", "Answer the questions, then give a new order.", looked(9, 3, 6), counted(3, 2, 0, 0, 1, 2)], chain?.questions, { D1: "blocked", D2: "blocked", D3: "waiting" }]);
  deepStrictEqual(answers(w.record()), all(NINE_PAIRS, "clear", { "D1/D2": "conflict", "D3/L1": "fact", "D3/L2": "examined" }));
  const { code, out } = await w.command("status", ID); deepStrictEqual([code, out.includes(lookedLine(looked(9, 3, 6)))], [1, true]);
}));
test("O2 a duty that waits for a place: `questions`, the others `looked-through`", inSmall(async (w) => {
  const answer = await w.small({ brief: sentences(SAVE, PRINT, no("note")) }); deepStrictEqual([brief(answer), states(answer), answer?.counts], ["questions", { D1: STATE, D2: "waiting" }, counted(2, 1, 0, 1, 1)]);
}));
// The record of `conflict` is changed and sealed anew. An error of `run` before `chain` sees it is right too.
const planted = {
  "a pair is `conflict`": (record) => { record.pairs[0].answer = "conflict"; return record; }, "a pair is `fact`": (record) => { record.pairs[0].answer = "fact"; return record; }, "a pair is `undecided`": (record) => { record.pairs[0].answer = "undecided"; return record; },
  "a rule is `ready` beside a `clear` pair": (record) => { for (const rule of record.rules) rule.state = "ready"; return record; },
};
for (const [what, change] of Object.entries(planted)) test(`O2 a record that contradicts itself, ${what}: \`fault\` or an error`, inSmall(async (w) => {
  await w.small(); w.exchange("conflict", change, digestOf); const answer = await w.status(program); ok(typeof answer === "string" || brief(answer) === "fault", `it says ${brief(answer)}`);
}));
test("O2 a record that contradicts itself, a waiting row under a `looked-through` rule: `fault` or an error", inSmall(async (w) => {
  await w.small({ brief: sentences(SAVE, PRINT, no("note")) }); w.exchange("conflict", (record) => { for (const rule of record.rules) rule.state = STATE; return record; }, digestOf);
  const answer = await w.status(program); ok(typeof answer === "string" || brief(answer) === "fault", `it says ${brief(answer)}`);
}));

// ---------- C5: nobody reads ----------
test("C5 `read` is an error that writes nothing, asks nobody: after the end and while it waits", inSmall(async (w) => {
  w.marked = ["D1/D2"]; const given = (record) => holds(record.pairs.slice(0, 1)); await w.small(); const readings = given(w.record());
  const { length } = w.calls; const first = await w.read(program, readings); w.at = { [length + 5]: fails() }; await w.small({ id: "job-2" }); w.at = {}; deepStrictEqual([first, await w.read(program, readings, "job-2")], [REFUSED, REFUSED]);
}));

// ---------- the next order ----------
const mixed = { marked: ["D1/D2", "D2/L1", "D3/L1", "D3/L2"], say: { "conflict D2/L1": [clash], "conflict D3/L1": [lacks] } };
test("C6 the next small order: only what was `clear` is looked at again; a pair with a close answer stays as it was and costs nothing", inSmall(async (w) => {
  Object.assign(w, mixed); await w.small(); const before = answers(w.record()); w.forget(); w.marked = []; const answer = await w.begin(program, again("small"));
  const open = NINE_PAIRS.filter((pair) => !isTakenOver(before[pair])); deepStrictEqual([w.keysOf("look"), w.keysOf("conflict"), w.sizes("acts"), w.sizes("evidence"), answers(w.record("job-2")), answer?.looked, brief(answer)], [open, [], [], [], before, looked(9, 9 - open.length, open.length), "questions"]);
}));
test("C6 the next small order marks a pair that was `clear`: now it is examined", inSmall(async (w) => {
  w.marked = ["D1/D2"]; await w.small(); w.forget(); w.marked = ["D3/L2"]; w.say = { "conflict D3/L2": [clash] }; const answer = await w.begin(program, again("small"));
  deepStrictEqual([brief(answer), w.keysOf("conflict"), answer?.looked, answers(w.record("job-2"))], ["questions", ["D3/L2"], looked(9, 2, 7), all(NINE_PAIRS, "clear", { "D1/D2": "examined", "D3/L2": "conflict" })]);
}));
test("O8 the next order says \"chain\": the `clear` pairs are asked, the `examined` ones only read, then `ready`", inSmall(async (w) => {
  w.marked = ["D1/D2", "D3/L1"]; await w.small(); w.forget(); const first = await w.begin(program, again("chain", { fields: { perCall: 1 } })); const pairs = first?.toRead?.map(({ a, b }) => `${a}/${b}`).sort();
  deepStrictEqual([brief(first), w.sizes("look"), w.keysOf("conflict"), pairs, first?.looked], ["to-read", [], NINE_PAIRS.filter((pair) => !w.marked.includes(pair)), NINE_PAIRS, null]);
  const last = await w.read(program, holds(first.toRead), "job-2"); deepStrictEqual([seen(last), answers(w.record("job-2"))], [["ready", "Build from rules and limits.", null, counted(3, 2, 3, 0)], all(NINE_PAIRS, "compatible")]);
}));
const readBefore = async (w) => { const first = await w.begin(program, orderOf("chain", { brief: boxes(3) })); await w.read(program, holds(first.toRead)); w.forget(); };
test("C7 everything was read in the order before: no look, `ready`", inSmall(async (w) => {
  await readBefore(w); const answer = await w.begin(program, again("small")); deepStrictEqual([seen(answer), w.calls.map(({ node }) => node)], [["ready", "Build from rules and limits.", looked(3, 3, 0), counted(3, 1, 3, 0)], ["intent"]]);
}));
for (const marked of [[], ["D4/L1"]]) test(`O2 O3 three duties read before, a new one ${marked.length ? "marked" : "`clear`"}: they stay \`ready\`, it does not`, inSmall(async (w) => {
  await readBefore(w); w.marked = marked; const answer = await w.begin(program, again("small", { brief: sentences(box(9)) })); const numbers = looked(4, 3 + marked.length, 1 - marked.length);
  deepStrictEqual([seen(answer), states(answer), w.keysOf("look")], [[STATE, nextOf(numbers, 1), numbers, counted(4, 1, 3, 1)], { D1: "ready", D2: "ready", D3: "ready", D4: STATE }, ["D4/L1"]]);
}));

// ---------- a pair that was held back ----------
for (const [then, state] of [["small", STATE], ["chain", "ready"]]) for (const marked of [[], ["D1/L2"]]) test(`C6 held back in the first order, the other pair ${marked.length ? "`examined`" : "`clear`"}; after the answer \`both\` the next order says "${then}" and goes on to its end`, inSmall(async (w) => {
  w.marked = marked; const first = await w.small({ brief: NESTED }); const asked = w.keysOf("look"); w.forget(); w.marked = []; let answer = await w.begin(program, again(then, { fields: stay })); const [look, single] = [w.keysOf("look"), w.keysOf("conflict")];
  if (then === "chain" && brief(answer) === "to-read") answer = await w.read(program, holds(answer.toRead), "job-2"); const open = marked.length ? ["D1/L1"] : ["D1/L1", "D1/L2"];
  deepStrictEqual([brief(first), asked, w.error, brief(answer), look, single, answer?.counts?.duties], ["questions", ["D1/L2"], undefined, state, then === "small" ? open : [], then === "small" ? [] : open, 1]);
  deepStrictEqual(answers(w.record("job-2")), then === "chain" ? all(["D1/L1", "D1/L2"], "compatible") : { "D1/L1": "clear", "D1/L2": marked.length ? "examined" : "clear" });
}));
for (const marked of [[], ["D1/L2"]]) test(`O4 held back, the other pair ${marked.length ? "`examined`" : "`clear`"}: it counts in \`all\` alone, and the state is \`questions\``, inSmall(async (w) => {
  w.marked = marked; const answer = await w.small({ brief: NESTED }); const numbers = looked(2, marked.length, 1 - marked.length); const { code, out } = await w.command("status", ID);
  deepStrictEqual([seen(answer), states(answer), answers(w.record())], [["questions", "Answer the questions, then give a new order.", numbers, counted(1, 2, 0, 0, 1)], { D1: "waiting" }, { "D1/L1": "held", "D1/L2": marked.length ? "examined" : "clear" }]);
  deepStrictEqual([code, out.includes(lookedLine(numbers))], [1, true]);
}));
test("C6 held back, and the next order brings no answer: held back again, the `clear` pair is looked at again, the end is `questions`", inSmall(async (w) => {
  await w.small({ brief: NESTED }); w.forget(); const answer = await w.begin(program, again("small")); deepStrictEqual([brief(answer), w.keysOf("look"), w.keysOf("conflict"), answers(w.record("job-2"))], ["questions", ["D1/L2"], [], { "D1/L1": "held", "D1/L2": "clear" }]);
}));

// ---------- the forecast ----------
test("F1 the prices of the small way: nine pairs, and exactly 45 at most", inSmall(async (w) => {
  const nine = await w.small(); w.forget(); const most = await w.small({ id: "job-2", brief: boxes(9) });
  deepStrictEqual([nine, most].map((answer) => [answer?.forecast?.atMost, answer?.forecast?.tokens]), [[9, forecastOf(3, 9)], [45, forecastOf(9, 45)]]);
}));
test("F2 the signal line counts the steps of the small way", inSmall(async (w) => {
  for (const [id, order, right] of [["job-1", {}, steps(3, 9)], ["job-2", { brief: boxes(9) }, steps(9, 45)]]) {
    w.write(".local/loop-alarm/signals.md", "# Signals\n"); const answer = await w.small({ id, ...order, fields: { estimate: 100 } }); const line = answer?.forecast?.signals?.[0] ?? "";
    deepStrictEqual([id, line.trim().split(", ").at(-1), line.includes(id)], [id, `1 of ${right} parts`, true]);
  }
}));
test("F3 above 45 at most: the forecast of the chain", inSmall(async (w) => {
  const above = await w.small({ brief: FORTY_SIX }); w.forget(); const chain = await w.begin(program, orderOf("chain", { id: "job-2", brief: FORTY_SIX }));
  deepStrictEqual([above?.forecast?.atMost > 45, above?.forecast?.tokens === chain?.forecast?.tokens, chain?.forecast?.tokens > forecastOf(7, above?.forecast?.atMost)], [true, true, true]);
}));
test("F4 `maxPairs` as an estimate takes the price of a pair in the small way", inSmall(async (w) => {
  const answer = await w.small({ fields: { maxPairs: 40 } }); deepStrictEqual(answer?.forecast?.estimate, 40 * pricePair);
}));
