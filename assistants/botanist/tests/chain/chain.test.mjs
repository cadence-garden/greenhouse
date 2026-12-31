// One card in, one answer out. Written from card.md only.
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { ASK_PLACE, CASE, CLASH, DELETE, FIELDS, HALL, ID, NEXT, NOTHING_NEW, PRINT, SMALL, SMALL_KEYS, TO_WHOEVER, UNDECIDED, holds, inChain, lines, noIds, notes, plainOf, readAs, sentences, stopped } from "./chain.help.mjs";
import { BAD, KEEP, POST, ROOM, S1, S2, SAVE, SEND, SUMMARY, UPDATE, WHAT, box, clash, digestOf, lacks } from "./shapes.help.mjs";
import { REFUSED, USAGE, fails, readAll } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const SECOND = { id: "job-2", previous: ID, base: ID };
const small = { brief: SMALL };
const names = (answer) => answer?.toRead?.map(({ a, b }) => `${a}/${b}`);
const FOREIGN_BRIEF = { messages: [...sentences(SAVE).messages, { by: "other", text: "Nothing leaves the house." }] };
const FOREIGN = { from: "conflict", for: ["L1"], question: "This limit does not come from you. Does it hold?", texts: [], case: null };

// ---------- the case of the card ----------
test("M1-1 the first order of the card, after the reader: state, next step, station, counts, lines", inChain(async (w) => {
  const [answer] = await w.both(program);
  deepStrictEqual([answer?.requestId, answer?.about, ...stopped(answer), answer?.station, answer?.counts, lines(answer)], [ID, "The Archivist", "questions", NEXT.questions, "conflict", { duties: 6, limits: 2, ready: 4, lookedThrough: 0, waiting: 1, blocked: 1 }, { D1: "arrived", D2: "arrived", D3: "arrived", D4: "arrived", D5: "waiting", D6: "waiting", L1: "arrived", L2: "arrived" }]);
}));
test("M3-1 its questions: exactly two, the place of D5 and the pair D6 with L2, numbered", inChain(async (w) => { const [answer] = await w.both(program); deepStrictEqual(answer?.questions?.map(plainOf), [{ id: "Q1", ...ASK_PLACE }, { id: "Q2", ...CLASH }]); }));
test("M1-2 the second order names the place and takes D6 back: `ready` after the reader, and nothing earlier", inChain(async (w) => {
  const [, second] = await w.both(program); const answer = await w.read(program, holds(second?.toRead ?? []), "job-2");
  deepStrictEqual([...stopped(second), names(second), ...stopped(answer), noIds(answer), lines(answer), answer?.counts], ["to-read", NEXT.reader, ["D1/D7", "D2/D7", "D3/D7", "D7/L1", "D7/L2"], "ready", NEXT.ready, [], { D1: "arrived", D2: "arrived", D3: "arrived", D4: "arrived", D7: "arrived", L1: "arrived", L2: "arrived" }, { duties: 5, limits: 2, ready: 5, lookedThrough: 0, waiting: 0, blocked: 0 }]);
}));
test("M5-1 what both orders cost: the second pays only for the changed duty and its pairs", inChain(async (w) => {
  const [first, second] = await w.both(program);
  deepStrictEqual([first?.cost, second?.cost, w.calls.length], [{ calls: 33, repeated: 0, carried: 0, input: 66000, output: 23100 }, { calls: 8, repeated: 0, carried: 17, input: 16000, output: 5600 }, 8]);
}));

// ---------- one call, three units ----------
test("M1-3 one `start` asks for all three units, in this order, up to the reader", inChain(async (w) => { const answer = await w.begin(program, small); deepStrictEqual([w.asked(), ...stopped(answer), names(answer), answer?.station], [SMALL_KEYS, "to-read", NEXT.reader, ["D1/L1"], "evidence"]); }));
test("M1-4 the answer has always the same fields: waiting, to read, ready", inChain(async (w) => {
  w.at = { 1: fails() }; const seen = [await w.begin(program, small)]; w.forget(); seen.push(await w.go(program)); seen.push(await w.read(program, holds(seen[1]?.toRead ?? [])));
  deepStrictEqual([seen.map((one) => one?.state), seen.map((one) => Object.keys(one ?? {}).sort())], [["waiting", "to-read", "ready"], [FIELDS, FIELDS, FIELDS]]);
}));
test("M1-5 before `intent` has a record: nothing is known, all lists are empty", inChain(async (w) => {
  w.at = { 1: fails() }; const answer = await w.begin(program, small); const { requestId: _id, about, next: _next, state, ...rest } = answer ?? {};
  deepStrictEqual([about, state, rest], ["The Archivist", "waiting", { station: null, counts: { duties: 0, limits: 0, ready: 0, lookedThrough: 0, waiting: 0, blocked: 0 }, questions: [], toRead: [], rules: [], limits: [], notes: [], lines: [], cost: { calls: 0, repeated: 0, carried: 0, input: 0, output: 0 }, files: [], forecast: null, looked: null }]);
}));
test("M1-6 `rules` and `limits` are those of the record of `conflict`, unchanged; empty before it", inChain(async (w) => { const early = await w.begin(program, small); const answer = await w.read(program, holds(early?.toRead ?? [])); const { rules, limits } = w.value("record", "conflict") ?? {}; deepStrictEqual([early?.rules, early?.limits, answer?.rules, answer?.limits, rules?.length], [[], [], rules, limits, 1]); }));
test("M1-7 `files`: the records there are, with their digests", inChain(async (w) => {
  const early = await w.begin(program, small); const answer = await w.read(program, holds(early?.toRead ?? [])); const right = ["intent", "evidence", "conflict"].map((station) => ({ station, path: `.local/botanist/${station}/${ID}/record.json`, digest: w.value("record", station)?.digest }));
  deepStrictEqual([early?.files, answer?.files], [right.slice(0, 2), right]);
}));
test("M1-8 the reader named in the packet, else the Gardener", inChain(async (w) => { const answer = await w.begin(program, { ...small, fields: { reader: undefined } }); deepStrictEqual(stopped(answer), ["to-read", "Give toRead to gardener, then call read."]); }));
test("M1-9 `toRead` is given as `conflict` gives it, and `read` takes the answers in parts", inChain(async (w) => {
  const first = await w.begin(program, { brief: sentences(SAVE, HALL) }); const list = first?.toRead ?? []; const more = await w.begin(program, { id: "job-5", brief: sentences(SAVE, HALL, "Delete no note") }); const readings = holds(more?.toRead ?? []);
  const part = await w.read(program, readings.slice(0, 1), "job-5"); const end = await w.read(program, readings.slice(1), "job-5");
  deepStrictEqual([Object.keys(list[0] ?? {}), names(more), stopped(part), names(part), stopped(end)], [["a", "b", "questionDigest", "rules", "lines", "cases"], ["D1/D2", "D1/L1", "D2/L1"], ["to-read", NEXT.reader], ["D1/L1", "D2/L1"], ["ready", NEXT.ready]]);
}));
test("M1-10 the reader does not agree: the pair becomes a question", inChain(async (w) => { const early = await w.begin(program, small); const answer = await w.read(program, holds(early?.toRead ?? [], { holds: false, reason: "It overwrites." })); deepStrictEqual([...stopped(answer), noIds(answer)?.map((one) => [one.question, one.for]), answer?.counts?.blocked], ["questions", NEXT.questions, [["Which of these two holds?", ["D1", "L1"]]], 1]); }));

