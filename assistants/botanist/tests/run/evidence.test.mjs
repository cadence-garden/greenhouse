// `evidence`: steps, calls, files, rows and record. Written from card.md only.
import { deepStrictEqual } from "node:assert";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { ABOUT, ANSWER, ASKS, BAD, BLOCKED_ACT, BLOCKED_DUTY, DIGESTS, DUTIES, EXCLUSIONS, FAULTS, GOOD, KEEP, LIMITS_QUESTION, LIST, NODES, POST, ROOM, ROWS, S1, S2, S3, SAVE, SEND, UPDATE, WHAT, WORSE, box, briefOf, digestOf, sum } from "./shapes.help.mjs";
import { ID, LATER, NOW, REFUSED, USAGE, World, brief, fails, gives, inWorld } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const FIRST = ["acts", "order", "source"];
const files = (...names) => names.flatMap((name) => [name, `${name}-check`]);
const ACTS_DONE = [...FIRST, ...files("acts-D1-1", "acts-D2-1", "acts-D3-1")];
const WHOLE = [...ACTS_DONE, "evidence", ...files("evidence-D1.A1-1", "evidence-D2.A1-1", "evidence-D2.A2-1"), "record"].sort();
const KEYS = { D1: `acts ${SAVE}`, D2: `acts ${SEND}`, D3: `acts ${LIST}`, A1: "evidence save the notes in the project folder", A2: "evidence send Dana a summary", A3: "evidence print the agenda" };
const ALL = Object.values(KEYS);
const rowsOf = (answer) => answer?.record?.rows?.map((row) => row.id);

// ---------- saved before the next step ----------
test("M1-1 when a question is asked, everything before it is saved and nothing after it", inWorld(async (w) => {
  await w.start(program);
  deepStrictEqual(w.calls.map((call) => call.saved), [
    FIRST, [...FIRST, ...files("acts-D1-1")].sort(), [...FIRST, ...files("acts-D1-1", "acts-D2-1")].sort(), [...ACTS_DONE, "evidence"].sort(),
    [...ACTS_DONE, "evidence", ...files("evidence-D1.A1-1")].sort(), [...ACTS_DONE, "evidence", ...files("evidence-D1.A1-1", "evidence-D2.A1-1")].sort(),
  ]);
}));
test("M1-2 a finished run has these files and no others", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual([brief(answer), w.names()], ["accepted", WHOLE]); }));
test("M1-3 a second attempt has two files of its own, the faults stand in the first check", inWorld(async (w) => {
  w.say[KEYS.D2] = [BAD.acts, GOOD.acts]; await w.start(program);
  deepStrictEqual([w.names().filter((name) => name.startsWith("acts-D2")), w.value("acts-D2-1-check")?.ok, w.value("acts-D2-1-check")?.faults, w.value("acts-D2-2-check")?.ok], [files("acts-D2-1", "acts-D2-2").sort(), false, FAULTS.acts, true]);
}));
test("M1-4 continue after the last file but one goes on without a question", inWorld(async (w) => {
  await w.start(program); const bytes = w.bytes("record"); w.remove(w.place("record")); w.forget();
  const answer = await w.go(program);
  deepStrictEqual([brief(answer), w.calls.length, typeof bytes, w.bytes("record")], ["accepted", 0, "string", bytes]);
}));

// ---------- word for word ----------
const DUTY_1 = { duty: { words: SAVE, actor: [ABOUT] } };
const spaced = (node) => (question) => ({ text: `  \r\nHere it is, Zoë:\n${JSON.stringify(GOOD[node](question), null, 2)}\n\n `, usage: USAGE });
test("M2-1 `acts`: the answer is saved word for word, with blanks, line breaks and accents", inWorld(async (w) => {
  w.say[KEYS.D1] = [spaced("acts")]; const answer = await w.start(program);
  deepStrictEqual([brief(answer), w.value("acts-D1-1")?.text], ["accepted", spaced("acts")(DUTY_1).text]);
}));
test("M2-2 `evidence`: a refused answer is saved word for word too", inWorld(async (w) => {
  w.say[KEYS.A3] = [gives({ text: " I cannot say. ", usage: null }), GOOD.evidence]; const answer = await w.start(program);
  deepStrictEqual([brief(answer), w.value("evidence-D2.A2-1")?.text, w.value("evidence-D2.A2-1")?.usage, w.value("evidence-D2.A2-1-check")?.ok], ["accepted", " I cannot say. ", null, false]);
}));
test("M2-3 with the answer stand its use, model, effort, the digest of the node and the time", inWorld(async (w) => {
  await w.start(program);
  const view = (name) => { const { unit, text, ...rest } = w.value(name) ?? {}; return [typeof unit, typeof text, rest]; };
  const right = (node) => ["string", "string", { usage: USAGE, model: "claude-opus-5-6", effort: "medium", nodeDigest: DIGESTS[node], at: NOW }];
  deepStrictEqual([view("acts-D3-1"), view("evidence-D1.A1-1")], [right("acts"), right("evidence")]);
}));

