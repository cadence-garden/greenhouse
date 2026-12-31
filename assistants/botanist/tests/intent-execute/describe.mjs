// Written from card.md (execute) and card-programs.md (record, base) only.
import { AUTHORITY } from "./shapes.help.mjs";
import { ID, NOW, REFUSED, World, brief } from "./world.help.mjs";

export const title = "from the brief to the record, without paying twice";
export const lines = {
  M1: "every finished step is saved before the next begins", M2: "after a stop, on at the first step that is not saved", M3: "the answer is saved word for word before anything looks at it", M4: "the node is called exactly as in the proved run",
  M5: "a refused answer is asked for once more, with the faults", M6: "the record holds what the card lists, its digest fits", M7: "the same request gives the same record, byte for byte",
  N1: "a saved file is never changed, replaced or deleted", N2: "never a third call, apart from calls without an answer", N3: "no damaged or foreign saved file counts", N4: "the same request with another content never counts",
  N5: "no record from a refused answer", N6: "a failed call is no answer", N7: "`status` writes nothing and asks nobody", N8: "the brief never gets into a message", N9: "no file outside the folder of the run",
  D1: "saved files do not fit each other: error that names the file", D2: "unknown whether an answer came: it did not, ask again", D3: "two runs at the same time: the answer saved first counts for both",
  I1: "operations, input and `now`", I2: "the request ID as the name of a folder", I3: "brief and base stand in the attachments; those are checked", I4: "the base: a record that fits its digest and the baseline", I5: "create without, update with a base",
  I6: "a finished reading stands in for the first answer", I7: "`goesTo`", I8: "`hold`: faults and answers; `continue` changes nothing", I9: "from the text to the answer, as in the proved run", I10: "after `source.json` the files outside are not opened any more",
  R1: "a limit in force stands in `limits`; it is out only while an entry in force replaces it", R2: "a limit out of force stands as a whole in `replaced`, with its number, in every later record", R3: "it holds again in a later request as soon as nothing in force replaces it, under its old number",
  R4: "a duty that was replaced stays out; if nothing stands in its place, `trace` says so", R5: "the names in that sentence", R6: "`beneficiary` and `goal` of the base stay if the answer names none", R7: "if it names others, only those count, and `trace` has a row with old and new",
  L1: { text: "no line of the card: the number of a limit in an example", nobody: "tested under R1 to R3" }, L2: { text: "no line of the card: the number of a limit in an example", nobody: "tested under R1 to R3" },
  O1: "a base in the old form, or one that has lost a limit: error, nothing written",
  U1: "another version of the unit wrote the file: it stays and counts", F1: "form unclear: refuse, never guess (card-programs, D1)",
  C1: { text: "`nodeDigest` is not the proved one: the unit refuses to call", nobody: "only by changing a file of the unit itself; the builder shows it by hand" },
  C2: { text: "`call.mjs`, the real call", nobody: "no test calls a model (card)" },
  C3: { text: "`state.mjs` can be exchanged", nobody: "its own set is intent-state; whoever builds a second part runs this set with the second part" },
  W1: { text: "who and why, source, not part of it", nobody: "context or excluded" },
};

const all = (id, more) => ({ missing: id, null: id, type: id, empty: id, blank: id, form: id, unknown: id, almost: id, value: id, edge: id, ...more });
const text = { type: "text" };

export const situations = {
  start: {
    start: () => { const world = new World(); return { world, input: world.order(), packet: world.packet(), now: NOW }; }, end: (x) => x.world.end(), refused: REFUSED,
    run: (program, x) => { x.world.write(x.world.handoff(), JSON.stringify(x.packet)); return x.world.try(program, "start", x.input, x.now ?? null); },
    right: "M6", look: (answer) => [answer.state, answer.record?.about, answer.record?.authority, answer.record?.exclusions], accepted: (x) => ["accepted", x.input.about, x.packet.ticket.authority, x.packet.ticket.intent.nonGoals],
    lines: all("F1"),
    fields: {
      now: { type: "time", lines: all("I1") },
      input: { type: "record", lines: all("I1"), fields: { handoff: { ...text, lines: all("I1") }, about: { ...text, lines: all("I1") }, brief: { ...text, lines: all("I3") }, base: { type: "nullOnly", lines: all("I5") }, reading: { type: "nullOnly", lines: all("I6"), leave: { value: "a reading that is no reading: error or refused by `check`, the card does not say", empty: "the same" } } } },
      "packet.requestId": { ...text, also: ["packet.ticket.requestId"], lines: all("I2"), leave: { almost: "the card does not say what a packet with two IDs is" } },
      "packet.revision": text,
    },
  },
  later: {
    start: async (program) => { const world = new World(); await world.start(program); return { world, op: "continue", input: { requestId: ID }, now: NOW }; }, end: (x) => x.world.end(), refused: REFUSED,
    run: (program, x) => x.world.try(program, x.op, x.input, x.now ?? null), right: "M2", look: brief, accepted: () => "accepted", lines: all("I1"),
    fields: { op: { type: "oneOf", values: ["continue", "status"] }, now: { type: "time" }, input: { type: "record", fields: { requestId: text } } },
  },
};