// ---------- the state, and that `ready` never comes too early ----------
test("M2-1 a call fails at each unit: `waiting`, nobody is asked further, and `continue` goes on", inChain(async (w) => {
  const seen = [];
  for (const [index, key] of SMALL_KEYS.entries()) { w.forget(); w.at = { [index ? 2 : 1]: fails(Object.assign(new Error("x"), { code: "CALL_NO_ANSWER_IN_TIME" })) }; const answer = await (index ? w.go(program) : w.begin(program, small)); seen.push([answer?.state, /^Call continue later: .*CALL_NO_ANSWER_IN_TIME/.test(answer?.next), answer?.station, w.asked().at(-1) === key]); }
  w.forget(); const last = await w.go(program);
  deepStrictEqual([seen, last?.state, w.asked()], [[["waiting", true, null, true], ["waiting", true, "intent", true], ["waiting", true, "intent", true], ["waiting", true, "evidence", true]], "to-read", SMALL_KEYS.slice(3)]);
}));
test("M2-2 `intent` refused twice: `hold`, the faults are told, no other unit begins", inChain(async (w) => {
  w.say["intent "] = [() => ({ nothing: 1 }), () => ({ nothing: 2 })]; const answer = await w.begin(program, small); const [one, ...others] = noIds(answer) ?? [];
  deepStrictEqual([answer?.state, /^Give a new order: \S/.test(answer?.next), answer?.station, answer?.rules, answer?.counts, [one?.from, one?.for, /shape/.test(one?.question), one?.texts, one?.case], others, w.calls.length], ["hold", true, null, [], { duties: 0, limits: 0, ready: 0, lookedThrough: 0, waiting: 0, blocked: 0 }, ["hold", [], true, [], null], [], 2]);
}));
const THREE = { brief: sentences(SAVE, HALL, "Delete no note"), fields: { maxPairs: 2 } };
test("M2-3 more pairs than `maxPairs`: no `hold` and no question about it, every pair is asked, and the run goes on to `ready`", inChain(async (w) => {
  const answer = await w.begin(program, THREE); const end = await w.read(program, holds(answer?.toRead ?? []));
  deepStrictEqual([...stopped(answer), answer?.station, noIds(answer), w.asked().filter((key) => key.startsWith("conflict")), stopped(end)], ["to-read", NEXT.reader, "evidence", [], ["conflict D1/D2", "conflict D1/L1", "conflict D2/L1"], ["ready", NEXT.ready]]);
}));
const heldBy1 = JSON.parse(readFileSync(new URL("./hold.real.json", import.meta.url), "utf8"));
test("M2-9 a request that version 1 stopped because of too many pairs: `continue` finishes it, one pair at a time, nothing is paid twice", inChain(async (w) => {
  for (const [name, text] of Object.entries(heldBy1)) w.write(name, text);
  const answer = await w.go(program); const asked = w.asked(); const end = await w.read(program, holds(answer?.toRead ?? []));
  deepStrictEqual([answer?.state, asked, stopped(end)], ["to-read", ["conflict D1/D2", "conflict D1/L1", "conflict D2/L1"], ["ready", NEXT.ready]]);
}));
test("M2-4 the next order after one whose pairs nobody has read: nothing of `evidence` is paid again", inChain(async (w) => {
  await w.begin(program, THREE); w.forget(); const second = await w.begin(program, { ...SECOND, brief: NOTHING_NEW }); const answer = await w.read(program, holds(second?.toRead ?? []), "job-2");
  deepStrictEqual([second?.state, w.asked(), second?.cost?.calls, second?.cost?.carried, stopped(answer), answer?.lines?.length], ["to-read", ["intent ", "conflict D1/D2", "conflict D1/L1", "conflict D2/L1"], 4, 4, ["ready", NEXT.ready], 3]);
}));
test("N2-1 `ready` is not said before the reader has answered, although every pair is compatible", inChain(async (w) => { const answer = await w.begin(program, small); deepStrictEqual([answer?.state, (await w.status(program))?.state, (await w.go(program))?.state], ["to-read", "to-read", "to-read"]); }));
test("N2-2 two wishes that exclude each other are still open: `questions`, although every duty is ready", inChain(async (w) => {
  const answer = await w.whole(program, { brief: sentences(SAVE, "Perhaps it tags the notes") }); deepStrictEqual([...stopped(answer), answer?.counts, noIds(answer)], ["questions", NEXT.questions, { duties: 1, limits: 0, ready: 1, lookedThrough: 0, waiting: 0, blocked: 0 }, [{ from: "intent", for: ["p2"], question: UNDECIDED, texts: [], case: null }]]);
}));
test("N2-3 a duty waits for a missing fact: `questions`", inChain(async (w) => { w.say["conflict D1/L1"] = [lacks]; const answer = await w.whole(program, small); deepStrictEqual([...stopped(answer), noIds(answer), answer?.counts?.waiting], ["questions", NEXT.questions, [{ from: "conflict", for: ["D1", "L1"], question: "Nobody says who Dana is.", texts: [], case: null }], 1]); }));
test("M2-5 somebody else's limit beside ready duties: `ready`; the limit is in force, its line waits, its question stands", inChain(async (w) => { const answer = await w.whole(program, { brief: FOREIGN_BRIEF }); deepStrictEqual([...stopped(answer), noIds(answer), lines(answer), answer?.limits?.map((one) => one.id)], ["ready", NEXT.ready, [FOREIGN], { D1: "arrived", L1: "waiting" }, ["L1"]]); }));
test("M2-6 exclusions and nothing said about `denies`: `ready`, with the question; they hold as limits meanwhile", inChain(async (w) => {
  const answer = await w.whole(program, { brief: sentences(SAVE), exclusions: ["Buying things", "Changing others"], denies: undefined });
  deepStrictEqual([...stopped(answer), noIds(answer), answer?.limits?.map((one) => one.id), Object.keys(lines(answer))], ["ready", NEXT.ready, [{ from: "evidence", for: [], question: "Do these limits hold for the job only, or for the assistant too?", texts: ["Buying things", "Changing others"], case: null }], ["X1", "X2"], ["D1"]]);
}));
test("M2-7 a brief without duty and limit: one question, nothing after `intent` is begun", inChain(async (w) => {
  const answer = await w.begin(program, { brief: NOTHING_NEW }); deepStrictEqual([...stopped(answer), noIds(answer), answer?.station, w.asked(), w.files(".local/botanist/evidence").size, await w.status(program)], ["questions", NEXT.questions, [{ from: "intent", for: [], question: "The brief holds no duty and no limit. What is the assistant to do?", texts: [], case: null }], "intent", ["intent "], 0, answer]);
}));
test("M2-8 `status` of a run that was stopped: `waiting`, stopped", inChain(async (w) => {
  await w.begin(program, small); const seen = [];
  w.remove(w.place("conflict-D1_L1-1-check", "conflict"));
  for (const [unit, name] of [["conflict", "conflict-D1_L1-1"], ["conflict", "conflict"], ["conflict", "order"], ["evidence", "record"]]) { w.remove(w.place(name, unit)); seen.push(stopped(await w.status(program))); }
  deepStrictEqual(seen, seen.map(() => ["waiting", NEXT.stopped])); deepStrictEqual(seen.length, 4);
}));

