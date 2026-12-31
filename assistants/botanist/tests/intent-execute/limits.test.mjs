// What was taken back, and what a change must not lose. Written from card.md, draft 4, only.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { entry, one, sum } from "./shapes.help.mjs";
import { REFUSED, brief, inWorld, says } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
// One request after the other, each on the record of the one before. An answer that is refused gives no record.
const request = async (w, text, reading, more = {}, given = {}) => {
  const number = (w.count = (w.count ?? 0) + 1);
  w.model[w.calls.length] = says({ reading, beneficiary: [], goal: [], ...more });
  const base = w.last && { route: "update", baseline: w.last.digest, base: w.place("record", w.last.requestId) };
  return w.start(program, { id: `intent-${number}`, revision: String(number), brief: `docs/brief-${number}.json`, text: one(text), ...base, ...given });
};
const change = async (w, ...given) => { const answer = await request(w, ...given); w.last = answer?.record; return w.last; };
const over = (...targets) => ({ replaces: targets.map(([ref, words]) => ({ ref, words: words ? [words] : [] })) });
const duty = (ref, words, ...targets) => entry(ref, "duty", words, over(...targets));
const limit = (ref, words, ...targets) => entry(ref, "limit", words, over(...targets));
const withdrawal = (ref, words, ...targets) => entry(ref, "withdrawal", words, over(...targets));
const text = (...parts) => parts.map((part) => `${part}.`).join(" ");
// "L1 words" for every limit, and the same for the duties.
const holds = (record) => [record?.limits, record?.duties].map((list) => list?.map(({ id, words }) => `${id} ${words}`));
const row = (record, ref) => record?.trace?.find((one) => one.ref === ref)?.became;
// The limits that rest: number, words, what replaced them, and the limits they had replaced themselves.
const rests = (record) => record?.replaced?.filter((one) => one.limit).map((one) => [`${one.limit.id} ${one.limit.words}`, one.by, one.limit.over]);
const AGAIN = ["L1", "L1: holds again, nothing in force replaces it"];
const [NEVER, WEEK, YEAR, TWO, EMPTY] = ["Never delete a note", "Never delete a note of this week", "Notes older than a year are deleted", "Notes older than two years are deleted", "Empty notes are deleted"];
const [FORGET, STAYS, NOT] = ["Forget that", "No, it stays", "No, it does not"];
const [SAVE, MAIL, PRINT] = ["Save the notes", "Mail the notes", "Print the notes"];
const withdraws = (w, ...ids) => change(w, text(FORGET), [withdrawal("p1", FORGET, ...ids.map((id) => [id]))]);
const adds = (w, words) => change(w, text(words), [duty("p1", words)]);

