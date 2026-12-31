// `conflict`: pairs, files, the reader and the record. Written from card.md only.
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { ask, joinPairs as join, pairs } from "./units.help.mjs";
import { ABOUT, BAD, DIGESTS, FAULTS, GOOD, LIST, NODES, PAIRS, READER, SAVE, SEND, WORSE, box, briefOf, clash, digestOf, lacks } from "./shapes.help.mjs";
import { ID, NOW, REFUSED, USAGE, brief, fails, inConflict, inWorld, readAll } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const UNIT = { unit: "conflict" };
const files = (...names) => names.flatMap((name) => [name, `${name}-check`]);
const KEYS = PAIRS.map((name) => name.replace("/", "_"));
const DONE = ["conflict", "order", ...files(...KEYS.map((key) => `conflict-${key}-1`))].sort();
const asks = (...names) => names.map((name) => `conflict ${name}`);
const here = (run, order) => inConflict(program, run, order);
const start = (w, options) => w.start(program, { ...UNIT, ...options });
const go = (w, options) => w.go(program, { ...UNIT, ...options });
const status = (w) => w.status(program, UNIT);
// Up to the reader, and past him.
const toRead = async (w, options) => (await start(w, options))?.toRead ?? [];
const all = async (w, more, options) => w.read(program, readAll(await toRead(w, options), more), { ...UNIT, ...options });
const names = (list) => list?.map(({ a, b }) => `${a}/${b}`);
const answers = (answer) => Object.fromEntries(answer?.record?.pairs?.map((pair) => [`${pair.a}/${pair.b}`, pair.answer]) ?? []);
const states = (answer) => answer?.record?.rules?.map((rule) => `${rule.id} ${rule.state}`);
const each = (value, more) => ({ ...Object.fromEntries(PAIRS.map((name) => [name, value])), ...more });
// The record of the accepted programs of `conflict`, for the same answers and readings.
const fields = (w) => { const { fields: given, grants } = w.packetOf().ticket.workOrder; const { sources: _sources, ...rest } = given; return { ...rest, grants, about: ABOUT }; };
function joined(w, readings) {
  const evidence = w.value("record"); const order = fields(w); const list = pairs({ evidence, order, previous: null });
  const said = list.ask.map((pair) => ({ ...pair, tries: [GOOD.conflict(ask({ evidence, order, a: pair.a, b: pair.b }))] }));
  return join({ evidence, order, pairs: list, answers: said, readings });
}

