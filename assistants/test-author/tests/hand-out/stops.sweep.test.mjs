// hand-out stopped at every write, in the middle of it and right after it, and called again.
import { under } from "./watch.help.mjs"; // first, so that every import of node:fs in the program sees the watched calls
import { deepStrictEqual } from "node:assert";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { handOut, handOutCall, handedOutRight, inReady, look, names, remove } from "./world.help.mjs";

// For the stop at write 1, 2, 3 ... until a call ends without reaching it: what is wrong after the stop and after the call again.
const sweep = async (when) => {
  const wrong = [];
  let number = 0, reached = true;
  while (reached && number < 300) {
    number += 1;
    await inReady(async (folder) => {
      const now = { stop: { number, when } };
      try { await under(now, () => handOutCall(folder)); } catch { /* the stop, or an error after it */ }
      reached = Boolean(now.dead);
      if (!reached) return;
      const out = join(folder, "handed-out");
      if (existsSync(join(out, "sums.json")) && !handedOutRight(folder)) wrong.push(`${number}: sums.json stands, but handed-out is not complete`);
      const again = await handOut(folder);
      if (again.code !== 0) wrong.push(`${number}: again: ${again.err}`);
      if (!handedOutRight(folder)) wrong.push(`${number}: again: handed-out not as it must be: ${names(out)}`);
      if (!existsSync(join(folder, "report.json"))) wrong.push(`${number}: again: no report.json`);
      const before = JSON.stringify(look(folder));
      await handOut(folder);
      if (JSON.stringify(look(folder)) !== before) wrong.push(`${number}: a third call changed files`);
    });
  }
  return { tried: number > 3, wrong };
};

test("N6-1 stopped in the middle of each write: handed-out never looks finished while incomplete, and hand-out again finishes it", async () =>
  deepStrictEqual(await sweep("half"), { tried: true, wrong: [] }));
test("M5-4 stopped right after each write: hand-out again finishes it, and a third call changes nothing", async () =>
  deepStrictEqual(await sweep("after"), { tried: true, wrong: [] }));
test("A3-1 a folder with all files of handed-out but sums.json is not finished: hand-out writes sums.json", async () =>
  deepStrictEqual(await inReady(async (folder) => { await handOut(folder); remove(folder, "handed-out/sums.json"); const run = await handOut(folder);
    return [run.code, handedOutRight(folder)]; }), [0, true]));
