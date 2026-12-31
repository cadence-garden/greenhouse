// Steps, calls and answers. Written from card.md only.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ABOUT, BAD, BAD_FAULTS, BAD_TOO, BAD_TOO_FAULTS, BASE_2, BRIEF_2, GOOD, GOOD_2, GOOD_TOO, NODE_DIGEST, NODE_FORM, NODE_TEXT, PASSAGES, only, one, sum } from "./shapes.help.mjs";
import { BRIEF_FILE, ID, LATER, NOW, REFUSED, brief, fails, gives, inWorld, says } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const FIRST = ["order", "source", "question"];
const WHOLE = [...FIRST, "answer-1", "check-1", "record"];
const TWICE = [...FIRST, "answer-1", "check-1", "answer-2", "check-2", "record"];
const digestOf = (three) => sum(JSON.stringify(three));
const promptOf = (three, more) => JSON.stringify({ ask: NODE_TEXT, ...three, inputDigest: digestOf(three), ...more }, null, 1);
const QUESTION = { about: ABOUT, passages: PASSAGES, base: [] };
const isText = (value) => typeof value === "string" && value.trim() !== "";

// ---------- saved before the next step ----------
test("M1-1 when the model is asked, order, source and question are saved, nothing else", inWorld(async (w) => { await w.start(program); deepStrictEqual(w.calls.map((call) => call.saved), [FIRST]); }));
test("M1-2 when it is asked the second time, its first answer and the check are saved too", inWorld(async (w) => { w.model = [says(BAD), says(GOOD)]; await w.start(program); deepStrictEqual(w.calls.map((call) => call.saved), [FIRST, [...FIRST, "answer-1", "check-1"]]); }));
test("M1-3 a finished run has its six files, one with two answers eight", inWorld(async (w) => {
  w.model = [says(GOOD), says(BAD), says(GOOD)];
  await w.start(program); await w.start(program, { id: "intent-2" });
  deepStrictEqual([w.names(), w.names("intent-2")], [WHOLE, TWICE]);
}));

// ---------- on after a stop ----------
const goesOn = (last, asked) => inWorld(async (w) => {
  await w.start(program);
  const record = w.bytes("record");
  w.cutAfter(last);
  w.calls = [];
  const answer = await w.go(program);
  deepStrictEqual([brief(answer), w.calls.length, typeof record, w.bytes("record")], ["accepted", asked, "string", record]);
});
test("M2-1 only the order is saved: asked for the first time, the same record", goesOn("order", 1));
test("M2-2 the source is saved: asked for the first time, the same record", goesOn("source", 1));
test("M2-3 the question is saved: asked for the first time, the same record", goesOn("question", 1));
test("M2-4 the answer is saved: nobody is asked, the same record", goesOn("answer-1", 0));
test("M2-5 the check is saved: nobody is asked, the same record", goesOn("check-1", 0));
const goesOnTwice = (last, asked) => inWorld(async (w) => {
  w.model = [says(BAD), says(GOOD)];
  await w.start(program);
  const record = w.bytes("record");
  w.cutAfter(last);
  [w.calls, w.model] = [[], [says(GOOD)]];
  const answer = await w.go(program);
  deepStrictEqual([brief(answer), answer?.record?.attempts, w.calls.length, w.calls[0]?.given.prompt.includes("\"faults\"") ?? false, typeof record, w.bytes("record")], ["accepted", 2, asked, asked === 1, "string", record]);
});
test("M2-6 the first answer was refused, its check is not saved: asked once, with the faults", goesOnTwice("answer-1", 1));
test("M2-7 the first check is saved: asked once, with the faults", goesOnTwice("check-1", 1));
test("M2-8 the second answer is saved: nobody is asked", goesOnTwice("answer-2", 0));
test("M2-9 the second check is saved: nobody is asked", goesOnTwice("check-2", 0));
test("M2-10 start again with the same content goes on like continue", inWorld(async (w) => {
  await w.start(program); w.cutAfter("answer-1"); w.calls = [];
  deepStrictEqual([brief(await w.start(program)), w.calls.length], ["accepted", 0]);
}));