// ---------- a record that does not fit ----------
const spoiled = (unit, change, id, right) => inChain(async (w) => {
  const early = await w.begin(program, { brief: sentences(SAVE, HALL, "Delete no note") });
  if (unit === "conflict") await w.read(program, holds(early?.toRead ?? []));
  w.exchange(unit, change, digestOf);
  if (unit === "evidence") for (const [name] of w.files(".local/botanist/conflict")) w.remove(name);
  let answer = await w.go(program); if (answer?.state === "to-read") answer = await w.read(program, holds(answer.toRead));
  // An error of a unit is as good as `fault`: nobody goes on building. Everything else would hide the loss.
  const isError = typeof answer === "string" && answer.startsWith("refused");
  deepStrictEqual(isError ? right : [answer?.state, answer?.next, answer?.lines?.find((one) => one.id === id)?.state], right);
});
const FAULT = (state) => ["fault", NEXT.fault, state];
const drop = (field, id) => (record) => ({ ...record, [field]: record[field].filter((one) => one.id !== id) });
test("D1-1 a limit is lost in the record of `evidence`: `fault`, never `ready`", spoiled("evidence", drop("limits", "L1"), "L1", FAULT("lost")));
test("D1-2 a duty has no row any more", spoiled("evidence", (record) => ({ ...record, rows: record.rows.filter((row) => row.serves !== "D2") }), "D2", FAULT("lost")));
test("D1-3 a limit is lost in the record of `conflict`: `fault`, and its line still names it", spoiled("conflict", drop("limits", "L1"), "L1", FAULT("lost")));
test("D1-4 a rule is lost", spoiled("conflict", drop("rules", "D2"), "D2", FAULT("lost")));
test("D1-5 a pair is lost", spoiled("conflict", (record) => ({ ...record, pairs: record.pairs.slice(1) }), "L1", FAULT("arrived")));
test("D1-6 a rule serves a duty nobody gave", spoiled("conflict", (record) => ({ ...record, rules: record.rules.map((rule, index) => (index ? rule : { ...rule, serves: [...rule.serves, "D9"] })) }), "L1", FAULT("arrived")));
test("N1-1 a letter changed in a record: never `ready`", inChain(async (w) => {
  const early = await w.begin(program, small); await w.read(program, holds(early?.toRead ?? [])); const seen = [];
  for (const unit of ["intent", "evidence", "conflict"]) { const bytes = w.bytes("record", unit); w.write(w.place("record", unit), bytes.replace("Delete no note", "Delete my note")); const answer = await w.status(program); seen.push(answer === REFUSED || answer?.state === "fault"); w.write(w.place("record", unit), bytes); }
  deepStrictEqual([seen, (await w.status(program))?.state], [[true, true, true], "ready"]);
}));
test("N1-5 the saved order of the chain is changed by hand: refused, not another line of requests", inChain(async (w) => { await w.whole(program, small); await w.begin(program, { ...SECOND, brief: NOTHING_NEW }); w.forget(); const place = w.place("order", "chain", "job-2"); w.write(place, w.bytes("order", "chain", "job-2").replace(/"previous": *"job-1"/, '"previous":null')); const seen = [await w.status(program, "job-2"), await w.go(program, "job-2")]; deepStrictEqual(seen, [REFUSED, REFUSED]); }));
test("D1-7 lost and still to be read, with an open question: `fault` comes first", inChain(async (w) => {
  await w.begin(program, { brief: sentences(SAVE, PRINT, "Delete no note") }); w.exchange("evidence", drop("limits", "L1"), digestOf); for (const [name] of w.files(".local/botanist/conflict")) w.remove(name);
  const answer = await w.go(program); const isError = typeof answer === "string" && answer.startsWith("refused"); deepStrictEqual(isError ? ["fault", NEXT.fault] : stopped(answer), ["fault", NEXT.fault]);
}));
test("N3-1 a second order whose units have not begun: the rules, limits and files of the first are not shown, its lines are outdated", inChain(async (w) => {
  await w.whole(program, small); w.forget(); w.at = { 2: fails() }; const answer = await w.begin(program, { ...SECOND, brief: sentences(HALL) });
  deepStrictEqual([answer?.state, answer?.station, answer?.rules, answer?.limits, lines(answer), answer?.files?.map((one) => one.station), answer?.counts], ["waiting", "intent", [], [], { D1: "stale", D2: "stale", L1: "stale" }, ["intent"], { duties: 2, limits: 1, ready: 0, lookedThrough: 0, waiting: 2, blocked: 0 }]);
}));
test("N6-1 every limit has its line in every state after `intent`", inChain(async (w) => {
  const seen = []; const brief = { messages: [...sentences(SAVE, "Delete no note").messages, { by: "other", text: "Nothing leaves the house." }] };
  w.at = { 2: fails() }; seen.push(await w.begin(program, { brief, fields: { maxPairs: 1 } })); w.forget(); seen.push(await w.go(program)); w.say["conflict D1/L1"] = [clash]; seen.push(await w.begin(program, { id: "job-7", brief })); seen.push(await w.read(program, holds(seen[2]?.toRead ?? []), "job-7"));
  deepStrictEqual([seen.map((one) => one?.state), seen.map((one) => [one?.counts?.limits, lines(one).L1, lines(one).L2])], [["waiting", "to-read", "to-read", "questions"], [[2, "next", "next"], [2, "next", "next"], [2, "next", "next"], [2, "arrived", "waiting"]]]);
}));

