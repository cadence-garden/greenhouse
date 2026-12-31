// Two rules of the order of a call that a fresh reader found without a guard: ten and more facts of one pair, and the refusal as the program itself has it.
import { deepStrictEqual, throws } from "node:assert";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

if (!process.env.SUBJECT) throw new Error("SUBJECT is missing: name the folder of the programs, for example SUBJECT=../../program");
const { nodeOf } = await import(pathToFileURL(join(resolve(process.env.SUBJECT), "run/node.mjs")));
const lettersOf = (value) => JSON.stringify(value, null, 1);

const common = [{ ref: "F1", text: "a fact of the whole request" }, { ref: "F10", text: "one more of them" }];
const found = (count, whose) => Array.from({ length: count }, (_, index) => ({ ref: `S${index + 1}`, text: `source ${index + 1} on ${whose}` }));
const pair = (count, whose) => ({ about: "The Archivist", first: { id: `${whose}-1` }, second: { id: `${whose}-2` }, facts: [...common, ...found(count, whose)] });

test("T15 a pair with twelve facts of its own: all twelve stand in the user message, none in the system text, and the shared ones the other way round", () => {
  const { system, prompt } = nodeOf("conflict").wordsFor(pair(12, "one"));
  deepStrictEqual(JSON.parse(prompt).facts, found(12, "one"));
  deepStrictEqual([system.endsWith(lettersOf({ facts: common }).slice(1)), system.includes("source ")], [true, false]);
});
test("T16 two pairs with ten and with three facts of their own go into one call, each with its own", () => {
  const { system, prompt } = nodeOf("conflict").together.wordsFor([pair(10, "one"), pair(3, "two")]);
  deepStrictEqual(JSON.parse(prompt).pairs.map(({ facts }) => facts), [found(10, "one"), found(3, "two")]);
  deepStrictEqual(system.includes("source "), false);
});
test("T17 questions that do not share their sources: the program itself refuses them, and near miss, the same sources go", () => {
  const question = (text) => ({ about: "The Archivist", step: {}, points: [], sources: [{ id: "s1", text }] }), words = (...texts) => nodeOf("evidence").together.wordsFor(texts.map(question));
  throws(() => words("one", "two"), /do not belong to the same request/);
  deepStrictEqual(JSON.parse(words("one", "one").prompt).pairs.length, 2);
});
