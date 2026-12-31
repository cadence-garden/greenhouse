// Written from card.md only. The steps, the reader and the stops stand in the *.test.mjs files.
import { ID, LATER, NOW, REFUSED, World, brief } from "./world.help.mjs";

export const title = "one run for `evidence` and `conflict`: no step twice, no answer paid twice";
export const lines = {
  M1: "every finished step is saved before the next; continue goes on at the first one missing", M2: "an answer is saved word for word before anything looks at it", M3: "the node is called as in its proved run", M4: "a refused answer is asked for once more, with the faults; then only its own duty, act or pair is held up",
  M5: "a question already answered in the previous request is not paid for again", M6: "the same request gives the same record, byte for byte", M7: "the record names the digests of the records it was made from",
  N1: "a saved file is never changed, replaced or deleted", N2: "never a third answer for one question", N3: "no damaged or foreign saved file counts", N4: "the same request never goes on with other records, sources or fields", N5: "a failed or late call is no answer and is not asked again by itself",
  N6: "`status` writes nothing and calls nobody", N7: "no record while a question is without its answer", N8: "no pair is compatible before its reader has answered",
  D1: "saved files do not fit each other: error that names the file", D2: "unknown whether an answer came: it did not (tested as N5 and M1)", D3: "two runs at once: the answer saved first counts",
  I1: "operations, input, `now`; what has to be there before", I2: "the states and what stands with them", I3: "what is taken from the packet; a missing field stays missing, a damaged one is an error before the first file", I4: "the files and what is in them",
  S1: "`evidence`: the states of the sources; only verified texts are asked about", S2: "`evidence`: acts without rows, `asks`, `rest`", S3: "`evidence`: the IDs of the rows",
  C1: "`conflict`: the reader, and `read`", C2: "`conflict`: too many pairs", C3: "`conflict`: no pair, no call", C4: "`conflict`: the reader must not have written a rule",
};
for (const id of ["D2"]) lines[id] = { text: lines[id], nobody: "tested as N5-1 to N5-4 and in the stops of M1" };
const all = (id) => Object.fromEntries(["missing", "null", "type", "empty", "blank", "form", "unknown", "almost", "value", "edge", "repeat"].map((kind) => [kind, id]));
const text = { type: "text" };
const situation = (op, before, accepted, more = {}, extra = {}) => ({
  start: async (program) => { const world = await new World().order(); await before(world, program); world.forget(); return { world, op, input: { unit: "evidence", requestId: ID, ...more }, now: NOW }; },
  end: (x) => x.world.end(), run: (program, x) => x.world.try(program, x.op, x.input, x.now ?? null), refused: REFUSED, look: brief, accepted: () => accepted, right: "I1", lines: all("I1"), ...extra,
});
const nothing = () => {};
export const situations = {
  start: situation("start", nothing, "accepted", { previous: null }, { fields: { now: { type: "time" }, input: { type: "record", fields: { unit: text, requestId: text, previous: { type: "nullOnly" } } } } }),
  later: situation("continue", (world, program) => world.start(program), "accepted", {}, { fields: { op: { type: "oneOf", values: ["continue", "status"] }, now: { type: "time" }, input: { type: "record", fields: { unit: text, requestId: text } } } }),
};
export const own = [
  ["I1-5", "later", "a request nobody has started", { "input.requestId": "job-2" }, "refused"],
  ["I1-6", "later", "status of a request nobody has started", { op: "status", "input.requestId": "job-2" }, "refused"],
  ["I1-7", "start", "an ID that leads out of the folder", { "input.requestId": `../intent/${ID}` }, "refused"],
  ["I1-14", "start", "an ID that leads elsewhere and back: the files would stand under another ID", { "input.requestId": `x/../${ID}` }, "refused"],
  ["I1-15", "start", "an ID with a dot at the end: the same folder on some computers", { "input.requestId": `${ID}.` }, "refused"],
  ["I1-8", "later", "an ID that leads elsewhere and back", { "input.requestId": `../evidence/${ID}` }, "refused"],
  ["I1-9", "start", "the request is its own earlier one", { "input.previous": ID }, "refused"],
  ["I1-10", "start", "`intent` as the unit: it has a program of its own", { "input.unit": "intent" }, "refused"],
  ["I1-11", "start", "an earlier request that leads out of the folder", { "input.previous": "../../x" }, "refused"],
  ["I1-12", "later", "an operation of another program", { op: "judge" }, "refused"],
  ["I1-13", "later", "a later time changes nothing", { now: LATER }, "accepted"],
];
export const questions = [
  "`nodeDigests` in the records has no form on the card. The cases expect one field for each stage: `{acts, evidence}` and `{conflict}`.",
];
