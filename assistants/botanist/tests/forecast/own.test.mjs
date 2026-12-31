// The forecast inside the whole chain. SUBJECT has `chain` beside the three functions of the card. No test calls a model, and the
// signals file is one of the temporary project.
import { deepStrictEqual } from "node:assert";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { BEFORE, CLOSE, DOOR, HOLD, ID, KEY, NOW, ONE, SIGNALS, SIX, WORK, atDesk, both, briefWith, holds, lineOf, messageOf, ownerNoted, still, withdraw } from "./desk.help.mjs";
import { SAVE, box } from "./shapes.help.mjs";
import { REFUSED, fails } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const chainOf1 = JSON.parse(readFileSync(new URL("./chain.real.json", import.meta.url), "utf8"));
const conflictOf1 = JSON.parse(readFileSync(new URL("./conflict.real.json", import.meta.url), "utf8"));
const begunBy1 = JSON.parse(readFileSync(new URL("./begun.real.json", import.meta.url), "utf8"));
const savedBy1 = JSON.parse(readFileSync(new URL("./saved.real.json", import.meta.url), "utf8"));
const TIME = NOW.slice(0, 16).replace("T", " ");
const line = (used, estimate, done, id = ID) => ({ time: TIME, id, used, estimate, done, isPart: true });
const added = (w) => w.added().map(lineOf);
const linesIn = (answer) => (Array.isArray(answer?.forecast?.signals) ? answer.forecast.signals.map((text) => lineOf(`- ${String(text).replace(/^- /, "")}`)) : "signals is no list");
const ORDER_LIMITS = ["Lend a spare key.", "Leave the garden."];
const inRecord = (w, id) => w.value("record", "conflict", id);
const TWO_LIMITS = briefWith([SAVE], [DOOR, KEY]);

// ---------- the example of the card ----------
test("E1-1 six duties, four limits, estimate 60,000: the numbers, one signal line, and the run goes on to the reader", atDesk(async (w) => {
  const answer = await w.begin(program, { brief: SIX, fields: { estimate: 60000 } }); const { signals: _signals, ...rest } = answer?.forecast ?? {};
  deepStrictEqual([answer?.state, rest, w.pairs().length, added(w)], ["to-read", { certain: 24, atMost: 39, tokens: 175500, estimate: 60000, severalFrom: [] }, 24, [line(175500, 60000, 1)]]);
}));
test("E2-1 the same with `maxPairs` 10 beside the estimate: never `hold`, and nothing asks how the brief is to be cut", atDesk(async (w) => { const answer = await w.begin(program, { brief: SIX, fields: { estimate: 60000, maxPairs: 10 } }); deepStrictEqual([answer?.state, answer?.questions?.filter(({ from }) => from === "hold"), w.pairs().length], ["to-read", [], 24]); }));
test("M1-7 before `intent` is accepted there is no forecast", atDesk(async (w) => { w.at = { 1: fails() }; const answer = await w.begin(program, { brief: ONE }); deepStrictEqual([answer?.state, answer?.forecast, added(w)], ["waiting", null, []]); }));
test("M1-8 the rest of the answer is that of version 1, for the same order, with `lookedThrough: 0`", atDesk(async (w) => {
  const early = await w.begin(program, { brief: SIX }); const answer = await w.read(program, holds(early?.toRead ?? [])); const { requestId, about, state, next, station, counts, toRead, rules, limits, notes, lines, cost } = answer ?? {}; const before = chainOf1;
  deepStrictEqual({ requestId, about, state, next, station, counts, toRead, rules, limits, notes, lines, cost, questions: answer?.questions?.length }, { ...Object.fromEntries(["requestId", "about", "state", "next", "station", "counts", "toRead", "rules", "limits", "notes", "lines", "cost"].map((name) => [name, before[name]])), counts: { ...before.counts, lookedThrough: 0 }, questions: before.questions.length });
}));