// ---------- how the nodes are asked ----------
const callOf = (node, question, more) => ({ system: `You are one judgment step inside a program. ${NODES[node].form}`, prompt: JSON.stringify({ ask: NODES[node].text, ...question, ...more }, null, 1), model: "claude-opus-5-6", effort: "medium" });
const DUTY_2 = { about: ABOUT, duty: { words: SEND, under: [], actor: [ABOUT], trigger: ["When a meeting ends"], effect: ["send Dana a summary and print the agenda"] } };
const FOUR = ["task", "source", "nobody", "duty"];
const STEP_3 = {
  about: ABOUT, step: { words: SEND, under: [], actor: [ABOUT], trigger: ["When a meeting ends"], effect: ["print the agenda"], action: "run", target: ["the agenda"] },
  points: [{ id: "P1", asks: "the exact place or thing it takes hold of", words: ["the agenda"], answers: FOUR }, { id: "P2", asks: "which one, or what exactly", words: ["a meeting"], answers: FOUR }],
  sources: [{ id: "s1", text: S1.text }, { id: "s2", text: S2.text }],
};
const given = (w, key, number = 0) => w.calls.filter((call) => call.key === key)[number]?.given;
test("M3-1 `acts`: system text, question, model, effort, and nothing else", inWorld(async (w) => { await w.start(program); deepStrictEqual(given(w, KEYS.D2), callOf("acts", DUTY_2)); }));
test("M3-2 `evidence`: the same, with the points and the texts of the sources", inWorld(async (w) => { await w.start(program); deepStrictEqual(given(w, KEYS.A3), callOf("evidence", STEP_3)); }));
test("M3-3 `acts`, second attempt: the same question, the faults as the last field", inWorld(async (w) => { w.say[KEYS.D2] = [BAD.acts, GOOD.acts]; await w.start(program); deepStrictEqual(given(w, KEYS.D2, 1), callOf("acts", DUTY_2, { faults: FAULTS.acts })); }));
test("M3-4 `evidence`, second attempt: the same question, the faults as the last field", inWorld(async (w) => { w.say[KEYS.A3] = [BAD.evidence, GOOD.evidence]; await w.start(program); deepStrictEqual(given(w, KEYS.A3, 1), callOf("evidence", STEP_3, { faults: FAULTS.evidence })); }));
test("M3-5 one question after the other, in the order of the list", inWorld(async (w) => { await w.start(program); deepStrictEqual(w.asked(), ALL); }));
test("M3-6 the heading of a duty goes along", inWorld(async (w) => { await w.start(program); deepStrictEqual(JSON.parse(given(w, "acts Water the plants")?.prompt ?? "{}").duty?.under, ["Every day"]); }, { brief: { messages: [{ by: "gardener", text: "# Every day\n\nWater the plants." }] } }));

// ---------- twice at most ----------
test("M4-1 `acts` refused once: asked once more, then the same rows as without the fault", inWorld(async (w) => { w.say[KEYS.D2] = [BAD.acts, GOOD.acts]; const answer = await w.start(program); deepStrictEqual([brief(answer), w.asked(), answer?.record?.rows], ["accepted", [KEYS.D1, KEYS.D2, KEYS.D2, KEYS.D3, KEYS.A1, KEYS.A2, KEYS.A3], Object.values(ROWS)]); }));
test("M4-2 `evidence` refused once: asked once more, then the same rows", inWorld(async (w) => { w.say[KEYS.A2] = [BAD.evidence, GOOD.evidence]; const answer = await w.start(program); deepStrictEqual([brief(answer), w.asked().slice(3), answer?.record?.rows], ["accepted", [KEYS.A1, KEYS.A2, KEYS.A2, KEYS.A3], Object.values(ROWS)]); }));
test("M4-3 `acts` refused twice: one blocked row with the words of the duty, the other duties go on", inWorld(async (w) => {
  w.say[KEYS.D2] = [BAD.acts, WORSE.acts]; const answer = await w.start(program);
  deepStrictEqual([brief(answer), w.asked(), answer?.record?.rows], ["accepted", [KEYS.D1, KEYS.D2, KEYS.D2, KEYS.D3, KEYS.A1], [ROWS.R1, BLOCKED_DUTY, { ...ROWS.R4, id: "R3" }]]);
}));
test("M4-4 `evidence` refused twice: this act is blocked, the other act of the duty goes on", inWorld(async (w) => {
  w.say[KEYS.A2] = [BAD.evidence, WORSE.evidence]; const answer = await w.start(program);
  deepStrictEqual([brief(answer), w.calls.length, answer?.record?.rows], ["accepted", 7, [ROWS.R1, BLOCKED_ACT, ROWS.R3, ROWS.R4]]);
}));
test("N2-1 refused twice: neither continue nor start asks a third time", inWorld(async (w) => {
  w.say[KEYS.D2] = [BAD.acts, WORSE.acts]; w.say[KEYS.A1] = [BAD.evidence, WORSE.evidence];
  deepStrictEqual([brief(await w.start(program)), brief(await w.go(program)), brief(await w.start(program)), w.calls.length], ["accepted", "accepted", "accepted", 6]);
}));
test("N2-2 calls without an answer in between are not counted: the second attempt still comes, a third never", inWorld(async (w) => {
  w.say[KEYS.D1] = [BAD.acts, WORSE.acts]; w.at = { 2: fails(), 3: fails() };
  const states = [brief(await w.start(program)), brief(await w.go(program)), brief(await w.go(program)), brief(await w.go(program))];
  deepStrictEqual([states, w.asked().filter((key) => key === KEYS.D1).length, w.names().filter((name) => name.startsWith("acts-D1"))], [["waiting", "waiting", "accepted", "accepted"], 4, files("acts-D1-1", "acts-D1-2").sort()]);
}));

