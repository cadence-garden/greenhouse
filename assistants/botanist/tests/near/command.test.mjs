// The passages in the output of the command. Written from card.md only. The answer of `chain` is a real one of version 1, with the new fields.
import { deepStrictEqual } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FIVE, RIGHT } from "./brief.help.mjs";
import { commandWith, programOf } from "./tools.help.mjs";

const program = await programOf("COMMAND", "botanist.mjs of version 1.1");
const real = JSON.parse(readFileSync(new URL("real.json", import.meta.url), "utf8"));
const nearOf = (question) => RIGHT.find(({ asks }) => asks.test(question.question))?.near ?? [];
const ANSWER = { ...real.last, forecast: null, questions: real.last.questions.map((one) => ({ ...one, places: [], near: nearOf(one), nearMore: 0 })) };
const NOTHING = "  near: no passage with these words";
// The lines from the question with this ID to the next one.
function blockOf(out, id) {
  const from = out.findIndex((line) => line.startsWith(`${id} `) || line.startsWith(`${id}:`));
  const length = out.slice(from + 1).findIndex((line) => !line.startsWith("  "));
  return from < 0 ? [] : out.slice(from, from + 1 + length);
}
const nearLines = (lines) => lines.filter((line) => /^ *near\b/.test(line));
const idOf = (pattern) => ANSWER.questions.find(({ question }) => pattern.test(question)).id;

test("M1-30 each passage stands under its own question, with source, line and text", async () => {
  const { code, out } = await commandWith(program, ANSWER);
  deepStrictEqual([code, ...[/^What exactly/, /^a summary/, /^Which of these may/].map((asks) => nearLines(blockOf(out, idOf(asks))))], [1,
    ["  near, s4 line 5: Step \"Park the folder\": Put it into the green box, and tell nobody.", "  near, s4 line 3: Folders are parked on Friday, says Zoë."], ["  near, s4 line 6: A summary has five lines."], ["  near, s2 line 1: Dana sits in the kitchen."]]);
});
test("M4-30 no passage was found: the output says so, with these words and no others", async () => { const { out } = await commandWith(program, ANSWER); deepStrictEqual(nearLines(blockOf(out, idOf(/^Which of these two/))), [NOTHING]); });
test("M4-31 nothing was looked for (`null`), for the brief as a whole and for a duty: nothing is printed", async () => {
  const { code, out } = await commandWith(program, { ...ANSWER, state: "hold", questions: [{ id: "Q1", from: "hold", for: [], question: "The brief could not be read in two attempts.", texts: [], case: null, places: [], near: null, nearMore: 0 }, { id: "Q2", from: "intent", for: ["D1"], question: "Shall it or not?", texts: [], case: null, places: [], near: null, nearMore: 0 }] });
  deepStrictEqual([code, out.filter((line) => /^Q[12]\b/.test(line)).length, nearLines(out)], [1, 2, []]);
});
test("M3-30 more passages than are shown: their number stands under this question only", async () => {
  const three = [1, 2, 3].map((line) => ({ ...FIVE, line })); const id = idOf(/^a summary/);
  const { out } = await commandWith(program, { ...ANSWER, questions: ANSWER.questions.map((one) => (one.id === id ? { ...one, near: three, nearMore: 4 } : one)) });
  const block = blockOf(out, id); deepStrictEqual([nearLines(block).filter((line) => /^ {2}near, s4 line \d: /.test(line)).length, block.filter((line) => /\b4 more\b/.test(line)).length, out.filter((line) => /\b\d+ more\b/.test(line)).length], [3, 1, 1]);
});
test("M3-31 the passages stand after the case, and the number of further ones last", async () => {
  const id = idOf(/^Which of these two/); const one = ANSWER.questions.find((question) => question.id === id);
  const { out } = await commandWith(program, { ...ANSWER, questions: ANSWER.questions.map((other) => (other.id === id ? { ...other, near: [FIVE], nearMore: 4 } : other)) });
  deepStrictEqual(blockOf(out, id).slice(1), [...one.texts.map((text) => `  - ${text}`), `  case: ${one.case.situation}`, "  near, s4 line 6: A summary has five lines.", "  near: 4 more"]);
});
test("N1-30 the other lines are as before", async () => {
  const plain = { ...ANSWER, questions: ANSWER.questions.map((one) => ({ ...one, near: [], nearMore: 0 })) };
  const without = ({ out }) => out.filter((line) => !/^ *near\b/.test(line)); const [one, other] = [await commandWith(program, ANSWER), await commandWith(program, plain)];
  deepStrictEqual([without(one), one.out[0], without(one).length > 5], [without(other), "questions: Answer the questions, then give a new order.", true]);
});
test("M1-31 with --json the fields go out unchanged", async () => { const { out } = await commandWith(program, ANSWER, "--json"); deepStrictEqual(JSON.parse(out.join("\n")), ANSWER); });
