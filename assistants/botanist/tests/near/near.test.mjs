// `near`: which passages of the sources stand under a question. Written from card.md only; the program did not exist yet.
import { deepStrictEqual, ok } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RIGHT } from "./brief.help.mjs";
import { WHAT, ask, lacking, places, question, source, unclear, under } from "./near.help.mjs";
import { programOf } from "./tools.help.mjs";

const program = await programOf("SUBJECT", "the program with `near`");
const of = (effect, ...sources) => under(program, effect, ...sources);
const placesOf = (effect, ...lines) => places(of(effect, source("s1", ...lines)));

// ---------- the object of each kind of question ----------
test("E1-1 the example of the card: the label comes first, although a line with the words stands before it", () => {
  deepStrictEqual(of("parks the request", source("s1", "Requests are parked on Monday."), source("s2", "", "Step \"Park the request\": Send no further reply.")), {
    near: [{ source: "s2", line: 2, text: "Step \"Park the request\": Send no further reply.", by: "label" }, { source: "s1", line: 1, text: "Requests are parked on Monday.", by: "words" }], more: 0,
  });
});
test("M1-1 a missing thing: its name is looked for, not the act", () => {
  const [one] = ask(program, [question("Q1", ["D1"], "a summary: One line, or a page?")], [lacking("R1", "D1", "a summary", "a summary: One line, or a page?", "print the agenda")], [source("s1", "Print the agenda twice.", "A summary has five lines.")]);
  deepStrictEqual(places({ near: one?.near, more: one?.nearMore }), [["s1:2 words"], 0]);
});
test("M1-2 a right: the text of the place is looked for", () => {
  const [one] = ask(program, [question("Q1", ["D1"], "Which of these may it do?", { texts: ["docs/letters"] })], [lacking("R1", "D1", "grant", "May it write docs/letters?", "save the draft")], [source("s1", "Save the draft at once.", "All letters lie in docs/letters.")]);
  deepStrictEqual(places({ near: one?.near, more: one?.nearMore }), [["s1:2 words"], 0]);
});
test("M1-3 a contradiction: each of the two rules is looked for by itself", () => {
  const [one] = ask(program, [question("Q1", ["D1", "L1"], "Which of these two holds?", { from: "conflict", texts: ["Paint the door", "Touch no lamp"] })], [], [source("s1", "Paint the wall.", "Touch the lamp with gloves.", "The door gets paint on Friday.")]);
  deepStrictEqual(places({ near: one?.near, more: one?.nearMore }), [["s1:2 words", "s1:3 words"], 0]);
});
test("M1-4 a question about the brief as a whole: `null`, because nothing was looked for", () => {
  const [one] = ask(program, [question("Q1", [], "61 pairs are too many", { from: "hold" })], [unclear("R1", "D1", "park the folder")], [source("s1", "61 pairs are too many.", "Park the folder.")]);
  deepStrictEqual([one?.near, one?.nearMore], [null, 0]);
});
test("M1-7 the place itself is missing (`target`): the act is looked for, not the word `target`", () => {
  const asks = "the usual place: The hall, or the office?";
  const [one] = ask(program, [question("Q1", ["D1"], asks)], [lacking("R1", "D1", "target", asks, "print the list in the usual place")], [source("s1", "The target is five members.", "Step \"Print the list\": Use the hall.", "In the usual place the list is printed.")]);
  deepStrictEqual(places({ near: one?.near, more: one?.nearMore }), [["s1:2 label", "s1:3 words"], 0]);
});
test("M1-5 one question for two duties: what is said about either stands there", () => {
  const [one] = ask(program, [question("Q1", ["D1", "D2"], WHAT)], [unclear("R1", "D1", "park the folder"), unclear("R2", "D2", "wrap the lamp")], [source("s1", "Wrap the lamp in paper.", "Park the folder here.")]);
  deepStrictEqual(places({ near: one?.near, more: one?.nearMore }), [["s1:1 words", "s1:2 words"], 0]);
});
test("N3-1 two questions: each has only its own passages, and an act that asks nothing brings none", () => {
  const quiet = { ...unclear("R3", "D1", "print the agenda"), state: "ready", waitsFor: [] };
  const answer = ask(program, [question("Q1", ["D1"], WHAT), question("Q2", ["D2"], "a lamp: Big, or small?")], [unclear("R1", "D1", "park the folder"), quiet, lacking("R2", "D2", "a lamp", "a lamp: Big, or small?")], [source("s1", "The lamp is small.", "Park the folder here.", "Print the agenda twice.")]);
  deepStrictEqual(answer?.map((one) => places({ near: one?.near, more: one?.nearMore })), [[["s1:2 words"], 0], [["s1:1 words"], 0]]);
});
test("N1-1 order and content of the questions stay; each has the two new fields and nothing else is new", () => {
  const list = [question("Q1", ["D2"], "a lamp: Big, or small?"), question("Q2", ["D1", "L1"], "Which of these two holds?", { from: "conflict", texts: ["Paint the door", "Touch no lamp"], case: { kind: "clash", situation: "It is dark.", follows: ["D1"], breaks: ["L1"] } }), question("Q3", ["D1"], WHAT)];
  const answer = ask(program, list, [unclear("R1", "D1", "park the folder"), lacking("R2", "D2", "a lamp", "a lamp: Big, or small?")], [source("s1", "Step \"Park the folder\": Put it away.")]);
  deepStrictEqual([answer?.map(({ near: _near, nearMore: _more, ...rest }) => rest), answer?.map((one) => [Array.isArray(one.near), Number.isInteger(one.nearMore)])], [list, [[true, true], [true, true], [true, true]]]);
});
test("M4-1 nothing is found, and there is no source at all: an empty list and no more", () => {
  deepStrictEqual([of("park the folder", source("s1", "The lamp is small.")), of("park the folder")], [{ near: [], more: 0 }, { near: [], more: 0 }]);
});

