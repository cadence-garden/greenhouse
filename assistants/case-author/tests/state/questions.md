# Questions to the card, and how the tests read it until they are answered

1. The doubt `guessable`: settled on 2026-12-27: only reported, no bar (N1-38, N1-39).
2. Input: no draw yet, or a case that came after the last draw. Is it shown to the line? Read strictly by D2: nobody can say that it is open, so its id is not shown (R14, R15).
3. Input: a case that has gone and was open at the last draw. Is its id shown? Proposal: hidden, as for every case that is not in the list. Tested only for one that was held out (R16).
4. Input: a dangerous case has one `never` and missing runs. Has "everything run"? Proposal: no. Not tested on its own.
5. A relative `out` in the order: decided anew on 2026-12-27, stands on draft 6: it counts from the folder of `order.json`, never from the present folder (D1-27, D1-28). The same is tested for the path of the card (D1-29).
6. An answer file without `keySum`, `was` or `effort`: decided on 2026-12-27: RED, `file` (D1-24 to D1-26).
7. Input: a damaged file in `runs/failed/` or `write/`. Proposal: `state` does not read them. Tested only that good ones change nothing (F9).
8. `answers of cases that are no longer in the set: <n>` is the number of answers, not of cases: stands on draft 5.
9. `pairs and named bounds: not checked by a program` and `risk of the cases: not checked by a program, and this state does not know whether anybody signed; see the report` (draft 12): beside every state, second and third in the list. Tested for all four states, in the result and in the report (M4-3); the other tests leave both out.
10. The texts of `what` are free, except the beginning `closed: `. Tested are `kind`, `case` and `place`.
11. Which answer of the second reader counts: new in 1.1, `countingOf` of `second-reader` says it. The tests N1-41 to N1-56, G2 to G5 and F10 to F13 hand in no `doubtsOf`; the program takes its own, with the `second-reader.mjs` beside it. That one must be version 1.1. The tests write the saved answers themselves: `ask` from `asksOf` of the same file, `frame` after the words of `tests/second-reader/card.md` from the system text it sends. So they do not see a fault in `second-reader` itself; its own tests must.
12. `what` is free on the card, but these tests look for the words `not read` in it, because that was asked for. A second entry of the kind `doubt open` for the same case (such as `no-answer`) is allowed.
13. Input: a case has an answer with rules and none without. Does the line of the `rules` answer count for `places`? Yes in 1.1: only `not guessed yet` stands there (N1-26, G3-1).
14. Input: an error of the system (a folder that is a file). Tested: an error or RED with `file`, and no text with the place of the closed folder (N3-1 to N3-5). The name `closed.json` may stand in it. The code of the error (`ENOTDIR`, `EISDIR`) must stand in the text (N3-6), because draft 6 says that the code is told. A folder without the right to read is not tested: it cannot be made here in a simple way.
15. Notes and cards: draft 7 settles which note counts (N5-1 to N5-14, D1-34, D1-35). `stateOf` gets `card.sha256` as the present card.
16. `card.json` and `places.json` in the folders of the tests are made by `readCard` and `placesOf` of the `places.mjs` beside the program. What a test changes in them (a place, a line, a gap, the order) is changed by hand, and the expected word is written by hand (D2-1 to D2-9). So a fault in `places.mjs` itself is not seen here; its own tests must.
17. A card that is not confirmed: the tests look for `file` and the words `card not confirmed` (D3-1 to D3-6). They do not call `isConfirmed`, so the form of its call is free.
18. The numbers of the notes (draft 10): seen is a gap (D1-36, D1-37). If the newest note is taken away, no gap is left, and no unit can see it from the files alone. So a `withdrawn` that was the last note can still disappear unseen. Whether the notes behind a gap still count is not on the card; the tests leave it free.
19. Two signatures (draft 13): a withdrawal takes back all signatures before it, whoever gave them (N7-7, N7-8). In the same line of the card the start of the old rule was lost: `too few right` counts all runs of all cases, open and held out together. Answers: the rule still holds, or it has gone. Taken: it still holds (S1, S2). Settled in draft 14: the line stands on the card again.
20. New in 1.1: a damaged answer file, by its content (`frame`, a case twice, `ask`, model or effort against its `frame`). `stateOf` gets it from `countingOf`, which refuses with `answer damaged: <file name>`. The tests want RED with `file` (G5-1, N1-50 to N1-53). Whether the other answers then count is left free.
21. Input: the same. May the line see the name of the file? It is made of a sum of the case id. Taken: no, it counts as part of the closed folder and is only a number under `hidden` (G5-1), because all texts about the closed folder begin with `closed: `.
22. Input: the name of a saved file does not fit its content. `tests/second-reader/card.md` calls it damaged for `runReader`. Whether `countingOf`, and so `state`, has to see it is not said. NOT TESTED. Proposal: `countingOf` refuses it too.
23. Input: a note names every sign, but in capital letters. NOT TESTED. Proposal: the signs are compared as they stand.
24. Input: a second reader without `countingOf` (version 1.0 beside this program). Taken: nobody has read anything, no crash (N1-56).

## Old cases that change with 1.1

Every other old case stands as it was.

| Cases | Line of the card that changes them |
|---|---|
| N1-26, N1-45 | `not guessed yet`: a missing answer without rules is a kind of its own and no doubt any more |
| N1-29 | `countingOf`: a file without the list `answers` counts for nothing (before: a file with one answer and no list counted) |
| N1-50, N1-51, N1-52, N1-53 | "A damaged answer file is `file`, RED": the `ask` or the `frame` speaks against the file. Before: not read |
| N1-56 | `countingOf` takes the place of `asksOf` |
| F10 | With another reader nobody has tried either: `not guessed yet` is told too |
| F11 | Only the name of the case: after a change of the card outside the fields the answers without rules go on counting, so `not guessed yet` is not told |

The stand-in `doubtsOf` of `state.help.mjs` gives `unguessed` too, and a case that nobody has read has the doubt `no-answer` there, as in `compareAll`. No expectation of a test changes through that.
