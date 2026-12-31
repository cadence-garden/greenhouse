// A real request of version 1, "hold-1" of 2026-12-27: its packet, the records below and its 13 real answers of the model, as they were saved.
import { deepStrictEqual } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { digestOf } from "./shapes.help.mjs";
import { CONFLICT, JOINED, Per, T, brief, go, keyOf, one, program, single, start, status, together, v1, without, plain } from "./per.help.mjs";

const FILES = JSON.parse(readFileSync(new URL("real-hold-1.json", import.meta.url), "utf8"));
const OLD = "hold-1";
const NEW = "hold-9";
const real = (unit, name) => JSON.parse(FILES[`.local/botanist/${unit}/${OLD}/${name}.json`]).value;
const { unit: _unit, ...RECORD } = real("conflict", "record");
const NAMES = real("conflict", "conflict").questions.map(({ key }) => key.replace("_", "/"));
const textOf = (name) => real("conflict", single(name)).text;
const READINGS = NAMES.map((name) => { const { unit: _version, ...reading } = real("conflict", `reading-${keyOf(name)}`); return reading; });
const inReal = (run) => async () => {
  const w = new Per();
  for (const [name, text] of Object.entries(FILES)) w.write(name, text);
  try { await run(w); } finally { w.end(); }
};
const sum = (text) => createHash("sha256").update(text).digest("hex");
const seal = ({ digest: _digest, ...record }) => ({ ...record, digest: digestOf(record) });
// The same order once more, under another ID and with six in a call. "change" alters the record of `evidence`. All sums fit.
function orderAgain(w, change = (record) => record) {
  const packet = JSON.parse(FILES["docs/handoff.json"]); packet.ticket.workOrder.fields.perCall = 6;
  const text = JSON.stringify(packet); w.write(`docs/${NEW}.json`, text);
  w.put("order", { ...real("intent", "order"), requestId: NEW, handoff: { path: `docs/${NEW}.json`, sha256: sum(text) } }, "intent", NEW);
  const { unit, ...above } = real("intent", "record"); const intent = seal({ ...above, requestId: NEW }); w.put("record", { unit, ...intent }, "intent", NEW);
  const { unit: version, ...below } = real("evidence", "record"); w.put("record", { unit: version, ...seal(change({ ...below, requestId: NEW, basis: { ...below.basis, digest: intent.digest } })) }, "evidence", NEW);
}

test("V1-2 a real finished request of version 1 is read as it is: the same record, nobody is asked, nothing is written", inReal(async (w) => {
  const before = w.all(); const right = await status(w, { id: OLD }, v1);
  deepStrictEqual([brief(right), right.record], ["accepted", RECORD]);
  deepStrictEqual([plain(await status(w, { id: OLD })), plain(await go(w, { id: OLD })), plain(await start(w, { id: OLD })), w.calls.length, w.all() === before], [right, right, right, 0, true]);
}));
test("V1-3 the real request, stopped after five of 13 pairs: the rest is asked one by one, and the record is the real one", inReal(async (w) => {
  for (const name of [...NAMES.slice(5).flatMap((pair) => [single(pair), `${single(pair)}-check`]), ...NAMES.map((pair) => `reading-${keyOf(pair)}`), "record"]) w.remove(w.place(name, "conflict", OLD));
  for (const name of NAMES) w.say[`conflict ${name}`] = [() => ({ text: textOf(name), usage: null })];
  const middle = await go(w, { id: OLD }); const answer = await w.read(program, READINGS, { unit: "conflict", id: OLD });
  deepStrictEqual([brief(middle), w.asked(), brief(answer), answer?.record], ["to-read", one(...NAMES.slice(5)), "accepted", RECORD]);
}));
test("V1-4 the 13 real answers, given in calls of six: three calls, and each answer stands at the pair it was given for", inReal(async (w) => {
  orderAgain(w); for (const name of NAMES) w.say[`conflict ${name}`] = [() => JSON.parse(textOf(name))];
  const first = await start(w, { id: NEW }); const asked = w.asked().map((key) => key.replace(/^conflict /, "alone ")); const last = w.calls.at(-1);
  // The pair that is left over is asked alone; the stand-in then gives the saved text word for word.
  const answer = await w.read(program, READINGS, { unit: "conflict", id: NEW });
  deepStrictEqual([brief(first), asked, last?.node, brief(answer)], ["to-read", [T(...NAMES.slice(0, 6)), T(...NAMES.slice(6, 12)), `alone ${NAMES[12]}`], "conflict", "accepted"]);
  deepStrictEqual({ ...without(answer.record), requestId: OLD, basis: RECORD.basis }, without(RECORD));
  deepStrictEqual([w.names("conflict", NEW).filter((name) => name.includes("together")), answer.record.nodeDigests], [[NAMES[0], NAMES[6]].map(together).sort(), { conflict: CONFLICT, "conflict-together": JOINED }]);
}));
test("V1-5 an order with six in a call after the real one of version 1, one duty changed: its pairs in one call, the real answers stay at their pairs", inReal(async (w) => {
  orderAgain(w, (record) => ({ ...record, duties: record.duties.map((duty) => (duty.id === "D4" ? { ...duty, words: `${duty.words} at once` } : duty)) }));
  const answer = await start(w, { id: NEW, previous: OLD }); const isOld = ({ a, b }) => ![a, b].includes("D4");
  const readings = (answer?.toRead ?? []).map(({ a, b, questionDigest }) => ({ a, b, questionDigest, by: READINGS[0].by, holds: true, reason: "Read." }));
  const done = await w.read(program, readings, { unit: "conflict", id: NEW });
  deepStrictEqual([w.asked(), brief(done), done?.record?.pairs.filter(isOld)], [[T(...NAMES.filter((name) => name.includes("D4")))], "accepted", RECORD.pairs.filter(isOld)]);
}));