// ---------- label or words ----------
test("M2-1 a heading is a label", () => deepStrictEqual(placesOf("park the folder", "The folder has to park.", "## Park the folder"), [["s1:2 label", "s1:1 words"], 0]));
test("M2-2 a label may say less than the object, a line of words may not", () => deepStrictEqual(placesOf("park the folder in the hall", "Park the folder.", "Step \"Park the folder\": Put it away."), [["s1:2 label"], 0]));
test("M2-3 a label with one word that counts is none", () => deepStrictEqual(placesOf("park the folder", "Press \"Park\" twice.", "# The folder"), [[], 0]));
test("M2-4 a label with a word that the object does not have is none; all words are there, so it stands under the words", () => deepStrictEqual(placesOf("park the folder", "Step \"Park the folder and the lamp\": Wait.", "Step \"Park the folder\": Put it away."), [["s1:2 label", "s1:1 words"], 0]));
test("M2-5 half of the words are not enough", () => deepStrictEqual(placesOf("park the folder", "Park the lamp.", "The folder is green."), [[], 0]));

// ---------- order and number ----------
test("M2-6 the sources in the order they are named, then by line; labels of all sources before words", () => {
  const texts = ["Park the folder now.", "Step \"Park the folder\": Wait."];
  deepStrictEqual(places(of("park the folder", source("s9", texts[1]), source("s2", ...texts))), [["s9:1 label", "s2:2 label", "s2:1 words"], 0]);
});
test("M3-1 five passages: three are shown, two are counted", () => deepStrictEqual(placesOf("park the folder", "Park the folder 1.", "Park the folder 2.", "Park the folder 3.", "Park the folder 4.", "Step \"Park the folder\": Wait."), [["s1:5 label", "s1:1 words", "s1:2 words"], 2]));
test("M3-2 three passages: all are shown, none is counted", () => deepStrictEqual(placesOf("park the folder", "Park the folder 1.", "Park the folder 2.", "Park the folder 3."), [["s1:1 words", "s1:2 words", "s1:3 words"], 0]));

