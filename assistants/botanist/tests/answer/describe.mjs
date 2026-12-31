// Written from card.md, draft 7, only. Most cases stand in answer.test.mjs; here are the wrong forms of the file of answers.
import { HALL } from "./chain.help.mjs";
import { NEW, NOW, REFUSED, Request } from "./real.help.mjs";

export const title = "botanist.answer: the next order out of the last one and the answers";
export const lines = {
  W1: { text: "whoever answers writes only the answers", nobody: "context" },
  M1: "one new order that start takes as it is", M2: "each open question has exactly one entry", M3: "the words of an answer go in letter for letter, to their own question",
  M4: "who gave them is saved", M5: "all that no answer touches goes over", M6: "previous, base, baseline", M7: "it prints the command that starts the order",
  N1: "no word is changed, shortened or added to", N2: "no right that nobody gave", N3: "no question passed over in silence", N4: "no file that is there is changed",
  N5: "nothing of somebody else or of the Gardener appears as the owner's", N6: { text: "the model is not called, the order not started", nobody: "N4-1: every new file lies in the new folder, so no unit has begun" }, N7: { text: "no private word in an error", nobody: "each refusal in answer.test.mjs looks for them" },
  D1: "not exactly the form: error, no file", D2: { text: "yes, but only if: a sentence, never a grant", nobody: "N1-3" },
  E1: "a sentence that replaces a duty", E2: { text: "the same without the withdrawal", nobody: "the same rule as E1-1" }, E3: "another action", E4: "two places, both named or one",
  X1: { text: "does an answer fit its question", nobody: "excluded" }, X2: { text: "readings of the reader", nobody: "excluded" }, X3: { text: "starting", nobody: "excluded" }, X4: { text: "asking anybody", nobody: "excluded" },
  S1: { text: "the Gardener", nobody: "source" }, S2: { text: "orders made by hand", nobody: "source; private, not read" },
  Q1: { text: "a question in an example", nobody: "no rule" },
  I1: { text: "call and answer", nobody: "M1-1 and N3-3" }, I2: { text: "texts of a question and its places that do not fit", nobody: "no real record of version 1 has this" }, I3: { text: "tried out before the first file is written", nobody: "N1-8, and every refusal looks that nothing was written" },
};
const all = (id) => Object.fromEntries(["missing", "null", "type", "empty", "blank", "form", "unknown", "almost", "value", "edge", "repeat"].map((kind) => [kind, id]));
const text = { type: "text" };
const giver = { type: "oneOf", values: ["owner", "gardener", "other"] };
const situation = (entry, fields, by) => ({
  start: () => {
    const world = new Request("unread pairs");
    return { world, answers: world.all({ by: "gardener", name: "The Gardener", ...entry(world) }) };
  },
  end: (x) => x.world.end(), run: (program, x) => x.world.give(program, x.answers, { now: NOW }), refused: REFUSED,
  look: (answer) => answer?.requestId ?? answer, accepted: () => NEW, right: "M1", lines: all("D1"),
  fields: { answers: { type: "record", fields: { requestId: text, by: giver, name: text, answers: { type: "list", of: { type: "record", fields: { question: text, kind: text, by, name: text, ...fields } }, min: 1 } } } },
});
export const situations = {
  sentence: situation((w) => ({ question: w.q("the usual place"), kind: "sentence", replaces: [], texts: [`${HALL}.`] }), { replaces: { type: "list", of: text, min: 0 }, texts: { type: "list", of: text, min: 1 } }, { ...giver, values: ["owner", "gardener"] }),
  fact: situation((w) => ({ question: w.q("the usual place"), kind: "fact", text: "The hall." }), { text }, giver),
};
export const own = [];
export const questions = [];