// ---------- paid once ----------
const TEN = Array.from({ length: 10 }, (_, index) => box(index + 1));
const second = async (w, order, options = {}) => { await w.start(program); await w.order({ id: "job-2", ...order }); w.forget(); return w.start(program, { id: "job-2", previous: ID, ...options }); };
test("M5-1 one duty of ten is another one: one question for its acts, one for its facts, the rest is taken over", inWorld(async (w) => {
  const answer = await second(w, { brief: briefOf(TEN.with(6, box(77))) });
  deepStrictEqual([brief(answer), w.asked(), answer?.record?.rows?.length], ["accepted", [`acts ${box(77)}`, "evidence count box 77"], 10]);
}, { brief: briefOf(TEN) }));
test("M5-2 what is taken over is written word for word, with the request it was paid in", inWorld(async (w) => {
  w.say[KEYS.D2] = [BAD.acts, GOOD.acts]; await second(w);
  const both = (name) => [w.value(name, "evidence", "job-2"), { ...w.value(name), carried: ID }];
  const [[one, right], [other, alsoRight]] = [both("acts-D2-2"), both("evidence-D1.A1-1")];
  deepStrictEqual([w.calls.length, one, other], [0, right, alsoRight]);
}));
test("M5-3 taken over twice: the request it was paid in, not the one before", inWorld(async (w) => {
  await second(w); await w.order({ id: "job-3" }); w.forget(); const answer = await w.start(program, { id: "job-3", previous: "job-2" });
  deepStrictEqual([brief(answer), w.calls.length, w.value("acts-D1-1", "evidence", "job-3")?.carried], ["accepted", 0, ID]);
}));
test("M5-4 two faulty answers are taken over too: nothing is paid, the row stays blocked", inWorld(async (w) => {
  w.say[KEYS.D2] = [BAD.acts, WORSE.acts]; const answer = await second(w);
  deepStrictEqual([brief(answer), w.calls.length, answer?.record?.rows?.[1]], ["accepted", 0, BLOCKED_DUTY]);
}));
test("M5-5 another source: the acts are taken over, the facts are asked again", inWorld(async (w) => { const answer = await second(w, { sources: [S1, S2, S3] }); deepStrictEqual([brief(answer), w.asked()], ["accepted", [KEYS.A1, KEYS.A2, KEYS.A3]]); }));
test("M5-6 without a previous request nothing is taken over", inWorld(async (w) => { const answer = await second(w, {}, { previous: null }); deepStrictEqual([brief(answer), w.asked(), answer?.record?.previous], ["accepted", ALL, null]); }));
test("M5-7 a duty in another place of the list is taken over: the question counts, not its number", inWorld(async (w) => { const answer = await second(w, { brief: briefOf([LIST, SAVE]) }); deepStrictEqual([brief(answer), w.asked()], ["accepted", []]); }));
test("M5-8 every answer that is taken over is checked again and has its check saved", inWorld(async (w) => { await second(w); deepStrictEqual(w.names("evidence", "job-2"), WHOLE); }));