// ---------- in one request ----------
test("R1-1 limit, a duty that replaces it, and that duty is withdrawn: the limit holds, and `replaced` does not name it", inWorld(async (w) => {
  const record = await change(w, text(NEVER, YEAR, FORGET), [limit("p1", NEVER), duty("p2", YEAR, ["p1", NEVER]), withdrawal("p3", FORGET, ["p2", YEAR])]);
  deepStrictEqual([holds(record), row(record, "p1"), row(record, "p2"), record?.replaced], [[[`L1 ${NEVER}`], []], ["L1"], ["replaced"], [{ ref: "p2", words: YEAR, byRef: "p3", byWords: FORGET, by: null }]]);
}));
test("R1-2 the limit stands in the base: it holds as it was, under its own number", inWorld(async (w) => {
  const first = await change(w, text(NEVER), [limit("p1", NEVER)]);
  const second = await change(w, text(YEAR, FORGET), [duty("p1", YEAR, ["L1"]), withdrawal("p2", FORGET, ["p1", YEAR])]);
  deepStrictEqual([second?.limits, second?.duties, row(second, "L1"), rests(second)], [[{ ...first?.limits?.[0], from: "base" }], [], ["L1"], []]);
}));
test("R1-3 over two steps: a second limit replaces the first, a duty replaces the second: the first holds again", inWorld(async (w) => {
  const record = await change(w, text(NEVER, WEEK, YEAR), [limit("p1", NEVER), limit("p2", WEEK, ["p1", NEVER]), duty("p3", YEAR, ["p2", WEEK])]);
  deepStrictEqual([holds(record), row(record, "p1"), row(record, "p2"), rests(record)], [[[`L1 ${NEVER}`], [`D1 ${YEAR}`]], ["L1"], ["replaced"], [[`L2 ${WEEK}`, "D1", ["L1"]]]]);
}));
test("R1-4 the same, and the duty is withdrawn: the second limit holds again, so the first rests", inWorld(async (w) => {
  const record = await change(w, text(NEVER, WEEK, YEAR, FORGET), [limit("p1", NEVER), limit("p2", WEEK, ["p1", NEVER]), duty("p3", YEAR, ["p2", WEEK]), withdrawal("p4", FORGET, ["p3", YEAR])]);
  deepStrictEqual([holds(record), row(record, "p2"), rests(record)], [[[`L1 ${WEEK}`], []], ["L1"], [[`L2 ${NEVER}`, "L1", []]]]);
}));
test("R1-5 the duty that replaced the limit is itself replaced by another duty: the limit holds again", inWorld(async (w) => {
  const record = await change(w, text(NEVER, YEAR, TWO), [limit("p1", NEVER), duty("p2", YEAR, ["p1", NEVER]), duty("p3", TWO, ["p2", YEAR])]);
  deepStrictEqual(holds(record), [[`L1 ${NEVER}`], [`D1 ${TWO}`]]);
}));
test("R1-6 the later duty replaces the limit too: the limit rests, with one row, and that names the later duty", inWorld(async (w) => {
  const record = await change(w, text(NEVER, YEAR, TWO), [limit("p1", NEVER), duty("p2", YEAR, ["p1", NEVER]), duty("p3", TWO, ["p1", NEVER], ["p2", YEAR])]);
  deepStrictEqual([holds(record), rests(record)], [[[], [`D1 ${TWO}`]], [[`L1 ${NEVER}`, "D1", []]]]);
}));
const twice = (withdrawn) => inWorld(async (w) => {
  await change(w, text(NEVER), [limit("p1", NEVER)]);
  const targets = [["p1", YEAR], ["p2", EMPTY]].filter((_one, index) => withdrawn.includes(index));
  const record = await change(w, text(YEAR, EMPTY, FORGET), [duty("p1", YEAR, ["L1"]), duty("p2", EMPTY, ["L1"]), withdrawal("p3", FORGET, ...targets)]);
  const right = [YEAR, EMPTY].filter((_one, index) => !withdrawn.includes(index));
  deepStrictEqual([holds(record), row(record, "L1"), rests(record)], [[right.length ? [] : [`L1 ${NEVER}`], right.map((words, index) => `D${index + 1} ${words}`)], [right.length ? "replaced" : "L1"], right.map((_words, index) => [`L1 ${NEVER}`, `D${index + 1}`, []])]);
});
test("R1-7 two duties replace the limit, the first is withdrawn: the limit rests", twice([0]));
test("R1-8 two duties replace the limit, the second is withdrawn: the limit rests", twice([1]));
test("R1-9 two duties replace the limit, both are withdrawn: the limit holds", twice([0, 1]));
test("R1-10 the limit itself is withdrawn: it rests, and nothing with a number replaced it", inWorld(async (w) => {
  const record = await change(w, text(NEVER, YEAR, FORGET), [limit("p1", NEVER), duty("p2", YEAR), withdrawal("p3", FORGET, ["p1", NEVER])]);
  deepStrictEqual([holds(record), row(record, "p1"), rests(record)], [[[], [`D1 ${YEAR}`]], ["replaced"], [[`L1 ${NEVER}`, null, []]]]);
}));
test("R1-11 the withdrawal of a limit of the base is taken back: the limit holds", inWorld(async (w) => {
  await change(w, text(NEVER), [limit("p1", NEVER)]);
  const record = await change(w, text(FORGET, STAYS), [withdrawal("p1", FORGET, ["L1"]), withdrawal("p2", STAYS, ["p1", FORGET])]);
  deepStrictEqual([holds(record), row(record, "L1"), rests(record)], [[[`L1 ${NEVER}`], []], ["L1"], []]);
}));
test("R1-12 and that is taken back too: the limit is withdrawn", inWorld(async (w) => {
  const record = await change(w, text(NEVER, FORGET, STAYS, NOT), [limit("p1", NEVER), withdrawal("p2", FORGET, ["p1", NEVER]), withdrawal("p3", STAYS, ["p2", FORGET]), withdrawal("p4", NOT, ["p3", STAYS])]);
  deepStrictEqual([holds(record), row(record, "p1")], [[[], []], ["replaced"]]);
}));
test("R1-13 a limit of the base that nobody replaces holds beside a new limit and a new duty", inWorld(async (w) => {
  await change(w, text(NEVER), [limit("p1", NEVER)]);
  const record = await change(w, text("Never mail a note", PRINT), [limit("p1", "Never mail a note"), duty("p2", PRINT)]);
  deepStrictEqual([holds(record), row(record, "L1")], [[[`L1 ${NEVER}`, "L2 Never mail a note"], [`D1 ${PRINT}`]], ["L1"]]);
}));
test("R2-1 a limit replaced in the brief it comes from gets a number after those in force", inWorld(async (w) => {
  const record = await change(w, text(NEVER, YEAR, "Never mail a note"), [limit("p1", NEVER), duty("p2", YEAR, ["p1", NEVER]), limit("p3", "Never mail a note")]);
  deepStrictEqual([holds(record), rests(record), row(record, "p1"), record?.highest?.L], [[["L1 Never mail a note"], [`D1 ${YEAR}`]], [[`L2 ${NEVER}`, "D1", []]], ["replaced"], 2]);
}));