// ---------- the pairs ----------
test("M1-5 each pair is saved before the next is asked", here(async (w) => { await start(w); deepStrictEqual([w.calls[0]?.saved, w.calls[2]?.saved, w.calls.length], [["conflict", "order"], ["conflict", "order", ...files("conflict-D1_D2-1", "conflict-D1_D3-1")].sort(), 9]); }));
test("M1-6 all pairs answered: these files and no record", here(async (w) => { const answer = await start(w); deepStrictEqual([brief(answer), w.asked(), w.names()], ["to-read", asks(...PAIRS), DONE]); }));
test("M3-7 `conflict`: system text, question, model, effort, and nothing else; no line break is added", here(async (w) => {
  await start(w);
  const question = {
    about: ABOUT, rules: [{ ref: "D1", kind: "duty", under: [], text: SAVE }, { ref: "L1", kind: "limit", under: ["Never"], text: "Delete a note" }],
    facts: [{ ref: "F1", under: [], text: "Dana lives in the house." }, { ref: "C1", under: [], text: "The Archivist works for the Gardener." }, { ref: "S1", under: [], text: "Meeting notes live in docs/notes" }],
  };
  deepStrictEqual(w.calls.find((call) => call.key === "conflict D1/L1")?.given, { system: `You are one judgment step inside a program. ${NODES.conflict.form}`, prompt: JSON.stringify({ ask: NODES.conflict.text, ...question }, null, 1), model: "claude-opus-5-6", effort: "medium" });
}));
test("M3-8 `conflict`, second attempt: the faults as the last field", here(async (w) => {
  w.say["conflict D1/L1"] = [BAD.conflict, GOOD.conflict]; await start(w); const [first, again] = w.calls.filter((call) => call.key === "conflict D1/L1").map((call) => JSON.parse(call.given.prompt));
  deepStrictEqual([Object.keys(again ?? {}), again], [["ask", "about", "rules", "facts", "faults"], { ...first, faults: FAULTS.conflict }]);
}));
test("M2-4 the answer to a pair is saved word for word, with its use, model, effort, digest and time", here(async (w) => {
  const text = (question) => `\n Zoë:\r\n${JSON.stringify(GOOD.conflict(question), null, 3)}  `;
  let said; w.say["conflict D2/L2"] = [(question) => { said = text(question); return { text: said, usage: null }; }]; const answer = await start(w); const { unit: _unit, ...saved } = w.value("conflict-D2_L2-1", "conflict") ?? {};
  deepStrictEqual([brief(answer), saved], ["to-read", { text: said, usage: null, model: "claude-opus-5-6", effort: "medium", nodeDigest: DIGESTS.conflict, at: NOW }]);
}));
test("M4-5 a pair refused twice is undecided and holds up its own duty only", here(async (w) => {
  w.say["conflict D2/L1"] = [BAD.conflict, WORSE.conflict]; const answer = await all(w);
  deepStrictEqual([w.calls.length, answers(answer), states(answer)], [10, each("compatible", { "D2/L1": "undecided" }), ["D1 ready", "D2 blocked", "D3 waiting"]]);
}));
test("N2-3 a pair refused twice is never asked a third time", here(async (w) => { w.say["conflict D2/L1"] = [BAD.conflict, WORSE.conflict]; await start(w); w.forget(); deepStrictEqual([brief(await go(w)), brief(await start(w)), w.calls.length], ["to-read", "to-read", 0]); }));
test("N5-7 no answer for the seventh pair: waiting, six are done; continue asks from there", here(async (w) => {
  w.at = { 7: fails() }; const answer = await start(w); w.forget();
  deepStrictEqual([brief(answer), answer?.done, answer?.of, w.names().includes("record"), brief(await go(w)), w.asked()], ["waiting", 6, 9, false, "to-read", asks(...PAIRS.slice(6))]);
}));
test("I4-4 the order that is saved: the fields for this unit, resting on the record of `evidence`", here(async (w) => {
  await start(w); const { unit, ...order } = w.value("order", "conflict") ?? {}; const { about: _about, ...given } = fields(w);
  deepStrictEqual([typeof unit, order], ["string", { requestId: ID, basis: { station: "evidence", digest: w.value("record").digest }, previous: null, fields: given }]);
}));
test("I4-5 there is no `source.json`", here(async (w) => { await start(w); deepStrictEqual([w.names().includes("source"), w.names().includes("conflict")], [false, true]); }));
test("I3-12 `denies` are limits: compared, under their own ID", here(async (w) => { await start(w); deepStrictEqual([w.asked().filter((key) => key.endsWith("N1")), w.calls.length], [asks("D1/N1", "D2/N1", "D3/N1"), 12]); }, { denies: [{ id: "N1", action: "send", target: "mail", source: "order" }] }));
// An ID from the packet may hold signs no file name can, or differ from another one only in capitals.
const DENIES = ["n/1:*", "Mail", "mail"].map((id) => ({ id, action: "send", target: `the ${id} list`, source: "order" }));
test("I4-6 pairs with an ID from the packet: the file is named after the place of the pair, both answers are kept, everything can be read", here(async (w) => {
  const list = await toRead(w); const place = (a, b) => names(list).indexOf(`${a}/${b}`) + 1; const wanted = DENIES.map(({ id }) => `conflict-pair-${place("D1", id)}-1`);
  const answer = await w.read(program, readAll(list)); const said = w.names();
  deepStrictEqual([list.length, wanted.every((name) => said.includes(name)), said.includes("conflict-D1_L1-1"), said.includes(`reading-pair-${place("D1", "mail")}`), brief(answer), answer?.record?.pairs?.length], [18, true, true, true, "accepted", 18]);
}, { denies: DENIES }));
test("N1-3 the files for such pairs are as many as there are pairs", here(async (w) => { await start(w); deepStrictEqual([w.calls.length, w.names().filter((name) => name.endsWith("-1")).length], [18, 18]); }, { denies: DENIES }));
const factsIn = (w) => JSON.parse(w.calls[0]?.given.prompt ?? "{}").facts?.map((one) => `${one.ref} ${one.text}`).slice(0, 3);
test("I3-13 no facts and no chain in the packet: nothing is put in their place by `run`", here(async (w) => { await start(w); deepStrictEqual([factsIn(w)?.[0], Object.keys(w.value("order", "conflict")?.fields ?? {}).sort()], ["C1 The Archivist works for somebody who gives it its tasks.", ["grants", "perCall", "reader"]]); }, { fields: { facts: undefined, chain: undefined } }));
test("I3-14 the grants go into the question", here(async (w) => { await start(w); deepStrictEqual(factsIn(w)?.[2], "G1 The Archivist may write docs/notes."); }, { grants: [{ id: "G1", action: "write", target: "docs/notes", source: "order" }] }));
const refusedOrder = (more) => here(async (w) => { deepStrictEqual(await start(w), REFUSED); }, { fields: more });
test("I3-15 a fact without a source", refusedOrder({ facts: [{ id: "K7", text: "Dana lives in the house." }] }));
test("I3-16 `maxPairs` 0", refusedOrder({ maxPairs: 0 }));
test("C4-1 the reader has written a rule himself: error before anything is paid or saved", refusedOrder({ reader: "owner" }));
test("I1-4 `evidence` has no record yet", inWorld(async (w) => { w.at = { 2: fails() }; await w.start(program); w.forget(); deepStrictEqual(await start(w), REFUSED); }));

