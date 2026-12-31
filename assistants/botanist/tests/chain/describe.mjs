// Written from card.md only. Steps, questions, notes, cost and the stops stand in the *.test.mjs files.
import { Chain, ID, SMALL } from "./chain.help.mjs";
import { REFUSED } from "./world.help.mjs";

export const title = "one card in, one answer out: `chain`";
const VIEW = "tested in the set of `view` (botanist-view-1)";
const CARD = "name of an example on the card";
export const lines = {
  M1: "one call runs the three units in order, each as far as it can; the parts of the answer", M2: "the state and the one next step", M3: "all questions in one list, the same one once; the notes", M4: "every line is there, also over several requests",
  M5: "calls and tokens are named", M6: "the same files give the same answer",
  N1: "nothing lost is shown as fine, also words of the brief", N2: "`ready` never too early", N3: "an outdated record does not count", N4: "`status` writes nothing",
  N5: { text: "a question for a person is only handed on", nobody: "the interface has no way to ask a person; the text of each question is tested in M3" }, N6: "no limit is missing in the answer",
  N7: "a record of conflict that contradicts itself never comes out as finished",
  D1: "records that do not fit: `fault`", D2: { text: "a waiting line without a question is lost", nobody: VIEW },
  I1: "operations, input, `now`, the earlier request", I2: "`read`",
  B16: { text: "an order of the Gardener", nobody: "no rule" },
  ...Object.fromEntries(["D3", "D4", "D5", "D6", "D9", "L1", "L2", "Q1", "X1"].map((id) => [id, { text: "an ID in an example", nobody: CARD }])),
};
const all = (id) => Object.fromEntries(["missing", "null", "type", "empty", "blank", "form", "unknown", "almost", "value", "edge", "repeat"].map((kind) => [kind, id]));
const NOW = "2026-12-28T09:30:00.125Z";
const text = { type: "text" };
const situation = (op, before, accepted, extra) => ({
  start: async (program) => { const world = new Chain(); const input = await before(world, program); world.forget(); return { world, op, input, now: NOW }; },
  end: (x) => x.world.end(), run: (program, x) => x.world.try(program, x.op, x.input, x.now ?? null), refused: REFUSED, look: (answer) => answer?.state ?? answer, accepted: () => accepted, right: "I1", lines: all("I1"), ...extra,
});
export const situations = {
  start: situation("start", (world) => world.give({ brief: SMALL }), "to-read", { fields: { now: { type: "time" }, input: { type: "record", fields: { handoff: text, about: text, brief: text, base: { type: "nullOnly" }, previous: { type: "nullOnly" } } } } }),
  later: situation("continue", async (world, program) => { await world.begin(program, { brief: SMALL }); return { requestId: ID }; }, "to-read", { fields: { op: { type: "oneOf", values: ["continue", "status"] }, now: { type: "time" }, input: { type: "record", fields: { requestId: text } } } }),
};
export const own = [
  ["I1-7", "later", "a request nobody has started", { "input.requestId": "job-2" }, "refused"],
  ["I1-8", "later", "an ID that leads elsewhere and back", { "input.requestId": `x/../${ID}` }, "refused"],
  ["I1-9", "later", "an ID with a dot at the end: the same folder on some computers", { "input.requestId": `${ID}.` }, "refused"],
  ["I1-10", "start", "the request is its own earlier one", { "input.previous": ID }, "refused"],
  ["I1-11", "start", "an earlier request that leads out of the folder", { "input.previous": "../../x" }, "refused"],
  ["I1-12", "later", "an operation of another program", { op: "judge" }, "refused"],
  ["I1-13", "later", "a later time changes nothing", { now: "2027-03-01T00:00:00.000Z" }, "accepted"],
];
export const questions = [];