// ---------- a record of `conflict` that contradicts itself (card-chain-guard.md) ----------
const RULE = "The record of conflict contradicts itself: ";
// The record is made by the real programs, one place is changed, the sums fit. An error instead of an answer is right too.
const against = (brief, change, right, op = "status") => inChain(async (w) => {
  const early = await w.begin(program, { brief }); const sound = early?.state === "to-read" ? await w.read(program, holds(early.toRead)) : early;
  w.exchange("conflict", change, digestOf); const answer = await (op === "status" ? w.status(program) : w.go(program));
  const isError = typeof answer === "string" && answer.startsWith("refused"); const told = notes(answer, "fault");
  deepStrictEqual([typeof sound?.state, sound?.state === "fault", notes(sound, "fault")], ["string", false, []]);
  if (!isError) deepStrictEqual([...stopped(answer), told?.map((one) => one.for), told?.every(({ text }, index) => text.startsWith(`${RULE}${right[index]?.[0]} is ready, but `) && text.endsWith(" is not.") && right[index].slice(1).every((id) => text.includes(id)))], ["fault", NEXT.fault, right.map(([id]) => [id]), true]);
});
const LIMITED = sentences(SAVE, "Delete no note");
const readyRule = (id) => (record) => ({ ...record, rules: record.rules.map((rule) => (rule.id === id ? { ...rule, state: "ready" } : rule)) });
const answered = (a, b, answer) => (record) => ({ ...record, pairs: record.pairs.map((pair) => (pair.a === a && pair.b === b ? { ...pair, answer } : pair)) });
test("N7-1 the rule is ready, its row still waits", against(sentences(SAVE, PRINT), readyRule("D2"), [["D2", "R2"]]));
test("N7-2 the rule is ready, one of its pairs is unread", against(LIMITED, answered("D1", "L1", "open"), [["D1", "D1", "L1"]]));
test("N7-3 the rule is ready, one of its pairs lacks a fact", against(LIMITED, answered("D1", "L1", "fact"), [["D1", "D1", "L1"]]));
test("N7-4 the rule is ready, one of its pairs is a contradiction", against(LIMITED, answered("D1", "L1", "conflict"), [["D1", "D1", "L1"]]));
test("N7-5 the rule is ready, one of its pairs is undecided", against(LIMITED, answered("D1", "L1", "undecided"), [["D1", "D1", "L1"]]));
test("N7-10 the rule is ready, one of its pairs is held because its limit is uncertain", against(LIMITED, answered("D1", "L1", "held"), [["D1", "D1", "L1"]]));
test("N7-6 one pair of two ready rules: both are named", against(sentences(SAVE, HALL), answered("D1", "D2", "open"), [["D1", "D1", "D2"], ["D2", "D1", "D2"]]));
test("N7-7 `continue` says the same as `status`", against(LIMITED, answered("D1", "L1", "fact"), [["D1", "D1", "L1"]], "continue"));
test("N7-8 only the second row of a rule with two waits", against(sentences(SEND), (record) => ({ ...record, rules: record.rules.map((rule) => ({ ...rule, state: "ready" })) }), [["D1", "R"]]));
test("N7-9 a sound record with a duty that waits and a pair without an answer: no fault", inChain(async (w) => { w.say["conflict D1/L1"] = [lacks]; const answer = await w.whole(program, { brief: sentences(SAVE, PRINT, "Delete no note") }); deepStrictEqual([answer?.state, notes(answer, "fault")], ["questions", []]); }));

