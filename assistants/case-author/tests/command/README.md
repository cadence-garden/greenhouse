# Tests for the one command `author.mjs`, version 1.2, level 1

38 cases of normal work, from `card.md` (draft 7) and `interface.md` (draft 13). Run in this folder: `SUBJECT=<path of author.mjs> node --test`. The tests of `steps.test.mjs` hand in the units, `ask` and `now`, those of `example.test.mjs` only `ask`; no model is called.

| What | Cases |
|---|---|
| One normal order from the card to GREEN | M1-1, M8-1, M7-1, M1-3, M6-1, M1-5, M4-1, X1-5, E1-2 |
| An answer counts for its own case | M7-4, M1-17 |
| One thing is missing, and it is named | M4-2 |
| Always: nothing is overwritten, nothing is lost | M2-1, M2-3, M2-6, T1-2, M2-15 |
| Always: nothing is paid without the right to it | M1-4, M2-16, X1-2, M8-4 |
| Always: never GREEN when it is not, and nothing of the closed part goes to the line | X1-3, N2-1, N6-1, N6-2, N1-1, N1-2 |
| New in 1.2: the order does not ask whether the cases can be guessed | N7-1 (twice), N7-2, N7-3, N7-4, V1-3; in `example.test.mjs`, with the real units and the set of `example/`: N7-5, M8-5, N7-6 |

- `world.help.mjs` holds the small world: a real folder and simple units. Its order has `tryGuessing: true` unless a test says otherwise, so the 29 cases of 1.1 hold unchanged for the order that asks. One call of the reader holds one situation there. `ready` reads twice, first with the rules, then without.
- The other cases of 1.0 are not in this folder. Those that 1.1 does not change are still valid; they belong to 1.0 and are not part of this edition.
- `questions.md`: what the card leaves open, and what comes at a later level.

## Cases of 1.0 in this folder that 1.1 changes

| Cases | Line of the card |
|---|---|
| M1-3, M6-1, M1-5, M2-3 | One `read` makes only one kind of calls: first with the rules, the next one without them |
| M1-4 | The same line: the limit is 15 instead of 25, so that it ends among the calls with the rules |

## Cases of 1.0 outside this folder that 1.1 changes: do not run them in the old form

V1-1, V1-2 (`not in version 1.1`) · M1-9, M1-14, M1-23, M2-4, O1-3, D2-1 (one kind of calls in one `read`) · T1-4 (the calls without rules come before the copy) · M4-3 (`not guessed yet` stands in the way too). Every old case also needs the new `world.help.mjs`.

Please do not change a test to make it green; if one looks wrong, ask whoever looks after this program.