test("R2-2 where a limit that rests comes from: `brief` if it was said and replaced in the same brief, `base` in every later record", inWorld(async (w) => {
  const records = [await change(w, text(NEVER, YEAR), [limit("p1", NEVER), duty("p2", YEAR, ["p1", NEVER])]), await adds(w, PRINT)];
  deepStrictEqual(records.map((record) => record?.replaced?.map((one) => one.limit?.from)), [["brief"], ["base"]]);
}));
test("R2-3 a limit of the base that is replaced now comes from the base", inWorld(async (w) => {
  const first = await change(w, text(NEVER), [limit("p1", NEVER)]);
  const record = await change(w, text(YEAR), [duty("p1", YEAR, ["L1"])]);
  deepStrictEqual(record?.replaced, [{ ref: "L1", words: NEVER, byRef: "p1", byWords: YEAR, by: "D1", limit: { ...first?.limits?.[0], from: "base", over: [] } }]);
}));
const KINDS = { open: "Perhaps they could be bound", example: "Like last year", context: "The house has a garden" };
for (const [number, kind] of Object.keys(KINDS).entries()) test(`R4-${number + 11} a replaced entry of the kind ${kind}: the trace says replaced, and nothing is asked`, inWorld(async (w) => {
  const words = KINDS[kind];
  const record = await change(w, text(words, FORGET), [entry("p1", kind, words, kind === "open" ? { note: ["Is this wanted?"] } : {}), withdrawal("p2", FORGET, ["p1", words])]);
  deepStrictEqual([row(record, "p1"), row(record, "p2"), record?.open?.filter(({ type }) => type === "undecided")], [["replaced"], ["withdrawal"], []]);
}));

