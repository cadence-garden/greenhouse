// The record, the base, and saved files that do not fit. Written from card.md and card-programs.md only.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ABOUT, BAD, BRIEF, BRIEF_2, GOOD, GOOD_2, PASSAGES, RECORD, RECORD_2, entry, one, only, sum } from "./shapes.help.mjs";
import { BRIEF_FILE, ID, LATER, NOTE_FILE, REFUSED, World, brief, inWorld, plain, says } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const digestOf = (record) => { const { digest: _digest, ...rest } = record ?? {}; return sum(JSON.stringify(rest)); };
const QUESTION_DIGEST = sum(JSON.stringify({ about: ABOUT, passages: PASSAGES, base: [] }));

// ---------- the record ----------
test("M6-2 the example of the card gives the record of the card", inWorld(async (w) => deepStrictEqual(plain((await w.start(program))?.record), RECORD)));
test("M6-3 the record names request, brief and question", inWorld(async (w) => {
  const { requestId, source, parent, questionDigest } = (await w.start(program))?.record ?? {};
  deepStrictEqual({ requestId, source, parent, questionDigest }, { requestId: ID, parent: null, source: { path: BRIEF_FILE, sha256: sum(JSON.stringify(BRIEF)) }, questionDigest: QUESTION_DIGEST });
}));
test("M6-4 the digest of the record is that of everything above it, and it stands last", inWorld(async (w) => { const record = (await w.start(program))?.record; deepStrictEqual([record?.digest, Object.keys(record ?? {}).at(-1)], [digestOf(record), "digest"]); }));
test("M6-5 the record in the file is the record of the answer", inWorld(async (w) => { const answer = await w.start(program); const { unit: _unit, ...saved } = w.value("record") ?? {}; deepStrictEqual([brief(answer), saved], ["accepted", answer?.record]); }));
test("M6-6 a repaired place is named", inWorld(async (w) => { w.model = [says({ ...GOOD, goal: [{ text: "", ref: "" }] })]; const record = (await w.start(program))?.record; deepStrictEqual([record?.repairs, record?.goal], [["goal"], []]); }));
test("M7-1 another folder, another time: the same record file, byte for byte", inWorld(async (w) => {
  const other = new World();
  try { await w.start(program); await other.start(program, {}, LATER); deepStrictEqual([typeof w.bytes("record"), other.bytes("record")], ["string", w.bytes("record")]); } finally { other.end(); }
}));

// ---------- a change on a base ----------
const updated = async (w, change = {}) => {
  const first = await w.start(program);
  w.model = [...w.model, says(GOOD_2)];
  w.first = first?.record;
  return w.start(program, { id: "intent-2", route: "update", revision: "2", baseline: first?.record?.digest, base: w.place("record"), brief: "docs/change.json", text: BRIEF_2, ...change });
};
test("M6-7 a change on a base gives the record with what stays, what is new and what is replaced", inWorld(async (w) => deepStrictEqual(plain((await updated(w))?.record), RECORD_2)));
test("M6-8 the record names the record before it", inWorld(async (w) => { const { parent, digest } = (await updated(w))?.record ?? {}; deepStrictEqual([typeof parent, parent, parent === digest], ["string", w.first?.digest, false]); }));
test("M6-9 a number whose statement was withdrawn is not given again, also two changes later", inWorld(async (w) => {
  const step = async (number, before, text, answer) => {
    w.model[w.calls.length] = says(answer);
    return (await w.start(program, { id: `intent-${number}`, revision: String(number), brief: `docs/brief-${number}.json`, text: one(text), ...(before && { route: "update", baseline: before.digest, base: w.place("record", before.requestId) }) }))?.record;
  };
  const first = await step(1, null, "Save the notes. Mail the notes.", { ...only("duty", "Save the notes"), reading: [entry("p1", "duty", "Save the notes"), entry("p2", "duty", "Mail the notes")] });
  const second = await step(2, first, "Do not mail them.", only("withdrawal", "Do not mail them", { replaces: [{ ref: "D2", words: [] }] }));
  const third = await step(3, second, "Good morning.", only("context", "Good morning"));
  const fourth = await step(4, third, "Print the notes.", only("duty", "Print the notes"));
  deepStrictEqual([first, second, third, fourth].map((record) => record?.duties?.map((duty) => `${duty.id} ${duty.words}`)), [["D1 Save the notes", "D2 Mail the notes"], ["D1 Save the notes"], ["D1 Save the notes"], ["D1 Save the notes", "D3 Print the notes"]]);
}));

