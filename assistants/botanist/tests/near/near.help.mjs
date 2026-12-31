// Small questions and rows in the forms of version 1, and the calls. What the card leaves open is decided here and in brief.help.mjs only.
import { freeze } from "./tools.help.mjs";
import { row } from "./shapes.help.mjs";

export const WHAT = "What exactly is to happen here?";
export const question = (id, forWhom, words, more = {}) => ({ id, from: "evidence", for: forWhom, question: words, texts: [], case: null, ...more });
const quotes = (ref, texts) => texts.map((text) => ({ text, ref }));
// One act that nobody understands: its effect is the object.
export const unclear = (id, serves, ...effect) => row(id, serves, { effect: quotes(serves, effect), action: "other", target: [], needs: [], state: "waiting", waitsFor: [{ name: "effect", question: WHAT }], owner: "gardener", resumeAt: "intent" });
// One act for which something is missing.
export const lacking = (id, serves, name, asks, effect = "do the work") => row(id, serves, { effect: quotes(serves, [effect]), action: "run", target: quotes(serves, name === "target" ? ["the usual place"] : []), state: "waiting", waitsFor: [{ name, question: asks }], owner: "gardener", resumeAt: "evidence" });
export const source = (id, ...lines) => ({ id, text: lines.join("\n") });

// The questions with the two new fields. The input is frozen: whoever changes it gets an error.
export const ask = (program, questions, rows, sources) => program.near(freeze(structuredClone({ questions, rows, sources })));
// One unclear act, looked up in the sources: what stands under its question.
export function under(program, effect, ...sources) {
  const [one] = ask(program, [question("Q1", ["D1"], WHAT)], [unclear("R1", "D1", effect)], sources);
  return { near: one?.near, more: one?.nearMore };
}
export const places = ({ near, more }) => [near?.map(({ source: id, line, by }) => `${id}:${line} ${by}`), more];
