# The tests of the Botanist

**Edition 1.3.0:** no program and no older test was changed. `acts-parts/` and `view/` are new here: older sets for two programs that had none of their own. They came in with their cases as they were.

**Edition 1.2.0:** the order of the calls to the model changed, and `call-words/` holds down the new one. The first 15 sets of the table are those that proved version 1.1.0; they still demand the same words, put back into the order of 1.1.3. No test calls a model: a stand-in plays it.

The npm package leaves this folder out. How it is packed, installed and started is tested by `scripts/pack-test.mjs` of the repository.

## The sets

| Folder | `SUBJECT`, seen from this assistant | Tests | What it proves |
|---|---|---|---|
| `chain/` | `program/chain/index.mjs` | 181 | One card in, one answer out: the states, the questions, the notes, the cost, `status`, a second order, records that do not fit. Stopped after every change on the disk, it goes on and pays for nothing twice |
| `not-ordered/` | `program/chain/index.mjs` | 40 | Never `ready` without a duty; a demand of somebody who may not order, and a sentence taken for context, are named in a note |
| `not-ordered-signs/` | `program/chain/index.mjs` | 12 | The same, whatever signs of more than one byte stand in front of the demand |
| `forecast/` | `program/chain/index.mjs` | 100 | The expected pairs and tokens, the signal line, limits that stand in one another |
| `near/` | `program/chain/near.mjs` | 62 | Which passages of the sources stand under a question, in the answer and in the output of the command |
| `run/` | `program/run/index.mjs` | 232 | `evidence` and `conflict` step by step: files, rows, reader, record, wrong sources, a stop after every change |
| `per-call/` | `program/run/index.mjs` | 92 | Up to six pairs in one call: the joined question, a list that is not the one asked for, one answer refused, requests begun with version 1.0 |
| `small-way/` | `program` | 118 | The small way for short briefs: the look, the lists, `looked-through`, never `ready` |
| `answer/` | `program/answer/index.mjs` | 316 | The next order made from the answers; the command `answer` as a process |
| `command/` | `program/botanist.mjs` | 182 | `start`, `continue`, `read`, `status`: output, exit codes, errors, and the lock between calls and between processes |
| `review-command/` | `program/botanist.mjs` | 32 | `review` runs only when it is asked for, always with the notice that it is not accepted |
| `review-show/` | `program/review/index.mjs` | 44 | How the reports of `review` are grouped and shown |
| `readme/` | `README.md` | 10 | The examples, the lists of fields and the commands of the README work as written |
| `intent-execute/` | `program/intent/index.mjs` | 313 | From the brief to the record: calls, second attempts, bases, withdrawals, leaks, links, a stop after every change |
| `intent-state/` | `program/intent/state.mjs` | 22 | A value is saved once and read back whole; damage and links are refused |
| `intent-parts/` | `program/intent/index.mjs` | 740 | The single functions `split`, `ask` and `check` of `intent`; very large briefs in time |
| `evidence-parts/` | `program/evidence/index.mjs` | 509 | `ask`, `check` and `row` of `evidence`: the question about one act, what an answer has to be, the row and its rights |
| `evidence-rows/` | `program/evidence/index.mjs` | 113 | `points` of `evidence`: which points are asked about one act |
| `acts-parts/` | `program/acts/index.mjs` | 449 | `ask` and `check` of `acts`: the question about one duty, what an answer has to be, every fault with its place |
| `view/` | `program/chain/view.mjs` | 74 | Where every duty and limit stands, and whether one was lost, invented or not compared; records that do not fit each other |
| `conflict-parts/` | `program/conflict/index.mjs` | 454 | `pairs`, `ask`, `check` and `join` of `conflict` |
| `call-words/` | `program` | 131 | Which words the model gets in every call of a whole request, as system text and as user message; the system text is the same byte for byte in all calls of a step; no word is lost or new against 1.1.3; a request begun with 1.1.3 goes on, and no answer is paid for twice |

4,226 tests in all.

## How to run them

At the top of the repository, one set or all of this assistant's sets one after the other:

```
node scripts/run-tests.mjs botanist/near
```

It sets `SUBJECT` to the program in the table. By hand, inside the folder of a set, here in sh: `SUBJECT=../../program/chain/near.mjs node --test --test-concurrency=1`. The tests write only into the folder for temporary files. Longest are `chain/` and `run/`, some minutes each, because of the runs that are stopped after every change. `SWEEP=all` makes `per-call/` and `small-way/` try each stop instead of a part of them; this is not part of the usual run.

