// Two invented cards as large as real ones. Large texts, so they run only for the faults that the quick tests do not notice.
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { COUNTER, SHELF } from "./real.help.mjs";
import { face, gaps, lineIds, only, read } from "./world.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program (program/start.mjs)");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

test("M1-6 the card of shelf: all 17 ids in order, the one in the row Source too", () =>
  deepStrictEqual(lineIds(read(program, SHELF)), ["M1", "M2", "M3", "M4", "M5", "N1", "N2", "N3", "N4", "N5", "N6", "N7", "N8", "D1", "D2", "D3", "W6"]));
test("M1-7 the card of counter: all 19 ids in order", () =>
  deepStrictEqual(lineIds(read(program, COUNTER)), ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "N1", "N2", "N3", "N4", "N5", "N6", "N7", "N8", "D1", "D2", "D3", "D4"]));
test("I1-10 both large cards have an interface that holds its last sentence", () =>
  deepStrictEqual([[SHELF, "is refused, as today."], [COUNTER, "with the reason `not-mine`."]].map(([text, end]) => String(face(read(program, text))).endsWith(end)), [true, true]));
test("N1-42 the card of shelf: its first and its last point are told, no row or paragraph with a numbered line is", () => {
  const found = only(gaps(program, SHELF), (gap) => gap.startsWith("point without a number: "));
  deepStrictEqual([found?.[0], found?.at?.(-1), only(found, (gap) => /Must|When in doubt|Source|Field \| Content/.test(gap)), only(found, (gap) => gap.includes("Not part of it"))?.length],
    ["point without a number: Block `shelf` of the reading room; plan step C.4. **Draft 2*", "point without a number: Agreed with its guesses. Added: **a card is dried with sand", [], 1]);
});
