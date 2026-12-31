// The small way stops after a change on the disk and goes on. Level 1 tries every ninth change, SWEEP=all each one and the stops inside a file.
// A crooked first look, a crooked list of `evidence` and a refused answer are in it, so every kind of file is met.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { BAD, compatible } from "./shapes.help.mjs";
import { stopAt } from "./disk.help.mjs";
import { ID, NOW } from "./world.help.mjs";
import { STATE, Small, brief, orderOf, program } from "./small.help.mjs";

const STEP = process.env.SWEEP === "all" ? 1 : 9;
const world = () => Object.assign(new Small(), { marked: ["D1/D2", "D2/L1", "D3/L2"], say: { "conflict D2/L1": [BAD.conflict, compatible] }, lists: { evidence: [(rows) => rows.slice(1)] }, looks: [() => "?"] });
const UNITS = ["intent", "evidence", "conflict"];
// The answers that were paid for: every saved one that did not come out of a list.
const paid = (w) => UNITS.flatMap((unit) => w.names(unit).filter((name) => /^(?!check).*-[12]$/.test(name) && w.value(name, unit).joined === undefined)).length;
const order = orderOf("small");
async function everyStop(when) {
  const goal = world(); let records; let calls;
  try { const answer = await goal.begin(program, order); records = UNITS.map((unit) => goal.bytes("record", unit)); calls = goal.calls.length; if (brief(answer) !== STATE || paid(goal) !== calls) return [`without a stop: ${brief(answer)}, ${calls} calls, ${paid(goal)} saved`]; } finally { goal.end(); }
  const wrong = [];
  for (let number = 1; number <= 600; number += STEP) {
    const w = world();
    try {
      const input = w.give(order); const run = await stopAt((process) => program.chain({ root: w.root, op: "start", input, now: NOW, call: async (given) => { if (!process.alive) throw new Error("the process has stopped"); return w.call(given); } }), { number, when });
      if (!run.stopped) return number > 30 ? wrong : [`only ${number - 1} changes on the disk were seen`];
      const hold = (isRight, what) => { if (!isRight) wrong.push(`stopped ${run.where}: ${what}`); };
      const before = w.calls.length; const kept = paid(w); const bytes = UNITS.flatMap((unit) => w.names(unit).map((name) => [name, unit, w.bytes(name, unit)]));
      hold(before - kept <= 1, `${before} calls, ${kept} saved`);
      // A call that was lost by the stop is asked again and gets the same answer.
      const again = world(); const has = (unit, name) => w.names(unit).includes(name); w.lists = has("evidence", "evidence-together-D1.A1-1") ? {} : again.lists; w.looks = has("conflict", "look-1") ? [] : again.looks; again.end();
      const answer = await (w.names("intent").includes("order") ? w.go(program, ID) : w.begin(program, order));
      hold(brief(answer) === STATE, `afterwards ${brief(answer)} ${w.error ?? ""}`); hold(w.calls.length - before === calls - kept, `${w.calls.length - before} calls afterwards, right are ${calls - kept}`);
      hold(UNITS.every((unit, index) => w.bytes("record", unit) === records[index]), "another record"); hold(bytes.every(([name, unit, text]) => w.bytes(name, unit) === text), "a saved file was changed");
    } finally { w.end(); }
  }
  return ["more than 600 changes in one run"];
}
test("Files W3 stopped after a change on the disk: the same records, nothing paid twice", async () => deepStrictEqual(await everyStop("after"), []));
if (STEP === 1) test("Files W3 the same, stopped in the middle of every file", async () => deepStrictEqual(await everyStop("half"), []));