// ---------- questions ----------
test("M3-2 a missing thing and a missing right: both, with the duty; the right names its place in `texts`", inChain(async (w) => { const answer = await w.whole(program, { brief: sentences(SAVE, SEND) }); deepStrictEqual(noIds(answer), [{ from: "evidence", for: ["D2"], question: SUMMARY, texts: [], case: null }, { from: "evidence", for: ["D2"], question: "Which of these may it do?", texts: [ROOM], case: null, places: [{ action: "send", text: ROOM }] }]); }));
test("M3-3 two duties wait for the same question: it stands once and names both; before the reader too", inChain(async (w) => { const early = await w.begin(program, { brief: sentences("Do what the list says", "Do what the poster says") }); const answer = await w.read(program, holds(early?.toRead ?? [])); const right = [{ from: "evidence", for: ["D1", "D2"], question: WHAT, texts: [], case: null }]; deepStrictEqual([noIds(early), noIds(answer)], [right, right]); }));
test("M3-4 two pairs lack the same fact: one question, all three IDs", inChain(async (w) => { w.say["conflict D1/L1"] = [lacks]; w.say["conflict D2/L1"] = [lacks]; const answer = await w.whole(program, { brief: sentences(SAVE, HALL, "Delete no note") }); deepStrictEqual(noIds(answer), [{ from: "conflict", for: ["D1", "L1", "D2"], question: "Nobody says who Dana is.", texts: [], case: null }]); }));
test("M3-5 two contradictions: two questions, because their texts differ", inChain(async (w) => { w.say["conflict D1/L1"] = [clash]; w.say["conflict D2/L1"] = [clash]; const answer = await w.whole(program, { brief: sentences(SAVE, HALL, "Delete no note") }); deepStrictEqual(noIds(answer)?.map((one) => [one.question, one.for, one.texts]), [["Which of these two holds?", ["D1", "L1"], [SAVE, "Delete no note"]], ["Which of these two holds?", ["D2", "L1"], [HALL, "Delete no note"]]]); }));
test("M3-6 somebody else's limit that contradicts a duty is asked about once: the pair", inChain(async (w) => { w.say["conflict D1/L1"] = [clash]; const answer = await w.whole(program, { brief: FOREIGN_BRIEF }); deepStrictEqual(noIds(answer)?.map((one) => [one.question, one.for]), [["Which of these two holds?", ["D1", "L1"]]]); }));
test("M3-7 all sources of questions in one list, in the order of the card, numbered from Q1", inChain(async (w) => {
  w.say["conflict D1/L1"] = [clash]; w.say["conflict D1/D2"] = [lacks]; const answer = await w.whole(program, { brief: { messages: [...sentences(SAVE, PRINT, "Perhaps it tags the notes", "Delete no note").messages, { by: "other", text: "Nothing leaves the house." }] } });
  deepStrictEqual(answer?.questions?.map((one) => [one.id, one.from, one.for]), [["Q1", "intent", ["p3"]], ["Q2", "evidence", ["D2"]], ["Q3", "conflict", ["D1", "L1"]], ["Q4", "conflict", ["L2"]], ["Q5", "conflict", ["D1", "D2"]]]);
}));
test("M3-8 overwriting: its own question, with the place in `texts`", inChain(async (w) => { const answer = await w.whole(program, { brief: sentences(UPDATE) }); deepStrictEqual(noIds(answer), [{ from: "evidence", for: ["D1"], question: KEEP, texts: ["the door sign"], case: null, places: [{ action: "delete", text: "the door sign" }] }]); }));
test("M3-9 two rights for one duty: the duty once, both places", inChain(async (w) => { const answer = await w.whole(program, { brief: sentences(POST) }); deepStrictEqual(noIds(answer), [{ from: "evidence", for: ["D1"], question: "Which of these may it do?", texts: ["Meeting notes live in docs/notes", ROOM], case: null, places: ["Meeting notes live in docs/notes", ROOM].map((text) => ({ action: "publish", text })) }]); }));

