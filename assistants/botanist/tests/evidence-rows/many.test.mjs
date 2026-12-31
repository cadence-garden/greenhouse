// Many made-up steps. Each is put together from parts whose rows are known beforehand, so nothing is cut or sorted here.
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { act, plain, rows } from "./shapes.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

// The same numbers in every run.
let seed = 11;
const below = (most) => { seed = (seed * 48271) % 2147483647; return seed % most; };
const THINGS = ["the lamp", "a green chair", "Ann", "room 12", "the box"];
const LEFT = ["early", "very slowly", "half wet", "twice", "3 times", "nearby"];

// One to four times "thing, piece or nothing"; between two of them stands "in", which joins and gets no row.
function madeUp() {
  const first = below(5);
  const parts = Array.from({ length: 1 + below(4) }, (_, at) => ({ thing: THINGS[(first + at) % 5], left: below(2) ? LEFT[below(6)] : "" }));
  const target = parts[below(parts.length)].thing;
  const effect = `move ${parts.map(({ thing, left }) => `${thing} ${left}`.trim()).join(" in ")}`;
  const things = parts.map(({ thing }) => thing);
  return {
    step: act({ effect: [effect], does: ["move"], things, target: [target], action: "write" }),
    right: rows(["occasion"], ["place", target], ...things.filter((thing) => thing !== target).map((thing) => ["thing", thing]), ...parts.filter(({ left }) => left).map(({ left }) => ["words", left])),
  };
}
const made = Array.from({ length: 200 }, madeUp);
const answer = (step) => { try { return plain(program.points(step)); } catch { return "error"; } };

test("T2-20 every thing and every piece has its own row, for 200 made-up steps", () => {
  deepStrictEqual(made.map(({ step }) => answer(step)), made.map(({ right }) => right));
});
