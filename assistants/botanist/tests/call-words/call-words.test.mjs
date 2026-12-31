// Which words the model gets for each step, as system text and as user message, and what is left in the user message.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { ALONE, FRAMES, LOOK, NODES, TEXTS, WAYS, whole } from "./words.help.mjs";

const STEPS = ["intent", "acts", "evidence", "conflict"];
const MODEL = { model: "claude-opus-5-6", effort: "medium" };
const lettersOf = (value) => JSON.stringify(value, null, 1);

// ---------- THE ORDER OF A CALL: here and nowhere else in this set ----------
export function called(step, { questions, isList, faults }) {
  const { text, form } = NODES[step];
  if (isList) return { system: FRAMES[step] + form, prompt: lettersOf({ ask: text, pairs: questions.map((question, index) => ({ pair: index + 1, ...question })) }), ...MODEL };
  return { system: ALONE + form, prompt: lettersOf({ ask: text, ...questions[0], ...(faults && { faults }) }), ...MODEL };
}
const LEFT = {
  intent: ["ask", "about", "passages", "base", "inputDigest"], acts: ["ask", "about", "duty"],
  evidence: ["ask", "about", "step", "points", "sources"], conflict: ["ask", "about", "rules", "facts"],
};
const LEFT_IN_A_LIST = { acts: ["pair", "about", "duty"], evidence: ["pair", "about", "step", "points", "sources"], conflict: ["pair", "about", "rules", "facts"] };

test("T1 the texts of the steps, the two frames and the look are the proved ones", () => {
  deepStrictEqual(TEXTS, "e4d6bfdeff3e2f0869c8eb216e2e0fa2a5765ad7027f17924d3c66edd046416c");
});

// The questions as the run saved them, and how often each step is asked. The saved questions are older than any order of the call and stay as they are.
const savedQuestions = (run, step) => {
  if (step === "intent") { const { unit: _unit, passages: _passages, question } = run.value("intent", "question"); return [question]; }
  return run.value(step === "conflict" ? "conflict" : "evidence", step).questions.map(({ question }) => question);
};
const SIZES = {
  alone: { intent: [0, 0], acts: Array(9).fill(0), evidence: Array(9).fill(0), conflict: Array(30).fill(0) },
  together: { intent: [0, 0], acts: Array(9).fill(0), evidence: Array(9).fill(0), conflict: [6, 0, 6, 6, 6, 5] },
  small: { intent: [0, 0], acts: [7, 0, 0], evidence: [3, 0, 3, 2], conflict: [6, 0, 6, 6, 6, 5] },
};
for (const way of Object.keys(WAYS)) {
  test(`T2 ${way}: how many questions stand in each call; 0 is one asked alone`, async () => {
    const run = await whole(way);
    deepStrictEqual(Object.fromEntries(STEPS.map((step) => [step, run.of(step).map(({ isList, questions }) => (isList ? questions.length : 0))])), SIZES[way]);
  });
  for (const step of STEPS) {
    test(`T3 ${way}, ${step}: system text, user message, model and effort of every call, letter for letter, and nothing else`, async () => {
      const calls = (await whole(way)).of(step);
      deepStrictEqual(calls.map(({ given }) => given), calls.map((call) => called(step, call)));
    });
    test(`T4 ${way}, ${step}: the model gets each saved question whole, in its order, letter for letter`, async () => {
      const run = await whole(way);
      deepStrictEqual(lettersOf(run.of(step).filter(({ faults }) => !faults).flatMap(({ questions }) => questions)), lettersOf(savedQuestions(run, step)));
    });
    test(`T5 ${way}, ${step}: only the second attempt has \`faults\`, and it is the same question alone`, async () => {
      const calls = (await whole(way)).of(step); const [first, second, ...more] = calls;
      deepStrictEqual([first.faults, second.faults, more.filter(({ faults }) => faults), second.isList], [undefined, [{ code: "shape", place: { intent: "answer", acts: "stranger", evidence: "stranger", conflict: "answer" }[step] }], [], false]);
      deepStrictEqual(second.questions, first.questions.slice(0, 1));
    });
    test(`T6 ${way}, ${step}: what is left in the user message`, async () => {
      for (const { isList, faults, given } of (await whole(way)).of(step)) {
        const said = JSON.parse(given.prompt);
        if (!isList) deepStrictEqual(Object.keys(said), [...LEFT[step], ...(faults ? ["faults"] : [])]);
        else deepStrictEqual([Object.keys(said), ...said.pairs.map((one) => Object.keys(one))], [["ask", "pairs"], ...said.pairs.map(() => LEFT_IN_A_LIST[step])]);
      }
    });
  }
}
test("T7 the look: its text is the whole system text, the table the whole user message", async () => {
  const [look, ...more] = (await whole("small")).of("look");
  deepStrictEqual([look.given, more], [{ system: LOOK, prompt: lettersOf((await whole("small")).value("conflict", "look").table), ...MODEL }, []]);
  deepStrictEqual(Object.keys(JSON.parse(look.given.prompt)), ["about", "rules", "facts", "pairs"]);
});
test("T8 what a call used, the tokens read from the cache too, is saved with its answer", async () => {
  const run = await whole("small"); const files = [["intent", "answer-1"], ["evidence", "acts-D1-2"], ["evidence", "evidence-together-D1.A1-1"], ["conflict", "look-1"], ["conflict", "conflict-together-D1_D2-1"]];
  deepStrictEqual(files.map(([unit, name]) => run.value(unit, name)?.usage?.cache_read_input_tokens), files.map(() => 900));
});