// ---------- the record ----------
const RECORD = (w) => ({
  schema: 1, station: "evidence", requestId: ID, about: ABOUT, basis: { station: "intent", digest: w.value("record", "intent")?.digest }, previous: null, duties: DUTIES, rows: Object.values(ROWS), limits: w.value("record", "intent")?.limits, denies: [],
  exclusions: EXCLUSIONS, open: [{ id: "O4", type: "foreign-limit", concerns: "L2", ref: "p6", note: null, goesTo: "conflict" }], sources: [S1, S2].map(({ id, revision, text }) => ({ id, revision, sha256: sum(text), state: "verified" })),
  rest: [], asks: ASKS, highest: 4, nodeDigests: { acts: DIGESTS.acts, evidence: DIGESTS.evidence },
});
test("M7-1 the whole record, field by field", inWorld(async (w) => { const { digest, ...record } = (await w.start(program))?.record ?? {}; deepStrictEqual([typeof digest, record], ["string", RECORD(w)]); }));
test("M7-2 its digest fits; the file holds the same record with `unit` in front", inWorld(async (w) => {
  const { digest, ...record } = (await w.start(program))?.record ?? {}; const { unit, ...saved } = w.value("record") ?? {};
  deepStrictEqual([digest, typeof unit, Object.keys(w.value("record") ?? {})[0], saved], [digestOf(record), "string", "unit", { ...record, digest }]);
}));
test("M7-3 it names the digest of the earlier record", inWorld(async (w) => { const answer = await second(w); deepStrictEqual([typeof answer?.record?.previous, answer?.record?.previous], ["string", w.value("record")?.digest]); }));
test("M6-1 the time is not in the record", async () => {
  const at = async (now) => { const w = new World(); try { await w.order(); return [brief(await w.start(program, { now })), w.bytes("record")]; } finally { w.end(); } };
  const [state, record] = await at(NOW); deepStrictEqual([state, typeof record, await at(LATER)], ["accepted", "string", ["accepted", record]]);
});
test("M6-2 continue, status and start again give the same answer, ask nobody and write nothing", inWorld(async (w) => {
  const answer = await w.start(program); const before = w.all(); w.forget();
  deepStrictEqual([brief(answer), await w.go(program), await w.status(program), await w.start(program), w.calls.length, w.all() === before], ["accepted", answer, answer, answer, 0, true]);
}));
test("I2-1 accepted: request ID, record and its file, relative to the project", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual([answer?.requestId, answer?.recordFile], [ID, `.local/botanist/evidence/${ID}/record.json`]); }));

// ---------- no answer came ----------
const noAnswer = (instead) => inWorld(async (w) => {
  w.at = { 5: instead }; const answer = await w.start(program); const saved = w.names(); const asked = w.calls.length; w.forget();
  deepStrictEqual([brief(answer), answer?.done, answer?.of, typeof answer?.reason === "string" && answer.reason.trim() !== "", asked, saved.includes("evidence-D1.A1-1-check"), saved.some((name) => name.startsWith("evidence-D2")), saved.includes("record"), brief(await w.go(program)), w.asked()], ["waiting", 1, 3, true, 5, true, false, false, "accepted", [KEYS.A2, KEYS.A3]]);
});
test("N5-1 the call fails: waiting, no file for it, the next question is not asked; continue asks it", noAnswer(fails()));
test("N5-2 the answer is blank: the same", noAnswer(gives({ text: " \n", usage: USAGE })));
test("N5-3 the answer has no text: the same", noAnswer(gives({ usage: USAGE })));
test("N5-4 nothing at all: the same", noAnswer(gives(undefined)));
test("N5-5 the call comes too late: the reason is its code", inWorld(async (w) => { w.at = { 1: fails(Object.assign(new Error(SAVE), { code: "CALL_NO_ANSWER_IN_TIME" })) }; const answer = await w.start(program); deepStrictEqual([brief(answer), answer?.reason, answer?.done, answer?.of], ["waiting", "CALL_NO_ANSWER_IN_TIME", 0, 3]); }));
test("N5-6 the reason never quotes the error, because it may hold the question", inWorld(async (w) => { w.at = { 1: fails(new Error(SAVE)) }; const answer = await w.start(program); deepStrictEqual([brief(answer), JSON.stringify(answer ?? null).includes("project folder")], ["waiting", false]); }));
test("N7-1 the last question has no answer: no record is there", inWorld(async (w) => { w.at = { 6: fails() }; const answer = await w.start(program); deepStrictEqual([brief(answer), answer?.record, w.names().includes("record")], ["waiting", undefined, false]); }));
test("N7-2 the last question has one faulty answer and no second: no record is there", inWorld(async (w) => { w.say[KEYS.A3] = [BAD.evidence, GOOD.evidence]; w.at = { 7: fails() }; const answer = await w.start(program); deepStrictEqual([brief(answer), answer?.done, answer?.record, w.names().includes("record")], ["waiting", 2, undefined, false]); }));