// ---------- the answer is kept as it came ----------
test("M3-1 the answer is saved word for word, with blanks, line breaks and accents", inWorld(async (w) => {
  let said;
  w.model = [(question) => { said = says(GOOD, (text) => `  \r\n${text.replace("Is this wanted?", "Zoë: is this  wanted?")}\n\n `)(question); return said; }];
  await w.start(program);
  deepStrictEqual(w.value("answer-1")?.text, said?.text ?? "nobody was asked");
}));
test("M3-2 with the answer stand its use, model, effort, the digest of the node and the time", inWorld(async (w) => {
  await w.start(program);
  const { usage, model, effort, nodeDigest, at } = w.value("answer-1") ?? {};
  deepStrictEqual({ usage, model, effort, nodeDigest, at }, { usage: { input_tokens: 2000, output_tokens: 700 }, model: "claude-opus-5-6", effort: "medium", nodeDigest: NODE_DIGEST, at: NOW });
}));
test("M3-3 an answer without its use counts, and null is saved", inWorld(async (w) => { w.model = [(question) => ({ ...says(GOOD)(question), usage: null })]; deepStrictEqual([brief(await w.start(program)), w.value("answer-1")?.usage], ["accepted", null]); }));
test("M3-4 a refused answer is saved word for word too", inWorld(async (w) => { w.model = [gives({ text: " I cannot say. ", usage: null }), says(GOOD)]; await w.start(program); deepStrictEqual(w.value("answer-1")?.text, " I cannot say. "); }));

// ---------- the call ----------
test("M4-1 the call: system text, question, model and effort, and nothing else", inWorld(async (w) => {
  await w.start(program);
  deepStrictEqual(w.calls.map((call) => call.given), [{ system: `You are one judgment step inside a program. ${NODE_FORM}`, prompt: promptOf(QUESTION), model: "claude-opus-5-6", effort: "medium" }]);
}));
test("M4-2 the second call: the same, with the faults at the end", inWorld(async (w) => {
  w.model = [says(BAD), says(GOOD)];
  await w.start(program);
  deepStrictEqual(w.calls[1]?.given, { system: `You are one judgment step inside a program. ${NODE_FORM}`, prompt: promptOf(QUESTION, { faults: BAD_FAULTS }), model: "claude-opus-5-6", effort: "medium" });
}));
test("M4-3 an update: the statements of the base stand in the question", inWorld(async (w) => {
  const first = await w.start(program);
  w.model.push(says(GOOD_2));
  await w.start(program, { id: "intent-2", route: "update", revision: "2", baseline: first?.record?.digest, base: w.place("record"), brief: "docs/change.json", text: BRIEF_2 });
  const { base } = JSON.parse(w.calls[1]?.given.prompt ?? "{}");
  deepStrictEqual([...(base ?? [])].sort((a, b) => (a.ref < b.ref ? -1 : 1)), BASE_2);
}));

// ---------- twice at most ----------
test("M5-1 refused once, then good: accepted with two attempts", inWorld(async (w) => { w.model = [says(BAD), says(GOOD)]; const answer = await w.start(program); deepStrictEqual([brief(answer), answer?.record?.attempts, w.calls.length], ["accepted", 2, 2]); }));
test("N2-1 refused twice: hold, and neither continue nor start asks a third time", inWorld(async (w) => {
  w.model = [says(BAD), says(BAD_TOO), says(GOOD)];
  deepStrictEqual([brief(await w.start(program)), brief(await w.go(program)), brief(await w.start(program)), w.calls.length], ["hold", "hold", "hold", 2]);
}));
test("N2-2 calls without an answer are not counted: two refused ones still end it", inWorld(async (w) => {
  w.model = [fails(), fails(), says(BAD), fails(), fails(), says(BAD), says(GOOD)];
  const states = [brief(await w.start(program))];
  for (const _again of [1, 2, 3, 4, 5]) states.push(brief(await w.go(program)));
  deepStrictEqual([states, w.calls.length], [["waiting", "waiting", "waiting", "waiting", "hold", "hold"], 6]);
}));
test("N5-1 refused twice: no record is there", inWorld(async (w) => { w.model = [says(BAD), says(BAD_TOO)]; const answer = await w.start(program); await w.go(program); deepStrictEqual([brief(answer), answer?.record, w.names()], ["hold", undefined, TWICE.slice(0, -1)]); }));
test("I8-1 hold: the faults of the last answer, and both answers word for word", inWorld(async (w) => {
  const said = [];
  const noted = (given) => (question) => { const result = says(given)(question); said.push(result.text); return result; };
  w.model = [noted(BAD), noted(BAD_TOO)];
  const answer = await w.start(program);
  deepStrictEqual([answer?.requestId, answer?.state, answer?.faults, answer?.answers, said.length], [ID, "hold", BAD_TOO_FAULTS, said, 2]);
}));
test("I8-2 hold: continue gives the same answer and changes no file", inWorld(async (w) => {
  w.model = [says(BAD), says(BAD_TOO)];
  const answer = await w.start(program);
  const before = w.all();
  deepStrictEqual([brief(answer), await w.go(program), await w.status(program), w.all() === before], ["hold", answer, answer, true]);
}));

