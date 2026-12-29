# The full way, one order step by step

For an order with `reader` in `order.json`. The usual way is the short one, [short-way.md](short-way.md). Nobody reads the programs here either.


Three sessions, because nobody may check their own answer. The texts in `nodes/` say what each step is about. They end with a JSON form for the answer: **leave it out and write the files directly.**

| Step | Who | Gets | Writes |
|---|---|---|---|
| 1. `start` | whoever leads the order | the folder | - |
| 2. Questions to the card, `nodes/questions.md` | A, the writer | `card.md`, and `gaps` and `vague` from `card.json` | `questions` in `describe.mjs` |
| 3. Reference, `nodes/reference.md` | B, another session | **only** the text of the card and `interface` from `card.json` | `reference.mjs`, and its choices for the lead, see below |
| 4. Example and cases, `nodes/example.md`, `nodes/fill.md` | A | `card.md`, `gaps` from `card.json`, `places.json`, `kit.mjs`, `watch.help.mjs`; **never `reference.mjs`** | `describe.mjs`, own `*.test.mjs` and `*.help.mjs` |
| 5. `make` | the lead | all files together | - |
| 6. Near misses, `nodes/near-miss.md` | B | the card, `list.md` (its filled places stand for `unproven`), `reference.mjs` | `faults.mjs`; for a fault nobody notices only the input, the line and the place, for A |
| 7. `prove`; faults that nobody noticed, `nodes/survivor.md` | the lead, B | the output of the proof | reasons under `same`, questions, or inputs for A |
| 8. New cases for these inputs, `nodes/fill.md` | A | input, line and place, never the answer of the reference | cases |
| 9. `prove --all`, then the second look, `nodes/reader.md` | the lead, C, the `reader` of the order | card, `list.md`, the own test files and helpers, `cannot`, `asked`, `gaps`, and the sha256 of `sums.json`; when that is answered, `same` | its answer, see below |
| 10. `hand-out` | the lead | - | - |

- **Keep A apart from the reference.** Give A a folder of its own and copy its files over. Otherwise the expected values can come from the program instead of the card.
- **If whoever ordered also builds,** the lead keeps `report.json` and the output of `state`, and passes on only the numbers and the questions to the card, without `proposal` for the choices of B.
- **The choices of B** go to the lead, and from there to whoever ordered the tests. If A enters them as questions, then without `proposal`: it says what the reference does.
- **What C gets of the own files:** every `*.test.mjs` and `*.help.mjs` except `block.test.mjs` and `watch.help.mjs`, which the program makes. **Never `reference.mjs` or `faults.mjs`.** Only the entries of `same` are copied out of `faults.mjs`, and C gets them after everything else is answered, because their names quote the reference.
- **Two more things go to C,** because `list.md` does not hold them: `questions.md`, and from `describe.mjs` the function `accepted` of each situation, which works out the right answer of the good example. No program does it.
- **If C signed a gap,** run `prove` once more. Until then it says `NOT PROVED` because of the gap alone. The answer of C stays valid.
- **`elsewhere`:** the gap `line M7 named but not read` means that the card names a line it does not contain. In `lines` give its text, or `M7: { elsewhere: "card of the store" }` if it belongs to another card.
- **All exports may stand in `describe.mjs` itself** (`own`, `places`, `cannot`, `asked`, `harmless`); `filled.help.mjs` from the texts is not needed. The form of `own` and of `faults.mjs` is the one in `short-way.md`.
- **A reason or a question counts only as a text with a visible sign.** That holds for `open`, `leave`, `nobody`, `caseAuthor`, `elsewhere`, `cannot`, `asked`, `same` and `harmless`. A blank one is as if it were not there, or it is refused.
- **`places`** says which case fills which place: `{ "N1-1": ["cell/door/closed/open"] }`. **`proves`** in `faults.mjs` says which fault proves the place: `{ "cell/door/closed/open": ["the door is not compared"] }`, one fault for at most three places.
- **Each own test file whose cases fill places** needs a normal run: `test("M1-4 normal run: …")`. It stays green under the faults.
- **A fresh start of the program** inside a test: load it again with an addition, `await import(address + "?start=2")`, where `address` is the file URL of `SUBJECT`. The proof plants its fault there too. The kit has no helper for it.
- **The answer of the reader** is saved as `answers/001-reader.json`, a second one as `002-reader.json`:
  `{ "number": 1, "node": "reader", "by": "<the reader of the order, word for word>", "answer": { "sum": "<sha256 of sums.json>", "findings": [], "duties": { "fromProgram": "none found", "idle": "none found", "weak": "none found", "cannot": "none found", "same": "no entry" }, "signed": {} } }`
- **After any change** run `prove` again, and the reader looks again: `state` notices both, with one exception: a new or changed reason under `same` does not call the reader back. The lead sends it to C.

"Proved" means that the tests notice the planted faults. In a slow test any error counts as noticed; the second reader looks whether each slow test has a check of its own. "Proved" does not mean that the card was read rightly; that is what the second reader is for.

## What it costs

Compared on 2026-12-27 with version 1.0, one run, one card, no saved states, no stops: 28 of 28 hidden faults noticed, 14 of 17 harder ones, no wrong right answer in 82; 345,537 tokens and 30 minutes, against about 94,000 tokens and 5 minutes for one helper alone, which noticed 28 of 28 and 13 of 17.

**No program checks the reasons under `same`,** which say why a fault that no test noticed does no harm. A wrong reason hides a gap. The lead does not hand out before the reader has written a word on them (step 9).