// ---------- over several requests ----------
// The first request sets the limit under a heading, the second replaces it by D1.
const HEAD = "When a week ends";
const replacedBefore = async (w) => {
  const first = await change(w, `# ${HEAD}\n\n- ${NEVER}.\n`, [entry("p1", "context", HEAD), entry("p2", "limit", NEVER, { trigger: [{ text: HEAD, ref: "p1" }] })]);
  const second = await change(w, text(YEAR), [duty("p1", YEAR, ["L1"])]);
  return [{ ...first?.limits?.[0], from: "base" }, second];
};
test("R3-1 a limit is replaced in one request, its replacement is withdrawn in the next: it is back whole, under its old number, and the trace says so", inWorld(async (w) => {
  const [right, second] = await replacedBefore(w);
  const third = await withdraws(w, "D1");
  deepStrictEqual([holds(second), rests(second), third?.limits, third?.duties, row(third, "L1"), rests(third)], [[[], [`D1 ${YEAR}`]], [[`L1 ${NEVER}`, "D1", []]], [right], [], AGAIN, []]);
}));
test("R3-2 three other requests lie between: it rests in each record, the trace names it, and then it is back whole", inWorld(async (w) => {
  const [right] = await replacedBefore(w);
  const between = [];
  for (const words of [PRINT, MAIL, SAVE]) { const record = await adds(w, words); between.push([record?.limits, rests(record), row(record, "L1")]); }
  const last = await withdraws(w, "D1");
  deepStrictEqual([between, last?.limits, row(last, "L1")], [Array(3).fill([[], [[`L1 ${NEVER}`, "D1", []]], ["replaced"]]), [right], AGAIN]);
}));
test("R3-3 two duties replaced it; one is withdrawn in the third request, the other in the fourth: only then it is back", inWorld(async (w) => {
  await change(w, text(NEVER), [limit("p1", NEVER)]);
  await change(w, text(YEAR, EMPTY), [duty("p1", YEAR, ["L1"]), duty("p2", EMPTY, ["L1"])]);
  const third = await withdraws(w, "D1");
  const fourth = await withdraws(w, "D2");
  deepStrictEqual([holds(third), rests(third), holds(fourth)], [[[], [`D2 ${EMPTY}`]], [[`L1 ${NEVER}`, "D2", []]], [[`L1 ${NEVER}`], []]]);
}));
test("R3-4 the limit itself was withdrawn: it rests for good, no later change brings it back", inWorld(async (w) => {
  await change(w, text(NEVER, MAIL), [limit("p1", NEVER), duty("p2", MAIL)]);
  const records = [await withdraws(w, "L1"), await adds(w, PRINT), await withdraws(w, "D1")];
  deepStrictEqual(records.map((record) => [record?.limits, rests(record)]), Array(3).fill([[], [[`L1 ${NEVER}`, null, []]]]));
}));
test("R3-5 limit and replacement came in the same brief, the next request withdraws the replacement: the limit is back under the number it rested with", inWorld(async (w) => {
  const first = await change(w, text(NEVER, YEAR), [limit("p1", NEVER), duty("p2", YEAR, ["p1", NEVER])]);
  const second = await withdraws(w, "D1");
  deepStrictEqual([holds(first), rests(first), holds(second), row(second, "L1")], [[[], [`D1 ${YEAR}`]], [[`L1 ${NEVER}`, "D1", []]], [[`L1 ${NEVER}`], []], AGAIN]);
}));
test("R3-6 after it came back it is a limit of the base like any other", inWorld(async (w) => {
  const [right] = await replacedBefore(w);
  await withdraws(w, "D1");
  const record = await adds(w, PRINT);
  deepStrictEqual([record?.limits, row(record, "L1"), rests(record)], [[right], ["L1"], []]);
}));
test("R3-7 the duty that replaced it is replaced by another duty in a later request: the limit holds again beside that", inWorld(async (w) => {
  await replacedBefore(w);
  const record = await change(w, text(TWO), [duty("p1", TWO, ["D1"])]);
  deepStrictEqual([holds(record), row(record, "L1")], [[[`L1 ${NEVER}`], [`D2 ${TWO}`]], AGAIN]);
}));
test("R3-8 L2 replaced L1, then a duty replaces L2, then the duty is withdrawn: first L1 is back, then L2, and L1 rests again", inWorld(async (w) => {
  await change(w, text(NEVER), [limit("p1", NEVER)]);
  await change(w, text(WEEK), [limit("p1", WEEK, ["L1"])]);
  const third = await change(w, text(YEAR), [duty("p1", YEAR, ["L2"])]);
  const fourth = await withdraws(w, "D1");
  const fifth = await adds(w, PRINT);
  deepStrictEqual([holds(third)[0], rests(third), holds(fourth)[0], rests(fourth), row(fourth, "L1"), holds(fifth)[0], rests(fifth)],
    [[`L1 ${NEVER}`], [[`L2 ${WEEK}`, "D1", ["L1"]]], [`L2 ${WEEK}`], [[`L1 ${NEVER}`, "L2", []]], ["replaced"], [`L2 ${WEEK}`], [[`L1 ${NEVER}`, "L2", []]]]);
}));
test("R3-9 a limit that is back stands in the order of the numbers: L2 before L10", inWorld(async (w) => {
  const rooms = [..."ABCDEFGHIJ"].map((sign) => `Never enter room ${sign} at night`);
  await change(w, text(...rooms), rooms.map((words, index) => limit(`p${index + 1}`, words)));
  await change(w, text(PRINT), [duty("p1", PRINT, ["L2"])]);
  const record = await withdraws(w, "D1");
  deepStrictEqual(record?.limits?.map(({ id }) => id), ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8", "L9", "L10"]);
}));

test("R3-13 L2 is back and L1 rests again: the new row names passage and words of L2", inWorld(async (w) => {
  const first = await change(w, text(NEVER), [limit("p1", NEVER)]);
  await change(w, text(PRINT, WEEK), [duty("p1", PRINT), limit("p2", WEEK, ["L1"])]);
  await change(w, text(YEAR), [duty("p1", YEAR, ["L2"])]);
  const record = await withdraws(w, "D2");
  deepStrictEqual(record?.replaced?.filter(({ limit: one }) => one), [{ ref: "L1", words: NEVER, byRef: "p2", byWords: WEEK, by: "L2", limit: { ...first?.limits?.[0], from: "base", over: [] }, from: "base" }]);
}));

// A withdrawal is settled in its own request. Later nobody can take it back by name: the limit does not come back, and the person is told.
const BACK_AGAIN = "Forget that I withdrew it";
const withdrawn = async (w) => { await change(w, text(NEVER), [limit("p1", NEVER)]); await withdraws(w, "L1"); };
const answered = (...readings) => readings.map((reading) => says({ reading, beneficiary: [], goal: [] }));
test("R3-10 a later request withdraws the withdrawal, and the answer names the limit twice: hold, no record", inWorld(async (w) => {
  await withdrawn(w);
  const first = w.calls.length;
  w.model[first + 1] = answered([withdrawal("p1", BACK_AGAIN, ["L1"])])[0];
  const answer = await request(w, text(BACK_AGAIN), [withdrawal("p1", BACK_AGAIN, ["L1"])]);
  deepStrictEqual([brief(answer), answer?.record ?? null, w.calls.length - first], ["hold", null, 2]);
}));
test("R3-11 the second answer calls it open: the limit rests on, and an open point for the Gardener tells it", inWorld(async (w) => {
  await withdrawn(w);
  const first = w.calls.length;
  const note = "Is the limit wanted again?";
  w.model[first + 1] = answered([entry("p1", "open", BACK_AGAIN, { note: [note] })])[0];
  const record = await change(w, text(BACK_AGAIN), [withdrawal("p1", BACK_AGAIN, ["L1"])]);
  const told = record?.open?.filter(({ type }) => type === "undecided").map((one) => [one.ref, one.note, one.goesTo]);
  deepStrictEqual([record?.limits, rests(record), row(record, "L1"), told], [[], [[`L1 ${NEVER}`, null, []]], ["replaced"], [["p1", note, "gardener"]]]);
}));
test("R3-12 whoever wants the limit again says it again: it is a new limit beside the old one that rests", inWorld(async (w) => {
  await withdrawn(w);
  const record = await change(w, text(NEVER), [limit("p1", NEVER)]);
  deepStrictEqual([holds(record), rests(record)], [[[`L2 ${NEVER}`], []], [[`L1 ${NEVER}`, null, []]]]);
}));

// ---------- a duty that was replaced stays out ----------
const gone = (name, by) => ["replaced", `${name}: its replacement ${by} is withdrawn`];
test("R4-1 a duty of the base, a duty that replaces it, and that one is withdrawn: it stays out, and the trace says why", inWorld(async (w) => {
  await adds(w, MAIL);
  const record = await change(w, text(PRINT, FORGET), [duty("p1", PRINT, ["D1"]), withdrawal("p2", FORGET, ["p1", PRINT])]);
  deepStrictEqual([holds(record), row(record, "D1"), record?.replaced?.[0]], [[[], []], gone("D1", "p1"), { ref: "D1", words: MAIL, byRef: "p1", byWords: PRINT, by: null }]);
}));
test("R4-2 the same in one brief: the passages are named", inWorld(async (w) => {
  const record = await change(w, text(MAIL, PRINT, FORGET), [duty("p1", MAIL), duty("p2", PRINT, ["p1", MAIL]), withdrawal("p3", FORGET, ["p2", PRINT])]);
  deepStrictEqual([holds(record), row(record, "p1"), row(record, "p2")], [[[], []], gone("p1", "p2"), ["replaced"]]);
}));
test("R4-3 two duties replace it and one of them holds: nothing is said", inWorld(async (w) => {
  await adds(w, MAIL);
  const record = await change(w, text(PRINT, SAVE, FORGET), [duty("p1", PRINT, ["D1"]), duty("p2", SAVE, ["D1"]), withdrawal("p3", FORGET, ["p1", PRINT])]);
  deepStrictEqual([holds(record), row(record, "D1"), record?.replaced?.map(({ ref, byRef, by }) => [ref, byRef, by])], [[[], [`D2 ${SAVE}`]], ["replaced"], [["D1", "p1", null], ["D1", "p2", "D2"], ["p1", "p3", null]]]);
}));
test("R4-4 both are withdrawn: the last one is named", inWorld(async (w) => {
  await adds(w, MAIL);
  const record = await change(w, text(PRINT, SAVE, FORGET), [duty("p1", PRINT, ["D1"]), duty("p2", SAVE, ["D1"]), withdrawal("p3", FORGET, ["p1", PRINT], ["p2", SAVE])]);
  deepStrictEqual([holds(record), row(record, "D1")], [[[], []], gone("D1", "p2")]);
}));
test("R4-5 the withdrawal of a duty is taken back: the duty stays out, and the trace says why", inWorld(async (w) => {
  const record = await change(w, text(MAIL, FORGET, STAYS), [duty("p1", MAIL), withdrawal("p2", FORGET, ["p1", MAIL]), withdrawal("p3", STAYS, ["p2", FORGET])]);
  deepStrictEqual([holds(record), row(record, "p1")], [[[], []], gone("p1", "p2")]);
}));
test("R4-6 a third duty replaces the second: it stands in the place of the first, nothing is said", inWorld(async (w) => {
  const record = await change(w, text(MAIL, PRINT, SAVE), [duty("p1", MAIL), duty("p2", PRINT, ["p1", MAIL]), duty("p3", SAVE, ["p2", PRINT])]);
  deepStrictEqual([holds(record), row(record, "p1"), row(record, "p2")], [[[], [`D1 ${SAVE}`]], ["replaced"], ["replaced"]]);
}));
test("R4-7 a duty that was simply withdrawn: nothing is said", inWorld(async (w) => {
  await adds(w, MAIL);
  const record = await withdraws(w, "D1");
  deepStrictEqual([holds(record), row(record, "D1")], [[[], []], ["replaced"]]);
}));
test("R4-8 the replacement is withdrawn in a later request, with another one between: then it is said, and only once", inWorld(async (w) => {
  await adds(w, MAIL);
  await change(w, text(PRINT), [duty("p1", PRINT, ["D1"])]);
  const records = [await adds(w, SAVE), await withdraws(w, "D2"), await change(w, text("Bind the notes"), [duty("p1", "Bind the notes")])];
  deepStrictEqual([records.map((record) => row(record, "D1")), holds(records[1])], [[undefined, gone("D1", "D2"), undefined], [[], [`D3 ${SAVE}`]]]);
}));
test("R4-9 the replacement is replaced in a later request: nothing is said", inWorld(async (w) => {
  await adds(w, MAIL);
  await change(w, text(PRINT), [duty("p1", PRINT, ["D1"])]);
  const record = await change(w, text(SAVE), [duty("p1", SAVE, ["D2"])]);
  deepStrictEqual([holds(record), row(record, "D1"), row(record, "D2")], [[[], [`D3 ${SAVE}`]], undefined, ["replaced"]]);
}));
test("R4-10 D2 replaces D1, D3 replaces D2, then D3 is withdrawn, each in its own request: only D2 is named", inWorld(async (w) => {
  await adds(w, MAIL);
  await change(w, text(PRINT), [duty("p1", PRINT, ["D1"])]);
  await change(w, text(SAVE), [duty("p1", SAVE, ["D2"])]);
  const record = await withdraws(w, "D3");
  deepStrictEqual([holds(record), record?.trace?.flatMap(({ became }) => became).filter((one) => one.includes("its replacement"))], [[[], []], ["D2: its replacement D3 is withdrawn"]]);
}));
test("R5-1 the duty was replaced in an earlier brief and never had a number: its passage is named, with `(earlier brief)`", inWorld(async (w) => {
  await change(w, text(SAVE, MAIL, PRINT), [duty("p1", SAVE), duty("p2", MAIL), duty("p3", PRINT, ["p2", MAIL])]);
  const record = await withdraws(w, "D2");
  deepStrictEqual([holds(record), record?.trace?.flatMap(({ became }) => became).filter((one) => one.includes("its replacement"))], [[[], [`D1 ${SAVE}`]], ["p2 (earlier brief): its replacement D2 is withdrawn"]]);
}));

// ---------- beneficiary and goal of the base ----------
const DANA = { beneficiary: [{ text: "Dana", ref: "p1" }], goal: [{ text: "a tidy folder", ref: "p1" }] };
const KEPT = [DANA.beneficiary, DANA.goal].map((list) => list.map((one) => ({ ...one, from: "base" })));
const FIRST = "Save the notes for Dana, so that she has a tidy folder";
const both = (record) => [record?.beneficiary, record?.goal];
const asksFor = (record) => record?.open?.filter(({ concerns }) => ["beneficiary", "goal"].includes(concerns)).map(({ concerns }) => concerns);
const named = (w) => change(w, text(FIRST), [duty("p1", FIRST)], DANA);
const whole = (record, ref) => record?.trace?.find((one) => one.ref === ref);
test("R6-1 the changes name neither: both stay, marked as of the base, also two changes later, and nobody asks for them again", inWorld(async (w) => {
  const records = [await named(w), await adds(w, PRINT), await adds(w, MAIL)];
  deepStrictEqual([records.map(both), records.map(asksFor)], [[[DANA.beneficiary, DANA.goal], KEPT, KEPT], [[], [], []]]);
}));
test("R6-2 neither the base nor the answer names them: still empty, and still asked for", inWorld(async (w) => {
  await adds(w, MAIL);
  const record = await adds(w, PRINT);
  deepStrictEqual([both(record), asksFor(record)], [[[], []], ["beneficiary", "goal"]]);
}));
const [LEE, QUICK, KIM] = ["Print the notes for Lee", "Print the notes for a quick search", "Print the notes for Lee and Kim"];
const lee = [{ text: "Lee", ref: "p1" }];
test("R7-1 the change names another beneficiary: only the new one counts, the goal stays, and the trace shows old and new", inWorld(async (w) => {
  await named(w);
  const record = await change(w, text(LEE), [duty("p1", LEE)], { beneficiary: lee });
  deepStrictEqual([both(record), record?.trace, asksFor(record)], [[lee, KEPT[1]], [{ ref: "D1", became: ["D1"] }, { ref: "beneficiary", became: ["replaced"], old: ["Dana"], new: ["Lee"] }, { ref: "p1", became: ["D2"] }], []]);
}));
test("R7-2 the change names another goal: only the new one counts, the beneficiary stays, and the trace shows old and new", inWorld(async (w) => {
  await named(w);
  const quick = [{ text: "a quick search", ref: "p1" }];
  const record = await change(w, text(QUICK), [duty("p1", QUICK)], { goal: quick });
  deepStrictEqual([both(record), whole(record, "goal"), whole(record, "beneficiary"), asksFor(record)], [[KEPT[0], quick], { ref: "goal", became: ["replaced"], old: ["a tidy folder"], new: ["a quick search"] }, undefined, []]);
}));
test("R7-3 several old and new texts: all are shown, in their order", inWorld(async (w) => {
  const ANN = "Save the notes for Dana and Ann";
  await change(w, text(ANN), [duty("p1", ANN)], { beneficiary: [{ text: "Dana", ref: "p1" }, { text: "Ann", ref: "p1" }] });
  const record = await change(w, text(KIM), [duty("p1", KIM)], { beneficiary: [...lee, { text: "Kim", ref: "p1" }] });
  deepStrictEqual(whole(record, "beneficiary"), { ref: "beneficiary", became: ["replaced"], old: ["Dana", "Ann"], new: ["Lee", "Kim"] });
}));
test("R7-4 no row if the base named none, or if the text is the same", inWorld(async (w) => {
  await adds(w, MAIL);
  const second = await change(w, text(LEE), [duty("p1", LEE)], { beneficiary: lee });
  const third = await change(w, "Mail them to Lee.", [duty("p1", "Mail them to Lee")], { beneficiary: lee });
  deepStrictEqual([second, third].map((record) => [record?.beneficiary?.map((one) => one.text), whole(record, "beneficiary")]), [[["Lee"], undefined], [["Lee"], undefined]]);
}));

// ---------- a base in the old form ----------
// The base is changed and all its digests are made to fit. The same base without the change is accepted.
const refusesBase = (spoil, words) => inWorld(async (w) => {
  await change(w, text(NEVER, "Never mail a note", YEAR), [limit("p1", NEVER), limit("p2", "Never mail a note"), duty("p3", YEAR, ["p2", "Never mail a note"])]);
  const id = w.last?.requestId;
  const attempt = (edit) => {
    const { unit, digest: _digest, ...record } = structuredClone(w.value("record", id) ?? {});
    edit(record);
    const value = { unit, ...record, digest: sum(JSON.stringify(record)) };
    w.write("docs/base.json", JSON.stringify({ digest: sum(JSON.stringify(value)), value }));
    return request(w, text(PRINT), [duty("p1", PRINT)], {}, { baseline: value.digest, base: "docs/base.json" });
  };
  const right = brief(await attempt(() => {}));
  const wrong = await attempt(spoil);
  deepStrictEqual([right, wrong, words.filter((part) => !w.error?.includes(part))], ["accepted", REFUSED, []]);
});
test("O1-1 the base has the old schema: error that says so, nothing written", refusesBase((record) => { record.schema = 1; }, ["old form"]));
test("O1-2 a limit that rested is missing: error that names it", refusesBase((record) => { record.replaced = []; }, ["L2"]));
test("O1-3 a limit that was in force is missing: error that names it", refusesBase((record) => { record.limits = []; }, ["L1"]));
test("O1-4 a limit that rests has no number: error that names the missing one", refusesBase((record) => { for (const one of record.replaced ?? []) if (one.limit) one.limit.id = null; }, ["L2"]));
