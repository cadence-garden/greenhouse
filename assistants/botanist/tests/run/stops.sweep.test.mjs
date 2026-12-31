// The run stops after every change on the disk and in the middle of every file. Then it goes on. The right answer is always: nothing is wrong.
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { BAD, GOOD, SAVE, SEND, WORSE, box, briefOf } from "./shapes.help.mjs";
import { ID, World, brief, readAll } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const isAnswer = (name) => /-[12]$/.test(name);

async function made({ order, unit, before, say }) {
  const w = new World(); await w.order(order);
  if (unit === "conflict") { await w.start(program); w.forget(); }
  if (before) { await before(w); w.forget(); }
  Object.assign(w.say, say); return w;
}
// Up to the record: for `conflict` the reader answers in two parts.
async function finish(w, answer, id) {
  if (brief(answer) !== "to-read") return answer;
  const list = readAll(answer.toRead); const first = await w.read(program, list.slice(0, 1), { id });
  return brief(first) === "to-read" ? w.read(program, readAll(first.toRead), { id }) : first;
}
async function everyStop(plan, when) {
  const { unit = "evidence", id = ID, previous = null, calls } = plan; const given = { unit, id, previous };
  const goal = await made(plan); let record;
  try {
    const answer = await finish(goal, await goal.start(program, given), id);
    if (brief(answer) !== "accepted" || goal.calls.length !== calls) return [`without a stop: ${brief(answer)}, ${goal.calls.length} questions`];
    record = goal.bytes("record", unit, id);
  } finally { goal.end(); }
  const wrong = [];
  for (let number = 1; number <= 200; number += 1) {
    const w = await made(plan);
    try {
      const run = await w.startAndStop(program, given, { number, when });
      if (!run.stopped) return number > 1 || when === "half" ? wrong : ["no change on the disk was seen, so nothing was tried"];
      const hold = (isRight, what) => { if (!isRight) wrong.push(`stopped ${run.where}: ${what}`); };
      const saved = w.names(unit, id); const bytes = new Map(saved.map((name) => [name, w.bytes(name, unit, id)])); const paid = w.calls.length;
      const answered = saved.filter((name) => isAnswer(name) && w.value(name, unit, id)?.carried === undefined).length;
      hold(paid - answered <= 1, `${paid} answers paid, ${answered} saved`);
      const next = saved.includes("order") ? await w.go(program, { unit, id }) : await w.start(program, given);
      const answer = await finish(w, next, id);
      hold(brief(answer) === "accepted", `afterwards ${brief(answer)} ${w.error ?? ""}`);
      hold(w.calls.length - paid === calls - answered, `${w.calls.length - paid} questions afterwards, right are ${calls - answered}`);
      hold(w.bytes("record", unit, id) === record, "another record");
      hold([...bytes].every(([name, text]) => w.bytes(name, unit, id) === text), "a saved file was changed");
    } finally { w.end(); }
  }
  return ["more than 200 changes in one run"];
}
const SMALL = { brief: briefOf([SAVE, SEND]) };
const REFUSED_ONCE = { [`acts ${SAVE}`]: [BAD.acts, GOOD.acts], "evidence print the agenda": [BAD.evidence, WORSE.evidence] };
const PAIR = { unit: "conflict", order: { brief: briefOf([SAVE, box(2)], { foreign: null }) }, say: { "conflict D1/L1": [BAD.conflict, GOOD.conflict] }, calls: 4 };
const AGAIN = { id: "job-2", previous: ID, order: SMALL, before: async (w) => { await w.start(program); await w.order({ id: "job-2", brief: briefOf([SAVE, box(5)]) }); }, calls: 2 };
test("M1-7 `evidence`, stopped after every change: the same record, and no saved answer is paid again", async () => deepStrictEqual(await everyStop({ order: SMALL, say: REFUSED_ONCE, calls: 7 }, "after"), []));
test("M1-8 `conflict`, stopped after every change: the same", async () => deepStrictEqual(await everyStop(PAIR, "after"), []));
test("M1-9 `evidence` with an earlier request, stopped after every change: the same", async () => deepStrictEqual(await everyStop(AGAIN, "after"), []));
test("M1-10 `evidence`, stopped in the middle of every file: the same", async () => deepStrictEqual(await everyStop({ order: SMALL, say: REFUSED_ONCE, calls: 7 }, "half"), []));
// The reader's answers are saved one by one. A stop between two of them must lose none and refuse none.
test("D1-2 stopped while two readings are being saved: the rest can be read, the record is the same", async () => {
  const wrong = []; let right;
  for (let number = 1; number <= 60; number += 1) {
    const w = await made(PAIR);
    try {
      const { toRead: list = [] } = await w.start(program, { unit: "conflict" }); const calls = w.calls.length;
      if (!right) { const goal = await made(PAIR); try { await finish(goal, await goal.start(program, { unit: "conflict" }), ID); right = goal.bytes("record", "conflict"); } finally { goal.end(); } }
      const run = await w.readAndStop(program, readAll(list), { number });
      if (!run.stopped) { deepStrictEqual([typeof right, number > 1, wrong], ["string", true, []]); return; }
      const now = await w.go(program, { unit: "conflict" }); const answer = brief(now) === "to-read" ? await w.read(program, readAll(now.toRead)) : now;
      if (brief(answer) !== "accepted" || w.bytes("record", "conflict") !== right || w.calls.length !== calls) wrong.push(`${run.where}: ${brief(answer)}`);
    } finally { w.end(); }
  }
  deepStrictEqual("more than 60 changes", "");
});
