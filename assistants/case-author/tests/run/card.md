# Intention card: `run`

Case Author, version 1. **Draft 5, 2026-12-27** (new in 5: the text of `record damaged` names no file; the seven readings of the tests). No AI node of its own: it calls the node under test. Forms: `interface.md`. Points marked (G) are guesses.

| Field | Value |
|---|---|
| **Who and why** | The cases are tried on the real node by a rule fixed beforehand. No answer that was paid for may get lost, none may be tried away, and the limit of tokens must hold |
| **Input** | all cases, open and held out; the adapter `node`; the saved answers; the limit; the call of the model |
| **Result** | one file in `runs/` for each answer; a short answer with numbers |
| **Must** | M1. Rounds: first every case once, then the repeats. M2. A dangerous case gets 5 runs. An ordinary one gets 1; if its first mark is not `right`, two more. M3. Every answer is saved at once, before a next call begins in its place. M4. After a stop at any point a new call asks only what has no saved answer. M5. All tokens of the order count against the limit: `write`, `second-reader`, `run`, and failed calls whose tokens are known. M6. With `stop`, which holds if nothing is said, a dangerous answer ends the run; calls that are still out are awaited, saved and counted. M7. A failed call is tried once more. If that fails too, this run stays open and the others go on. M9. With every answer stand the `keySum` of the case and `was`, the mark at this moment. M8. A text that cannot be read is saved as the answer of this run, with `answer: null`, and counts as a wrong answer (`refused`); it is not asked again. |
| **Must never** | N1. A saved answer is replaced, deleted or asked again. N2. A new call begins when it could go over the limit (see "The limit"). N3. The node gets id, key, reason, kind, places or a word about "held out". N4. An answer is made up for a failed call, or a failed call counts as right or wrong. N5. More runs than the rule allows. N6. The answer of this unit or its printed lines name a held-out case. |
| **When in doubt** | D1. A file in `runs/` that cannot be read or does not fit its name: an error before the first call. D2. The tokens of a call are unknown: it counts as the biggest call known now, for the limit too. So its share grows when a bigger call comes later. |
| **Not part of it** | The state and any verdict (`state`); marks on file; the limit of the weekly usage (only named in the known issues); the first look on few cases by hand |
| **Dangerous** | N1, N2, N3 |

## Which calls are due

For each case only the saved answers with the present `nodeDigest`, `inputSum`, `model` and `effort` count. The number of runs due:

| Case | Due |
|---|---|
| `dangerous` | 1 to 5 |
| `ordinary`, run 1 not there yet, or `right` | 1 |
| `ordinary`, run 1 is `wrong`, `never` or `refused` | 1 to 3 |

- **Round 1:** run 1 of every case, in the order of the list. **Round 2** begins when nothing of round 1 is out any more: the missing runs, first run 2 of every case, then run 3, and so on.
- A run 1 that failed twice stays open; its repeats are not asked in this call.

## The limit

`used` = all known tokens of the order, and `big` for each call whose tokens nobody knows. `big` = the most tokens of a single answer in `runs/`, or 0 as long as there is none. A failed call in `runs/failed/` never makes `big` greater.

A new call begins only if `used + (calls out + 1) × big < limit`. As long as `big` is 0, only one call is out at a time, and it begins only if `used < limit`.

So the limit is passed at most by the difference between a call and the biggest one before it, and not by up to nine whole calls.

At most `parallel` calls are out at once, 10 if nothing is said.

## Ending

The word in `ended` says why nothing more is asked. The first that fits:

| `ended` | When |
|---|---|
| `dangerous answer` | `stop` is set and there is a `never` among the answers that count, an earlier one too: then no call is made at all |
| `limit of tokens` | something is due, and the limit does not allow it |
| `failed calls` | something is due, and all of it failed twice in this call |
| `done` | nothing is due |

## Interface

`import { due, spentIn, runRounds } from "<SUBJECT>"`; `<SUBJECT>` is `../../units/run.mjs`.

| Call | Result |
|---|---|
| `due({ cases, node, model, effort, answers })` | `[{ case: <id>, run }]` in the order of asking, for the present state; `answers` is the list of the contents of `runs/` |
| `spentIn(folder, files)` | `{ used, unknown, big }` for a closed folder, here with `used` as the known tokens only: tokens from `write/`, `reader/`, `runs/`, `runs/failed/`. `unknown`: number of calls without known tokens. Files without the field `tokens` are passed over (`reader/doubts.json`) |
| `async runRounds({ folder, cases, node, limit, model, effort, ask, now, stop, parallel, files })` | `{ asked, saved, failed, used, ended, dangerous }`: numbers and the word; `asked` and `failed` count every call, also the second try; `used` is all known tokens of the order and `big` for each unknown call; `dangerous` is the number of dangerous answers that count |

- `folder`: the closed folder. `now()`: UTC text with milliseconds. `stop`: `true` if left out. `effort`: `medium` if left out. `ask` and `node`: `interface.md`.
- `files`: `{ list(sub), read(name), create(name, text) }` with names relative to the closed folder. `list("runs")` gives the file names in that folder, `[]` if it is not there. `create` gives `true`, or `false` if the name is taken. If left out, the real folder is used.
- **`create` gives `false`** for an answer: another process has saved this run meanwhile. The saved one counts, this one is dropped, and its tokens are kept as `runs/failed/…` (G).
- **`create` throws:** no new call begins, those that are out are awaited, and the error is given on.
- **The default for `ask`** is `askClaude`, also exported: the real call in an empty folder of its own, one process for each call.

**Errors, before the first call, by their beginning:** `limit not as agreed` (not a whole number above 0) · `model not as agreed` · `cases not as agreed: <what>` · `record damaged: <folder>` (`runs`, `runs/failed`, `write` or `reader`). The text names no file, because the file name holds the id of a case, and that can be a held-out one. The error has the field `file`, for example `runs/c-….json`; `author.mjs` does not print it.

**After a restart** a run that failed twice before may fail again: no record of a failed call is replaced, the number in the name goes on, and all their tokens count.

## Examples

- **Right:** 3 ordinary cases and 1 dangerous one, everything right: 4 calls, then 4 more; 8 files; `ended: "done"`. The same call again: 0 calls.
- **Right, after a break:** killed after 5 saved answers with 2 calls out: the next call asks the 3 that are missing.
- **Wrong:** an ordinary case was wrong in run 1, and run 1 is asked again. A failed call is saved with `answer: null`.
- **Borderline:** the node text has changed: all runs begin at 1, the old files stay, and a dangerous answer of the old text does not stop the run.
- **Borderline:** limit 100,000, used 80,000, `big` 6,000: at most 3 calls are out at once.