test("M3-27 every question, from `intent`, `evidence` and `conflict`, has `places`, `near` and `nearMore`; `places` is empty where no right is asked for", inChain(async (w) => {
  w.say["conflict D1/L1"] = [clash]; const answer = await w.whole(program, { brief: sentences(SAVE, PRINT, "Perhaps it tags the notes", "Delete no note") });
  deepStrictEqual(answer?.questions?.map((one) => [one.from, one.places, one.near === null || Array.isArray(one.near), Number.isInteger(one.nearMore)]), [["intent", [], true, true], ["evidence", [], true, true], ["conflict", [], true, true]]);
}));

// ---------- notes ----------
test("M3-10 what holds nothing up stands in `notes`: nobody names who it is for, and why", inChain(async (w) => { const answer = await w.whole(program, small); deepStrictEqual([answer?.state, answer?.notes?.map((one) => [one.type, one.for, typeof one.text === "string" && one.text.trim() !== ""])], ["ready", [["beneficiary", [], true], ["goal", [], true]]]); }));
test("M3-11 who it is for is named: no note", inChain(async (w) => { const own = readAs(["p1", "duty", SAVE, { trigger: "When a meeting ends", effect: "save the notes in the project folder" }]); w.say["intent "] = [(q) => ({ ...own(q), beneficiary: [{ text: "the notes", ref: "p1" }] })]; const answer = await w.begin(program, { brief: sentences(SAVE) }); deepStrictEqual([answer?.notes?.some((one) => one.type === "beneficiary"), answer?.notes?.some((one) => one.type === "goal")], [false, true]); }));
test("M3-12 a word that belongs to no act; a source that is missing, and one that was changed", inChain(async (w) => {
  const order = { brief: sentences(box(1), box(2, "kindly ")) }; const input = w.give(order); w.remove(S1.place); w.write(S2.place, "Other words.\n"); const answer = await w.try(program, "start", input, "2026-12-27T08:00:00.000Z");
  deepStrictEqual([notes(answer, "rest"), notes(answer, "source")?.map((one) => [one.for, one.text.trim() !== ""])], [[{ type: "rest", for: ["D2"], text: "kindly" }], [[["s1"], true], [["s2"], true]]]);
}));
const LINE_1 = (target) => `The target is known only at run time. The assistant that is built from this checks at run time that the target fits these words: ${target}`;
const LINE_2 = "Each time it needs a yes for the exact target, because what is deleted or paid does not come back. A general grant does not replace it.";
test("N6-2 a target known only at run time: the check at run time is told word for word, after the mark of its row; for a deletion both texts", inChain(async (w) => {
  const answer = await w.whole(program, { brief: sentences(TO_WHOEVER, DELETE), grants: [{ id: "G1", action: "send", target: "whoever asked", source: "order" }, { id: "G2", action: "delete", target: "the draft of the order", source: "order" }] });
  deepStrictEqual([answer?.state, notes(answer, "marked", "at-run-time")?.map((one) => [one.type, one.for, one.type === "marked" ? one.text.trim() !== "" : one.text])], ["ready", [["marked", ["D1"], true], ["at-run-time", ["D1"], LINE_1("whoever asked")], ["marked", ["D2"], true], ["at-run-time", ["D2"], LINE_1("the draft of the order")], ["at-run-time", ["D2"], LINE_2]]]);
}));
test("M3-13 sending to a known place is marked and has no text for run time", inChain(async (w) => { const answer = await w.begin(program, { brief: sentences(SEND) }); deepStrictEqual(notes(answer, "marked", "at-run-time")?.map((one) => [one.type, one.for]), [["marked", ["D1"]]]); }));