// A refused start must leave the request free: the right one is then accepted.
const refusedBase = (change) => inWorld(async (w) => {
  const first = await w.start(program);
  w.model = [...w.model, says(GOOD_2)];
  const right = { id: "intent-2", route: "update", revision: "2", baseline: first?.record?.digest, base: w.place("record"), brief: "docs/change.json", text: BRIEF_2 };
  const wrong = await w.start(program, { ...right, ...change(w, first?.record) });
  deepStrictEqual([wrong, brief(await w.start(program, right))], [REFUSED, "accepted"]);
});
const changedCopy = (w, change) => { const value = structuredClone(w.value("record") ?? {}); change(value); w.write("docs/base.json", JSON.stringify({ digest: sum(JSON.stringify(value)), value })); return "docs/base.json"; };
test("I4-1 the base was changed after its digest was made: error", refusedBase((w) => ({ base: changedCopy(w, (record) => { if (record.limits) record.limits = []; }) })));
test("I4-2 the base is another one than the baseline: error", refusedBase((_w, first) => ({ baseline: first?.digest?.replace(/.$/, (sign) => (sign === "0" ? "1" : "0")) })));
test("I4-3 the base is no record: error", refusedBase(() => ({ base: NOTE_FILE, files: ["docs/change.json", NOTE_FILE] })));
test("I4-4 the base is the order of the earlier request, not its record: error", refusedBase((w) => ({ base: w.place("order") })));
test("I4-5 the base belongs to another assistant: error", refusedBase(() => ({ about: "The Librarian" })));
test("I3-1 the base does not stand in the attachments: error", refusedBase(() => ({ files: ["docs/change.json", NOTE_FILE] })));
test("I5-2 new work with a base: error", refusedBase(() => ({ route: "create", baseline: null })));

// ---------- brief and attachments ----------
const refusedStart = (prepare) => inWorld(async (w) => {
  const input = w.order();
  const changed = prepare(w, input) ?? input;
  const wrong = await w.try(program, "start", changed);
  w.write(BRIEF_FILE, JSON.stringify(BRIEF));
  w.write(NOTE_FILE, "a note\n");
  deepStrictEqual([wrong, brief(await w.start(program))], [REFUSED, "accepted"]);
});
test("I3-2 the brief was changed after it was sealed: error", refusedStart((w) => w.write(BRIEF_FILE, JSON.stringify(one("Delete everything.")))));
test("I3-3 another attachment was changed: error", refusedStart((w) => w.write(NOTE_FILE, "another note\n")));
test("I3-4 the brief is gone: error", refusedStart((w) => w.remove(BRIEF_FILE)));
test("I3-5 the brief stands on the disk, but not in the attachments: error", refusedStart((w) => w.order({ files: [NOTE_FILE] })));
test("F1-6 the packet is no JSON: error", refusedStart((w) => w.write(w.handoff(), "{")));
test("F1-7 the brief is no JSON: error", refusedStart((w) => { w.write(BRIEF_FILE, "Save the notes."); return w.order(); }));
test("F1-8 the brief has an unknown author: error", refusedStart((w) => w.order({ text: one("Save the notes.", "boss") })));
test("F1-9 the brief has an unknown field: error", refusedStart((w) => w.order({ text: { ...one("Save the notes."), from: "Dana" } })));
test("F1-10 the brief has no message: error", refusedStart((w) => w.order({ text: { messages: [] } })));

// ---------- the same request with another content ----------
const another = (change) => inWorld(async (w) => {
  const first = await w.start(program);
  w.write("docs/other.json", JSON.stringify(one("Delete everything.")));
  w.write("docs/base.json", w.bytes("record") ?? "");
  const wrong = await w.start(program, change(w, first?.record));
  deepStrictEqual([brief(first), wrong, await w.status(program)], ["accepted", REFUSED, first]);
});
test("N4-1 the same request with another brief: error, the first record stays", another(() => ({ brief: "docs/other.json", files: [BRIEF_FILE, NOTE_FILE, "docs/other.json"] })));
test("N4-2 the same request for another assistant: error, the first record stays", another(() => ({ about: "The Librarian" })));
test("N4-3 the same request with a base: error, the first record stays", another((w, record) => ({ route: "update", baseline: record?.digest, base: "docs/base.json" })));
test("N4-4 the same request with another packet: error, the first record stays", another(() => ({ change: (packet) => ({ ...packet, correlationId: "somebody else" }) })));
test("N4-5 the same request with a finished reading: error, the first record stays", another(() => ({ reading: GOOD })));
test("N4-6 another brief in the same packet: error, the first record stays", inWorld(async (w) => {
  w.write("docs/other.json", JSON.stringify(one("Delete everything.")));
  const files = [BRIEF_FILE, "docs/other.json"];
  const first = await w.start(program, { files });
  deepStrictEqual([brief(first), await w.start(program, { files, brief: "docs/other.json" }), await w.status(program)], ["accepted", REFUSED, first]);
}));
test("N4-7 stopped before the source, then another assistant: error", inWorld(async (w) => {
  await w.start(program); w.cutAfter("order");
  deepStrictEqual([await w.start(program, { about: "The Librarian" }), w.names(), brief(await w.go(program))], [REFUSED, ["order"], "accepted"]);
}));

