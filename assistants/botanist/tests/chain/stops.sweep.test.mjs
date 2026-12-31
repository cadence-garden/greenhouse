// The chain stops after every change on the disk and in the middle of every file. Then the same call is made again. The right answer is always: nothing is wrong.
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { Chain, HALL, ID, SMALL, holds, sentences } from "./chain.help.mjs";
import { stopAt } from "./disk.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const NOW = "2026-12-27T08:00:00.000Z";
const FOLDERS = ["intent", "evidence", "conflict", "chain"].map((unit) => `.local/botanist/${unit}`);
const savedOf = (w) => new Map(FOLDERS.flatMap((folder) => [...w.files(folder)]).filter(([name]) => name.endsWith(".json")));
const plain = ({ cost: _cost, ...answer }) => JSON.stringify(answer);

async function made(plan) {
  const w = new Chain(); if (plan.before) { await plan.before(w); w.forget(); }
  return [w, w.give(plan.order)];
}
async function finish(w, answer, id) { return answer?.state === "to-read" ? w.read(program, holds(answer.toRead), id) : answer; }
async function everyStop(plan, when) {
  const { id = ID } = plan.order; const [goal, first] = await made(plan); let right; let calls;
  try { const answer = await finish(goal, await goal.try(program, "start", first, NOW), id); if (answer?.state !== "ready") return [`without a stop: ${answer?.state ?? answer} ${goal.error ?? ""}`]; right = plain(answer); calls = goal.calls.length; } finally { goal.end(); }
  const wrong = [];
  for (let number = 1; number <= 300; number += 1) {
    const [w, input] = await made(plan);
    try {
      const run = await stopAt((process) => w.run(program, "start", input, NOW, async (...given) => { if (!process.alive) throw new Error("the process has stopped"); return w.call(...given); }), { number, when });
      if (!run.stopped) return number > 1 ? wrong : ["no change on the disk was seen, so nothing was tried"];
      const whole = [...savedOf(w)].filter(([, bytes]) => { try { JSON.parse(bytes); return true; } catch { return false; } }); const paid = w.calls.length;
      const answer = await finish(w, await w.try(program, "start", input, NOW), id); const now = savedOf(w);
      if (answer?.state !== "ready" || plain(answer) !== right) wrong.push(`stopped ${run.where}: ${answer?.state ?? answer} ${w.error ?? ""}`);
      if (w.calls.length > calls + 1 || w.calls.length < paid) wrong.push(`stopped ${run.where}: ${w.calls.length} questions, right are ${calls}, or one more for an answer that was not saved`);
      if (whole.some(([name, bytes]) => now.get(name) !== bytes)) wrong.push(`stopped ${run.where}: a saved file was changed`);
    } finally { w.end(); }
  }
  return ["more than 300 changes in one run"];
}
const NEW = { order: { brief: SMALL } };
const NEXT = { before: (w) => w.whole(program, { brief: SMALL }), order: { id: "job-2", previous: ID, base: ID, brief: sentences(HALL) } };
test("M6-3 new work, stopped after every change: the same answer, nothing paid twice", async () => deepStrictEqual(await everyStop(NEW, "after"), []));
test("M6-4 a second order, stopped after every change: the same, the earlier request is not forgotten", async () => deepStrictEqual(await everyStop(NEXT, "after"), []));
test("M6-5 new work, stopped in the middle of every file: the same", async () => deepStrictEqual(await everyStop(NEW, "half"), []));