// ---------- words of the brief that nobody took over ----------
const left = (text, words, more, right, { kind = "duty" } = {}) => inChain(async (w) => {
  w.say["intent "] = Array(2).fill(readAs(["p1", kind, words, more])); const answer = await w.begin(program, { brief: { messages: [{ by: "owner", text }] } });
  deepStrictEqual([typeof answer?.state, notes(answer, "left-out")], ["string", right === null ? [] : [{ type: "left-out", for: ["p1"], text: `Not taken over: ${right}. The sentence: ${text}` }]]);
});
const file = (words = "File the notes") => ({ effect: words });
test("N1-2 left out: the second order of a sentence", left("File the notes and pay.", "File the notes", file(), "pay"));
test("M3-14 left out: only words that say nothing", left("Please file the notes.", "file the notes", file("file the notes"), null));
test("N1-3 left out: what limits the sentence", left("File the notes, but never on Sunday.", "File the notes", file(), "but never on Sunday"));
test("M3-15 nothing is left out: the occasion stands in its own field", left("When a meeting ends, save the notes.", "save the notes", { trigger: "When a meeting ends", effect: "save the notes" }, null));
test("N1-4 left out: the bound of a limit, because its `effect` is not kept", left("Never lift more than 5 kg.", "Never lift", { effect: "lift more than 5 kg" }, "more than 5 kg", { kind: "limit" }));
test("M3-16 left out in two places: both, joined by `; `", left("Quietly file the notes today.", "file the notes", file("file the notes"), "Quietly; today"));
test("M3-17 a small word between two others does not end a piece, at the ends it falls away", left("File the notes in the red and the blue box, please.", "File the notes in", file("File the notes in"), "red and the blue box"));
test("M3-18 small words count whatever their capitals", left("Please file the notes. And You.", "file the notes", file("file the notes"), null));
test("M3-19 a word that sounds small but turns the sense is shown", left("Do not file the notes.", "file the notes", file("file the notes"), "Do not"));
test("M3-20 the words must stand there letter for letter: a capital makes another place", left("Sort mail, then sort mail again.", "sort mail", file("sort mail"), "Sort mail, then; again"));
test("M3-21 a part of a longer word covers nothing", left("Print it, then reprint it.", "Print it", file("Print it"), "then reprint"));
test("M3-25 the quote stands there twice: both places are covered", left("First sort mail, then sort mail again.", "sort mail", file("sort mail"), "First; then; again"));
test("M3-26 the quote stands once more inside a longer word: that place is not covered", left("Then check the list, and recheck the list.", "check the list", file("check the list"), "Then; recheck the list"));
test("M3-22 a passage read as mere context has an answer: nothing is left out", left("This is an old list.", "This is an old list", {}, null, { kind: "context" }));
test("M3-23 one note for each passage, in the order of the brief, after all other notes", inChain(async (w) => {
  w.say["intent "] = Array(2).fill(readAs(["p1", "duty", "File the notes", file()], ["p2", "duty", "Water the plants", { effect: "Water the plants" }], ["p3", "duty", "Count the chairs", { effect: "Count the chairs" }]));
  const answer = await w.begin(program, { brief: sentences("File the notes today", "Water the plants", "Count the chairs twice") }); const at = answer?.notes?.findIndex((one) => one.type === "left-out");
  deepStrictEqual([notes(answer, "left-out"), at > 0 && at === (answer?.notes?.length ?? 0) - 2], [[{ type: "left-out", for: ["p1"], text: "Not taken over: today. The sentence: File the notes today." }, { type: "left-out", for: ["p3"], text: "Not taken over: twice. The sentence: Count the chairs twice." }], true]);
}));
test("M3-24 left-out words change no state, and the answer that counted is read, not the one refused before it", inChain(async (w) => {
  const good = readAs(["p1", "duty", SAVE, { trigger: "When a meeting ends", effect: "save the notes in the project folder" }]); w.say["intent "] = [(q) => ({ ...good(q), goal: "x" }), good]; const text = `${SAVE} neatly`;
  const answer = await w.whole(program, { brief: sentences(text) }); deepStrictEqual([answer?.state, notes(answer, "left-out"), answer?.cost?.repeated], ["ready", [{ type: "left-out", for: ["p1"], text: `Not taken over: neatly. The sentence: ${text}.` }], 1]);
}));

// ---------- cost ----------
test("M5-2 a second attempt is counted and named; a call without an answer is not", inChain(async (w) => { w.say[SMALL_KEYS[1]] = [BAD.acts]; w.at = { 2: fails() }; await w.begin(program, small); w.forget(); const own = w.say[SMALL_KEYS[1]][0]; w.say[SMALL_KEYS[1]] = [own, w.goodOf("acts")]; const answer = await w.go(program); deepStrictEqual([answer?.state, answer?.cost], ["to-read", { calls: 5, repeated: 1, carried: 0, input: 10000, output: 3500 }]); }));
test("M5-3 what came out of the cache counts as input", inChain(async (w) => { w.at = { 1: (question, world) => ({ text: JSON.stringify(world.goodOf("intent")(question)), usage: { input_tokens: 10, cache_creation_input_tokens: 200, cache_read_input_tokens: 3000, output_tokens: 5 } }) }; const answer = await w.begin(program, small); deepStrictEqual(answer?.cost, { calls: 4, repeated: 0, carried: 0, input: 3 * USAGE.input_tokens + 3210, output: 3 * USAGE.output_tokens + 5 }); }));
test("M5-4 one answer without its use: the tokens are not known, the calls are", inChain(async (w) => { w.at = { 3: (question, world) => ({ text: JSON.stringify(world.goodOf("evidence")(question)) }) }; const answer = await w.begin(program, small); deepStrictEqual(answer?.cost, { calls: 4, repeated: 0, carried: 0, input: null, output: null }); }));

