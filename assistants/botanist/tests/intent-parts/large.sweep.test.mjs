// Large briefs: right, and within the time (large.help.mjs). Run in this folder: SUBJECT=<path of the program> node --test
import { test } from "node:test";
import { strictEqual } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { firstDifference, grow, lists, longSentence, mixed, oneLine, quotes, rows, sentences } from "./large.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const RIGHT = "in time and right";

const split = (shape) => grow(shape, ({ text }) => program.split([{ by: "owner", text }]), (found, { passages }) => firstDifference(found, passages));

const askFor = ({ passages }) => program.ask({ about: "The Archivist", passages, base: [] });
const withoutRange = ({ start: _start, end: _end, ...rest }) => rest;
const ask = (shape) => grow(shape, askFor, (found, { passages }) => firstDifference(found?.passages, passages.map(withoutRange)));

const answered = (signs) => {
  const brief = sentences(signs);
  const reading = brief.passages.map(({ ref, text }) => ({ ref, kind: "limit", words: text, replaces: [], actor: [], trigger: [], effect: [], note: [] }));
  const question = askFor(brief);
  return { ...brief, question, answer: { inputDigest: question?.inputDigest, reading, beneficiary: [], goal: [] } };
};
const check = (shape) => grow(shape, ({ question, answer }) => program.check(question, answer), (found, { answer }) => firstDifference(found?.reading, answer.reading));

test("V3-1 440,000 signs in 20,000 sentences, one in each line: split in time and right", () => strictEqual(split(sentences), RIGHT));
test("V3-2 the same in one single line, with accents: split in time and right", () => strictEqual(split(oneLine), RIGHT));
test("V3-3 one line that is one sentence, with a full stop after 55,000 short words: split in time and right", () => strictEqual(split(longSentence), RIGHT));
test("V3-4 many nested lists: split in time and right", () => strictEqual(split(lists), RIGHT));
test("V3-5 many quoted sentences and two very long rows of quotation marks: split in time and right", () => strictEqual(split(quotes), RIGHT));
test("V3-6 many headings, introductions, pieces of code and tables: split in time and right", () => strictEqual(split(mixed), RIGHT));
test("V3-7 one very long table: split in time and right", () => strictEqual(split(rows), RIGHT));
test("V3-8 the question for 20,000 passages: ask in time and right", () => strictEqual(ask(sentences), RIGHT));
test("V3-9 an answer with 20,000 entries: check in time and accepted", () => strictEqual(check(answered), RIGHT));