test("M1-30 two limits of the order, nobody has decided: they are in the forecast, and as many pairs are asked", atDesk(async (w) => { const answer = await w.begin(program, { brief: ONE, exclusions: ORDER_LIMITS, denies: undefined }); deepStrictEqual([answer?.state, answer?.forecast?.certain, answer?.forecast?.atMost, w.pairs()], ["to-read", 3, 3, ["D1/L1", "D1/X1", "D1/X2"]]); }));
test("M1-31 the order has decided: only its prohibitions count", atDesk(async (w) => { const answer = await w.begin(program, { brief: ONE, exclusions: ORDER_LIMITS, denies: [{ id: "X1", action: "send", target: "the notes" }] }); deepStrictEqual([answer?.forecast?.certain, answer?.forecast?.atMost, w.pairs()], [2, 2, ["D1/L1", "D1/X1"]]); }));
test("M1-32 the order has decided that none holds for the assistant", atDesk(async (w) => { const answer = await w.begin(program, { brief: ONE, exclusions: ORDER_LIMITS, denies: [] }); deepStrictEqual([answer?.forecast?.certain, answer?.forecast?.atMost, w.pairs()], [1, 1, ["D1/L1"]]); }));
test("M1-33 the same duty twice: certain is what is asked, not more", atDesk(async (w) => { const answer = await w.begin(program, { brief: briefWith([SAVE, SAVE], [DOOR]) }); deepStrictEqual([answer?.forecast?.certain, answer?.forecast?.atMost, w.pairs()], [1, 3, ["D1/L1"]]); }));
for (const [index, [field, value]] of [["estimate", 0], ["estimate", 1.5], ["estimate", "60000"], ["maxPairs", 0], ["maxPairs", "10"]].entries()) test(`D1-${index + 6} ${field} is ${JSON.stringify(value)}: refused before the first file`, atDesk(async (w) => { const answer = await w.begin(program, { brief: ONE, fields: { [field]: value } }); deepStrictEqual([answer, String(w.error).includes(`packet: fields.${field} is a whole number from 1`)], [REFUSED, true]); }));

// ---------- never a stop because of a number ----------
test("N1-1 more pairs than `maxPairs`: all are asked, one signal", atDesk(async (w) => { const answer = await w.begin(program, { brief: TWO_LIMITS, fields: { maxPairs: 1 } }); deepStrictEqual([answer?.state, w.pairs(), added(w)], ["to-read", ["D1/L1", "D1/L2"], [line(13500, 3500, 1)]]); }));
test("N1-2 61 pairs and no number in the order: no `hold`, the first pair is asked", atDesk(async (w) => {
  w.at = { 4: fails() }; const answer = await w.begin(program, { brief: briefWith([box(1)], Array.from({ length: 61 }, (_, index) => `Lend out key ${index + 1}`)) });
  deepStrictEqual([answer?.forecast?.certain, w.pairs().length, answer?.state, answer?.questions], [61, 1, "waiting", []]);
}));
test("N1-3 the used tokens are far above the estimate: every step is still done", atDesk(async (w) => { w.each = 50000; const answer = await w.begin(program, { brief: ONE, fields: { estimate: 1000 } }); const end = await w.read(program, holds(answer?.toRead ?? [])); deepStrictEqual([answer?.state, w.asked().length, end?.state], ["to-read", 4, "ready"]); }));