// ---------- the same request, status, what comes in ----------
test("M6-1 finished: `status`, `continue` and the same `start` give the same answer, ask nobody, write nothing", inChain(async (w) => { const answer = await w.whole(program, small); w.forget(); const before = w.all(); const input = w.give(small); deepStrictEqual([answer?.state, await w.status(program), await w.go(program), await w.try(program, "start", input, "2026-12-29T08:00:00.000Z"), w.calls.length, w.all() === before], ["ready", answer, answer, answer, 0, true]); }));
test("N4-1 `status` writes nothing and asks nobody, at each step", inChain(async (w) => {
  const seen = [];
  for (const index of [0, 1, 2, 3]) { w.forget(); w.at = { [index ? 2 : 1]: fails() }; await (index ? w.go(program) : w.begin(program, small)); const before = w.all(); const asked = w.calls.length; const answer = await w.status(program); seen.push([stopped(answer), w.all() === before, w.calls.length === asked]); }
  deepStrictEqual(seen, seen.map(() => [["waiting", NEXT.stopped], true, true]));
}));
test("M4-1 the order of the chain is saved first: its request and the earlier one", inChain(async (w) => { await w.whole(program, small); w.forget(); w.at = { 1: fails() }; await w.begin(program, { ...SECOND, brief: NOTHING_NEW }); const view = (id) => { const { unit, ...order } = w.value("order", "chain", id) ?? {}; return [typeof unit, order]; }; deepStrictEqual([view(ID), view("job-2")], [["string", { requestId: ID, previous: null }], ["string", { requestId: "job-2", previous: ID }]]); }));
test("M4-2 a stop after the record of `intent`: `continue` still knows the earlier request and pays nothing twice", inChain(async (w) => {
  await w.whole(program, small); await w.begin(program, { ...SECOND, brief: NOTHING_NEW }); for (const unit of ["evidence", "conflict"]) for (const [name] of w.files(`.local/botanist/${unit}/job-2`)) w.remove(name);
  w.forget(); const answer = await w.go(program, "job-2"); deepStrictEqual([...stopped(answer), w.asked(), answer?.cost?.carried, w.value("record", "evidence", "job-2")?.previous], ["ready", NEXT.ready, [], 3, w.value("record", "evidence", ID)?.digest]);
}));
test("M4-3 three orders in a row, the middle one ended in `hold` at `intent`: the line does not break", inChain(async (w) => {
  await w.whole(program, small); w.say["intent "] = [() => ({}), () => ({})]; const middle = await w.begin(program, { ...SECOND, brief: NOTHING_NEW }); delete w.say["intent "]; w.forget();
  const answer = await w.begin(program, { id: "job-3", previous: "job-2", base: ID, brief: NOTHING_NEW }); deepStrictEqual([middle?.state, ...stopped(answer), w.asked(), lines(answer)], ["hold", "ready", NEXT.ready, ["intent "], { D1: "arrived", L1: "arrived" }]);
}));
test("M4-4 three orders, the pairs of the middle one were never read: `conflict` goes on from the first", inChain(async (w) => {
  const two = sentences(SAVE, "Delete no note"); await w.whole(program, { brief: two }); await w.begin(program, { ...SECOND, brief: sentences(HALL, CASE.messages[1].text.replace(/\.$/, "")), fields: { maxPairs: 1 } }); w.forget();
  const answer = await w.begin(program, { id: "job-3", previous: "job-2", base: "job-2", brief: NOTHING_NEW }); const end = await w.read(program, holds(answer?.toRead ?? []), "job-3");
  deepStrictEqual([w.asked().filter((key) => /^(acts|evidence)|D1\/L1/.test(key)), answer?.state, end?.state, w.value("record", "conflict", "job-3")?.previous], [[], "to-read", "ready", w.value("record", "conflict", ID)?.digest]);
}));
const refusedStart = (order, before = {}) => inChain(async (w) => { await w.whole(program, small); if (before.second) await w.begin(program, { ...SECOND, brief: NOTHING_NEW }); w.forget(); deepStrictEqual(await w.begin(program, { id: "job-9", brief: NOTHING_NEW, ...order }), REFUSED); });
test("I1-1 an earlier request without its base", refusedStart({ previous: ID }));
test("I1-2 a base without an earlier request", refusedStart({ base: ID }));
test("I1-3 the base belongs to another request than the last one", refusedStart({ previous: "job-2", base: ID }, { second: true }));
test("I1-4 an earlier request nobody knows", refusedStart({ previous: "job-8" }));
test("I1-5 the same request again with another earlier one", inChain(async (w) => { await w.whole(program, small); w.at = { 1: fails() }; await w.begin(program, { id: "job-2", brief: SMALL }); w.forget(); const input = { ...w.give({ id: "job-2", brief: SMALL }), previous: ID }; deepStrictEqual(await w.try(program, "start", input, "2026-12-27T08:00:00.000Z"), REFUSED); }));
const refusedReading = (more) => inChain(async (w) => { const early = await w.begin(program, small); const list = holds(early?.toRead ?? [], more); deepStrictEqual([list.length, await w.read(program, list), (await w.status(program))?.state], [1, REFUSED, "to-read"]); });
test("I2-1 a reading by somebody who is not the reader", refusedReading({ by: "The Printer" }));
test("I2-2 a reading without a reason", refusedReading({ reason: "" }));
test("I2-3 `read` before anything is to be read, and after the end", inChain(async (w) => { w.at = { 3: fails() }; await w.begin(program, small); w.forget(); const early = await w.read(program, []); const answer = await w.go(program); const list = holds(answer?.toRead ?? []); await w.read(program, list); w.forget(); deepStrictEqual([early, list.length, await w.read(program, list)], [REFUSED, 1, REFUSED]); }));
test("I1-14 an order refused by `intent` does not stand in the way of the right one under the same request", inChain(async (w) => { const input = w.give(small); const wrong = await w.try(program, "start", { ...input, brief: "docs/another.json" }, "2026-12-27T08:00:00.000Z"); w.forget(); deepStrictEqual([typeof wrong, /^refused/.test(wrong), (await w.begin(program, small))?.state], ["string", true, "to-read"]); }));
test("I1-6 a request nobody has started", inChain(async (w) => { await w.begin(program, small); w.forget(); deepStrictEqual([await w.go(program, "job-2"), await w.status(program, "job-2"), await w.read(program, [], "job-2")], [REFUSED, REFUSED, REFUSED]); }));
test("M6-2 the reader of `run` and that of `chain` give the same: readings as `conflict` wants them", inChain(async (w) => { const early = await w.begin(program, small); const answer = await w.read(program, readAll(early?.toRead ?? [])); deepStrictEqual(stopped(answer), ["ready", NEXT.ready]); }));
