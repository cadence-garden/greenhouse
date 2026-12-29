// hand-out and state. Everything is called as a command, so the cases stand in the own test files.
export const title = "hand-out and state: the contract goes out, and where the work stands";
export const lines = {
  M1: "handed-out holds exactly the files of the list, byte for byte", M2: "the tests run there without the rest of the folder", M3: "state calculates everything anew from the files",
  M4: "state says the first word that fits, then gaps, places by status, questions, disagreements", M5: "hand-out again changes nothing; after a stop it finishes the work",
  N1: "the reference or the faults in handed-out, also under another name, as a link or inside another file", N2: "list, questions, proof, receipt, report, tasks or answers there",
  N3: "anything handed out before READY", N4: "READY or PROVED for files that changed since the proof or since the look of the reader", N5: "state changes a file",
  N6: "a half-filled handed-out looks finished", D1: "a file cannot be read, or proof.json is damaged: NOT PROVED with the name", D2: "a strange file in handed-out: error",
  W1: { text: "who and why", nobody: "context" }, W2: { text: "input: a folder in any state", nobody: "context" }, W3: { text: "not part of it: sending, judging the builder", nobody: "the card excludes it" },
  W4: { text: "dangerous: N1, N3, N4", nobody: "a summary of the lines" },
  A1: "the list of files says what may go, never what may not", A2: "a file that names the reference or the faults, or holds a whole line of more than 40 signs of the reference that the card does not have, stops the call",
  A3: "sums.json is written last; a folder without it is not finished", A4: "READY: PROVED, and the last answer of the reader holds the sum of today's sums.json and no finding",
  A5: "the errors, word for word", A6: "report.json and its fields",
  A7: "cannot counts as red until the reader has read the reasons: at best PROVED, READER OPEN, and below it cannot: <number>, not read yet",
  A8: "points without a number: state tells how many are not named in lines, as points without a number: <number>, not red; report.json gaps holds them all",
  A9: "released lines: harmless in describe.mjs, line and reason not blank, releases only this line; state tells each, and one that stands nowhere; report.json released",
  A10: "a line of nothing but import that loads only from node: never stops the hand-out",
  A11: "a line that is named but not read is NOT PROVED until lines settles it (interface.md, card-proof.md)", A12: "a gap of the form is empty until the reader signed it (interface.md)",
  A13: "reasons under same and questions under open: READY WITH EXCUSES, one number, each text, never their names; a blank one is NOT PROVED; hand-out says it and report.json holds them",
  E1: "after the proof: PROVED, READER OPEN with the places line", E2: "one letter of describe.mjs changed: NOT PROVED", E3: "a helper loads the reference: refused", E4: "a line that stands on the card: allowed",
};
export const situations = {};
export const questions = [
  "Input: a reason under `same` that quotes a line of the reference itself. `state` shows the reason word for word, so the line goes out. Proposal: such a reason is refused like a file that shows the reference. Not tested.",
  "Input: a file that loads `../other/x.mjs` or `node_modules`. The card speaks of a file of the folder only, but the tests would not run alone (M2). Proposal: the same error. Not tested.",
  "Input: the whole reference or the faults inside another file, with lines added around it. N1 says never, the part How speaks of single long lines only. Reading taken: refused, also if every line is short or released. A copy with changes in between is found only by its long lines.",
  "Input: `signed` in the answer of the reader. Under which name does a gap stand? Reading taken: the id of its place, `gap/door.open: writes not named`.",
  "Input: report.json is there already and differs, such as from an older hand-out. Proposal: written anew from the files, for the card names it as a result, not as something that stays. Not tested.",
  "Input: the program itself. The card names commands, no file and no exports. Proposal: SUBJECT is a module with `async state(folder)`, which gives the lines state says (the first is the word), and `async handOut(folder)`, which hands out or fails with an Error whose message is the line of the error output. The command `node author.mjs state|hand-out` only prints these. The shape stands once, in world.help.mjs.",
  "Input: a refusal of hand-out (not ready, would show the reference). Exit code 1 (a finding) or 2? Proposal: 1. Tested: only that it is not 0.",
  "Input: report.json, sums. Of handed-out (sums.json) or of the proof? Proposal: those of sums.json. Tested: every sum of sums.json stands in report.json.",
  "Input: proof.json that is JSON but has no verdict or no sums. Damaged? Proposal: yes, anything but JSON with verdict and sums is damaged. Tested: only text that is not JSON.",
  "Input: hand-out refused because a file would show the reference. May handed-out/ stand there empty? Proposal: nothing is written before all checks. Tested: no file stands in handed-out/.",
  "Input: the reference as a symbolic link under another name. This computer refuses to make one (EPERM), so only a hard link and a copy are tested.",
];