// ---------- too many ----------
test("C2-1 one pair more than `maxPairs`: no `hold`, every pair is asked and handed to the reader, continue changes nothing", here(async (w) => {
  const answer = await start(w); const [before, asked] = [w.all(), w.asked()];
  deepStrictEqual([brief(answer), answer?.tooMany, asked, names(answer?.toRead), w.names()], ["to-read", undefined, asks(...PAIRS), PAIRS, DONE]);
  deepStrictEqual([await go(w), await status(w), w.all() === before, w.calls.length], [answer, answer, true, 9]);
}, { fields: { maxPairs: 8 } }));
test("C2-2 exactly as many as allowed: all are asked", here(async (w) => { deepStrictEqual([brief(await start(w)), w.calls.length], ["to-read", 9]); }, { fields: { maxPairs: 9 } }));

// ---------- the reader ----------
test("N8-1 all answered compatible, nobody has read: each pair is handed to the reader, no record", here(async (w) => {
  const answer = await start(w); const right = joined(w, []).toRead;
  deepStrictEqual([brief(answer), answer?.record, names(answer?.toRead), answer?.toRead, w.names().includes("record")], ["to-read", undefined, PAIRS, right, false]);
}));
test("C1-1 everything is read: the record, whole", here(async (w) => {
  const readings = readAll(await toRead(w)); const answer = await w.read(program, readings); const { digest, ...record } = answer?.record ?? {};
  deepStrictEqual([brief(answer), record, digest], ["accepted", { schema: 1, station: "conflict", requestId: ID, basis: { station: "evidence", digest: w.value("record").digest }, previous: null, ...joined(w, readings), nodeDigests: { conflict: DIGESTS.conflict } }, digestOf(record)]);
}));
test("M7-4 the file of the record holds the same with `unit` in front; its place is named", here(async (w) => { const answer = await all(w); const { unit, ...saved } = w.value("record", "conflict") ?? {}; deepStrictEqual([typeof unit, saved, answer?.recordFile, answer?.requestId], ["string", answer?.record, `.local/botanist/conflict/${ID}/record.json`, ID]); }));
test("C1-2 read in two parts: the first is saved, the list gets shorter, the record is the same", here(async (w) => {
  const list = readAll(await toRead(w)); w.forget();
  const first = await w.read(program, list.slice(0, 2)); const saved = w.names().filter((name) => name.startsWith("reading")); const { unit: _unit, ...one } = w.value("reading-D1_D2", "conflict") ?? {};
  const answer = await w.read(program, list.slice(2)); const { digest: _digest, ...record } = answer?.record ?? {};
  deepStrictEqual([brief(first), names(first?.toRead), saved, one, brief(answer), record.pairs, w.calls.length], ["to-read", PAIRS.slice(2), ["reading-D1_D2", "reading-D1_D3"], list[0], "accepted", joined(w, list).pairs, 0]);
}));
test("C1-3 the reader says no: the pair counts as a contradiction, with the reason", here(async (w) => {
  const answer = await all(w, { "D1/L1": { holds: false, reason: "Saving can overwrite." } });
  deepStrictEqual([brief(answer), answers(answer), states(answer), answer?.record?.asks?.find((one) => one.to === "gardener")?.pairs?.map((pair) => [pair.rules, pair.reason])], ["accepted", each("compatible", { "D1/L1": "conflict" }), ["D1 blocked", "D2 waiting", "D3 waiting"], [[["D1", "L1"], "Saving can overwrite."]]]);
}));
test("C1-4 only compatible pairs go to the reader; a contradiction and a missing fact stand in the record", here(async (w) => {
  Object.assign(w.say, { "conflict D2/L2": [clash], "conflict D2/D3": [lacks] }); const list = await toRead(w); const answer = await w.read(program, readAll(list));
  deepStrictEqual([names(list), answers(answer)], [PAIRS.filter((name) => !["D2/L2", "D2/D3"].includes(name)), each("compatible", { "D2/L2": "conflict", "D2/D3": "fact" })]);
}));
test("C1-5 without a reader in the packet the Gardener reads", here(async (w) => { const list = await toRead(w); const answer = await w.read(program, readAll(list).map((one) => ({ ...one, by: "gardener" }))); deepStrictEqual([list.length, brief(answer), answer?.record?.reader], [9, "accepted", "gardener"]); }, { fields: { reader: undefined } }));
const refusedReading = (more) => here(async (w) => { const list = readAll(await toRead(w)); deepStrictEqual([list.length, await w.read(program, [{ ...list[0], ...more }]), names((await status(w))?.toRead)], [9, REFUSED, PAIRS]); });
test("N3-9 a reading by somebody else is not saved", refusedReading({ by: "The Printer" }));
test("N3-10 a reading of another question is not saved", refusedReading({ questionDigest: "0".repeat(64) }));
test("N3-11 a reading that says neither yes nor no is not saved", refusedReading({ holds: "yes" }));
test("N3-12 a reading without a reason is not saved", refusedReading({ reason: " " }));
test("N3-13 a reading of a pair that is not there is not saved", refusedReading({ b: "L9" }));
test("C1-6 one wrong among good ones: none of this call is saved", here(async (w) => { const list = readAll(await toRead(w), { "D1/L1": { reason: "" } }); deepStrictEqual([list.length, await w.read(program, list), names((await status(w))?.toRead)], [9, REFUSED, PAIRS]); }));
test("N1-2 a second reading of the same pair: error, the first stays", here(async (w) => {
  const list = readAll(await toRead(w)); await w.read(program, list.slice(0, 1)); const bytes = w.bytes("reading-D1_D2", "conflict");
  deepStrictEqual([typeof bytes, await w.read(program, [{ ...list[0], holds: false }]), await w.read(program, [list[0], list[1]]), w.bytes("reading-D1_D2", "conflict")], ["string", REFUSED, REFUSED, bytes]);
}));
test("C1-7 `read` before all pairs are answered, after the record, and for `evidence`: error", here(async (w) => {
  w.at = { 3: fails() }; await start(w); w.forget(); const early = await w.read(program, [{ a: "D1", b: "D2", questionDigest: "0".repeat(64), by: READER, holds: true, reason: "x" }]); await go(w);
  const list = readAll((await status(w))?.toRead ?? []); const done = await w.read(program, list); w.forget();
  deepStrictEqual([early, brief(done), await w.read(program, [list[0]]), await w.read(program, [], { unit: "evidence" })], [REFUSED, "accepted", REFUSED, REFUSED]);
}));
test("I2-2 to-read: status, continue and start give the same list, ask nobody, write nothing", here(async (w) => { const answer = await start(w); w.forget(); const before = w.all(); deepStrictEqual([brief(answer), await status(w), await go(w), await start(w), w.calls.length, w.all() === before], ["to-read", answer, answer, answer, 0, true]); }));
test("M6-3 accepted: status, continue and start give the same answer and write nothing", here(async (w) => { const answer = await all(w); w.forget(); const before = w.all(); deepStrictEqual([brief(answer), await status(w), await go(w), await start(w), w.calls.length, w.all() === before], ["accepted", answer, answer, answer, 0, true]); }));
test("C3-1 no pair at all: the record comes at once, without a call", here(async (w) => { const answer = await start(w); deepStrictEqual([brief(answer), w.calls.length, answer?.record?.pairs, w.names()], ["accepted", 0, [], ["conflict", "order", "record"]]); }, { brief: briefOf([SAVE], { limit: null, foreign: null }) }));
test("N6-3 status in the middle and without the record: started, nothing written", here(async (w) => {
  w.at = { 4: fails() }; await start(w); w.forget(); const before = w.all(); const middle = await status(w); const same = w.all() === before; await go(w);
  await w.read(program, readAll((await status(w))?.toRead ?? [])); w.remove(w.place("record", "conflict")); w.forget(); const late = w.all();
  deepStrictEqual([brief(middle), middle?.done, middle?.of, same, brief(await status(w)), w.all() === late, w.calls.length, brief(await go(w))], ["started", 3, 9, true, "started", true, 0, "accepted"]);
}));