// ---------- the signal line ----------
test("M3-4 not above twice the estimate, and never reached: no line", atDesk(async (w) => { const answer = await w.begin(program, { brief: ONE, fields: { estimate: 6000 } }); deepStrictEqual([answer?.state, answer?.forecast?.tokens, w.signals()], ["to-read", 10000, BEFORE]); }));
test("M3-5 `signals` is the list of the lines written, empty without one", atDesk(async (w) => { const loud = await w.begin(program, { brief: ONE, fields: { estimate: 3000 } }); const quiet = await w.begin(program, { id: "job-7", brief: ONE, fields: { estimate: 6000 } }); deepStrictEqual([linesIn(loud), linesIn(quiet)], [[line(10000, 3000, 1)], []]); }));
test("M4-8 the used tokens reach twice the estimate with the last answer: a line, although nothing is asked after it", atDesk(async (w) => { w.each = 5000; await w.begin(program, { brief: ONE, fields: { estimate: 10000 } }); deepStrictEqual(added(w), [line(20000, 10000, 4)]); }));
test("M4-9 the forecast has taken the first doubling, the used tokens write at the next one", atDesk(async (w) => { w.each = 5000; await w.begin(program, { brief: ONE, fields: { estimate: 3000 } }); deepStrictEqual(added(w), [line(10000, 3000, 1), line(15000, 3000, 3)]); }));
test("M4-10 the line is there as soon as it is due, also when the run then has to wait", atDesk(async (w) => { w.each = 5000; w.at = { 4: fails() }; const answer = await w.begin(program, { brief: ONE, fields: { estimate: 7000 } }); deepStrictEqual([answer?.state, added(w)], ["waiting", [line(15000, 7000, 3)]]); }));
test("D1-5 no estimate: nothing at the forecast, and a line at twice the forecast", atDesk(async (w) => { w.each = 5000; const answer = await w.begin(program, { brief: ONE }); deepStrictEqual([answer?.forecast?.estimate, added(w)], [null, [line(20000, 10000, 4)]]); }));
test("M4-11 nobody knows the usage: the signal of the forecast stays, none comes from the used tokens, and the run goes on", atDesk(async (w) => { w.isUnknown = true; const answer = await w.begin(program, { brief: ONE, fields: { estimate: 3000 } }); deepStrictEqual([answer?.state, added(w)], ["to-read", [line(10000, 3000, 1)]]); }));
test("N3-1 `continue` twice after a call without answer: still one line", atDesk(async (w) => {
  w.at = { 2: fails() }; const first = await w.begin(program, { brief: ONE, fields: { estimate: 3000 } }); const atOnce = added(w); w.forget(); const second = await w.go(program); await w.go(program);
  deepStrictEqual([first?.state, atOnce, second?.state, added(w)], ["waiting", [line(10000, 3000, 1)], "to-read", [line(10000, 3000, 1)]]);
}));
test("N3-2 the same order started again: still one line", atDesk(async (w) => { const order = { brief: ONE, fields: { estimate: 3000 } }; await w.begin(program, order); const again = await w.begin(program, order); deepStrictEqual([again?.state, added(w)], ["to-read", [line(10000, 3000, 1)]]); }));
test("N3-3 the process ends right after the line was written: `continue` does not write it again", atDesk(async (w) => { const isDead = await w.endWithTheLine(program, { brief: ONE, fields: { estimate: 3000 } }); const answer = await w.go(program); deepStrictEqual([isDead, answer?.state, added(w)], [true, "to-read", [line(10000, 3000, 1)]]); }));
test("N3-4 `status` writes nothing and gives the same forecast", atDesk(async (w) => { const answer = await w.begin(program, { brief: ONE, fields: { estimate: 3000 } }); const before = w.all(); const seen = await w.status(program); deepStrictEqual([seen?.forecast, w.all() === before, typeof seen?.forecast], [answer?.forecast, true, "object"]); }));
test("N4-1 every line has exactly the form of the rule, so no word of the brief stands in it", atDesk(async (w) => { w.each = 5000; await w.begin(program, { brief: HOLD, fields: { estimate: 2000 } }); const all = w.added(); deepStrictEqual([all.length > 0, all.map(lineOf).filter((one) => typeof one === "string")], [true, []]); }));
test("D2-1 no folder of the loop alarm: the line is a note in the answer, nothing is made, the run works on", atDesk(async (w) => { const answer = await w.begin(program, { brief: ONE, fields: { estimate: 3000 } }); deepStrictEqual([answer?.state, w.notedLines(answer).map(lineOf), w.files(".local/loop-alarm").size], ["to-read", [line(10000, 3000, 1)], 0]); }, { signals: null }));
test("D2-2 the folder is there, the file is not: the same, and the file is not made", atDesk(async (w) => { w.write(".local/loop-alarm/RULE.md", "The rule.\n"); const answer = await w.begin(program, { brief: ONE, fields: { estimate: 3000 } }); deepStrictEqual([answer?.state, w.notedLines(answer).map(lineOf), w.signals()], ["to-read", [line(10000, 3000, 1)], null]); }, { signals: null }));
test("D2-3 the note comes with every answer of the request, once each, and counts as no written line", atDesk(async (w) => { const first = await w.begin(program, { brief: ONE, fields: { estimate: 3000 } }); const all = [first, await w.go(program), await w.status(program)]; deepStrictEqual(all.map((answer) => [answer?.notes?.filter(({ type }) => type === "signal").length, w.notedLines(answer).length, answer?.forecast?.signals]), all.map(() => [1, 1, []])); }, { signals: null }));
// ---------- a limit that stands in another one ----------
test("E3-1 one question with both ids and both texts, and both limits stay as they are", atDesk(async (w) => {
  const answer = await w.whole(program, { brief: HOLD });
  deepStrictEqual([still(answer), answer?.limits?.map(({ id, text }) => [id, text]), w.value("record", "intent")?.limits.map(({ id, words }) => [id, words])], [[[["L1", "L2"], [CLOSE, WORK].sort()]], [["L1", WORK], ["L2", CLOSE]], [["L1", WORK], ["L2", CLOSE]]]);
}));
test("N5-1 its pairs are not asked, all else is; the run ends with `questions`, never `ready`", atDesk(async (w) => { const early = await w.begin(program, { brief: HOLD }); const answer = await w.read(program, holds(early?.toRead ?? [])); deepStrictEqual([early?.state, w.pairs(), answer?.state, answer?.counts?.ready], ["to-read", ["D1/L2"], "questions", 0]); }));
test("N5-5 the record of `conflict` shows the pair as held, and names the two limits", atDesk(async (w) => { await w.whole(program, { brief: HOLD }); const record = inRecord(w); const text = JSON.stringify(record?.nested ?? null); deepStrictEqual([record?.pairs?.map(({ a, b, answer }) => [a, b, answer === "held"]), ["L1", "L2"].map((id) => text.includes(`"${id}"`))], [[["D1", "L1", true], ["D1", "L2", false]], [true, true]]); }));
test("N5-6 no limit stands in another one: the record has no `nested`, and no pair is held", atDesk(async (w) => { await w.whole(program, { brief: TWO_LIMITS }); const record = inRecord(w); deepStrictEqual([Boolean(record) && "nested" in record, record?.pairs?.some(({ answer }) => answer === "held")], [false, false]); }));
test("N5-7 a request that version 1 began is finished as it began: all its pairs are asked, none is held", atDesk(async (w) => { w.put1(begunBy1); const answer = await w.go(program); const asked = w.pairs(); await w.read(program, holds(answer?.toRead ?? [])); deepStrictEqual([answer?.state, asked, inRecord(w)?.pairs?.map(({ a, b, answer: said }) => [a, b, said === "held"])], ["to-read", ["D1/L2"], [["D1", "L1", false], ["D1", "L2", false]]]); }));
test("N5-2 no rule says that it keeps the uncertain limit, and the duty has not arrived", atDesk(async (w) => { const answer = await w.whole(program, { brief: HOLD }); deepStrictEqual([answer?.rules?.map(({ id, state, keeps }) => [id, state === "ready", keeps.map(({ limit }) => limit)]), answer?.lines?.find(({ id }) => id === "D1")?.state], [[["D1", false, ["L2"]]], "waiting"]); }));
test("N5-3 two such limits and no duty: not `ready` either", atDesk(async (w) => { const answer = await w.whole(program, { brief: briefWith([], [WORK, CLOSE]) }); deepStrictEqual([answer?.state, still(answer)?.length], ["questions", 1]); }));
test("N5-4 a finished run of version 1 had compared the pair: in the next order it waits all the same", atDesk(async (w) => { w.put1(savedBy1); w.put("record", conflictOf1, "conflict", ID); const answer = await w.nextWhole(program); deepStrictEqual([answer?.state, still(answer)?.length, answer?.counts?.ready, w.pairs()], ["questions", 1, 0, []]); }));
test("M5-13 one of the two is by the owner: the note `owner` stands with the question", atDesk(async (w) => { const answer = await w.whole(program, { brief: { messages: [...briefWith([SAVE], [CLOSE]).messages, messageOf("gardener", [WORK])] } }); deepStrictEqual([still(answer)?.length, ownerNoted(answer)], [1, true]); }));
test("M5-14 neither is by the owner: no such note", atDesk(async (w) => { const answer = await w.whole(program, { brief: briefWith([SAVE], [WORK, CLOSE], "gardener") }); deepStrictEqual([still(answer)?.length, ownerNoted(answer)], [1, false]); }));
test("M5-15 the answer `both`: the question does not come again, the pair is asked, then `ready`", atDesk(async (w) => { await w.whole(program, { brief: HOLD }); w.forget(); const answer = await w.nextWhole(program, { fields: both("L1", "L2") }); deepStrictEqual([still(answer), w.pairs(), answer?.state, answer?.limits?.map(({ id }) => id)], [[], ["D1/L1"], "ready", ["L1", "L2"]]); }));
test("M5-16 the answer `withdraw`: the other limit stays, nothing is compared again, `ready`", atDesk(async (w) => { await w.whole(program, { brief: HOLD }); w.forget(); const answer = await w.nextWhole(program, { brief: withdraw(WORK) }); deepStrictEqual([still(answer), w.pairs(), answer?.state, answer?.limits?.map(({ id }) => id)], [[], [], "ready", ["L2"]]); }));
test("M5-17 the wider limit comes in a later order: the older one is asked about", atDesk(async (w) => { const first = await w.whole(program, { brief: briefWith([SAVE], [WORK]) }); const answer = await w.nextWhole(program, { brief: { messages: [messageOf("owner", [CLOSE])] } }); deepStrictEqual([first?.state, still(answer), answer?.state], ["ready", [[["L1", "L2"], [CLOSE, WORK].sort()]], "questions"]); }));
