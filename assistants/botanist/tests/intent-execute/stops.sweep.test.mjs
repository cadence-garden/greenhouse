// The computer stops after every change on the disk; the first one after a call is the stop between answer and file. Then the run goes on. The right answer is always: nothing is wrong.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { BAD, BAD_TOO, GOOD } from "./shapes.help.mjs";
import { World, brief, says } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

// The run without a stop: its last file, its state and the number of its calls.
async function whole(model, given) {
  const w = new World();
  try { w.model = [...model]; const answer = await w.start(program, given); return { state: brief(answer), record: w.bytes("record"), check: w.value("check-2"), calls: w.calls.length }; } finally { w.end(); }
}

async function everyStop(model, right, when, given) {
  // A program that writes in pieces has no moment in the middle of a file; the stops after each change try it.
  const goal = await whole(model, given);
  if (goal.state !== right) return [`without a stop the state is ${goal.state}`];
  const wrong = [];
  for (let number = 1; number <= 120; number += 1) {
    const w = new World();
    try {
      w.model = [...model];
      const run = await w.startAndStop(program, given, { number, when });
      if (!run.stopped) return number > 1 || when === "half" ? wrong : ["no change on the disk was seen, so nothing was tried"];
      const hold = (isRight, what) => { if (!isRight) wrong.push(`stopped ${run.where}: ${what}`); };
      const saved = new Map(w.names().map((name) => [name, w.bytes(name)]));
      const answers = ["answer-1", "answer-2"].filter((name) => saved.has(name)).length;
      const paid = w.calls.length;
      hold(paid - answers <= 1, `${paid} answers paid, ${answers} saved`);
      // From here on the model says what comes after the answers that are saved.
      w.model = [...Array.from({ length: paid }), ...model.slice(answers)];
      const answer = saved.has("order") ? await w.go(program) : await w.start(program, given);
      hold(brief(answer) === right, `afterwards ${brief(answer)}`);
      hold(w.calls.length - paid === goal.calls - answers, `${w.calls.length - paid} questions afterwards, right are ${goal.calls - answers}`);
      hold(w.bytes("record") === goal.record, "another record");
      hold(JSON.stringify(w.value("check-2")) === JSON.stringify(goal.check), "another second check");
      hold([...saved].every(([name, bytes]) => w.bytes(name) === bytes), "a saved file was changed");
    } finally { w.end(); }
  }
  return ["more than 120 changes in one run"];
}

test("M2-11 stopped after every change, one good answer: the same record, and no saved answer is paid again", async () => deepStrictEqual(await everyStop([says(GOOD)], "accepted", "after"), []));
test("M2-12 stopped after every change, first answer refused: the same record, and no saved answer is paid again", async () => deepStrictEqual(await everyStop([says(BAD), says(GOOD)], "accepted", "after"), []));
test("M2-13 stopped after every change, both answers refused: hold, never a third question", async () => deepStrictEqual(await everyStop([says(BAD), says(BAD_TOO)], "hold", "after"), []));
test("M2-14 stopped after every change, a finished reading: the same record, nobody is asked", async () => deepStrictEqual(await everyStop([], "accepted", "after", { reading: GOOD }), []));
test("M2-15 stopped in the middle of every file: the same record, and no saved answer is paid again", async () => deepStrictEqual(await everyStop([says(BAD), says(GOOD)], "accepted", "half"), []));