// ---------- the earlier request ----------
const second = async (w, order, more) => {
  await all(w, more); await w.order({ id: "job-2", ...order }); await w.start(program, { id: "job-2", previous: ID }); w.forget(); return start(w, { id: "job-2", previous: ID });
};
test("M5-9 one duty was changed: only its pairs are asked; the others keep their reader's answer", here(async (w) => {
  const answer = await second(w, { brief: briefOf([box(1), box(9), SAVE]) });
  deepStrictEqual([brief(answer), w.asked(), names(answer?.toRead)], ["to-read", asks("D2/D3", "D2/L1", "D2/L2"), ["D2/D3", "D2/L1", "D2/L2"]]);
}, { brief: briefOf([box(1), box(2), SAVE]) }));
test("M5-10 nothing was changed: the record comes at once, with the digest of the earlier one", here(async (w) => { const answer = await second(w); deepStrictEqual([brief(answer), w.calls.length, typeof answer?.record?.previous, answer?.record?.previous], ["accepted", 0, "string", w.value("record", "conflict")?.digest]); }));
test("M5-11 a new fact makes all pairs new", here(async (w) => { const answer = await second(w, { fields: { facts: [{ id: "K8", text: "Dana is away.", source: "order" }] } }); deepStrictEqual([brief(answer), w.calls.length], ["to-read", 9]); }));
test("C2-3 above `maxPairs` with an earlier record: no `hold`, exactly the pairs of the change are asked and handed to the reader", here(async (w) => {
  const answer = await second(w, { brief: briefOf([SAVE, box(3), LIST]), fields: { maxPairs: 3 } }); const change = ["D1/D2", "D2/D3", "D2/L1", "D2/L2"];
  deepStrictEqual([brief(answer), answer?.tooMany, w.asked(), names(answer?.toRead)], ["to-read", undefined, asks(...change), change]);
}));