// ---------- status ----------
test("N6-1 status in the middle: how far it is, nothing written, nobody asked", inWorld(async (w) => {
  const seen = [];
  for (const number of [1, 3, 5]) { w.forget(); w.at = { [number === 1 ? 1 : 2]: fails() }; await (number === 1 ? w.start(program) : w.go(program)); const before = w.all(); const asked = w.calls.length; const answer = await w.status(program); seen.push([brief(answer), answer?.done, answer?.of, w.all() === before, w.calls.length === asked]); }
  deepStrictEqual(seen, [["started", 0, 3, true, true], ["started", 1, 3, true, true], ["started", 2, 3, true, true]]);
}));
test("N6-2 status with the order alone, without the sources, without a stage, without the record: started, nothing written", inWorld(async (w) => {
  await w.start(program); const seen = [];
  for (const gone of [["record"], ["evidence", "evidence-D1.A1-1", "evidence-D1.A1-1-check", "evidence-D2.A1-1", "evidence-D2.A1-1-check", "evidence-D2.A2-1", "evidence-D2.A2-1-check"], WHOLE.filter((name) => name.startsWith("acts")), ["source"]]) {
    for (const name of gone) w.remove(w.place(name));
    const before = w.all(); seen.push([brief(await w.status(program)), w.all() === before]);
  }
  deepStrictEqual([seen, w.calls.length], [[["started", true], ["started", true], ["started", true], ["started", true]], 6]);
}));

// ---------- damaged, foreign, missing ----------
const refusedWith = async (w, name) => { const answer = await w.go(program); return answer === REFUSED && String(w.error).includes(name) ? "refused by name" : `${name}: ${JSON.stringify(brief(answer))}`; };
const without = (list) => list.map(() => "refused by name");
const KINDS = ["order", "source", "acts", "acts-D2-1", "acts-D2-1-check", "evidence", "evidence-D2.A1-1", "evidence-D2.A1-1-check", "record"];
test("N3-1 one letter changed in each kind of file: error that names it", inWorld(async (w) => {
  await w.start(program); const seen = [];
  for (const name of KINDS) { const bytes = w.bytes(name) ?? ""; w.write(w.place(name), bytes.replace(/"unit":"/, "\"unit\":\"9")); seen.push(await refusedWith(w, name)); w.write(w.place(name), bytes); }
  deepStrictEqual(seen, without(KINDS));
}));
const LATER_ONES = ["order", "source", "acts", "acts-D2-1", "acts-D2-1-check", "evidence", "evidence-D2.A1-1", "evidence-D2.A1-1-check"];
test("D1-1 a file is missing and later ones are there: error, nobody is asked", inWorld(async (w) => {
  await w.start(program); w.forget(); const seen = [];
  for (const name of LATER_ONES) { const bytes = w.bytes(name) ?? ""; w.remove(w.place(name)); seen.push(await w.go(program)); w.write(w.place(name), bytes); }
  deepStrictEqual(seen, LATER_ONES.map(() => REFUSED));
}));
const foreign = (name, change) => inWorld(async (w) => { await w.start(program); w.put(name, change(structuredClone(w.value(name) ?? {}))); w.forget(); deepStrictEqual(await refusedWith(w, name), "refused by name"); });
test("D1-4 the same for status: error, and never `started`", inWorld(async (w) => {
  await w.start(program); w.forget(); const seen = [];
  for (const name of LATER_ONES) { const bytes = w.bytes(name) ?? ""; w.remove(w.place(name)); seen.push(await w.status(program)); w.write(w.place(name), bytes); }
  deepStrictEqual([brief(await w.status(program)), seen], ["accepted", LATER_ONES.map(() => REFUSED)]);
}));
test("D1-5 a file that belongs to no step", inWorld(async (w) => { await w.start(program); w.put("acts-D9-1", w.value("acts-D1-1")); w.forget(); deepStrictEqual([await w.go(program), await w.status(program), w.calls.length], [REFUSED, REFUSED, 0]); }));
test("N3-2 a check that says something else than its answer", foreign("acts-D1-1-check", (value) => ({ ...value, rest: ["something"] })));
test("N3-3 a list of questions that is not the one of this record", foreign("acts", (value) => ({ ...value, questions: value.questions?.slice(1) })));
test("N3-4 an answer to another text of the node", foreign("evidence-D1.A1-1", (value) => ({ ...value, nodeDigest: DIGESTS.acts })));
test("N3-5 a record with another row, and a digest that fits it", foreign("record", ({ unit, digest: _digest, ...value }) => { const record = { ...value, rows: value.rows?.slice(1) }; return { unit, ...record, digest: digestOf(record) }; }));
test("N3-6 a record whose own digest does not fit", foreign("record", (value) => ({ ...value, digest: "0".repeat(64) })));
test("N3-7 a source that the order does not name", foreign("source", (value) => ({ ...value, sources: value.sources?.map((one) => ({ ...one, id: `${one.id}x` })) })));
test("N3-8 a second answer beside a good first one", inWorld(async (w) => { await w.start(program); w.put("acts-D1-2", w.value("acts-D1-1")); w.forget(); deepStrictEqual([await w.go(program), w.calls.length], [REFUSED, 0]); }));
test("N1-1 a second request and every further step leave the saved files as they were", inWorld(async (w) => {
  w.at = { 4: fails() }; await w.start(program); const early = w.files(`.local/botanist/evidence/${ID}`); w.forget(); await w.go(program); await second(w);
  const now = w.files(`.local/botanist/evidence/${ID}`); deepStrictEqual([early.size, now.size, [...early].every(([name, bytes]) => now.get(name) === bytes)], [10, WHOLE.length, true]);
}));
test("D3-1 another run saved its answer first: that one counts for both", inWorld(async (w) => {
  w.at = { 1: (question, world) => { const { unit } = world.value("order"); const other = { ...GOOD.acts(question), rest: ["the notes"] }; world.put("acts-D1-1", { unit, text: JSON.stringify(other), usage: USAGE, model: "claude-opus-5-6", effort: "medium", nodeDigest: DIGESTS.acts, at: LATER }); return { text: JSON.stringify(GOOD.acts(question)), usage: USAGE }; } };
  const answer = await w.start(program);
  deepStrictEqual([brief(answer), w.value("acts-D1-1")?.at, answer?.record?.rest], ["accepted", LATER, [{ duty: "D1", text: "the notes" }]]);
}));

