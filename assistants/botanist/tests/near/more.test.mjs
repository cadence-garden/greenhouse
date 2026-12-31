// `near`, what draft 4 of the card added: names of fields, questions without an object, cuts around the words, quotation marks. Written from card.md only.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { SAY_AGAIN } from "./shapes.help.mjs";
import { ask, lacking, places, question, source, under } from "./near.help.mjs";
import { programOf } from "./tools.help.mjs";

const program = await programOf("SUBJECT", "the program with `near`");

// ---------- the name of a field is no thing ----------
// The first line holds the name of the field, the second says something about the act.
function fieldNamed(name, asks) {
  const [one] = ask(program, [question("Q1", ["D1"], asks)], [lacking("R1", "D1", name, asks, "print the list")], [source("s1", `The ${name} stands on page two.`, "Step \"Print the list\": Use the hall.")]);
  deepStrictEqual(places({ near: one?.near, more: one?.nearMore }), [["s1:2 label"], 0]);
}
test("M1-40 `actor`: the act is looked for", () => fieldNamed("actor", "Who does it?"));
test("M1-41 `trigger`: the act is looked for", () => fieldNamed("trigger", "When does it happen?"));
test("M1-42 `recipient`: the act is looked for", () => fieldNamed("recipient", "who gets it, or where it goes: The hall, or the office?"));
test("M1-43 `node`, a sentence that could not be read twice: the act is looked for", () => fieldNamed("node", SAY_AGAIN));

// ---------- nothing to look for ----------
// The sources hold the very words of the question and those of the act: neither may be shown.
function without(one) {
  const asks = "a lamp: Big, or small?";
  const [answer] = ask(program, [one], [lacking("R1", "D1", "a lamp", asks, "print the list")], [source("s1", one.question, "Step \"Print the list\": Use the hall.", "The lamp is small.")]);
  deepStrictEqual([answer?.near, answer?.nearMore], [null, 0]);
}
test("M1-44 an open point `undecided` of the brief: `null`", () => without(question("Q1", ["p3"], "Shall it tag the notes or not?", { from: "intent" })));
test("M1-45 a missing fact of `conflict`: `null`, although its duty has a row", () => without(question("Q1", ["D1", "L1"], "Nobody says who Dana is.", { from: "conflict" })));
test("M1-46 somebody else's limit: `null`", () => without(question("Q1", ["L1"], "This limit does not come from you. Does it hold?", { from: "conflict" })));

// ---------- cut around the words ----------
const filler = (from, count) => Array.from({ length: count }, (_, index) => `word${from + index} on the green table`).join(" ");
// What is shown: a piece of the line, not longer than 300, whole words, the sign on each side where something is missing, and the words in it.
function shownOf(line, words) {
  const text = under(program, "park the folder", source("s1", line)).near?.[0]?.text ?? "";
  const [, before, kept, after] = /^(…?)\s*(.*?)\s*(…?)$/s.exec(text);
  const at = line.indexOf(kept);
  const isWhole = (place) => place <= 0 || place >= line.length || /\s/.test(line[place - 1]) || /\s/.test(line[place]);
  return { isLong: line.length > 300, fits: kept.length > 100 && kept.length <= 300, stands: at >= 0, atWords: isWhole(at) && isWhole(at + kept.length), signs: [before === "…", after === "…"].join() === [at > 0, at + kept.length < line.length].join(), hasWords: kept.includes(words) };
}
const GOOD = { isLong: true, fits: true, stands: true, atWords: true, signs: true, hasWords: true };
test("N3-40 the words stand at the end of a long passage: they are in what is shown", () => deepStrictEqual(shownOf(`${filler(1, 30)} and then park the folder.`, "park the folder"), GOOD));
test("N3-41 the words stand in the middle", () => deepStrictEqual(shownOf(`${filler(1, 20)} park the folder ${filler(21, 20)}.`, "park the folder"), GOOD));
test("N3-42 the words stand at the beginning", () => deepStrictEqual(shownOf(`Park the folder ${filler(1, 30)}.`, "Park the folder"), GOOD));
test("N3-43 one of the words stands at the beginning too: the place that has both is shown", () => deepStrictEqual(shownOf(`Park nothing here ${filler(1, 30)} and then park the folder.`, "park the folder"), GOOD));
test("N3-44 a label at the end of a long passage is in what is shown", () => deepStrictEqual(shownOf(`${filler(1, 30)} Step "Park the folder": Wait.`, "Park the folder"), GOOD));
test("N3-45 without a blank near the cut: at 300 letters, with the sign", () => {
  const line = `Park the folder at ${"abcdefghij".repeat(60)}`;
  const text = under(program, "park the folder", source("s1", line)).near?.[0]?.text ?? "";
  const kept = text.replace(/\s*…$/, "");
  // Whether the sign itself counts among the 300 is free.
  deepStrictEqual({ sign: text.endsWith("…"), fromTheStart: line.startsWith(kept), length: kept.length >= 298 && kept.length <= 300 }, { sign: true, fromTheStart: true, length: true });
});

// ---------- quotation marks ----------
const kinds = (line) => places(under(program, "park the folder", source("s1", "Park the folder now.", line)));
test("M2-40 English quotation marks make a label", () => deepStrictEqual(kinds("Step “Park the folder”: Wait."), [["s1:2 label", "s1:1 words"], 0]));
test("M2-41 German quotation marks make a label", () => deepStrictEqual(kinds("Step „Park the folder“: Wait."), [["s1:2 label", "s1:1 words"], 0]));
test("M2-42 single quotation marks make none: the line stands under the words", () => deepStrictEqual([kinds("Step 'Park the folder': Wait."), kinds("Step ‘Park the folder’: Wait.")], [[["s1:1 words", "s1:2 words"], 0], [["s1:1 words", "s1:2 words"], 0]]));
