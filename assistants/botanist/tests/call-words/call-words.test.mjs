// Which words the model gets for each step, as system text and as user message, and what is left in the user message.
// This is the second order of the call, since 1.2.0: what all calls of a step in one request share stands in the system text. Up to 1.1.3 only the
// form stood there; T3 and T6 were changed for the new order, T9 to T14 came with it, and T1, T2, T4, T5, T7 and T8 are as they were.
import { deepStrictEqual } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inFirstOrder } from "../first-order.help.mjs";
import { ALONE, FRAMES, LOOK, NODES, TEXTS, WAYS, layout, sum, whole } from "./words.help.mjs";

const STEPS = ["intent", "acts", "evidence", "conflict"];
const MODEL = { model: "claude-opus-5-6", effort: "medium" };
const lettersOf = (value) => JSON.stringify(value, null, 1);

// ---------- THE ORDER OF A CALL: here and nowhere else in this set ----------
const isFound = ({ ref }) => ref.startsWith("S"); // what the sources said about the two rules of this pair
const SHARED = {
  intent: ({ about }) => ({ about }), acts: ({ about }) => ({ about }), evidence: ({ about, sources }) => ({ about, sources }),
  conflict: ({ about, facts }) => ({ about, facts: facts.filter((fact) => !isFound(fact)) }),
};
const OWN = {
  intent: ({ passages, base, inputDigest }) => ({ passages, base, inputDigest }), acts: ({ duty }) => ({ duty }), evidence: ({ step, points }) => ({ step, points }),
  conflict: ({ rules, facts }) => ({ rules, ...(facts.some(isFound) && { facts: facts.filter(isFound) }) }),
};
function called(step, { questions, isList, faults }) {
  const { text, form } = NODES[step];
  const system = `${(isList ? FRAMES[step] : ALONE) + form}\n\n${lettersOf({ ask: text, ...SHARED[step](questions[0]) })}`;
  if (isList) return { system, prompt: lettersOf({ pairs: questions.map((question, index) => ({ pair: index + 1, ...OWN[step](question) })) }), ...MODEL };
  return { system, prompt: lettersOf({ ...OWN[step](questions[0]), ...(faults && { faults }) }), ...MODEL };
}
// The order up to 1.1.3, for T10: the new one has to hold exactly the same words.
function calledBefore(step, { questions, isList, faults }) {
  const { text, form } = NODES[step];
  if (isList) return { system: FRAMES[step] + form, prompt: lettersOf({ ask: text, pairs: questions.map((question, index) => ({ pair: index + 1, ...question })) }), ...MODEL };
  return { system: ALONE + form, prompt: lettersOf({ ask: text, ...questions[0], ...(faults && { faults }) }), ...MODEL };
}
const LEFT = { intent: ["passages", "base", "inputDigest"], acts: ["duty"], evidence: ["step", "points"], conflict: ["rules"] };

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
        // The facts that only this pair has stand there too, if there are any.
        const left = (one) => [...LEFT[step], ...(one.facts ? ["facts"] : [])];
        if (!isList) deepStrictEqual(Object.keys(said), [...left(said), ...(faults ? ["faults"] : [])]);
        else deepStrictEqual([Object.keys(said), ...said.pairs.map((one) => Object.keys(one))], [["pairs"], ...said.pairs.map((one) => ["pair", ...left(one)])]);
      }
    });
    test(`T9 ${way}, ${step}: the system text is the same byte for byte in all calls of the request, also in a second attempt; a list has a frame of its own`, async () => {
      const calls = (await whole(way)).of(step);
      for (const kind of [true, false]) {
        const texts = calls.filter(({ isList }) => isList === kind).map(({ given }) => Buffer.from(given.system));
        deepStrictEqual(texts.filter((bytes) => !bytes.equals(texts[0])).length, 0);
      }
    });
    test(`T10 ${way}, ${step}: put back into the order of 1.1.3, every call is letter for letter that of 1.1.3: no word is lost and none is new`, async () => {
      const calls = (await whole(way)).of(step);
      deepStrictEqual(calls.map(({ given }) => inFirstOrder(given)), calls.map((call) => calledBefore(step, call)));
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

// ---------- the number of the order ----------
// For each number the sum over all calls of the three requests. Another sum with the same number: the order was changed. Then raise CALL_ORDER and add a line.
const ORDERS = { 2: "5580889091ab3bafb87faf4f70240468d5cb65fe620af9867b49052eb574ef57" };
test("T11 the order of the call has a number, and these calls belong to it", async () => {
  const calls = []; for (const way of Object.keys(WAYS)) calls.push(...(await whole(way)).calls.map(({ given }) => given));
  deepStrictEqual([layout.CALL_ORDER, sum(JSON.stringify(calls))], [2, ORDERS[layout.CALL_ORDER]]);
});
test("T12 every file of a whole request is byte for byte the one that 1.1.3 wrote: the order of the call is nowhere in it", async () => {
  const { ways } = JSON.parse(readFileSync(new URL("./begun-with-1-1.json", import.meta.url), "utf8"));
  for (const way of Object.keys(ways)) deepStrictEqual((await whole(way)).files, ways[way].files);
});
test("T13 no source said anything about the pair: no empty list of facts in the user message, because there are facts", async () => {
  const single = (await whole("alone")).of("conflict"); const without = single.filter(({ questions: [{ facts }] }) => !facts.some(isFound));
  deepStrictEqual([without.length > 0, without.filter(({ given }) => given.prompt.includes('"facts"')).length, without.every(({ given }) => given.system.includes('"facts": [\n'))], [true, 0, true]);
});
test("T14 questions that do not share what one call has to share are refused", () => {
  const question = (text) => ({ about: "The Archivist", step: {}, points: [], sources: [{ id: "s1", text }] }); const told = [];
  layout.callForAll("evidence", { instruction: "", ask: "", questions: [question("one"), question("one")], refuse: (reason) => told.push(reason) }); deepStrictEqual(told, []);
  layout.callForAll("evidence", { instruction: "", ask: "", questions: [question("one"), question("two")], refuse: (reason) => told.push(reason) });
  deepStrictEqual(told, ['the questions of one call to "evidence" do not belong to the same request']);
});