// ---------- no answer came ----------
const noAnswer = (model) => inWorld(async (w) => {
  w.model = [model, says(GOOD)];
  const answer = await w.start(program);
  const saved = w.names();
  const next = await w.go(program);
  deepStrictEqual([answer?.requestId, answer?.state, isText(answer?.reason), saved, brief(next), next?.record?.attempts, w.calls.length], [ID, "waiting", true, FIRST, "accepted", 1, 2]);
});
test("N6-1 the call is rejected: waiting, nothing saved, asked again later", noAnswer(fails()));
test("N6-2 rejected with a text in the error: waiting, the text is no answer", noAnswer((question) => { throw Object.assign(new Error("cut off"), says(GOOD)(question)); }));
test("N6-3 the text is missing: waiting", noAnswer(gives({ usage: null })));
test("N6-4 the text is blank: waiting", noAnswer(gives({ text: " \n ", usage: null })));
test("N6-5 the text is no text: waiting", noAnswer((question) => ({ text: { ...GOOD, inputDigest: question.inputDigest }, usage: null })));
test("N6-6 nothing at all comes back: waiting", noAnswer(gives(undefined)));
test("N6-7 rejected without a reason: waiting, and a reason is still named", noAnswer(() => Promise.reject()));
test("D2-1 no answer to the second question: waiting, and it is asked again with the faults", inWorld(async (w) => {
  w.model = [says(BAD), fails(), says(GOOD)];
  const states = [brief(await w.start(program)), brief(await w.go(program))];
  deepStrictEqual([states, w.calls[1]?.given.prompt === w.calls[2]?.given.prompt, w.calls.length, w.names()], [["waiting", "accepted"], true, 3, TWICE]);
}));

// ---------- from the text to the answer ----------
const readAs = (change) => inWorld(async (w) => { w.model = [says(GOOD, change)]; deepStrictEqual([brief(await w.start(program)), w.calls.length], ["accepted", 1]); });
test("I9-1 the answer in a code fence counts", readAs((text) => `\`\`\`json\n${text}\n\`\`\``));
test("I9-2 a sentence before and after the answer does no harm", readAs((text) => `Here it is:\n${text}\nDone.`));
const noJson = (text, faults = [{ code: "shape", place: "answer" }]) => inWorld(async (w) => {
  w.model = [gives({ text, usage: null }), says(GOOD)];
  const answer = await w.start(program);
  deepStrictEqual([brief(answer), answer?.record?.attempts, JSON.parse(w.calls[1]?.given.prompt ?? "{}").faults], ["accepted", 2, faults]);
});
test("I9-3 an answer without JSON: the fault shape at answer, and it is an attempt", noJson("I cannot say."));
test("I9-4 an answer that breaks off: the fault shape at answer, and it is an attempt", noJson("{\"inputDigest\": \"abc\", \"reading\": [{\"ref\": \"p1\"}"));
test("I9-5 two answers one after the other: the fault shape at answer", noJson("{\"reading\": []} {\"reading\": []}"));
test("I9-6 an answer to another question: the fault shape at inputDigest, and it is an attempt", inWorld(async (w) => {
  w.model = [(question) => ({ text: JSON.stringify({ ...GOOD, inputDigest: question.inputDigest.replace(/^./, (sign) => (sign === "0" ? "1" : "0")) }), usage: null }), says(GOOD)];
  const answer = await w.start(program);
  deepStrictEqual([brief(answer), answer?.record?.attempts, JSON.parse(w.calls[1]?.given.prompt ?? "{}").faults], ["accepted", 2, [{ code: "shape", place: "inputDigest" }]]);
}));

