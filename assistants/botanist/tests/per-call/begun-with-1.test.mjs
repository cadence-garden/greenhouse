// A request begun with version 1 whose packet already named `perCall`. Version 1 did not know the field, so its order.json does not have it.
// It is finished one by one, and what was paid for is used.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { PAIRS, clash } from "./shapes.help.mjs";
import { fails } from "./world.help.mjs";
import { brief, goOn, one, orderWith, plain, readyBy1, start, status, v1, whole } from "./per.help.mjs";

test("V1-6 begun with version 1, the packet names six in a call: finished one by one, the saved answers are used, none is paid for twice", async () => {
  const [w, old] = [await readyBy1(orderWith(6)), await readyBy1(orderWith(6))];
  try {
    for (const world of [w, old]) world.say["conflict D1/L1"] = [clash];
    const right = await whole(old, {}, v1);
    w.at = { 5: fails() }; const first = await start(w, {}, v1); w.forget();
    const saved = new Map(w.names("conflict").map((name) => [name, w.bytes(name, "conflict")]));
    const half = await status(w); const answer = await goOn(w);
    deepStrictEqual([brief(first), first?.done, brief(half), half?.done], ["waiting", 4, "started", 4]);
    deepStrictEqual([w.asked(), brief(answer), plain(answer)], [one(...PAIRS.slice(4)), "accepted", right]);
    deepStrictEqual([...saved].filter(([name, bytes]) => w.bytes(name, "conflict") !== bytes), []);
    deepStrictEqual(w.names("conflict").filter((name) => name.includes("together")), []);
  } finally { w.end(); old.end(); }
});
