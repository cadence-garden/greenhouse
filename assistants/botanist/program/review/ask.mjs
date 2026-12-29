// Asks the AI node of "review" once and gives its checked answer. The node is not accepted: right in 38 of 44, below the bar.
// So nothing in the chain calls this; it runs only for somebody who asks for it.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { check, question as questionOf, read } from "../../assistant-blocks/review-form/v1/index.mjs";
import { call as realCall } from "../intent/call.mjs";

const TRIED = "204d8574d16ff72d5228422c085f5a2d7607e9ffde37dbe7486c5763b0bb0397";
const file = (part) => readFileSync(new URL(`./nodes/review.${part}.txt`, import.meta.url), "utf8");

export async function review({ question, call = realCall }) {
  const [text, form] = [file("text"), file("form")];
  if (createHash("sha256").update(JSON.stringify({ text, form })).digest("hex") !== TRIED) throw new Error("botanist.review: the text of the AI node is not the tried one");
  const words = {
    system: `You are one judgment step inside a program. ${form}`,
    prompt: JSON.stringify({ ask: text, ...questionOf(question) }, null, 1),
    model: "claude-opus-5-6",
    effort: "medium",
  };
  // Asked once more only if no answer came at all. A refused answer is not asked again; that was never tried.
  const given = await call(words).catch(() => call(words));
  const answer = read(given.text);
  if (!check(question, answer)) throw new Error("botanist.review: the answer of the model has the wrong form, so nothing of it is shown");
  return answer;
}
