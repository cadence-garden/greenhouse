// Everything is called on a made folder, so the cases stand in the own test file.
export const title = "make: blank texts in describe.mjs count as not given";
export const lines = {
  M1: "a blank owner of a card line counts as not given", M2: "a blank reason or question for a kind counts as not given", M4: "a blank elsewhere counts as not given", M5: "a blank reason in a field does not hide the reason of the situation",
  M3: "a text that is not blank counts as before",
  N1: { text: "PROVED with such an entry", nobody: "prove begins with make and stops after a problem; the problem itself is tested under M1 and M2" },
};
export const situations = {};
export const questions = [
  "Input: `elsewhere` with a text that is not blank, in a folder without `places.json`. `card-proof.md` says that all about `elsewhere` holds only for a folder made by `start`. Does the line then need a case? Proposal: not on a line that the card does not have. Not tested.",
];
