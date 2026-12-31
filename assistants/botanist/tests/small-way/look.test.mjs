// The look, and the marked pairs. Written from card-small-way.md, draft 2 (card.md).
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { BAD, FAULTS, SAVE, WORSE, box } from "./shapes.help.mjs";
import { HALL } from "./chain.help.mjs";
import { FACTS, LOOK, NINE_PAIRS, STATE, USUAL, all, answers, brief, crooked, cut, fails, inSmall, looked, no, program } from "./small.help.mjs";

// ---------- C3: the look ----------
test("C3-form the look: its text, all rules once, the facts as texts, each once, all pairs in order, model, effort, and nothing else", inSmall(async (w) => {
  await w.small(); const rule = (ref, text) => ({ ref, kind: ref[0] === "D" ? "duty" : "limit", under: [], text });
  const table = { about: "The Archivist", rules: [rule("D1", SAVE), rule("D2", HALL), rule("D3", box(4)), rule("L1", no("note")), rule("L2", no("letter"))], facts: FACTS, pairs: NINE_PAIRS.map((pair, index) => ({ pair: index + 1, a: pair.split("/")[0], b: pair.split("/")[1] })) };
  deepStrictEqual(w.of("look").map(({ given }) => given), [{ system: LOOK, prompt: JSON.stringify(table, null, 1), model: "claude-opus-5-6", effort: "medium" }]);
}));
const refused = {
  ...crooked, "another word": (rows) => rows.map((row, index) => (index === 4 ? { ...row, result: "compatible" } : row)), "no word": (rows) => rows.map((row, index) => (index === 4 ? { pair: row.pair, why: row.why } : row)),
  "an empty reason": (rows) => rows.map((row, index) => (index === 4 ? { ...row, why: " " } : row)), "no reason": (rows) => rows.map((row, index) => (index === 4 ? { pair: row.pair, result: row.result } : row)),
};
for (const [what, change] of Object.entries(refused)) test(`C3 the look, ${what}: the same call once more, letter for letter, and the second one counts`, inSmall(async (w) => {
  Object.assign(w, { looks: [change], marked: ["D2/L1"] }); const answer = await w.small(); const [one, two, ...more] = w.of("look");
  deepStrictEqual([brief(answer), two?.given, more, w.keysOf("conflict"), answer?.looked, answer?.cost?.repeated], [STATE, one.given, [], ["D2/L1"], looked(9, 1, 8), 1]);
}));
for (const what of ["one is missing", "another order", "another word", "no JSON"]) test(`C3 the look twice, ${what}: every pair counts as \`look\` and is examined, no third one`, inSmall(async (w) => {
  w.looks = [refused[what], refused[what]]; const answer = await w.small();
  deepStrictEqual([brief(answer), w.sizes("look"), w.keysOf("conflict"), answer?.looked, answers(w.record())], [STATE, [9, 9], NINE_PAIRS, looked(9, 9, 0), all(NINE_PAIRS, "examined")]);
}));
test("C3 a reason of more than twelve words is no fault", inSmall(async (w) => {
  const why = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen"; w.looks = [(rows) => rows.map((row) => ({ ...row, why }))];
  const answer = await w.small(); deepStrictEqual([brief(answer), w.sizes("look"), w.record()?.pairs[0]?.why], [STATE, [9], why]);
}));
test("C3 the look brings no answer: `waiting`, nothing of it is saved, and it is no refused list", inSmall(async (w) => {
  w.at = { 4: fails(), 5: fails() }; const first = await w.small(); const names = w.names("conflict"); const second = await w.go(program); w.at = {}; const last = await w.go(program);
  deepStrictEqual([brief(first), first?.looked, names.filter((name) => /^look-/.test(name)), brief(second), brief(last), last?.looked, w.sizes("look"), last?.cost?.repeated], ["waiting", null, [], "waiting", STATE, looked(9, 0, 9), [9, 9, 9], 0]);
}));

// ---------- C4: the marked pairs ----------
for (const pair of NINE_PAIRS) test(`C4 only ${pair} is marked: this one is examined, and no other`, inSmall(async (w) => {
  w.marked = [pair]; const answer = await w.small(); deepStrictEqual([brief(answer), w.keysOf("conflict"), answers(w.record())], [STATE, [pair], all(NINE_PAIRS, "clear", { [pair]: "examined" })]);
}));
for (const [name, perCall, size] of [["no number in the packet: the usual one", undefined, USUAL], ["`perCall` 2", 2, 2], ["`perCall` 1", 1, 1]]) test(`C4 seven are marked, ${name}`, inSmall(async (w) => {
  w.marked = NINE_PAIRS.slice(2); await w.small({ fields: perCall && { perCall } }); deepStrictEqual([w.keysOf("conflict"), w.sizes("conflict")], [NINE_PAIRS.slice(2), cut(7, size)]);
}));
test("C4 the same check: a refused answer is asked again alone with its faults, after the second one the pair is `undecided`", inSmall(async (w) => {
  Object.assign(w, { marked: ["D1/D2", "D1/L1", "D3/L1"], say: { "conflict D1/L1": [BAD.conflict, WORSE.conflict] } }); const answer = await w.small();
  deepStrictEqual([brief(answer), w.sizes("conflict"), w.of("conflict")[1]?.faults, answers(w.record())["D1/L1"], answer?.questions?.length], ["questions", [3, 0], FAULTS.conflict, "undecided", 1]);
}));
