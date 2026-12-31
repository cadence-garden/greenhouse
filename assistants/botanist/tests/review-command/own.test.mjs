import { deepStrictEqual } from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { GROUPS, NOTICE, REFUSED, TEXT, brief, checked, drive, nothingFound, otherQuestion, question } from "./run.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

const good = JSON.stringify(question());
const other = JSON.stringify(otherQuestion());
const SECRET = "Marigold rule: never name the donor";

const parsed = (text) => {
  try { return JSON.parse(text); } catch { return "not one JSON object"; }
};

// ---- C1

test("C1-101 review: the named file reaches review, once, with the root", async () => {
  const got = await drive(program, { files: { "question.json": other, "mine.json": good, "a.json": other }, calls: [["review", "@mine.json"]] });
  deepStrictEqual({ reviews: got.reviews, roots: got.roots }, { reviews: [question()], roots: [true] });
});

test("C1-102 review: nothing found, the notice still comes first", async () => {
  const got = await drive(program, { files: { "question.json": good }, calls: [["review", "@question.json"]], review: async () => nothingFound() });
  deepStrictEqual({ code: got.code, out: got.out }, { code: 0, out: `${NOTICE}\nadded: 0\nnothing to report at: -` });
});

test("C1-103 review: neither chain nor answer is called", async () => {
  const got = await drive(program, { files: { "question.json": good }, calls: [["review", "@question.json"]] });
  deepStrictEqual({ code: got.code, chains: got.chains, answers: got.answers }, { code: 0, chains: 0, answers: 0 });
});

// ---- C2: only how often review was called, after each call; the order names review wherever it can.
// Each case ends with a real `review` in the same root, so that a program that does nothing is not green.

const order = JSON.stringify({
  ...question(), id: "order-1", command: "review", review: true, steps: ["review"], text: "Please run review on the finished build.",
});
const reviewsAfter = async (...calls) => (await drive(program, {
  files: { "order.json": order, "question.json": good },
  calls: [...calls, ["review", "@question.json"]],
})).counts;

test("C2-1 start: review is not called", async () => {
  deepStrictEqual(await reviewsAfter(["start", "@order.json"], ["start"]), [0, 0, 1]);
});

test("C2-2 continue: review is not called", async () => {
  deepStrictEqual(await reviewsAfter(["start", "@order.json"], ["continue", "@order.json"], ["continue"]), [0, 0, 0, 1]);
});

test("C2-3 read: review is not called", async () => {
  deepStrictEqual(await reviewsAfter(["start", "@order.json"], ["read", "@order.json"], ["read"]), [0, 0, 0, 1]);
});

test("C2-4 status: review is not called", async () => {
  deepStrictEqual(await reviewsAfter(["start", "@order.json"], ["status", "@order.json"], ["status"]), [0, 0, 0, 1]);
});

test("C2-5 answer: review is not called", async () => {
  deepStrictEqual(await reviewsAfter(["start", "@order.json"], ["answer", "@order.json"], ["answer"]), [0, 0, 0, 1]);
});

test("C2-6 no command: review is not called", async () => {
  deepStrictEqual(await reviewsAfter([]), [0, 1]);
});

// ---- C3

const asJson = async (argv, review) => {
  const got = await drive(program, { files: { "question.json": good }, calls: [argv], review });
  return { code: got.code, reviews: got.reviews.length, printed: parsed(got.out) };
};
const wholeObject = () => ({ code: 0, reviews: 1, printed: { notice: NOTICE, groups: GROUPS, answer: checked() } });

test("C3-1 --json at the end: notice, groups and the unchanged answer", async () => {
  deepStrictEqual(await asJson(["review", "@question.json", "--json"]), wholeObject());
});

test("C3-2 --json before the file: the same object", async () => {
  deepStrictEqual(await asJson(["review", "--json", "@question.json"]), wholeObject());
});

test("C3-3 --json before the command: the same object", async () => {
  deepStrictEqual(await asJson(["--json", "review", "@question.json"]), wholeObject());
});

test("C3-4 --json with nothing found: the notice is there", async () => {
  deepStrictEqual(await asJson(["review", "@question.json", "--json"], async () => nothingFound()),
    { code: 0, reviews: 1, printed: { notice: NOTICE, groups: [], answer: nothingFound() } });
});

// ---- C4

