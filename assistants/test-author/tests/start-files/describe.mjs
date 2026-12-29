import { FORM, PLACES, card } from "./world.help.mjs";

export const title = "card and places, the files of start";
export const lines = {
  M1: { text: "every numbered line gets one place", nobody: "tested in the set start" }, M2: "every part of the form gets one place, in order", M3: "what is left out is a gap and a red place", M4: "same card, same files; start again changes nothing",
  M5: "after a stop start again finishes", M6: { text: "each place has a status", nobody: "tested in the set start" }, N1: { text: "a place is lost without a word", nobody: "tested in the set start" }, N2: { text: "an empty place counts as filled", nobody: "tested in the set start" }, N3: "work on a card that is not the one of the order",
  N4: "a file that is there gets other content", N5: { text: "a gap is filled by a guess", nobody: "tested in the set start" }, N6: "a file of the call is there after an error", N7: { text: "a gap is filled by a case, cannot or asked", nobody: "tested in the set start" },
  D1: { text: "a form not as agreed is an error", nobody: "tested in the set start" }, D2: { text: "a line stands twice: one place and a gap", nobody: "tested in the set start" },
  N8: { text: "an open block or a form not written as agreed", nobody: "tested in the set start" },
  M7: { text: "because of M7", nobody: "an example inside a sentence of the card, no line of it" },
  I1: { text: "interface.md: card.json", nobody: "tested in the set start" }, I3: "interface.md: order.json, and the errors for it",
};
export const situations = {
  example: {
    start: () => ({ text: card({ form: FORM }) }),
    run: (program, x) => program.placesOf(program.readCard(x.text)).map((place) => place.id),
    right: "M2",
    accepted: () => PLACES,
  },
};
export const questions = [];
