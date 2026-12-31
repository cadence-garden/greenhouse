# Test Author, version 1.4, edition 1.4.0

**What changed in this edition:** it stands on Assistant Base, see [On Assistant Base](#on-assistant-base). No program, no text for a clean call and no command has changed, and an order begun with 1.3.1 goes on. `short-way.md` and `known-issues.md` say more about what the first real orders have shown. **In edition 1.3.1:** on the full way, a finding that the first reading puts at the place `same` stays after the second reading; up to 1.3.0 it was lost, and `state` could say `READY` without it. Nothing else changed in the programs. `short-way.md` said two things more, both from the first real order of 1.3: what `look` counts for, and that a set for a block that exists already is run against the old block first. **In edition 1.3.0:** the full way needs one helper instead of three; the reference and the second reader are clean calls of the model, see [Clean calls](#clean-calls-on-the-full-way). `list.md` shows an endless number as itself. The short way stays as it is. **In edition 1.2.4:** the clean helper is really stopped on Linux and macOS too, not only on Windows, and its record says so when it could not be stopped, see [A clean helper](#a-clean-helper). **In edition 1.2.3:** it can be installed from npm. **In edition 1.2.2:** one test takes the full name of the folder for temporary files, so that it also runs where Windows gives a short one, see [tests/README.md](https://github.com/cadence-garden/greenhouse/blob/main/assistants/test-author/tests/README.md). **In edition 1.2.1:** only texts, comments and example data, made fit for readers outside of the project it comes from. The programs are byte for byte those of 1.2.

**For normal work, level 1; four real orders done.** The first one: a block that forecasts, 70 tests, reference green, 25 of 25 planted dangerous faults noticed, on the short way (2026-12-27). So nobody has read its right answers a second time, and the usual faults were not tried. The commands `start`, `make`, `prove`, `state` and `hand-out` are those that a second session accepted, but for one change of 1.3.0 in `make`: how `list.md` shows an endless number. A second session has also read the stop of the clean helper of 1.2.4 and found nothing against it. A second session has read what is new in 1.3.0. **No second session has read the change of the program in 1.3.1,** and the clean calls passed only the second of two small looks with the real model, see [Clean calls](#clean-calls-on-the-full-way). The three others, with 1.3.0 and 1.3.1, were all on the short way: 90, 109 and 121 tests. Run against the older block first, one set showed a mistake on its own card; another found four gaps in the first version of the new block. Harder levels are not tried on a real order.

## Install

```
npm install --save-dev @cadence-garden/test-author
```

Node.js 22.15 or newer, and Assistant Base 0.6, which npm brings along. Install it first, then run the command: `npx --package @cadence-garden/test-author cadence-test-author <command> <folder>`. It is the same as `node author.mjs` on these pages; the file itself is `node_modules/@cadence-garden/test-author/author.mjs`.

**Always name the package, as here.** The short command names do not belong to this project on npm: without the installation, `npx` with the short name alone would load whatever somebody else publishes under it.

## On Assistant Base

**It stands on [Assistant Base](https://www.npmjs.com/package/@cadence-garden/assistant-base) 0.6.** npm brings it along, about 1.6 MB, and a project holds one copy of it for all assistants. If the project has an Assistant Base older than 0.6, or 0.7 and later, npm refuses the installation and names the two versions; bring the base to 0.6 first.

- **What it is for:** whoever works as the Test Author in a project of Cadence gets the rules of the base together with the role `test-author`. `package-manifest.json` names the role, and `payload/agents/test-author/` holds it: its core, one text for the short way and one for leading an order.
- **The commands load nothing of it.** They do the same as before, also in a folder where only this package lies.
- **No model gets these rules through the programs.** Their calls start without rules of a project, as before.
- **On the short way a helper still reads only `short-way.md` and the card** of this package. The text of the role says so and sends the helper there.

## What it does

It turns an intention card into exact tests for one program block. Whoever builds the block gets the tests and never sees the simple program they were checked with.

**New in 1.3**
- **The full way with one helper.** Only the writer of the right answers is still a helper. The reference and both readings of the second reader are clean calls, made by `helper/ask.mjs`. The faults and what is left over are the work of whoever leads the order.
- **The second reader gets what it missed before:** the value behind every word of the list, such as "smallest"; the questions to the card, the good example with its value, the function behind `accepted`, endless numbers as themselves, and only those gaps for signing that `state` accepts.

**New in 1.2,** two things only
- **A real answer of the neighbour.** If the block gets an answer of another block, the order names that block, and one case takes a real answer of it. Seen once: 89 tests were green, and the first real answer had another form.
- **The start of a clean helper,** `helper/`. Tokens never stop it: at twice the estimate, and at each doubling, it writes one line into a file named in the order and works on.

**New in 1.1**
- **A normal order goes through without a halt.** Without `reader` in `order.json` it is the short way, the usual one: one helper, one text to read, `prove --short`, `hand-out`.
- **Level 1 first:** the good example, one thing missing for each required part, each "must never" line, the four lines that always hold. Stops, races and damaged records only when the card asks for them.
- **Line numbers such as `HN1.`, `PRN2.` and `C2.1` are read.** At `M123.` or `C2.1.3.` `start` and `make` stop and name it. 1.0 passed over both without a word. **Still passed over:** a number in bold or in a heading, see the known issues.
- **The proof of a large set counts every call.** In 1.0 a fault could look "not noticed", and an own case that proves nothing could stay hidden.
- **Nobody has to read the programs.** On the short way that was about 50,000 tokens.

## Which way

| | Short way, the usual one | Full way |
|---|---|---|
| **For** | normal work, level 1 | states with stops, money, private data, or when the card asks for a later level |
| **Order** | `order.json` without `reader` | `order.json` with `reader` |
| **Who** | one helper with [short-way.md](short-way.md) | whoever leads the order, one helper and three clean calls, [full-way.md](full-way.md) |
| **Done when `state` says** | `READY, SHORT WAY` | `READY` or `READY WITH EXCUSES <n>` |
| **Not done** | **nobody has read the right answers a second time;** only the dangerous faults are tried; stops in the middle of writing are not tested. `state` and `report.json` say so | see [known-issues.md](known-issues.md) |

## How to order

1. A new folder with `card.md` and `order.json`: `{ "sha256": "<of card.md>", "orderedBy": "the planner", "answerTo": "the planner" }`. For the full way also `"reader": "<who reads the list as second>"`, usually `"a clean call"`: the answer is signed with this name.
   **Does the block get an answer of another block?** Name it in the order: `"neighbours": { "effect": { "answer": "effect.real.json" } }`, and put one real answer into that file, copied from a run of that block, not written by hand. If there is none yet: `{ "none": "not built yet" }`; `state` and `report.json` say so then. No program notices a neighbour that the order leaves out.
2. Give the helper the folder, `short-way.md` and the path of `author.mjs`. **Nothing else of this version.**
3. You get back `handed-out/` for the builder, and `report.json` for yourself: it can quote the reference.

**The card** needs numbered lines (`M1. …`, `N1. …`, `HN1. …`, `C2.1 …`) and a section "Interface". Number and text stand in the same line. **For whoever writes a card:** [card-writing.md](card-writing.md), one page with a check; for a new card copy [card-empty.md](card-empty.md). States and errors become places to fill only with its fixed form.

## The commands

`node author.mjs <command> <folder>`, or `npx --package @cadence-garden/test-author cadence-test-author <command> <folder>` when it is installed from npm. Node 22.15 or newer; the commands need no other package. None of them calls a model or costs tokens. Only the two programs in `helper/` do: [clean calls](#clean-calls-on-the-full-way) and [a clean helper](#a-clean-helper).

| Command | What it does |
|---|---|
| `start` | checks the order and the card, writes one empty place for each thing that needs a case |
| `make` | the common cases, `list.md`, `questions.md`, and what is still missing |
| `prove --short` | only the dangerous faults; its good end is `GREEN`. On the short way this is enough |
| `prove` | all planted faults; its last line begins with `PROVED` or `NOT PROVED` |
| `prove --all` | as `prove`, and in a large set also the faults that have a reason or a question |
| `prove --program <file>` | the usual faults in the real program of the builder; `--blind` hides its code |
| `state` | where the work stands and what comes next; changes nothing |
| `hand-out` | `handed-out/` and `report.json`, only when `state` begins with `READY` |
| `check` | are the tests still those of the last `make`? |

**Do not read the programs.** `author.mjs` and `program/` are run, not read: together they are longer than everything else here, and what has been read is carried along at every later step. If a message does not say what to do, tell whoever leads the order, and write it into the field notes.

**Which text belongs to which step**

| Step | Text |
|---|---|
| Short way, all steps | [short-way.md](short-way.md), nothing else |
| Leading an order | this README; for the full way also [full-way.md](full-way.md) |
| Full way, one step | the text in `nodes/` that `full-way.md` names for it |
| Own tests that stop a write in the middle | also `watch.help.mjs` in the folder of the order |

**Exit codes**

| Command | 0 | 1 | 2 |
|---|---|---|---|
| `make`, `prove` | good | something was found, see `PROBLEMS` | no verdict: a file of the set has a mistake, which the message names, or the run broke; then run it again |
| `check` | unchanged | changed | no verdict |
| `start` | started, **also with gaps** | - | refused: the message says what is wrong with the order or the card. Running it again does not help |
| `state` | **always, whatever it says:** its first line counts | - | the folder could not be looked at |
| `hand-out` | handed out | every refusal and every error | - |

## Known issues, with the level at which they matter

| Level | Issue | What to do |
|---|---|---|
| 1 | **Dangerous: a list that is empty in the good example.** The wrong entries that the program makes stand after nothing instead of after a good one, so a program that looks only at the first entry stays green, and nothing says so | Put one good entry into the good example, or write an own case with a good entry first and a wrong one second |
| 1 | `.txt` and other files are not handed out; the tests are then red at the builder or `hand-out` refuses | Put long texts into a `*.help.mjs` as an `export` |
| 1 | A block that flushes (`fsync`) is red on the reference in the proof, and `red on reference` gives no reason | The lines for `fsync` at the end of [known-issues.md](known-issues.md), imported first. Give them to the helper: `short-way.md` does not say it |
| 1 | `hand-out` refuses with `would show the reference: <file>` also for a fixed text of the card, and does not name the line | Look for a line of more than 40 signs that stands in `reference.mjs` too; release it under `harmless` in `describe.mjs`, best before the proof, because it costs a new one |
| 1 | A full computer looks like an endless test: `never ends in one of the tests` after 10 s without a sign of life | Make the slowest test lighter, or `TEST_AUTHOR_LONGEST=20000` for this run |
| 1 | `prove --short` breaks off inside the limits of the clean helper when the set is large (over 1.5 s): `ERR_ACCESS_DENIED`, `Inspector` | Whoever leads the order runs the proof outside of the helper. Change no permission |
| 1 | On the short way the same helper writes the reference and the right answers | The card decides. Whoever ordered looks through `list.md`, "must never" first |
| 1 | `report.json` and the output of `state` can quote the reference | Never pass them to the builder |
| 1 | A point of the card without a number is only reported: `points without a number: <n>` | Give it a number on the card, or see that it demands nothing |
| 2 | `HN1 text`, without the full stop, is no line; only `C2.1 text` may stand without it. At most a gap tells it | End the number with a full stop |
| 2 | **Dangerous:** a rule written as `**HN1.** Text` or `### HN1. Text` is no line. If `describe.mjs` has no entry for it, the order goes through to `READY, SHORT WAY` without a case. In bold, `state` only counts it under `points without a number`; as a heading nothing says it | Write `HN1. Text`, no bold sign behind the number and no heading. After `start` compare the `lines` in `card.json` with the card |
| 2 | After a change of the card an old case can stay green and no longer show its rule | Look at the cases beside the new rule; `prove` finds such a case, `prove --short` does not |
| 4 | Slow tests: any error counts as "noticed" | The second reader looks for a check of its own |

All others, each with its level: [known-issues.md](known-issues.md).

## Clean calls, on the full way

`node helper/ask.mjs <reference | reader | same> <folder> --model <name> --effort <word>` asks a model once, in an empty folder, without tools, project rules, memory or connections. Installed from npm, the file is `node_modules/@cadence-garden/test-author/helper/ask.mjs`. It needs the command `claude`, signed in, and **it costs tokens.** How the steps go together, the exit codes, and what to do without a usable answer: [full-way.md](full-way.md).

- **The program puts the question together** from the files of the order. The reference sees only the card and its interface. The reader never sees the reference or the faults, and the reasons under `same` only in its second reading.
- **An answer in another form is refused** and asked for once more. After that, or if no answer comes, a helper does this step as before. Every try stands in `calls/`, with model, effort and tokens.
- **First look with the real model, by this program: not passed.** 2026-12-30, two small sets, five calls, `claude-sonnet-5-6` with effort `medium`, 36,309 tokens: reference 4,353, three first readings 7,449, 6,971 and 12,881, one second reading 4,655. **7 of 9 planted mistakes were found; the rule written before asked for all nine.** One of the two missed, a wrong smallest value, was not in the question: the list says only "smallest". Since then the question holds these values. **The other was missed although nothing was lacking in the question:** a test written by hand demanded a problem where the card allows none. Nothing was changed for this kind. The reference was red in one of 33 tests, and it was right: the card of this example did not say that a level is a whole number; now it does.
- **Second look, after the mend: passed.** 2026-12-30, two new small cards, two first readings, the same model, 7,141 and 8,352 tokens. **8 of 8 new planted mistakes were found, five of them values at an edge, and no finding was a false alarm.** Two of the eight could be seen only through the new values. No wrong expected result inside a test written by hand was among them. The reference and the second reading were not asked again. A large set and a card with saved states were not tried.
- **Measured before, with the input put together by hand:** three single calls on 2026-12-27, two cards, the same model. Reference 6,299 tokens, all 2,442 amounts right; reader 12,660 and 15,642 tokens, 5 of 5 planted mistakes found each time. The second of these readings did not pass the rule written before it, because of four further findings; all four were true.
- **Not measured: what the new way costs as a whole,** and whether it finds as much as three helpers on the same order. With three helpers it was 345,537 tokens on one card, 190,514 of them for their starts.
- **Shown without a model:** on eleven finished sets with the same saved answers, 1.2.4 and 1.3.0 give the same verdict, places, unnoticed faults, state and hand-out (`tests/version-1-3/`).

## A clean helper

**On trial:** a helper that starts without rules, memory and connections of the project. `node helper/start.mjs <order file>`; the order is `{ work, task, record, commands, model, effort, estimateTokens, signals, step, object, limitMinutes }`, all paths in full.

- **Copy this version first,** also when it is installed from npm, to a folder whose path has only letters, digits, `. _ - /`; `commands` is `helper/commands` in that copy. The work folder lies outside of every project.
- **It costs tokens,** unlike all other commands.
- **Refusals:** a refused reading is noted, the third ends the helper; a refused writing or command ends it at once. Nobody changes a setting to go round a refusal.
- **A stop ends the helper and everything it started,** on Windows by `taskkill`, elsewhere by its process group. Then the program looks for at most 5 seconds whether it is gone. `helperGone` in the record says `true`, `false`, or `null` when nothing was stopped. At `false` the word ends with `the helper could not be stopped and may still run`, and the exit code is 3: look for the process yourself. All other ends give 0, an order that is refused gives 1.
- **Ctrl+C or another end of the starting program** stops the helper too, but not a hard end (`SIGKILL`; on Windows every end of this program alone from outside). **Then no record is written,** and the folder `clean-…` stays behind in the folder for temporary files; delete it yourself.
- **Tried how:** with a stand-in for the model on Windows; on Linux the tests on GitHub try it, first with this edition; on macOS nothing was tried. What stays open: [known-issues.md](known-issues.md).
- **Signal:** `- <UTC> UTC: SIGNAL <step> <object>: <used> of <estimated> tokens, 0 of 1 parts`. Then somebody looks: does each step bring something new, or is it a loop? Only `limitMinutes` ends a run by itself.

**Not measured yet:** what a helper needs since 1.1. With 1.0 and the short way: about 98,000 tokens before the first line, half of it program text.

## What stands in this folder

| Place | Content |
|---|---|
| `author.mjs`, `program/` | the commands |
| `helper/` | the clean calls of the full way, `ask.mjs`; the start of a clean helper and its three commands |
| `short-way.md` | the one text for a helper on the short way |
| `full-way.md`, `nodes/` | the full way, and one text for each of its steps |
| `knowledge/` | the rules for good tests, as of 2026-12-27 |
| `bin/` | the start of the commands when the package is installed |
| `index.cjs`, `package-manifest.json`, `payload/` | what Assistant Base reads: the role of the Test Author |
| `tests/` | only in the repository: the tests of these programs; `tests/README.md` says how to run them |
| `known-issues.md` | what is known to go wrong, at which level, and what to do |

`sums.json` and `integrity.json` name the sum of every file. A copy without them, or with other sums, is not this version. The npm package leaves out the folder `tests/`; both lists still name its files. Older versions are not part of this edition; keep the edition you use now before you take a newer one. A released folder never changes; a change makes a new one.

## Licence

[Apache-2.0](LICENSE). See [NOTICE](NOTICE).
