# Notes on the tests of `second-reader` 1.1

Card: Draft 9 (1.1). `reader.test.mjs` and `lists.test.mjs` come from 1.0; `counting.test.mjs` is new.

## Settled readings on 2026-12-27

| Point | Decision |
|---|---|
| Q1 | A file with the `frame` of today that names another model, effort or call is damaged, with its name (D1-8). A file of 1.0 that does so has no `frame` to prove it: it does not count (C1-13) |
| Q2 | The name of a new file is taken: `already there with other content: <file name>`, before the first call. The tests look at every call of the run, not only the first (N3-4) |
| Q3 | One of two answers is `null`: no line is handed on (K1-5) |
| Q4 | The calls without rules break off: no new file of doubts (N5-8) |
| Q5 | `countingOf` refuses a damaged file too, with `answer damaged: <file name>` (C1-13) |

## Old cases that change

Every other old case stands as it was.

| Cases | Line of the card that changes them |
|---|---|
| E1-1, N1-1, N1-2, M1-1, N1-4, M2-2, M2-3, M3-8, N5-3, M4-1, N4-7, N4-8, P3-1, L1-1, L1-2, L1-3, L2-1, L2-7, L3-3, S1-1, S1-5 | One run makes only the calls of one kind. The tests make both runs one after the other (`full`); what is expected stays the same. E1-1 also looks at `guessed` |
| D1-1, D1-3, N2-1, M5-2 | The same line: a run with rules makes two calls, not four. M5-2 stops after 0 or 1 answers |
| M5-3, M5-5 | The same line; and after a change of the card outside the fields only the calls with rules are due |
| M5-4 | A changed situation costs only its own reading: one call with it alone, for each kind |
| N4-1, N4-2, N4-3, N4-5, N4-6 | The same line; the limit counts over both runs. The numbers stay |
| N5-7, M5-7 | A missing answer without rules is no doubt. M5-7 stops at 40 tokens, so that a call with rules is left open |
| N2-2 | `guessed` stands in the file of the doubts, and a second file comes after the calls without rules |
| M4-2 | The field `frame`, and the name made of `ask` and `frame` |

## Free for the builder

- The words of the part for a list with fields, `detail` of a doubt with one answer, the name of a half file as long as it ends in `.tmp`, how the JSON of `like` is spaced.
- The order of two answers for one case in `rules` and `blind` of `countingOf`.
- `watch.help.mjs` stops the program at every write (N3-1). It sees the calls of `node:fs` that end in `Sync` and those of `fs.promises`.

## Good to know

- `words-v1.json` is that of 1.0 and does not change: the questions stay the same letter for letter. If they change, all saved answers stop counting.
- The files of 1.0 and 1.1 in `counting.help.mjs` are made from the card alone, not by a program.
- Not tested: two runs at the same moment; the real call of the model; where the `like` of a list stands if the list has fields of its own.