// ---------- saved files that are damaged, foreign, or do not fit ----------
const refusesSaved = (change, named) => inWorld(async (w) => {
  w.model = [says(BAD), says(GOOD)];
  const first = await w.start(program);
  change(w);
  const answers = [await w.go(program), await w.status(program)];
  deepStrictEqual([brief(first), answers, named ? w.error?.includes(named) ?? false : true], ["accepted", [REFUSED, REFUSED], true]);
});
// One letter in the middle becomes another one; the file is still JSON.
const oneByte = (name) => refusesSaved((w) => {
  const text = w.bytes(name) ?? "";
  const at = text.indexOf(":", Math.floor(text.length / 3)) - 2;
  w.write(w.place(name), `${text.slice(0, at)}${text[at] === "x" ? "y" : "x"}${text.slice(at + 1)}`);
}, name);
test("N3-1 order.json is damaged by one byte: error that names it", oneByte("order"));
test("N3-2 source.json is damaged by one byte: error that names it", oneByte("source"));
test("N3-3 question.json is damaged by one byte: error that names it", oneByte("question"));
test("N3-4 answer-1.json is damaged by one byte: error that names it", oneByte("answer-1"));
test("N3-5 check-1.json is damaged by one byte: error that names it", oneByte("check-1"));
test("N3-6 answer-2.json is damaged by one byte: error that names it", oneByte("answer-2"));
test("N3-7 check-2.json is damaged by one byte: error that names it", oneByte("check-2"));
test("N3-8 record.json is damaged by one byte: error that names it", oneByte("record"));

// The value is changed and its digest made to fit: only the comparison with the calculated value can find it.
const edited = (name, from, to, named = name) => refusesSaved((w) => w.put(name, JSON.parse(JSON.stringify(w.value(name) ?? {}).replace(from, to))), named);
test("N3-9 the source has another text than the question: error", edited("source", "Delete a note", "Delete every note", ""));
test("N3-10 the question has another text than the source: error that names it", edited("question", "Delete a note", "Delete every note"));
test("N3-11 the first check no longer names its fault: error that names it", edited("check-1", "\"quote\"", "\"order\""));
test("N3-12 the second check names another kind than its answer: error that names it", edited("check-2", "\"limit\"", "\"duty\""));
test("N3-13 a word of the record is corrected by hand: error that names it", edited("record", "Delete a note", "Delete every note"));
test("N3-14 the answer is exchanged for that of another question: error", refusesSaved((w) => {
  const value = w.value("answer-2") ?? {};
  w.put("answer-2", { ...value, text: String(value.text).replace(/"inputDigest":"./, "\"inputDigest\":\"g") });
}));
test("N3-15 the order belongs to another request: error", inWorld(async (w) => {
  w.model = [says(GOOD), says(GOOD)];
  await w.start(program); await w.start(program, { id: "intent-2" });
  w.cutAfter("order", "intent-2");
  w.write(w.place("order", "intent-2"), w.bytes("order") ?? "");
  deepStrictEqual([await w.go(program, LATER, "intent-2"), await w.status(program, "intent-2"), brief(await w.status(program))], [REFUSED, REFUSED, "accepted"]);
}));