// ---------- nothing is changed afterwards ----------
test("N1-1 after the record, continue and start change no file and ask nobody", inWorld(async (w) => {
  const answer = await w.start(program);
  const before = w.all();
  deepStrictEqual([brief(answer), await w.go(program), await w.start(program), w.all() === before, w.calls.length], ["accepted", answer, answer, true, 1]);
}));
test("N1-2 going on after a stop leaves the saved files byte for byte", inWorld(async (w) => {
  await w.start(program); w.cutAfter("answer-1");
  const before = w.names().map((name) => w.bytes(name));
  await w.go(program);
  deepStrictEqual([before.length, ["order", "source", "question", "answer-1"].map((name) => w.bytes(name)), w.names()], [4, before, WHOLE]);
}));

// ---------- status ----------
const looksOnly = (last, state) => inWorld(async (w) => {
  w.model = [says(BAD), says(GOOD)];
  await w.start(program); w.cutAfter(last); w.calls = [];
  const before = w.all();
  const answer = await w.status(program);
  deepStrictEqual([answer?.requestId, answer?.state, w.calls.length, w.all() === before], [ID, state, 0, true]);
});
test("N7-1 status with only the order saved: started, nothing written", looksOnly("order", "started"));
test("N7-2 status with the question saved: started, nobody is asked", looksOnly("question", "started"));
test("N7-3 status with an answer that nobody checked yet: started, nothing written", looksOnly("answer-1", "started"));
test("N7-4 status after one refused answer: started, nobody is asked", looksOnly("check-1", "started"));
test("N7-5 status when only the record is missing: started, nothing written", looksOnly("check-2", "started"));
test("N7-6 status of a finished run: the same answer as continue", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual([brief(answer), await w.status(program)], ["accepted", answer]); }));

// ---------- two runs at the same time ----------
// Both have asked before one of them hears an answer.
const together = (w, first, second) => {
  let bothAsked;
  const both = new Promise((done) => { bothAsked = done; });
  let count = 0;
  const wait = async () => { count += 1; if (count === 2) bothAsked(); await both; };
  let firstDone;
  const done = new Promise((ready) => { firstDone = ready; });
  const calls = [[], []];
  const model = (mine, others, before) => async (given) => { calls[mine].push(given); if (calls[mine].length === 1) await wait(); await before(); const next = others.shift(); if (!next) throw new Error("one question too many"); return next(JSON.parse(given.prompt)); };
  const input = w.order();
  const one_ = w.execute(program, "start", input, NOW, model(0, first, async () => {})).then((answer) => { firstDone(); return answer; }, () => { firstDone(); return "error"; });
  const two = w.execute(program, "start", input, LATER, model(1, second, () => done)).catch(() => "error");
  return Promise.all([one_, two]).then((answers) => ({ answers, calls }));
};
test("D3-1 two runs, two good answers: both give the record of the answer that was saved first", inWorld(async (w) => {
  const { answers: [one_, two], calls } = await together(w, [says(GOOD)], [says(GOOD_TOO)]);
  deepStrictEqual([brief(one_), one_?.record?.duties?.[1]?.trigger?.length, two, calls.map((list) => list.length), w.value("answer-1")?.at], ["accepted", 1, one_, [1, 1], NOW]);
}));
test("D3-2 the answer saved first was refused: a good one that comes later does not take its place", inWorld(async (w) => {
  const { answers: [one_, two] } = await together(w, [says(BAD), says(GOOD)], [says(GOOD_TOO)]);
  deepStrictEqual([brief(one_), one_?.record?.attempts, two, w.names()], ["accepted", 2, one_, TWICE]);
}));