// ---------- the same request with something else ----------
const resealed = (w, change, unit = "intent") => { const { unit: version, digest: _digest, ...record } = w.value("record", unit); const other = change(record); w.put("record", { unit: version, ...other, digest: digestOf(other) }, unit); };
test("N4-1 the record of `intent` is exchanged during the run", inWorld(async (w) => { w.at = { 4: fails() }; await w.start(program); resealed(w, (record) => ({ ...record, limits: [] })); w.forget(); deepStrictEqual([await w.go(program), await w.start(program), await w.status(program)], [REFUSED, REFUSED, REFUSED]); }));
test("N4-2 start again with another previous request", inWorld(async (w) => { await second(w); w.forget(); deepStrictEqual(await w.start(program, { id: "job-2", previous: null }), REFUSED); }));
test("N4-3 the packet was changed after `intent` had read it", inWorld(async (w) => { w.write(w.handoff(), JSON.stringify(w.packet(ID, { grants: [{ id: "G1", action: "send", target: ROOM, source: "order" }] }))); deepStrictEqual(await w.start(program), REFUSED); }));
test("N4-4 the packet is changed during the run", inWorld(async (w) => { w.at = { 4: fails() }; await w.start(program); w.write(w.handoff(), JSON.stringify(w.packet(ID, { sources: [S1] }))); w.forget(); deepStrictEqual(await w.go(program), REFUSED); }));
test("N4-5 a damaged record of `intent`", inWorld(async (w) => { w.write(w.place("record", "intent"), (w.bytes("record", "intent") ?? "").replace("Delete a note", "Delete a nota")); deepStrictEqual(await w.start(program), REFUSED); }));