// Request 1 ("Save the notes.") stops after order.json; then files of request 2 ("Delete everything.") lie in its folder. All of them fit each other.
const strange = (names, edit = (value) => value) => inWorld(async (w) => {
  const answer = (words) => says({ reading: [entry("p1", "duty", words)], beneficiary: [], goal: [] });
  const save = { brief: "docs/brief-1.json", text: one("Save the notes.") };
  w.model = [answer("Save the notes")];
  const first = await w.start(program, save);
  w.cutAfter("order");
  w.model = [answer("Delete everything"), answer("Save the notes"), answer("Save the notes")];
  const second = await w.start(program, { id: "intent-2", brief: "docs/brief-2.json", text: one("Delete everything.") });
  for (const name of names) w.put(name, name === "source" ? edit(w.value(name, "intent-2") ?? {}, w.value("order") ?? {}) : w.value(name, "intent-2"));
  const answers = [];
  for (const attempt of [() => w.go(program), () => w.status(program), () => w.start(program, save)]) { w.error = ""; answers.push([await attempt(), w.error.includes("source.json")]); }
  deepStrictEqual([brief(first), brief(second), answers], ["accepted", "accepted", Array(3).fill([REFUSED, true])]);
});
test("N3-16 the source of another request lies there alone: error that names it, no call", strange(["source"]));
test("N3-17 source, question, answer and check of another request lie there and fit each other: error that names the source, no call", strange(["source", "question", "answer-1", "check-1"]));
test("N3-18 the source names the right request and another brief: error that names it", strange(["source"], (source, order) => ({ ...source, requestId: order.requestId })));
test("N3-19 the source names the right brief and another request: error that names it", strange(["source"], (source, order) => ({ ...source, brief: order.brief })));
test("N3-20 the source names no request: error that names it", strange(["source"], ({ requestId: _id, ...source }, order) => ({ ...source, brief: order.brief })));
test("N3-21 the source names no brief: error that names it", strange(["source"], ({ brief: _brief, ...source }, order) => ({ ...source, requestId: order.requestId })));
test("N3-22 another version of the unit wrote the source of another request: error that names it", strange(["source"], (source) => ({ ...source, unit: "0-old" })));
test("I10-7 the source begins with request and brief", inWorld(async (w) => {
  await w.start(program);
  const { requestId, brief: named } = w.value("source") ?? {};
  deepStrictEqual([requestId, named], [ID, w.value("order")?.brief ?? "no brief in the order"]);
}));

const gone = (name) => refusesSaved((w) => w.remove(w.place(name)));
test("D1-1 the source is missing, later files are there: error, nobody is asked", gone("source"));
test("D1-2 the question is missing, later files are there: error, nobody is asked", gone("question"));
test("D1-3 the first answer is missing, its check is there: error, it is not paid again", gone("answer-1"));
test("D1-4 the first check is missing, the second answer is there: error", gone("check-1"));
test("D1-5 the second answer is missing, its check is there: error, it is not paid again", gone("answer-2"));
test("D1-6 the second check is missing, the record is there: error", gone("check-2"));
test("D1-7 the order is missing, later files are there: error, also for start", inWorld(async (w) => {
  const first = await w.start(program);
  w.remove(w.place("order"));
  deepStrictEqual([brief(first), await w.go(program), await w.start(program)], ["accepted", REFUSED, REFUSED]);
}));

// Only the order is saved: brief and base are read again and must still fit its sums.
test("I10-5 only the order is saved, the brief was changed, and start comes again: error, nothing written", inWorld(async (w) => {
  const first = await w.start(program);
  const input = { handoff: w.handoff(), about: ABOUT, brief: BRIEF_FILE, base: null, reading: null };
  w.cutAfter("order");
  w.write(BRIEF_FILE, JSON.stringify(one("Delete everything.")));
  deepStrictEqual([brief(first), await w.try(program, "start", input, LATER), w.names()], ["accepted", REFUSED, ["order"]]);
}));
test("I10-6 only the order is saved, and the base was changed: error, nothing written", inWorld(async (w) => {
  await w.start(program);
  w.write("docs/base.json", w.bytes("record") ?? "");
  w.calls = []; w.model = [says(GOOD_2)];
  const second = await w.start(program, { id: "intent-2", route: "update", revision: "2", baseline: w.value("record")?.digest, base: "docs/base.json", brief: "docs/change.json", text: BRIEF_2 });
  w.cutAfter("order", "intent-2");
  w.write("docs/base.json", `${w.bytes("record")} `);
  deepStrictEqual([brief(second), await w.go(program, LATER, "intent-2"), w.names("intent-2")], ["accepted", REFUSED, ["order"]]);
}));

// ---------- another version of the unit ----------
test("U1-1 an older version refused the answer: its check stays, and the second question carries its faults", inWorld(async (w) => {
  await w.start(program); w.cutAfter("check-1");
  const faults = [{ code: "quote", place: "goal[0]" }];
  w.put("check-1", { ...w.value("check-1"), unit: "0-old", ok: false, faults });
  [w.calls, w.model] = [[], [says(GOOD)]];
  const answer = await w.go(program);
  deepStrictEqual([brief(answer), answer?.record?.attempts, w.calls.length, JSON.parse(w.calls[0]?.given.prompt ?? "{}").faults], ["accepted", 2, 1, faults]);
}));
test("U1-2 every saved file names the version that wrote it", inWorld(async (w) => {
  await w.start(program);
  const units = w.names().map((name) => w.value(name)?.unit);
  deepStrictEqual([units.length, units.every((unit) => typeof unit === "string" && unit === "3")], [6, true]);
}));