const ids = (value) => ({ "packet.requestId": value, "packet.ticket.requestId": value });
const LONG = "a".repeat(100);
export const own = [
  ["I2-1", "start", "ID with every sign that is allowed", ids("9a.B_c-D"), { is: { state: "accepted", requestId: "9a.B_c-D", "record.requestId": "9a.B_c-D" } }],
  ["I2-2", "start", "ID of 100 signs", ids(LONG), { is: { state: "accepted", requestId: LONG } }],
  ["I2-3", "start", "ID of 101 signs", ids(`${LONG}a`), "refused"],
  ["I2-4", "start", "ID that leads out of the folder", ids("../../outside"), "refused"],
  ["I2-5", "start", "ID of two points", ids(".."), "refused"],
  ["I2-6", "start", "ID that ends with a point", ids("intent-1."), "refused"],
  ["I2-7", "start", "ID that begins with a hyphen", ids("-intent"), "refused"],
  ["I2-8", "start", "ID that begins with a point", ids(".intent"), "refused"],
  ["I2-9", "start", "ID with a blank", ids("intent 1"), "refused"],
  ["I2-10", "start", "ID with an accent", ids("intént"), "refused"],
  ["I2-11", "start", "ID with a line break at the end", ids("intent-1\n"), "refused"],
  ["I2-12", "start", "ID with a backslash", ids("a\\b"), "refused"],
  ["I2-13", "start", "ID with a colon", ids("a:b"), "refused"],
  ["I2-14", "later", "ID that leads elsewhere and back", { "input.requestId": `../intent/${ID}` }, "refused"],
  ["I1-1", "later", "a request nobody has started", { "input.requestId": "intent-2" }, "refused"],
  ["I1-2", "later", "status of a request nobody has started", { op: "status", "input.requestId": "intent-2" }, "refused"],
  ["F1-1", "start", "the packet has no ticket", { "packet.ticket": null }, "refused"],
  ["F1-2", "start", "the packet has no work order", { "packet.ticket.workOrder": null }, "refused"],
  ["F1-3", "start", "a route the unit does not know", { "packet.ticket.workOrder.route": "retire" }, "refused"],
  ["F1-4", "start", "no authority", { "packet.ticket.authority": "" }, "refused"],
  ["F1-5", "start", "no attachments", { "packet.ticket.workOrder.attachments": [] }, "refused"],
  ["I5-1", "start", "an update without a base", { "packet.ticket.workOrder.route": "update", "packet.ticket.workOrder.baseline": "5".repeat(64) }, "refused"],
  ["M6-1", "start", "nothing is excluded", { "packet.ticket.intent.nonGoals": [], "packet.ticket.intent.notGranted": [] }, { is: { state: "accepted", "record.exclusions": [], "record.authority": AUTHORITY } }],
];
export const questions = [
  "TESTED (2026-12-27): a limit is withdrawn, a later request withdraws the withdrawal. The limit rests on, and the person is told: by `hold` if both answers name the limit, by an open point if the answer says `open`.",
  "The 23 questions about the first card: answered, all as proposed, with these additions. 5: only once `source.json` is saved; with `order.json` alone, brief and base are read again and must fit its sums, otherwise error and nothing written. 14, 20: `unit` is the first field in `value`, also in `record.json`; `digest` is taken without `digest` and `unit`; the record in the answer has no `unit`. 17: each `undecided` of the base gets a row in `trace`, `{ref: <its id>, became: [\"asked-before\"]}`, after the statements of the base and before the passages. 2: `highest` comes from the base and only grows.",
  "TESTED. \"One call for each `start` or `continue`\" is read as: after a rejected call nothing asks again by itself. A refused answer is still asked for once more in the same run (M5).",
  "TESTED. `reason` after a rejected call: the error of a call can hold the whole question, and with it the brief. So no words of the brief may stand in it. Proposal: `error.code` if there is one, otherwise fixed words; the text of the error is not passed on.",
  "TESTED. No error of the unit quotes the brief, also when it is no JSON (`JSON.parse` quotes the text by itself).",
  "TESTED. A saved answer whose `nodeDigest` is not the proved one: error that names the file. If another version of the unit saved it (`unit`), it stays and counts, as the card says.",
];