// ---------- what comes in ----------
test("I1-1 `intent` is not accepted yet", inWorld(async (w) => { w.remove(w.place("record", "intent")); deepStrictEqual(await w.start(program), REFUSED); }));
test("I1-2 a previous request that has no record here", inWorld(async (w) => { await w.order({ id: "job-0" }); w.at = { 2: fails() }; await w.start(program, { id: "job-0" }); w.forget(); deepStrictEqual([await w.start(program, { previous: "job-0" }), await w.start(program, { previous: "job-9" })], [REFUSED, REFUSED]); }));
test("I1-3 a previous request about another assistant", inWorld(async (w) => { await w.order({ id: "job-0", about: "The Printer" }); await w.start(program, { id: "job-0" }); w.forget(); deepStrictEqual(await w.start(program, { previous: "job-0" }), REFUSED); }));
test("I4-1 the order that is saved", inWorld(async (w) => { await w.start(program); const { unit, ...order } = w.value("order") ?? {}; deepStrictEqual([typeof unit, order], ["string", { requestId: ID, basis: { station: "intent", digest: w.value("record", "intent").digest }, previous: null, fields: { grants: [], denies: [], sources: [S1, S2].map(({ text, ...one }) => ({ ...one, sha256: sum(text) })) } }]); }));
test("I4-7 the sources that are saved: with their texts, and whose they are", inWorld(async (w) => { await w.start(program); const { unit, ...saved } = w.value("source") ?? {}; deepStrictEqual([typeof unit, saved], ["string", { requestId: ID, basis: { station: "intent", digest: w.value("record", "intent").digest }, sources: [S1, S2].map(({ id, revision, text }) => ({ id, revision, sha256: sum(text), state: "verified", text })) }]); }));
test("N3-15 the sources of another request, unchanged in themselves", foreign("source", (value) => ({ ...value, requestId: "job-9" })));
test("I4-2 the list of a stage: key, question and its digest", inWorld(async (w) => { await w.start(program); deepStrictEqual([w.value("acts")?.questions?.[1], w.value("evidence")?.questions?.map((one) => one.key), w.value("evidence")?.questions?.[2]], [{ key: "D2", question: DUTY_2, questionDigest: digestOf(DUTY_2) }, ["D1.A1", "D2.A1", "D2.A2"], { key: "D2.A2", question: STEP_3, questionDigest: digestOf(STEP_3) }]); }));
test("I4-3 every file begins with the version of the unit", inWorld(async (w) => { await w.start(program); deepStrictEqual(w.names().filter((name) => Object.keys(w.value(name) ?? {})[0] !== "unit"), []); deepStrictEqual(w.names().length, WHOLE.length); }));
test("I3-1 the grant for exactly this place: the right is there and is not asked for", inWorld(async (w) => { const answer = await w.start(program); const row = answer?.record?.rows?.[1]; deepStrictEqual([row?.scope, row?.grant, row?.waitsFor?.map((one) => one.name), answer?.record?.asks?.some((one) => one.places)], ["granted", ["G1"], ["a summary"], false]); }, { grants: [{ id: "G1", action: "send", target: ROOM, source: "order" }] }));
test("I3-2 `denies` is missing: missing in the record too, and the exclusions are asked about, all in one question", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual([brief(answer), Object.hasOwn(answer?.record ?? {}, "denies"), Object.hasOwn(w.value("order")?.fields ?? {}, "denies"), answer?.record?.asks], ["accepted", false, false, [...ASKS, LIMITS_QUESTION]]); }, { denies: undefined }));
test("I3-3 `denies` is missing and nothing is excluded: no question about it", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual([answer?.record?.exclusions, answer?.record?.asks], [[], ASKS]); }, { denies: undefined, exclusions: [] }));
const DENY = { id: "N1", action: "send", target: "mail", source: "order" };
test("I3-4 `denies` stands unchanged in the record", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual([answer?.record?.denies, answer?.record?.asks], [[DENY], ASKS]); }, { denies: [DENY] }));
test("I3-5 `sources` is missing: no source, and the run goes on", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual([brief(answer), answer?.record?.sources, JSON.parse(given(w, KEYS.A1)?.prompt ?? "{}").sources, Object.hasOwn(w.value("order")?.fields ?? {}, "sources")], ["accepted", [], [], false]); }, { sources: undefined }));
const refusedSource = (more) => inWorld(async (w) => { deepStrictEqual(await w.start(program), REFUSED); }, { sources: [S1, { ...S2, sha256: sum(S2.text), text: undefined, ...more }].map((one) => { if (one.text) return one; const { text: _text, ...rest } = one; return Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined)); }) });
test("I3-6 a source above the project", refusedSource({ place: "docs/../../people.md" }));
test("I3-7 a source with an absolute path", refusedSource({ place: "/people.md" }));
test("I3-8 a source on another drive", refusedSource({ place: "C:/people.md" }));
test("I3-9 the same source ID twice", refusedSource({ id: "s1" }));
test("I3-10 a source without its sum", refusedSource({ sha256: undefined }));
test("I3-11 a source called `duty`: its quotes would count as words of the duty", refusedSource({ id: "duty" }));

