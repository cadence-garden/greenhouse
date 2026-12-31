// The run stops after a change on the disk, also in the middle of a call of six. Then it goes on. Level 1 tries every seventh change; SWEEP=all tries each one and the stops inside a file. The right answer is always: nothing is wrong.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { BAD, SAVE, SEND, box, briefOf, clash } from "./shapes.help.mjs";
import { brief, goOn, orderWith, program, read, ready, start } from "./per.help.mjs";

const STEP = process.env.SWEEP === "all" ? 1 : 7;
const isPaid = (w, name) => /-[12]$/.test(name) && w.value(name, "conflict")?.joined === undefined;
// Three duties and one limit: six pairs. If a call was lost by the stop and is asked again, it brings the same answer as before.
async function everyStop({ say = {}, list = (entries) => entries, perCall, calls }, when) {
  const made = async () => { const w = await ready(orderWith(perCall, { brief: briefOf([SAVE, SEND, box(4)], { foreign: null }) })); Object.assign(w.say, say); w.list = { 1: list, 2: list, 3: list }; return w; };
  const goal = await made(); let record;
  try {
    const answer = await read(goal, await start(goal)); if (brief(answer) !== "accepted" || goal.calls.length !== calls) return [`without a stop: ${brief(answer)}, ${goal.calls.length} calls`];
    record = goal.bytes("record", "conflict");
  } finally { goal.end(); }
  const wrong = [];
  for (let number = 1; number <= 300; number += STEP) {
    const w = await made();
    try {
      const run = await w.startAndStop(program, { unit: "conflict" }, { number, when });
      if (!run.stopped) return number > 10 ? wrong : [`only ${number - 1} changes on the disk were seen`];
      const hold = (isRight, what) => { if (!isRight) wrong.push(`stopped ${run.where}: ${what}`); };
      const saved = w.names("conflict"); const bytes = new Map(saved.map((name) => [name, w.bytes(name, "conflict")])); const before = w.calls.length;
      const kept = saved.filter((name) => isPaid(w, name)).length;
      hold(before - kept <= 1, `${before} calls paid, ${kept} saved`);
      const answer = await goOn(w);
      hold(brief(answer) === "accepted", `afterwards ${brief(answer)} ${w.error ?? ""}`);
      hold(w.calls.length - before === calls - kept, `${w.calls.length - before} calls afterwards, right are ${calls - kept}`);
      hold(w.bytes("record", "conflict") === record, "another record");
      hold([...bytes].every(([name, text]) => w.bytes(name, "conflict") === text), "a saved file was changed");
    } finally { w.end(); }
  }
  return ["more than 300 changes in one run"];
}
const ONE_REFUSED = { perCall: 6, say: { "conflict D1/L1": [BAD.conflict, clash] }, calls: 2 };
const GAP = { perCall: 4, say: { "conflict D1/D3": [clash] }, list: (entries) => (entries.length === 4 ? entries.filter(({ pair }) => pair !== 2) : entries), calls: 6 };
test("N3-5 six in a call, one of them refused, stopped after a change on the disk: the same record, nothing paid twice", async () => deepStrictEqual(await everyStop(ONE_REFUSED, "after"), []));
if (STEP === 1) test("N3-6 the same, stopped in the middle of every file", async () => deepStrictEqual(await everyStop(ONE_REFUSED, "half"), []));
test("N3-7 four in a call with a gap in the list, then two: stopped after a change on the disk", async () => deepStrictEqual(await everyStop(GAP, "after"), []));
