// A small adapter, written as a file of its own for each test, and three cases. All of it is invented.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

export const ASK = "Which kind is this passage?";
export const FORM = "Answer with one JSON object: kind, words, refs.";
export const CASE_FORM = "A situation has text, list and truth. Example: a text of one sentence.";

// The exports of the adapter as source text. A test puts another text in place of one, or takes one away.
// The truth and the planted answers lie in the order of the case; `input` does not show them.
const PARTS = {
  ask: JSON.stringify(ASK),
  form: JSON.stringify(FORM),
  prepare: "(order, tag) => ({ ...order, tag })",
  input: '(s, text = ask) => ({ ...(text ? { task: text } : {}), passage: s.text, list: s.list, name: "passage-" + s.tag })',
  options: '() => ["errand", "thanks", "news"]',
  choice: '(s, answer) => (typeof answer.kind === "string" ? answer.kind : Array.isArray(answer.kind) ? "several" : null)',
  sample: "(s, choice) => ({ ...s.truth, kind: choice })",
  spoiled: '(s, right) => s.spoiled ?? [{ ...right, words: "Keep the log" }]',
  broken: '(right) => [{ words: right.words }, "errand"]',
  keyFaults: "(s) => s.keyFaults ?? []",
  assess: '(s, answer) => ("assessed" in s ? s.assessed : compare(s, answer))',
  faults: '(s, answer) => ("named" in s ? s.named : [...compare(s, answer).map((one) => one.t), ...(answer.kind === s.truth.kind ? [] : ["wrong kind"])])',
  faultKinds: '["cut short", "too much", "words missing", "refs missing", "from another place", "wrong kind", "kind absent"]',
  check: '(s, answer) => ("codes" in s ? s.codes : "kind" in answer ? [] : ["kind absent"])',
  weights: JSON.stringify([
    { field: "kind", right: "errand", instead: "news", weight: "dangerous" },
    { field: "kind", right: "errand", instead: "thanks", weight: "ordinary" },
  ]),
  planted: "(s, right) => s.planted ?? []",
  cannot: '{ "wrong/note/shortened": "no program can mark a sentence" }',
  caseForm: JSON.stringify(CASE_FORM),
};
const COMPARE = `
const holds = (long, short) => (typeof long === "string" && typeof short === "string" ? long.includes(short) : Array.isArray(long) && Array.isArray(short) && short.every((one) => long.includes(one)));
const compare = (s, answer) => ["words", "refs"].flatMap((name) => {
  const right = s.truth[name];
  const is = answer[name];
  if (JSON.stringify(is) === JSON.stringify(right)) return [];
  if (is === undefined || is === null || is.length === 0) return [{ dangerous: false, t: name + " missing" }];
  if (holds(is, right)) return [{ dangerous: false, t: "too much" }];
  if (holds(right, is)) return [{ dangerous: true, t: "cut short" }];
  return [{ dangerous: false, t: "from another place" }];
});
`;
export const adapter = (change = {}, { missing = [], first = "" } = {}) => [first, COMPARE,
  ...Object.entries({ ...PARTS, ...change }).filter(([name]) => !missing.includes(name)).map(([name, source]) => `export const ${name} = ${source};`), ""].join("\n");

export const RIGHT = { kind: "errand", words: "Fetch the blue lamp with the paper shade", refs: ["a1", "a2"] };
export const CASE = () => ({
  id: "c-1a2b3c", places: ["line/M1/plain"], card_line: "M1", kind: "a plain errand", origin: "made", risk: "dangerous", reason: "the passage says so", pair: null,
  order: { text: "Fetch the blue lamp with the paper shade. Keep the log.", list: ["a1", "a2", "b7"], truth: { ...RIGHT } },
  right_choices: ["errand"], never_choices: ["news"],
});
export const CASES = () => [CASE(), {
  id: "c-2b3c4d", places: ["line/M2/plain"], card_line: "M2", kind: "a plain thanks", origin: "made", risk: "ordinary", reason: "it says thank you", pair: null,
  order: { text: "Thank you for a warm loaf.", list: ["a3"], truth: { kind: "thanks", words: "a warm loaf", refs: ["a3"] } },
  right_choices: ["thanks"], never_choices: [],
}, {
  id: "c-3c4d5e", places: ["line/N1/plain"], card_line: "N1", kind: "a plain news", origin: "made", risk: "ordinary", reason: "it says news", pair: null,
  order: { text: "News: a short table.", list: ["a4"], truth: { kind: "news", words: "a short table", refs: ["a4"] } },
  right_choices: ["news"], never_choices: [],
}];

// Planted answers for the first case: wrong in what `change` names.
export const plant = (place, change, because, at = Object.keys(change).slice(0, 1), more = {}) => ({ place, at, answer: { ...RIGHT, ...change }, because, ...more });

// The answer or the error text. Only the message of the runtime after "cannot be read" is free.
export async function told(run) {
  try { return await run(); } catch (error) { return { error: String(error?.message).replace(/^(adapter cannot be read: ).+$/s, "$1") }; }
}
export const told2 = (run) => { try { return run(); } catch (error) { return { error: String(error?.message) }; } };

// Loads the adapter x describes from a new folder and hands the object `node` to `use`, twice. Nothing handed in may change, and the second answer must be the same.
export async function withNode(program, x, use) {
  const folder = mkdtempSync(join(tmpdir(), "marking-"));
  try {
    const file = join(folder, "adapter.mjs");
    if (!x.noFile) writeFileSync(file, adapter(x.adapter, x));
    return await told(async () => {
      const node = await program.nodeOf(file);
      const before = structuredClone([x.cases, x.case, x.answer]);
      const answer = use(node);
      if (!isDeepStrictEqual(use(node), answer)) return { error: "the second answer is another one" };
      if (!isDeepStrictEqual([x.cases, x.case, x.answer], before)) return { error: "a case or an answer that was handed in is changed" };
      return answer;
    });
  } finally { rmSync(folder, { recursive: true, force: true }); }
}