// ---------- damaged, foreign, missing ----------
const KINDS = ["order", "conflict", "conflict-D1_L1-1", "conflict-D1_L1-1-check", "reading-D1_L1", "record"];
test("N3-14 one letter changed in each kind of file: error that names it", here(async (w) => {
  await all(w); w.forget(); const seen = [];
  for (const name of KINDS) { const bytes = w.bytes(name, "conflict") ?? ""; const place = w.place(name, "conflict"); w.write(place, bytes.replace(/"unit":"/, "\"unit\":\"9")); seen.push([await go(w), String(w.error).includes(name)]); w.write(place, bytes); }
  deepStrictEqual(seen, KINDS.map(() => [REFUSED, true]));
}));
test("D1-3 a file is missing while later ones are there, or belongs to no pair: error, also for status", here(async (w) => {
  await start(w); w.forget(); const name = w.place("conflict-D1_L1-1-check", "conflict"); const bytes = w.bytes("conflict-D1_L1-1-check", "conflict") ?? ""; w.remove(name); const missing = [await go(w), await status(w)]; w.write(name, bytes);
  const between = brief(await status(w)); w.put("conflict-D7_D8-1", w.value("conflict-D1_L1-1", "conflict"), "conflict");
  deepStrictEqual([missing, between, await go(w), await status(w), w.calls.length], [[REFUSED, REFUSED], "to-read", REFUSED, REFUSED, 0]);
}));
test("N4-6 the record of `evidence` is exchanged during the run", here(async (w) => {
  w.at = { 4: fails() }; await start(w); w.forget(); const { unit, digest: _digest, ...record } = w.value("record"); const other = { ...record, limits: record.limits.slice(0, 1), open: [] }; w.put("record", { unit, ...other, digest: digestOf(other) });
  deepStrictEqual([await go(w), await start(w), await status(w)], [REFUSED, REFUSED, REFUSED]);
}));
test("D3-2 another run saved its answer first: that one counts", here(async (w) => {
  w.at = { 6: (question, world) => { const { unit } = world.value("order", "conflict"); world.put("conflict-D2_L1-1", { unit, text: JSON.stringify(clash(question)), usage: USAGE, model: "claude-opus-5-6", effort: "medium", nodeDigest: DIGESTS.conflict, at: NOW }, "conflict"); return { text: JSON.stringify(GOOD.conflict(question)), usage: USAGE }; } };
  const answer = await start(w); deepStrictEqual([brief(answer), names(answer?.toRead)], ["to-read", PAIRS.filter((name) => name !== "D2/L1")]);
}));
