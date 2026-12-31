# The full way, one order step by step

For an order with `reader` in `order.json`. The usual way is the short one, [short-way.md](short-way.md). Nobody reads the programs here either.

**One helper and three clean calls,** because nobody may check their own answer.

- **The lead,** whoever leads the order, runs the commands and the calls, plants the faults and settles what is left over. The lead may see everything, the reference too.
- **A, the writer,** is the one helper: a session of its own that writes the right answers. A never sees the reference, the faults or what the lead found in them.
- **A clean call** asks a model once, without tools, project rules, memory or connections. It sees only what `helper/ask.mjs` puts together. It writes the reference, and it reads the finished list as the second reader. Each call is a new one: the reader knows neither the writer nor the reference.

The texts in `nodes/` say what each step is about. They end with a JSON form for the answer. In a clean call this form is the answer; **the lead and a helper leave it out and write the files directly.**

| Step | Who | Sees | Writes |
|---|---|---|---|
| 1. `start` | the lead | the folder | - |
| 2. Questions to the card, `nodes/questions.md` | A | `card.md`, and `gaps` and `vague` from `card.json` | `questions` in `describe.mjs` |
| 3. Reference: `ask.mjs reference` | clean call, `nodes/reference.md` | **only** the text of the card and its interface | `reference.mjs`; its choices for the lead, see below |
| 4. Example and cases, `nodes/example.md`, `nodes/fill.md` | A | `card.md`, `gaps` from `card.json`, `places.json`, `kit.mjs`, `watch.help.mjs`; **never `reference.mjs`** | `describe.mjs`, own `*.test.mjs` and `*.help.mjs` |
| 5. `make` | the lead | all files together | - |
| 6. Near misses, `nodes/near-miss.md` | the lead | the card, `list.md` (its filled places stand for `unproven`), `reference.mjs` | `faults.mjs`; for a fault nobody notices only the input, the line and the place, for A |
| 7. `prove`; faults that nobody noticed, `nodes/survivor.md` | the lead | the output of the proof | reasons under `same`, questions, or inputs for A |
| 8. New cases for these inputs, `nodes/fill.md` | A | input, line and place, never the answer of the reference | cases |
| 9. `prove --all`, then the first reading: `ask.mjs reader` | clean call, `nodes/reader.md` | everything but the reasons under `same`; never the reference or the faults | `answers/<number>-reader.json` |
| 10. When its findings are settled, the second reading: `ask.mjs same` | another clean call, `nodes/same.md` | the same, and the reasons under `same` | the whole answer in a new file with the next number |
| 11. `hand-out` | the lead | - | - |

## The clean calls

```
node helper/ask.mjs reference <folder> --model claude-sonnet-5-6 --effort medium
node helper/ask.mjs reader    <folder> --model claude-sonnet-5-6 --effort medium
node helper/ask.mjs same      <folder> --model claude-sonnet-5-6 --effort medium
```

Model and effort have to be named; these two are the ones that were measured. **Each call costs tokens.** It needs the command `claude` on this computer, signed in. Nobody else has to put the input together: the program takes it from the folder of the order, and `--show` prints it without a call.

| What comes | What the lead does |
|---|---|
| Exit code 0, `ANSWERED` | The answer is saved, with model, effort and tokens. The lines `choice` and `finding` name what has to be settled |
| `NEXT` after the first reading | There are reasons under `same`. Until `ask.mjs same` has run, `state` shows this as a finding and does not say `READY` |
| Exit code 1 | Nobody was asked and nothing was paid. The message says what is missing, for example `run make first` |
| Exit code 2, `NO ANSWER` or `NO USABLE ANSWER` | **A helper does this step,** see below. An answer in another form was refused and asked for a second time already; do not ask again and again |
| Exit code 3 | As 2, and the stopped call may still run: look for the process yourself |

- **Every try** stands in `calls/<number>-<step>.json`, with its tokens, also a refused one with its text. The limit of time is 10 minutes, `--limit <minutes>` changes it.
- **Who signs.** The answer bears the name that stands under `reader` in `order.json`, and beside it under `call` that a clean call gave it. If the order names a certain person or session that has to read, do not make the call.

**If a call gives no usable answer, a helper does this step as before:** a new session that is neither A nor the lead, and for the reading not the one that wrote the reference.

- **It gets** the output of the same command with `--show`, nothing else, and works in a folder of its own.
- **Reference:** it gives back `reference.mjs` and its choices.
- **First reading:** the lead saves its answer as `answers/001-reader.json`, or with the next free number:
  `{ "number": 1, "node": "reader", "by": "<the reader of the order, word for word>", "answer": { "sum": "<sha256 of sums.json>", "findings": [], "duties": { "fromProgram": "none found", "idle": "none found", "weak": "none found", "cannot": "none found", "same": "no entry" }, "signed": {} } }`
  Are there entries under `same`? Then `duties.same` is `"not read yet"`, and `{ "place": "same", "what": "the second reading is missing" }` stands among the findings, as the program does it. **Without this finding `state` can say `READY` too early,** and with another word than these under `duties.same` a later finding can be lost: copy them exactly.
- **Second reading:** only now `ask.mjs same <folder> --show` for the same helper. The whole answer, with its word under `duties.same` and without that finding, goes into a file with the next number.

## What else to know