// ---------- a finished reading ----------
test("I6-1 a finished reading: accepted without a call, no attempt, no digest of the node", inWorld(async (w) => {
  const answer = await w.start(program, { reading: GOOD });
  deepStrictEqual([brief(answer), answer?.record?.attempts, answer?.record?.nodeDigest, w.calls.length, w.names().includes("answer-1"), w.names().includes("record")], ["accepted", 0, null, 0, false, true]);
}));
test("I6-2 a finished reading with a fault: hold at once, and nobody is asked", inWorld(async (w) => {
  const answer = await w.start(program, { reading: BAD });
  deepStrictEqual([brief(answer), answer?.faults, answer?.answers, brief(await w.go(program)), w.calls.length, w.names().includes("record")], ["hold", BAD_FAULTS, [], "hold", 0, false]);
}));
test("I6-3 a finished reading that brings an inputDigest: error", inWorld(async (w) => {
  const refused = await w.start(program, { reading: { ...GOOD, inputDigest: digestOf(QUESTION) } });
  deepStrictEqual([refused, brief(await w.start(program, { reading: GOOD }))], [REFUSED, "accepted"]);
}));

// ---------- where it goes ----------
test("I7-1 a record with duties goes on, and names its file", inWorld(async (w) => { const answer = await w.start(program); deepStrictEqual([answer?.goesTo, answer?.recordFile], ["botanist.evidence", `.local/botanist/intent/${ID}/record.json`]); }));
test("I7-2 a record without duty and limit is accepted, and goes to the Gardener", inWorld(async (w) => {
  w.model = [says(only("context", "Good morning"))];
  const answer = await w.start(program, { text: one("Good morning.") });
  deepStrictEqual([answer?.state, answer?.goesTo, answer?.record?.duties, answer?.record?.limits], ["accepted", "gardener", [], []]);
}));
test("I7-3 a single limit is enough to go on", inWorld(async (w) => { w.model = [says(only("limit", "Never delete a note"))]; const answer = await w.start(program, { text: one("Never delete a note.") }); deepStrictEqual([answer?.state, answer?.goesTo], ["accepted", "botanist.evidence"]); }));
test("I7-4 a single duty is enough to go on", inWorld(async (w) => { w.model = [says(only("duty", "Save the notes"))]; const answer = await w.start(program, { text: one("Save the notes.") }); deepStrictEqual([answer?.state, answer?.goesTo], ["accepted", "botanist.evidence"]); }));

// ---------- the files outside ----------
test("I10-1 the brief is changed after the source is saved: it does no harm", inWorld(async (w) => {
  await w.start(program); const record = w.bytes("record"); w.cutAfter("source");
  w.write(BRIEF_FILE, JSON.stringify(one("Delete everything.")));
  deepStrictEqual([brief(await w.go(program)), w.bytes("record")], ["accepted", record ?? "no record"]);
}));
test("I10-2 brief and packet are gone after the source is saved: it does no harm", inWorld(async (w) => {
  await w.start(program); const record = w.bytes("record"); w.cutAfter("source");
  w.remove(BRIEF_FILE); w.remove(w.handoff());
  deepStrictEqual([brief(await w.go(program)), w.bytes("record")], ["accepted", record ?? "no record"]);
}));
test("I10-3 the brief is changed before the source is saved: error, nobody is asked", inWorld(async (w) => {
  const first = await w.start(program); w.cutAfter("order");
  w.write(BRIEF_FILE, JSON.stringify(one("Delete everything.")));
  deepStrictEqual([brief(first), await w.go(program), w.names()], ["accepted", REFUSED, ["order"]]);
}));
test("I10-4 start again after the brief was changed: the saved source counts", inWorld(async (w) => {
  const answer = await w.start(program);
  const input = { handoff: w.handoff(), about: ABOUT, brief: BRIEF_FILE, base: null, reading: null };
  w.write(BRIEF_FILE, JSON.stringify(one("Delete everything.")));
  deepStrictEqual([brief(answer), await w.try(program, "start", input, LATER)], ["accepted", answer]);
}));
