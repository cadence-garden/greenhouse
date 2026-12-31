// The passages in the answer of `chain`: the whole program, a made-up project, a stand-in for the model. Written from card.md only.
import { deepStrictEqual, ok } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DESK, ORDER, RIGHT, prepared, promptsOf } from "./brief.help.mjs";
import { UNDECIDED, holds, sentences } from "./chain.help.mjs";
import { SAVE, S1, lacks } from "./shapes.help.mjs";
import { programOf } from "./tools.help.mjs";

const program = await programOf("CHAIN", "chain/index.mjs of version 1.1");
const real = JSON.parse(readFileSync(new URL("real.json", import.meta.url), "utf8"));
const inWorld = (run) => async () => { const world = prepared(); try { return await run(world); } finally { world.end(); } };
const nearOf = (answer) => answer?.questions?.map(({ near, nearMore }) => [near, nearMore]);
// What version 1 knew: without the new fields, and without the sums of the records, which may be others now.
const asBefore = (answer) => Object.fromEntries(Object.keys(real.last).filter((field) => field !== "files").map((field) => [field, field === "questions" ? answer?.questions?.map(({ near: _near, nearMore: _more, places: _places, ...rest }) => rest) : answer?.[field]]));

// The stand-in for the model answers one pair a call, and in 1.1 six are usual.
const ONE_BY_ONE = { ...ORDER, fields: { ...ORDER.fields, perCall: 1 } };
// In 1.1 `counts` has one number more. In the chain it is 0 (card-small-way.md, O5).
const as11 = (answer) => ({ ...asBefore(answer), counts: { ...answer.counts, lookedThrough: 0 } });

test("M1-20 a whole run: each question of the answer has its passages", inWorld(async (w) => {
  const first = await w.begin(program, ONE_BY_ONE); const answer = await w.read(program, holds(first?.toRead ?? []));
  for (const { asks, near } of RIGHT) { const one = answer?.questions?.find((entry) => asks.test(entry.question)); ok(one, `no question like ${asks}`); deepStrictEqual([one.near, one.nearMore], [near, 0], one.question); }
}));
test("N1-20 everything else is as version 1 really answered: state, questions, rules, limits, notes, lines, cost", inWorld(async (w) => {
  const first = await w.begin(program, ONE_BY_ONE); const answer = await w.read(program, holds(first?.toRead ?? []));
  deepStrictEqual([asBefore(first), asBefore(answer)], [as11(real.first), as11(real.last)]);
}));
test("N5-1 the model is asked the same questions as by version 1, sign for sign: no passage goes to it", inWorld(async (w) => { await w.begin(program, ONE_BY_ONE); deepStrictEqual(promptsOf(w), real.prompts); }));
test("N4-1 a source is changed after the run read it: `status` shows what the run read, never the new text, and writes nothing", inWorld(async (w) => {
  const first = await w.begin(program, ORDER); w.write(DESK.place, "Step \"Park the folder\": Burn it.\n"); const before = w.all(); const later = await w.status(program);
  deepStrictEqual([JSON.stringify(later).includes("Burn it"), nearOf(later), nearOf(first)?.flat(2).length > 0, w.all() === before], [false, nearOf(first), true, true]);
}));
test("N4-2 a source with another sum than the order names, and a file the order does not name: nothing of them is shown", inWorld(async (w) => {
  w.write("docs/private.md", "Step \"Park the folder\": Ask the lawyer.\n"); w.write(DESK.place, DESK.text);
  const { text: _text, ...entry } = DESK;
  const answer = await w.begin(program, { ...ORDER, sources: [{ ...entry, sha256: "0".repeat(64) }] }); const shown = answer?.questions?.flatMap(({ near }) => near ?? ["missing"]);
  deepStrictEqual([shown, JSON.stringify(answer).includes("lawyer"), answer?.questions?.length > 0], [[], false, true]);
}));
test("M1-47 an open point, a missing fact and somebody else's limit in one real run: nothing is looked for", inWorld(async (w) => {
  w.say["conflict D1/L1"] = [lacks]; const text = `${UNDECIDED}\nNobody says who Dana is.\nThis limit does not come from you. Does it hold?\nNothing leaves the house on Sunday.\n`;
  const answer = await w.begin(program, { brief: { messages: [...sentences(SAVE, "Perhaps tag the notes").messages, { by: "other", text: "Nothing leaves the house." }] }, sources: [S1, { ...DESK, text }] });
  deepStrictEqual(answer?.questions?.map(({ from, question, near, nearMore }) => [from, question, near, nearMore]), [["intent", UNDECIDED, null, 0], ["conflict", "This limit does not come from you. Does it hold?", null, 0], ["conflict", "Nobody says who Dana is.", null, 0]]);
}));
test("M1-21 the brief could not be read twice: its question has the fields too, and nothing was looked for", inWorld(async (w) => {
  w.say["intent "] = [() => ({ nothing: 1 }), () => ({ nothing: 2 })]; const answer = await w.begin(program, ORDER);
  deepStrictEqual([answer?.state, nearOf(answer)], ["hold", [[null, 0]]]);
}));
