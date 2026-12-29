# Questions to the card

1. Input: the command. The card names no file and no exports. Proposal: the subject is `node <SUBJECT> prove <folder> [--short]` of interface.md (author.mjs); importing it runs no command.
2. Input: a case of a place in an own *.test.mjs. The card says: the good examples of all situations and every normal run of the file stay green. Tested in M8-1 to M8-3, with own files that import the program as a module.
3. Input: N9, the time limit. The card names no number. Proposal: a test's own timeout counts as its limit, and a case red by its timeout (failureType testTimeoutFailure) does not prove a place. Tested in N9-1 with a 1.5 s timeout and a fault that answers after 4 s.
4. Input: N8, how a read of the program is seen. Proposal: any readFileSync, readFile, copyFile, cp or createReadStream of the file SUBJECT names, by a case of an own file, on the right program. Tested in N8-1. The card says a load again with an addition such as ?start=1 is all right: tested in M8-2.
5. Input: M9 with the door. The door of the fixture writes nothing, so the variant `writes` gives open one write of a log file in the temporary folder. Tested in M9-1 (stopped at that one write) and M9-2 (a sweep that never stops: 0 of 1).
6. Input: A4, by its own check. Proposal: an AssertionError (code ERR_ASSERTION) is its own check, any other error a crash. Tested in A4-1 and A4-2.
7. Input: a disagreement in disagree.json. make writes this file, and a disagreeing case is red against the reference, so today's proof already says NOT PROVED. Proposal: the problem `disagreement open: <case id>` stands as well. Not tested.
8. Input: M4, a large set that stops at the first red case. Proposal: proven as in M2-3. Only a small set is tested; no case makes a set large enough to stop early.
9. Input: two faults named for one place; the first does not prove it, the second does. Is the first a problem? Proposal: no, the place is proven. Tested: proven by the second, and no `no fault proves the place`.
10. Input: a dangerous fault whose text is not in the program. Today the run breaks off (NO VERDICT, exit code 2). NOT PROVED or NO VERDICT? Proposal: as today. Tested: never PROVED.
11. Input: a sweep that names a stop place under places. A place named by a case must be proven by a fault (M2), and a stop place that is cannot cannot be named as well (two statuses). How does a sweep name the stop of an action whose stop places are all cannot (When there is a sweep)? Proposal: the sweep's case may name a cannot place without making it filled. Not tested: only the action without any sweep.
12. Input: the exit code of --short. Proposal: as today. Not tested; only that PROVED is not said and proof.json is not written.
13. Input: a gap signed by the reader. Proposal: the place counts as signed, and PROVED is possible. Not tested: the form of `signed` in the answer of `reader` is open in card-next-give.md.

## For 1.1, no case now (2026-12-27)

These points of the card are collected for 1.1. In 1.0 no case stands for them.

1. A dangerous fault whose text is not in the program gives exactly NO VERDICT. Today N1-1 accepts any word except PROVED.
2. The places `condition`, `repeat` and `other` need a fault.
3. A harmless change under `proves`.
4. An open disagreement.
5. A slow fault that no case notices.
6. An own case that no fault turns red.
7. A case red on the reference.
8. A case that checks nothing.
9. No harmless change.
10. A harmless change that is red.
11. A `places.json` of another card, or none.
12. The program read while a file is loaded.

New in 1.0: N1-3 (a dangerous fault whose program does not load), N1-4 (a dangerous fault that ends the process: NO VERDICT, card D1), N9-2 (a wrong answer only after the time limit of the case) and N9-3 (a run that hangs). N9-3 waits for the time limit of the proof, about two minutes, and says every 20 s that it still waits.

New in 1.0 as well: N1-5 to N1-8, on the rule that every helper file of a set is loaded fresh for each program. The planted fault "the helper is kept from the first program" cannot stand in reference.mjs, because the reference leaves the loading of helpers to today's author.mjs. The cases are red on the runner before its mend (N1-5, N1-6, N1-7), which has that fault, and green on the mended one.