const refusal = async (files, argv) => brief(await drive(program, { files, calls: [argv] }));

test("C4-101 the file is missing, others lie beside it: refused", async () => {
  deepStrictEqual(await refusal({ "question.json": good }, ["review", "@gone.json"]), REFUSED);
});

test("C4-102 the file is not JSON: refused, and its words do not go out", async () => {
  const got = await drive(program, { files: { "question.json": SECRET }, calls: [["review", "@question.json"]] });
  deepStrictEqual({ ...brief(got), quoted: got.error.includes("Marigold") }, { ...REFUSED, quoted: false });
});

const without = (name) => {
  const rest = question();
  delete rest[name];
  return JSON.stringify(rest);
};

test("C4-107 the file lacks about: refused", async () => {
  deepStrictEqual(await refusal({ "question.json": without("about") }, ["review", "@question.json"]), REFUSED);
});

test("C4-108 the file lacks duties: refused", async () => {
  deepStrictEqual(await refusal({ "question.json": without("duties") }, ["review", "@question.json"]), REFUSED);
});

test("C4-109 the file lacks built: refused", async () => {
  deepStrictEqual(await refusal({ "question.json": without("built") }, ["review", "@question.json"]), REFUSED);
});

test("C4-110 the file holds null: refused", async () => {
  deepStrictEqual(await refusal({ "question.json": "null" }, ["review", "@question.json"]), REFUSED);
});

test("C4-111 the question stands inside a list: refused", async () => {
  deepStrictEqual(await refusal({ "question.json": `[${good}]` }, ["review", "@question.json"]), REFUSED);
});

test("C4-112 the file is empty: refused", async () => {
  deepStrictEqual(await refusal({ "question.json": "" }, ["review", "@question.json"]), REFUSED);
});

test("C4-104 a second file: refused", async () => {
  deepStrictEqual(await refusal({ "question.json": good, "second.json": other }, ["review", "@question.json", "@second.json"]), REFUSED);
});

test("C4-105 --json and no file: refused", async () => {
  deepStrictEqual(await refusal({ "question.json": good }, ["review", "--json"]), REFUSED);
});

test("C4-106 --json and the file lacks built: refused", async () => {
  deepStrictEqual(await refusal({ "question.json": without("built") },["review", "@question.json", "--json"]), REFUSED);
});

// ---- C5: how often review was called is an open question, so it is not looked at

const failing = async (argv, review) => {
  const got = await drive(program, { files: { "question.json": good }, calls: [argv], review });
  return {
    code: got.code, out: got.out, oneErrorLine: got.oneErrorLine,
    named: got.error.includes("TypeError"), quoted: /Marigold|donor/.test(got.error + got.out),
  };
};
const FAILED = { code: 4, out: "", oneErrorLine: true, named: true, quoted: false };

test("C5-1 review fails: exit code 4, only the name of the error", async () => {
  deepStrictEqual(await failing(["review", "@question.json"], async () => { throw new TypeError(SECRET); }), FAILED);
});

test("C5-2 review fails with --json: exit code 4, no object", async () => {
  deepStrictEqual(await failing(["review", "@question.json", "--json"], async () => { throw new TypeError(SECRET); }), FAILED);
});

test("C5-3 review throws before it gives a promise: the same", async () => {
  deepStrictEqual(await failing(["review", "@question.json"], () => { throw new TypeError(SECRET); }), FAILED);
});

test("C5-4 review throws a bare text: exit code 4, the text does not go out", async () => {
  deepStrictEqual(await failing(["review", "@question.json"], async () => { throw SECRET; }), { ...FAILED, named: false });
});

// ---- C6

test("C6-1 no command: the help names review and says not accepted", async () => {
  const got = await drive(program, { calls: [[]] });
  const help = `${got.out}\n${got.error}`;
  deepStrictEqual({ review: /\breview\b/.test(help), notAccepted: help.includes("not accepted") }, { review: true, notAccepted: true });
});

test("C1-104 review: the text is the same when it is asked for again", async () => {
  const got = await drive(program, { files: { "question.json": good }, calls: [["review", "@question.json"], ["review", "@question.json"]] });
  deepStrictEqual({ codes: got.codes, reviews: got.reviews.length, out: got.out }, { codes: [0, 0], reviews: 2, out: `${TEXT}\n${TEXT}` });
});
