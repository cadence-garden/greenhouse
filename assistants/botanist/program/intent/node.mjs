// The AI node: its two texts, how it is asked, and how its text becomes an answer. The texts are those of the run that proved it;
// where each part stands in a call says call-order.mjs.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { callFor } from "../call-order.mjs";
import { refuse } from "./common.mjs";

const PROVED = "96530dced3429781212f051dbef7dee8d7ef493496fedcbab79ded15b2b93d38";
export const NODE = { model: "claude-opus-5-6", effort: "medium", nodeDigest: PROVED };

const file = (name) => readFileSync(new URL(name, import.meta.url), "utf8");

// What the model is given. Faults come only with the second question.
export function wordsFor(question, faults) {
  const text = file("./node.text.txt");
  const form = file("./node.form.txt");
  if (createHash("sha256").update(JSON.stringify({ text, form })).digest("hex") !== PROVED) refuse("the text of the AI node is not the proved one");
  return {
    ...callFor("intent", { instruction: `You are one judgment step inside a program. ${form}`, ask: text, question, faults }),
    model: NODE.model,
    effort: NODE.effort,
  };
}

// From the first "{" to the last "}"; what is no JSON there is no answer.
export function answerIn(text) {
  const from = text.indexOf("{");
  if (from < 0) return null;
  try { return JSON.parse(text.slice(from, text.lastIndexOf("}") + 1)); } catch { return null; }
}