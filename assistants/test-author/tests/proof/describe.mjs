// prove with the fault for each place. It is called as a command on a made folder, so the cases stand in the own test files.
export const title = "proof with the fault for each place";
export const lines = {
  M1: "everything today's proof does", M2: "each filled place except line and field has a fault in proves that turns one of its cases red while the good example stays green",
  M3: "an empty place, an open disagreement and an unsigned gap are named and prevent PROVED", M4: "a fault named in proves is tried against all cases of its places",
  M5: "proof.json holds the sums of everything it rests on",
  M6: "for each action that writes, a sweep stops it at every moment; the places for stops come on top", A3: "the problem no sweep over all moments: <object>.<action>; it is asked for also if all places for stops are cannot or asked",
  N1: "PROVED although a dangerous fault was not tried, did not load or was not noticed", N2: "PROVED although a place is empty or not proven", N3: "PROVED after --short, or proof.json written by it",
  N4: "PROVED for files that changed during the run", N5: "a fault that also refuses the good example counts for a place", N6: "a run that broke off leaves an old PROVED behind",
  M7: "a fault that proves a cell or a condition leaves the cases of all other cells and conditions green, unless proves names it for them too",
  M8: "each own test file with a case that must be proven names a normal run, which stays green under the fault",
  M9: "the sweep of an action really stopped at no fewer moments than the card names writes for it",
  M10: "each line named but not read is settled in lines, with its text or with elsewhere; elsewhere only for such a line",
  N7: "one fault counts for more than three places", N8: "a test that reaches the right program instead of the spoiled one goes on quietly",
  N9: "a result counts that came after the time limit of its run",
  A4: "a must-never line counts a slow fault only if its run ended in time, the case turned red by its own check, and the same case is green on the right program",
  A5: "a point without a number is told and not red",
  D1: "the run itself broke: NO VERDICT, exit code 2, no proof.json", D2: "proves names a fault or a place that does not exist: a problem",
  W1: { text: "who and why", nobody: "context" }, W2: { text: "input and result", nobody: "context" }, W3: { text: "not part of it: reading the card, what cannot happen, races", nobody: "the card excludes it" },
  W4: { text: "dangerous: N1 to N9", nobody: "a summary of the lines" }, W5: { text: "known limit: two writes in the other order", nobody: "the card excludes it" },
  A1: "the gaps: no fixed form gives PROVED with the line beside the word; a gap is red until completed or signed", A2: "the problems, word for word; all come together, those of today first; the old proof.json is removed first",
  E1: { text: "a place proven by its case", nobody: "the example is the case M2-1" }, E2: { text: "a case refused for another reason: not proven", nobody: "the example is the case M2-2" }, E3: { text: "cannot or asked needs no fault", nobody: "the example is the case M2-4" },
};
export const situations = {};
export const questions = [
  "Input: the command. The card names no file and no exports. Proposal: the subject is `node <SUBJECT> prove <folder> [--short]` of interface.md (author.mjs); importing it runs no command.",
  "Input: a case of a place in an own *.test.mjs. The card says: the good examples of all situations and every normal run of the file stay green. Tested in M8-1 to M8-3, with own files that import the program as a module.",
  "Input: N9, the time limit. The card names no number. Proposal: a test's own timeout counts as its limit, and a case red by its timeout (failureType testTimeoutFailure) does not prove a place. Tested in N9-1 with a 1.5 s timeout and a fault that answers after 4 s.",
  "Input: N8, how a read of the program is seen. Proposal: any readFileSync, readFile, copyFile, cp or createReadStream of the file SUBJECT names, by a case of an own file, on the right program. Tested in N8-1. The card says a load again with an addition such as ?start=1 is all right: tested in M8-2.",
  "Input: M9 with the door. The door of the fixture writes nothing, so the variant `writes` gives open one write of a log file in the temporary folder. Tested in M9-1 (stopped at that one write) and M9-2 (a sweep that never stops: 0 of 1).",
  "Input: A4, by its own check. Proposal: an AssertionError (code ERR_ASSERTION) is its own check, any other error a crash. Tested in A4-1 and A4-2.",
  "Input: a disagreement in disagree.json. make writes this file, and a disagreeing case is red against the reference, so today's proof already says NOT PROVED. Proposal: the problem `disagreement open: <case id>` stands as well. Not tested.",
  "Input: M4, a large set that stops at the first red case. Proposal: proven as in M2-3. Only a small set is tested; no case makes a set large enough to stop early.",
  "Input: two faults named for one place; the first does not prove it, the second does. Is the first a problem? Proposal: no, the place is proven. Tested: proven by the second, and no `no fault proves the place`.",
  "Input: a dangerous fault whose text is not in the program. Today the run breaks off (NO VERDICT, exit code 2). NOT PROVED or NO VERDICT? Proposal: as today. Tested: never PROVED.",
  "Input: a sweep that names a stop place under places. A place named by a case must be proven by a fault (M2), and a stop place that is cannot cannot be named as well (two statuses). How does a sweep name the stop of an action whose stop places are all cannot (When there is a sweep)? Proposal: the sweep's case may name a cannot place without making it filled. Not tested: only the action without any sweep.",
  "Input: the exit code of --short. Proposal: as today. Not tested; only that PROVED is not said and proof.json is not written.",
  "Input: a gap signed by the reader. Proposal: the place counts as signed, and PROVED is possible. Not tested: the form of `signed` in the answer of `reader` is open in card-next-give.md.",
];