## What differs from the sets that proved 1.1.0

What a test demands was not changed. Changed is only where the values and programs come from:

- **`first-order.help.mjs`** puts a call back into the order of 1.1.3 before a stand-in reads it. So these sets compare the words of every call letter for letter, as before. It was entered in `world.help.mjs` of ten sets, in `per-call/per.help.mjs`, `small-way/small.help.mjs` and `readme/user.help.mjs`. The order of 1.2 itself is tested in `call-words/` only.
- **Version 1.0 is not here, so what it did stands here as a record.** `per-call/version-1.json` and `small-way/version-1.json` hold, for each call of 1.0 that these tests make, its questions, the files it wrote and its answer, recorded from the released 1.0. `version-1.help.mjs` gives them back. A record fits only the same files, the same input and the same answers of the stand-in; otherwise the test is red. **If a later version makes another record of `intent`, or the stand-in changes, these cases need a new record from 1.0.**
- **`per-call/`:** the finished record of `evidence` that a case starts from is made by the program under test. Only the cases that compare with 1.0 start from the one that 1.0 made. Before, all of them did.
- **`per-call/real-hold-1.json`,** a real request of 1.0 with 13 real answers of the model: three inner names in it were replaced. **The texts of its two sources are invented, but for one sentence that the answers quote.** One saved answer, `evidence-D4.A1-1`, was shortened: in both of its proofs the beginning of the quoted line was taken out, so that they still quote the source word for word. The brief and the 13 answers of `conflict` are unchanged. 1.0 then ran once more over these saved answers and made every check, record, question and sum anew.
- **`answer/`:** the answered requests in `real.json` are those that 1.0 wrote. The brief is cut with `split` of this edition, which differs from that of 1.0 by a comment only.
- **`readme/`:** the block `request`, which writes the packet, is not in this repository. `ticketOf` in `user.help.mjs` writes the same ticket. It was compared with the block's own for `create` and `update`; only the sum of the order in it is a fixed value.
- **The message for the state `fault`** has the words of this edition.
- **`links.slow.test.mjs`** in `intent-execute/` and `intent-state/` takes a symbolic link away as a file, because elsewhere than on Windows it is no folder.
- **`intent-parts/`, `evidence-parts/`, `evidence-rows/` and `conflict-parts/`** came later than the others. They are the older sets for these programs; only comments, the lists of open questions and the cases named below were taken out.
- **`acts-parts/` and `view/`** came with 1.3.0. In both the first comment was made general. `view/units.help.mjs` now takes the programs beside the tested one from this folder; what the tests demand is unchanged.
- **`call-words/begun-with-1-1.json`** holds two whole requests as the released 1.1.3 wrote them, with the answers of the stand-in. It is never made anew with another version.
- Comments were cleaned. They still call the descriptions from which the tests were written "the card" or `card.md`.

## What was left out

| What | Why |
|---|---|
| Any test that compares with version 1.0 | none was left out |
| Twelve cases of the older set for `conflict`: T1-1 to T1-4, T1-8 to T1-10, J1-32 and the good examples of `pairs`, `many`, `manyLater` and `carriedBy` | They demand the field `tooMany`: more than 60 pairs stop the work. Since 1.1 no number of pairs stops it; `forecast/` (N1-2) and `small-way/` (W2-5) demand that |
| The cards, the lists of open questions and the lists of changes beside the sets | working papers with inner names; no test reads them |
| A check of the shared blocks inside a finished release | no test but a program that looks at a folder and its older list of sums; `scripts/verify.mjs` does this here |

## Who wrote them

- **`call-words/`** was written by the same session as the program it tests. For 1.3.0 a fresh reader looked at it once and said which wrong program would still pass. Two gaps were found: a pair with ten or more facts of its own, and the refusal of questions that do not share their sources, as the program itself has it. `many-sources.test.mjs`, T15 to T17, closes both; the two faults, planted again, are noticed.
- **The others** were written before 1.2.0. For most of them it is not recorded who wrote them, somebody else than the programs' author or not. For `chain/`, `run/` and `evidence-rows/` it was somebody else.

## What is not proved

- **That the AI answers rightly.** The stand-in gives prepared answers.
- **That the cache of the model holds the common beginning, and that the model answers as well in the new order.** The tests compare bytes.
- The real call of the model and its time limit, `program/intent/call.mjs`.
- That a changed text of the step `intent` is refused before it is asked.
- Planted faults were not tried again with this edition.
- The lock after a crash, when two calls start at the same moment elsewhere than on Windows; see `known-issues.md`.
