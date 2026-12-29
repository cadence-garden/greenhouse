import { FORM, PLACES, card } from "./world.help.mjs";

export const title = "card and places, reading: what of a card needs a case";
export const lines = {
  M1: "every numbered line gets one place", M2: "every part of the form gets one place, in order", M3: "what is left out is a gap and a red place", M4: { text: "same card, same files; start again changes nothing", nobody: "tested in the set start-files" },
  M5: { text: "after a stop start again finishes", nobody: "tested in the set start-files" }, M6: "each place has a status", N1: "a place is lost without a word", N2: "an empty place counts as filled", N3: { text: "work on a card that is not the one of the order", nobody: "tested in the set start-files" },
  N4: { text: "a file that is there gets other content", nobody: "tested in the set start-files" }, N5: "a gap is filled by a guess", N6: { text: "a file of the call is there after an error", nobody: "tested in the set start-files" }, N7: "a gap is filled by a case, cannot or asked",
  D1: "a form not as agreed is an error", D2: "a line stands twice: one place and a gap",
  N8: "an open block or a form not written as agreed takes something away",
  M7: { text: "because of M7", nobody: "an example inside a sentence of the card, no line of it" },
  I1: "interface.md: card.json", I3: { text: "interface.md: order.json, and the errors for it", nobody: "tested in the set start-files" },
};
export const situations = {
  example: {
    start: () => ({ text: card({ form: FORM }) }),
    run: (program, x) => program.placesOf(program.readCard(x.text)).map((place) => place.id),
    right: "M2",
    accepted: () => PLACES,
  },
};
export const questions = [
  "Input: a line of one or two dashes inside a paragraph. A line of dashes that ends it, or words? Reading taken: three or more. Not tested.",
  "Input: a field of the type `record` with `\"fields\": []`. None, or a wrong type? The card speaks of the words of an object and an action. Proposal: none here too. Not tested.",
  "Input: a section `### Interface` inside a section `## Interface`. Once, or twice? Proposal: once, as part of the outer one. Not tested.",
  "Input: a block that begins with four signs and holds a line of three signs with a word, such as an example of a card. \"The same sign and a word behind it\" would make it an error. Reading taken: only a line with at least as many signs counts, otherwise no card could show an example of the form (N1-6).",
  "Input: an ordinary block, also js, that begins in a list point: `- \`\`\`js`, then its lines, then the closing signs. By the card it does not begin a block, so its last line begins one, and the card is refused as not closed. Proposal: a list point or quotation may stand before the signs. Not tested.",
  "Input: the ids and the words of a table head, such as `| M1. Must | x |` above a line of dashes. Is M1 a line? Proposal: yes. Not tested.",
];