// ---------- sources ----------
const statesOf = (answer) => answer?.record?.sources?.map((one) => one.state);
const textsIn = (w) => JSON.parse(given(w, KEYS.A1)?.prompt ?? "{}").sources?.map((one) => one.id);
test("S1-1 a source changed before the start: stale, its text goes into no question, the run goes on", inWorld(async (w) => { w.write(S2.place, "Dana sits in room 9.\n"); const answer = await w.start(program); deepStrictEqual([brief(answer), statesOf(answer), textsIn(w), answer?.record?.asks?.[0]?.checked], ["accepted", ["verified", "stale"], ["s1"], ["s1"]]); }));
test("S1-2 a source that is not there: missing", inWorld(async (w) => { w.remove(S1.place); const answer = await w.start(program); deepStrictEqual([brief(answer), statesOf(answer), textsIn(w)], ["accepted", ["missing", "verified"], ["s2"]]); }));
test("S1-3 a folder in the place of a source: missing", inWorld(async (w) => { w.remove(S1.place); mkdirSync(w.path(S1.place)); const answer = await w.start(program); deepStrictEqual([brief(answer), statesOf(answer)], ["accepted", ["missing", "verified"]]); }));
test("S1-4 a source without any text: missing, although its sum fits", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual([brief(answer), statesOf(answer), textsIn(w)], ["accepted", ["verified", "missing"], ["s1"]]); }, { sources: [S1, { ...S3, text: " \n" }] }));
test("S1-5 a source changed after it was saved does no harm", inWorld(async (w) => { w.at = { 1: fails() }; await w.start(program); w.write(S2.place, "Dana sits in room 9.\n"); w.forget(); const answer = await w.go(program); deepStrictEqual([brief(answer), statesOf(answer), answer?.record?.rows], ["accepted", ["verified", "verified"], Object.values(ROWS)]); }));
test("S1-6 in the record a source has no text", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual(answer?.record?.sources?.map((one) => Object.keys(one).sort().join()), ["id,revision,sha256,state", "id,revision,sha256,state"]); }));

// ---------- rows ----------
test("S2-1 an answer that names everything is not asked about and is ready", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual([w.asked(), answer?.record?.rows?.map(({ action, scope, state, needs, place }) => [action, scope, state, needs, place])], [[`acts ${ANSWER}`], [["answer", "not-needed", "ready", [], null]]]); }, { brief: briefOf([ANSWER]) }));
test("S2-2 two duties wait for the same question: it stands once, with both rows", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual(answer?.record?.asks, [{ question: WHAT, rows: ["R1", "R2"], checked: ["s1", "s2"] }]); }, { brief: briefOf([LIST, "Do what the poster says"]) }));
test("S2-3 a word that belongs to no act stands in `rest`, with its duty", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual(answer?.record?.rest, [{ duty: "D2", text: "kindly" }]); }, { brief: briefOf([box(1), box(2, "kindly ")]) }));
test("S2-4 overwriting has a question of its own, with the place; two rows with it stand in one entry", inWorld(async (w) => { const answer = await w.start(program); const at = (row) => ({ row, action: "delete", text: "the door sign" }); deepStrictEqual([answer?.record?.rows?.map((row) => row.action), answer?.record?.asks], [["delete", "delete"], [{ question: KEEP, rows: ["R1", "R2"], checked: ["s1", "s2"], places: [at("R1"), at("R2")] }]]); }, { brief: briefOf([UPDATE, UPDATE]) }));
test("S2-5 two rights are missing in one row, the place and who gets it: both are asked for, the place first", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual(answer?.record?.asks, [{ question: "Which of these may it do?", places: [{ row: "R1", action: "publish", text: "Meeting notes live in docs/notes" }, { row: "R1", action: "publish", text: ROOM }] }]); }, { brief: briefOf([POST]) }));
test("S2-6 overwriting that is granted waits for nothing", inWorld(async (w) => { const answer = await w.start(program); const row = answer?.record?.rows?.[0]; deepStrictEqual([row?.state, row?.grant, answer?.record?.asks], ["ready", ["G1"], []]); }, { brief: briefOf([UPDATE]), grants: [{ id: "G1", action: "delete", target: "the door sign", source: "order" }] }));
test("S3-1 a row of the same content keeps its ID, a new one counts on", inWorld(async (w) => { const answer = await second(w, { brief: briefOf([SAVE, box(5), LIST]) }); deepStrictEqual([rowsOf(answer), answer?.record?.highest], [["R1", "R5", "R4"], 5]); }));
test("S3-2 a number that is gone is never given again", inWorld(async (w) => {
  await second(w, { brief: briefOf([SAVE]) }); await w.order({ id: "job-3", brief: briefOf([SAVE, box(5)]) }); w.forget();
  const answer = await w.start(program, { id: "job-3", previous: "job-2" }); deepStrictEqual([rowsOf(answer), answer?.record?.highest], [["R1", "R5"], 5]);
}));
test("S3-3 a row that has got its right is another content and gets a new ID", inWorld(async (w) => { const answer = await second(w, { grants: [{ id: "G1", action: "send", target: ROOM, source: "order" }] }); deepStrictEqual([w.calls.length, rowsOf(answer)], [0, ["R1", "R5", "R3", "R4"]]); }));