// ---------- letter for letter, in the right place ----------
test("N3-2 the same line in two sources: each with its own source and line", () => {
  deepStrictEqual(places(of("park the folder", source("s1", "", "Park the folder."), source("s2", "", "", "", "Park the folder."))), [["s1:2 words", "s2:4 words"], 0]);
});
test("N3-3 signs, accents and capitals stay as they are", () => {
  const line = "- **Zoë** says: PARK the folder (`docs/a_b`) — at 5 °C!";
  deepStrictEqual(of("park the folder", source("s1", line)).near, [{ source: "s1", line: 1, text: line, by: "words" }]);
});
test("N3-4 a source with the line ends of Windows: the lines are counted alike, and no line end stands in the text", () => {
  deepStrictEqual(of("park the folder", { id: "s1", text: "First.\r\n\r\nPark the folder.\r\nLast." }).near, [{ source: "s1", line: 3, text: "Park the folder.", by: "words" }]);
});
test("N3-5 a passage of 300 letters is whole", () => {
  const line = `Park the folder ${"and wait ".repeat(60)}`.slice(0, 299).replace(/ $/, "x").concat(".");
  deepStrictEqual([line.length, of("park the folder", source("s1", line)).near?.[0]?.text], [300, line]);
});
// Where it is cut is free: both ends are looked at.
test("N3-6 a longer passage is cut at a word, and the sign stands wherever something is missing", () => {
  const line = Array.from({ length: 30 }, (_, index) => `word${index} on the green table`).join(" ").replace("word20", "Park the folder");
  const text = of("park the folder", source("s1", line)).near?.[0]?.text ?? "";
  const [, before, kept, after] = /^(…?)\s*(.*?)\s*(…?)$/s.exec(text);
  const at = line.indexOf(kept);
  const isWhole = (place) => place <= 0 || place >= line.length || /\s/.test(line[place - 1]) || /\s/.test(line[place]);
  deepStrictEqual({ isCut: kept.length > 100 && kept.length <= 300, stands: at >= 0, atWords: isWhole(at) && isWhole(at + kept.length), signBefore: before === "…", signAfter: after === "…" }, { isCut: true, stands: true, atWords: true, signBefore: at > 0, signAfter: at + kept.length < line.length });
});

// ---------- the words that count ----------
test("M2-7 the endings s, es, ed and ing, and capitals, make no difference", () => {
  deepStrictEqual(placesOf("park the box", "Boxes are PARKED here.", "He parks a box.", "Parking of boxes.", "Parker has a box."), [["s1:1 words", "s1:2 words", "s1:3 words"], 0]);
});
test("M2-8 a word inside a longer one is another word", () => deepStrictEqual(placesOf("print the art", "Print the party list.", "Reprint the art."), [[], 0]));
test("M2-9 the small words of the list are not asked for", () => deepStrictEqual(placesOf("park it with the folder when this is on", "Park every folder."), [["s1:1 words"], 0]));
test("M2-10 `notes` counts, although only `not` is left of it: the small words are taken out before the endings", () => deepStrictEqual(placesOf("save the notes", "Save the paper.", "Save each note."), [["s1:2 words"], 0]));
test("M2-11 no word is left: `null`, not every line, and not `nothing was found`", () => deepStrictEqual(of("is it not that", source("s1", "It is not that.", "Park the folder.")), { near: null, more: 0 }));
test("M2-14 an s after another s stays: process and processes meet", () => deepStrictEqual([placesOf("start the process", "Processes start here.", "Start one proces."), placesOf("start the processes", "Start a process.")], [[["s1:1 words"], 0], [["s1:1 words"], 0]]));
test("M2-12 the final e goes too: close, closes, closing; use, uses, used", () => {
  deepStrictEqual([placesOf("closing the desk", "Close the desk.", "The desk closes."), placesOf("uses the tool", "Use a tool.", "The tool is used.")], [[["s1:1 words", "s1:2 words"], 0], [["s1:1 words", "s1:2 words"], 0]]);
});
test("M2-13 an ending stays if fewer than two letters would be left: `bed` is not `b`", () => deepStrictEqual(placesOf("paint the bed", "Paint part b.", "Paint one bed."), [["s1:2 words"], 0]));

// ---------- real answers of version 1 ----------
const real = JSON.parse(readFileSync(new URL("real.json", import.meta.url), "utf8"));
test("M1-6 the real questions, rows and sources of a run of version 1: every question has the passages worked out by hand", () => {
  const answer = ask(program, real.last.questions, real.rows, real.sources);
  deepStrictEqual(answer?.map(({ near: _near, nearMore: _more, ...rest }) => rest), real.last.questions);
  for (const { asks, near } of RIGHT) {
    const one = answer.find((entry) => asks.test(entry.question));
    ok(one, `no question like ${asks}`);
    deepStrictEqual([one.near, one.nearMore], [near, 0], one.question);
  }
});