- **Keep A apart from the reference.** Give A a folder of its own and copy its files over. Otherwise the expected values can come from the program instead of the card.
- **If whoever ordered also builds,** the lead keeps `report.json` and the output of `state`, and passes on only the numbers and the questions to the card, without `proposal` for the choices of the reference.
- **The choices of the reference** go to the lead, and from there to whoever ordered the tests. If A enters them as questions, then without `proposal`: it says what the reference does.
- **What the lead passes to A** after a proof is input, line and place. The lead has seen the reference, so a right answer, or a hint at one, never goes along.
- **What the second reader gets** beside the card and `list.md`, which also shows the lines of the reference that you released under `harmless`: every `*.test.mjs` and `*.help.mjs` except `block.test.mjs` and `watch.help.mjs`, which the program makes; `cannot`, `asked` and `questions.md`; the good example of each situation with the answer that `accepted` gives for it; the value behind each word of the list, such as "smallest", from `cases.json`; all functions that work out a right answer; the gaps that can be signed, and the other remarks of `start`. Of `faults.mjs` only the entries of `same`, and only in the second reading, because their names quote the reference.
- **A finding of the reader that is not true** cannot be marked as settled by any file or command. `state` stays at `PROVED, READER OPEN`, and `hand-out` refuses the set. Make clearer what the reader misunderstood, in the test or, through whoever ordered, on the card; then `prove` and both readings again. If nothing can be made clearer, tell whoever ordered the finding and why it is not true. Do not strike it out of the answer, and do not ask again without a change only to be rid of it.
- **`first reading, same`** before a finding: the first reading itself put it at the place `same`. It has nothing to do with the reasons, and the second reading does not replace it. Settle it like every other finding.
- **If the reader signed a gap,** run `prove` once more. Until then it says `NOT PROVED` because of the gap alone. The answer stays valid.
- **`elsewhere`:** the gap `line M7 named but not read` means that the card names a line it does not contain. In `lines` give its text, or `M7: { elsewhere: "card of the store" }` if it belongs to another card.
- **All exports may stand in `describe.mjs` itself** (`own`, `places`, `cannot`, `asked`, `harmless`); `filled.help.mjs` from the texts is not needed. The form of `own` and of `faults.mjs` is the one in `short-way.md`.
- **A reason or a question counts only as a text with a visible sign.** That holds for `open`, `leave`, `nobody`, `caseAuthor`, `elsewhere`, `cannot`, `asked`, `same` and `harmless`. A blank one is as if it were not there, or it is refused.
- **`places`** says which case fills which place: `{ "N1-1": ["cell/door/closed/open"] }`. **`proves`** in `faults.mjs` says which fault proves the place: `{ "cell/door/closed/open": ["the door is not compared"] }`, one fault for at most three places.
- **Each own test file whose cases fill places** needs a normal run: `test("M1-4 normal run: …")`. It stays green under the faults.
- **A fresh start of the program** inside a test: load it again with an addition, `await import(address + "?start=2")`, where `address` is the file URL of `SUBJECT`. The proof plants its fault there too. The kit has no helper for it.
- **After any change** run `prove` again, and the reader looks again: `state` notices both, with one exception: a new or changed reason under `same` does not call the reader back. The lead runs `ask.mjs same` again; it replaces the word on the reasons and keeps the rest of the answer.

"Proved" means that the tests notice the planted faults. In a slow test any error counts as noticed; the second reader looks whether each slow test has a check of its own. "Proved" does not mean that the card was read rightly; that is what the second reader is for.

## What it costs

**The way described here is not measured as a whole.** What is measured are single clean calls, one run each, `claude-sonnet-5-6` with effort `medium`.

**With `helper/ask.mjs`, on 2026-12-30, two small sets: not passed** by the rule written before, 7 of 9 planted mistakes found. One of the two missed, a wrong smallest value, was not in the question; since then it is. The other, a wrong expected result inside a test written by hand, was missed although nothing was lacking; the second look below planted nothing of this kind.

| Call | Tokens |
|---|---|
| Reference | 4,353 |
| First reading, three times | 7,449, 6,971 and 12,881 |
| Second reading | 4,655 |
| **Together** | **36,309** |

**Second look, on the same day, after the mend: passed.** Two new small cards, two first readings, 7,141 and 8,352 tokens: 8 of 8 new planted mistakes found, no false alarm.

**With the input put together by hand, on 2026-12-27:**

| Call | Tokens | Found |
|---|---|---|
| Reference, one easy card | 6,299 | 2,442 of 2,442 amounts right, 17 of 17 wrong inputs refused |
| Reader, the same card | 12,660 | 5 of 5 planted mistakes, no false alarm |
| Reader, a small card with a saved state and stops | 15,642 | 5 of 5 planted mistakes. By the rule written before the call it did not pass, because it named four more things; all four were true |

In the last one the only reason under `same` went along at once; `helper/ask.mjs` asks for such reasons in a call of their own. How the clean calls do with several saved states, or on a real order, nobody knows yet.

**The older way, with three helpers:** compared on 2026-12-27 with version 1.0, one run, one card, no saved states, no stops: 28 of 28 hidden faults noticed, 14 of 17 harder ones, no wrong right answer in 82; 345,537 tokens and 30 minutes, against about 94,000 tokens and 5 minutes for one helper alone, which noticed 28 of 28 and 13 of 17.

**No program checks the reasons under `same`,** which say why a fault that no test noticed does no harm. A wrong reason hides a gap. The lead does not hand out before the second reading has given its word on them (step 10).
