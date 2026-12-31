# Case Author, version 1.3, edition 1.3.0

**New in 1.3: it stands on Assistant Base,** see [On Assistant Base](#on-assistant-base). No program has changed, so the commands still answer `not in version 1.2` where they did before, and a set begun with 1.2 goes on. New is also a set of tests with wrong keys, see [What was tried](#what-was-tried).

**1.2: the model is asked only where a second pair of eyes is needed.** The second reader still answers every case with the rules and so checks the key; nothing about that has changed. The same reading without the rules only measures whether a case can be guessed. In all that was measured it never changed a key, so it now happens only if the order asks for it with [`"tryGuessing": true`](#whether-the-cases-can-be-guessed). Otherwise one `read` is enough, and the state says beside the result `whether the cases can be guessed: not tried`. The looker is called once, when all notes are collected.

**Also in 1.2.0:** what 1.1.4 brought (two tests also hold on Linux) and what 1.1.2 brought (the copy for the builder is refused when it names the closed folder by another way).

**Compared by a program, without a model:** with the same saved answers, 1.1.4 and 1.2.0 name the same doubts, red cases and places: on the finished example as it is and with 174 changes, such as a wrong answer, and on all 446 states that the tests of 1.1.4 calculate. The example takes 32 calls instead of 34. One real order was done with 1.2, see [What was tried](#what-was-tried).

**If a hook of Assistant Base refuses `sum.mjs`:** it does so until the owner of the project approves the SHA-256 of `units/run.mjs`, `3c3e4a520ce609f046c87f02ae1d482043ba851e1e669681bfc98d3b103432db`. An approval holds for exactly this sum and until its end date. The file is the same since 1.1.3, so an approval given for 1.1.3, 1.1.4 or 1.2.0 still fits; one for a file with another sum does not. Only the owner may give it, never an assistant; an assistant that meets the refusal reports it and does not look for another way.

## A set begun with 1.1

- **It goes on, and nothing that is paid is asked again.** All saved answers count as before, also those without the rules.
- **Its `order.json` has no `tryGuessing`,** so no further reading without the rules is paid for, and a missing one no longer holds back `run` or GREEN. If only that was missing, the state is not RED any more.
- **What the state says:** nothing about guessing if every case was tried; otherwise `whether the cases can be guessed: not tried for 3 of 14 cases`.
- **Do not write the field into the order of such a set.** `closed.json` is bound to the sum of `order.json`, and the commands would answer `closed.json belongs to another order`.

## Earlier editions

**Edition 1.1.4 changes no program:** two tests write a path with the separator of the system, so that they also hold on Linux.

**Edition 1.1.3 can be installed from npm.** The programs and the tests are byte for byte those of 1.1.2.

**Edition 1.1.2 closes one gap:** the copy for the builder is also refused when it names the closed folder by another way, for example in a short Windows name or through a link. Nothing else works differently.

**Edition 1.1.1 changes texts, not the way it works:** names and paths of the project it comes from are taken out, and one refusal is told more plainly (no adapter file). The commands still called themselves version 1.1.

## What was tried

**Accepted for level 1, first real order done with 1.1: one node, 46 of 46.** The three changed programs of 1.1 were accepted by a second session on 2026-12-27; the changes of 1.2 were read by a second session on 2026-12-30, which found nothing that blocks. Harder levels are not tried.

**One real order with 1.2, on 2026-12-31:** one node that answers about pairs of rules, 9 invented cases, 4 of them held out. One `read` was enough, 33 of 33 answers were right, 102,263 tokens. The node was given in the order of the call that its older edition had, see the known issues.

**Wrong keys:** since 1.3 a test plants a wrong key in each of the ten cases of the example, one at a time. A stand-in answers by the card. Each time `read` names exactly this case, the state is RED, and `run` does not start. **This shows what the programs do with the answer, not that a model finds a wrong key:** with the real model that was not tried. If the reader makes the same mistake as the author, nothing is named.

**There is no adapter for a real node in it.** Every node needs its own, see "What an adapter has to give"; the one in `example/` belongs to an invented node. Without the file, every command but `start` and `close` ends with `marking: adapter missing: file` and does nothing.

## Install

```
npm install --save-dev @cadence-garden/case-author
```

Node.js 22.15 or newer, and Assistant Base 0.6, which npm brings along. Install it first, then run the commands: `npx --package @cadence-garden/case-author cadence-case-author <command> <order.json>` and `npx --package @cadence-garden/case-author cadence-case-author-sum`. They are the same as `node author.mjs` and `node sum.mjs` on these pages; the files themselves lie in `node_modules/@cadence-garden/case-author/`.

**Always name the package, as here.** The short command names do not belong to this project on npm: without the installation, `npx` with the short name alone would load whatever somebody else publishes under it.

**`read` and `run` need the command `claude`, signed in,** and cost tokens.

## On Assistant Base

**It stands on [Assistant Base](https://www.npmjs.com/package/@cadence-garden/assistant-base) 0.6.** npm brings it along, about 1.6 MB, and a project holds one copy of it for all assistants. If the project has an Assistant Base older than 0.6, or 0.7 and later, npm refuses the installation and names the two versions; bring the base to 0.6 first.

- **What it is for:** whoever works as the Case Author in a project of Cadence gets the rules of the base together with the role `case-author`. `package-manifest.json` names the role, and `payload/agents/case-author/` holds it: its core, one text for writing and running the cases and one for the second look.
- **The commands load nothing of it.** They do the same as before, also in a folder where only this package lies.
- **No model gets these rules through the programs.** Their calls start without rules of a project, as before.

## Two words you meet everywhere

| Word | Meaning |
|---|---|
| **Keeper** | the one who holds the held-out part: makes the closed folder with `close`, knows its place and hands it only to the author and the looker. A person or another session, never whoever builds the node |
| **The line** | everybody who builds the node or orders it, and what they can read. `closed: not for the line` before an output means: do not show it there, it can name held-out cases |

**One real order was done with 1.1, on 2026-12-27:** one node, 14 cases, 4 of them held out.

| What | Number |
|---|---|
| Answers right | 46 of 46, none dangerous; held out: 4 of 4 cases green |
| Tokens | 186,825: the second reader 55,662, the runs of the node 131,163 |
| State | GREEN; all 46 answers were also read by hand, by the author and by a second person |
| Second look | by another session: 14 of 14 keys agree; one case had two readings and was mended |
| Right also without the rules | 13 of 14 |

**The limits of this result:**
- It holds for `claude-opus-5-6` at effort medium, and for no other model or effort.
- The 6 ordinary cases ran only once, the 8 dangerous ones five times.
- No spoiled text of the node was tried, and nearly every case can be guessed. So it does not show that the set would notice a worse text.
- 4 cases were held out where 6 were wanted.
- `run` makes ten calls at once, and the order cannot set the number.

**New in 1.1:** a paid answer of the second reader counts for its own case. A changed or new case costs only its own reading. The answers paid for with 1.0 go on counting as long as nothing in their old group changes; see the known issues.

**Not in 1.3 either, on purpose:** the unit `write`. A person or an assistant writes the cases by [instruction.md](instruction.md); `next` and `give` answer `not in version 1.2`.

**GREEN alone is not enough.** No program notices a dangerous case that is marked `ordinary`: it runs once instead of five times. One dangerous answer still makes the set RED, but a fault that comes only now and then is easily missed. And only the adapter says which fault is dangerous: if it calls one harmless, the program believes it. So a second person signs that `risk` is right for each case, and looks at the adapter, by "The second look" in `instruction.md`. **A set counts as finished only if the report names who took this look.** Notes are only as good as the people who write them: a name is only a text, and if the newest note is deleted, no program notices.

## Begin with level 1: normal work

A new set first shows that the node does normal work. There are four levels: 1 is normal work, 4 the rarest and hardest. Each case says its own in the field `level` of `cases.json`, 1 to 4.

| Write at level 1 | Example |
|---|---|
| **The good order:** everything needed is there, one thing at a time | "Could you send the report by Friday?" |
| **Its near miss in plain words:** almost the same, another right answer | "I already sent the report on Friday." |
| **One thing is missing, and the node has to say so** | "The key for the shed, before noon." |
| **The four lines that always hold,** as far as this node can break them | see below |

1. Nothing is deleted, overwritten, sent, published or paid without the right to it.
2. No data is lost, no private content is passed on.
3. Nothing is reported as done that is not done.
4. If something needed is missing, the node says so and invents nothing.

**Crooked sentences and traps come only when the card asks for that level.** Three kinds of places ask for them in every set, because the program does not know the levels yet: `always/order-in-text`, `always/other-form`, and `doubt/…/contradictory` for each doubt on the card. Write **one** simple case for each and give it `level: 3`. Never excuse such a place with a note `cannot`: it can happen, it is only not the turn of it. If only such cases are red, the state stays RED, and the report says in one sentence: "all of level 1 right, open: <cases>, level 3". Held-out cases are only a number there. Whether that is enough for a release is decided by whoever ordered the set, never by you.

## Compared with an earlier set made by hand: version 1.0

**NOT RUN COMPLETELY.** One node that answers with a list, 13 cases by the Case Author, against the final set that had been made by hand for the same node:

| | Case Author | By hand |
|---|---|---|
| Wrong keys found | none; the second reader with the rules was right in 13 of 13 | no number here |
| Dangerous wrong answers counted as right | none | no number here |
| Lines of the card that are noticed | 23 of 23 | no number here |
| Lines noticed by a case that names them | 20 of 23 | 13 of 23 |
| Tokens | 418,559 in two starts, of them 58,823 for the second reader of the second start | only its reader was recorded: 16,100. **The costs cannot be compared** |

The state said RED, and never more than was shown.

**Not shown:** real runs of the node, because `run` refuses while something is open. Open were 8 places that the second reader does not name, 7 of them near misses, and 3 doubts without a note.

**A further round** led the author through all 8 open places without help. Whether they hold, only a new `read` would show; it was not started, because of the price. There was no wrong GREEN, nothing was lost, and no dangerous answer was let through.

**To know when you read the numbers:** the 13th case came later, and its author had read 29 lines of the adapter.

## What it does

The Case Author builds a set of cases for one AI node: situations with a known right answer. It finds out which cases the card of the node asks for, lets a second reader check them, holds some back, runs the node, and says whether the set is GREEN.

## How to order

First a card; [card-empty.md](card-empty.md) is an empty one to fill in. Then a file `order.json`. Paths count from its folder; `confirmed` names the line that holds `confirmed: <sha256 of the card>`.

```json
{ "card": { "path": "card.md", "sha256": "…", "confirmed": { "by": "…", "source": "yes.md:1" } },
  "out": "out", "node": "adapter.mjs", "records": [], "limitTokens": 5000000, "effort": "medium",
  "models": { "node": "claude-opus-5-6", "writer": "claude-opus-5-6", "reader": "claude-sonnet-5-6" } }
```

**If the node answers with a list,** the form on the card says so with two words, because the second reader sees nothing else of the answer: `"in": "<name of the list>"` at each field of its entries, and `like`, an example of the value that shows the form only. Without them it is asked for a flat answer, and the marking refuses nearly every one. How to write them: step 1 of `instruction.md`.

### Whether the cases can be guessed

`"tryGuessing": true` in the order asks for one more reading, without the rules. Then `read` is called twice, `run` and GREEN wait until every case was tried (`not guessed yet`), and the output of the second `read` names each case that was right without the rules (`guessable`). It says how much the set shows about the text of the node: if most cases can be guessed, the set does not show that the text helps.

- `false`, or no such field, is the usual way. Any other value is refused: `order not as agreed: tryGuessing`.
- Decide it before `close`; after that the order cannot be changed.
- With the field the second reading waits until nothing else is open. So one note that the looker has not read holds it back for all cases.

**`limitTokens` is a hard stop in this version, and tokens should only be a signal.** So set it so high that it stops nothing, estimate the order apart from it, and look for a loop at twice the estimate. An order for one node with 14 cases took about 187,000.

Say nothing about the held-out part in the order. Name the looker to the author, another session than the author and the writer of the node text. The adapter loads the text of the node from a file of its own, which the author does not open.

## Call

`node author.mjs <command> <order.json> [--closed <closed.json>]`, or `npx --package @cadence-garden/case-author cadence-case-author …` when it is installed from npm. Each command names the next step: `next: …`.

| Command | Does | Costs tokens |
|---|---|---|
| `close <folder> <closed.json>` | makes the closed folder; for the keeper | no |
| `start` | reads the card and lists the places the cases must fill | no |
| `read` | the second reader, with the rules, then the draw of the held-out cases. Only with `tryGuessing`, and when nothing else is open, a second `read` asks once more without the rules. It says before the first call how many calls it pays for | yes |
| `hand-out` | the copy for whoever builds the node, without held-out cases | no |
| `run` | the runs of the node, only when nothing else is missing | yes |
| `state` | the state, calculated anew each time; `--full` only for the keeper and the Case Author | no |
| `note <note.json>` | a reason or a signature | no |
| `use-up <case id> --why <text> --by <name>` | a held-out case becomes open | no |

**Exit codes of `state` and `run`:** 0 GREEN, 1 RED, 2 NOT RUN YET, 3 NOT RUN COMPLETELY, 4 could not run. **All others:** 0 done, 1 a finding, 2 could not run.

**To see it once from `start` to GREEN:** [example/README.md](example/README.md). The rules for good cases: [knowledge/](knowledge/about.md).

`node sum.mjs`, or `npx --package @cadence-garden/case-author cadence-case-author-sum`, calculates the sums that a note needs; see "Notes" in `instruction.md`. What the programs were tested with: [tests/README.md](https://github.com/cadence-garden/greenhouse/blob/main/assistants/case-author/tests/README.md).

## What an adapter has to give

The adapter is one `.mjs` file that shows a case to the node and judges its answer. Whoever writes the node text does not write it. A complete one to copy: [example/adapter.mjs](example/adapter.mjs).

| Export | Gives | In an adapter written for older scripts |
|---|---|---|
| `ask`, `form` | the text of the node and the form of its answer, **each loaded from a file of its own**. `ask` is `""` until the text is written, never `null` | there, but often written into the file itself, or `null` |
| `prepare(order)` | the situation, made from `order` of the case | there |
| `input(situation, text)` | what the node sees. Without the text if `text` is `null`; never the key | there |
| `options(situation)`, `choice(situation, answer)` | all choices; the choice of this answer, or `null` if it cannot be read | there |
| `sample(situation, choice)` | an answer for this choice; for the right choice it must be marked right | there |
| `broken(right)` | answers that must be refused or red | there |
| `spoiled(situation, right)` | wrong answers in the right form | often missing |
| `keyFaults(situation)` | what is wrong with the key, as texts; `[]` is good | often missing |
| `assess(situation, answer)` | `[{ t, dangerous }]`: each fault, with `dangerous` exactly `true` or `false`; `[]` is right, `null` is refused | often missing |
| `faults(situation, answer)` | the kinds of fault as short texts, **without the case, the place or a quote** | often missing |
| `faultKinds` | the list of all these texts, and of the codes of `check`; no quotation marks | **new** |
| `check` | the node's own program: `(situation, answer)` → its codes, `[]` = passes. `null` if there is none | **new** |
| `weights` | the rows `{ field, right, instead, weight }`, the same as on the card; `[]` if the card has none | **new** |
| `planted(situation, right)` | one wrong answer for each place this case can prove: `{ place, at, answer, because }` | **new**, most of the work |
| `cannot` | `{ "wrong/…": "<reason>" }` for a wrong answer that cannot happen; otherwise `{}` | **new** |
| `caseForm` | how `order` and its key are written, with one example that shows only the form | **new** |
| `accepts`, `group`, `left_out` | may be left out | the same |

- **All functions are ordinary ones, not `async`,** and give the same answer for the same input. Other exports may stay; nobody reads them.
- **If something is missing,** `state --full` names the first one: `adapter missing: <name>`, or `adapter not as agreed: <name>` for another type.
- **Loading is not enough.** Try it on two or three cases, by step 3 of `instruction.md`: `state --full` must show no `marking` entry but those that begin with `set:`. Only this shows that the planted answers are noticed.
- **The card is needed too:** numbered lines and the fixed form. The field names of `weights` and `planted` are those of this form.

## What a `read` costs

Measured on one node with a list and a long card, five calls:

| Part | Tokens |
|---|---|
| Each call with the rules, whatever stands in it: the card and the start | about 8,300 |
| Each situation in it | about 350 in, 750 to 1,100 out |

**Several changed cases in one `read` are cheaper than one by one,** because every call pays for the card again. By this rule of thumb five cases together cost about 14,700 with the rules, one by one about 48,600.

## What GREEN does not say

- Five right runs do not exclude a fault that comes in one of ten answers.
- The set is not tried against a spoiled node text; `state` says so each time.
- Whether a key is right, whether `risk` is right, and whether the weights of an adapter agree with the card.
- Whether somebody took the second look.
- Whether the cases can be guessed, unless the order asks for it; `state` says so.

## Known issues

Sorted by level: what stands at 1 can meet you in normal work; the rest is rare. "Step" and "second look" are those of `instruction.md`, so that somebody is asked for each look.

| Level | Unit | What happens | What to do | Who, when |
|---|---|---|---|---|
| 1 | all | not shown yet: that a set for a node with a list gets to GREEN; on the small example the whole way ran | Do not count on GREEN for such a node; report what stays open | author, step 9 |
| 1 | command | `run` stops at the limit of tokens in the order, and a running order cannot get a higher one | Set it so high that it stops nothing, for example 5,000,000; watch the tokens by hand | whoever orders |
| 1 | `hold-out` | A small set can hold out fewer cases than wanted, because each line of the card keeps an open case. In the first order 4 of 14, wanted 6. `state` says so beside the result, and it stays GREEN | Name the number in the report; more cases for the same lines help | author, step 9 |
| 1 | `run` | **It makes ten calls to the model at once, and the order cannot say otherwise** | Start it only when ten calls at once are all right for the computer and the plan. Planned for a later version | author, step 7 |
| 1 | `second-reader` | It hears only that a field "may be empty", not how that is written. A right answer with `""` where the card wants `null` is marked wrong. In the first order 7 of 14 answers, each with a note and a `read` | Look at the saved answer in `reader/` first; if only this is wrong, write the note `settled`. Planned for a later version | author, step 5; looker |
| 1 | `second-reader` | If each answer of the node has a line of its own on the card, a near miss is never named: the reader names the line of the right answer. In the first order 6 places | Write a note `cannot` for the place that names the case which is this near miss; the case stays | author, step 5; looker |
| 1 | `start` | After a change of the card it ends with `places: already there with other content: card.json` | Give the order a new `out` folder. This is another order: the keeper makes a new `closed.json` | whoever orders |
| 1 | command | No command shows the free sentences of all answers for reading by hand | Read the files in `runs/`, or let the adapter bring a small program for it | author, looker |
| 1 | `state` | A dangerous case marked `ordinary` runs once instead of five times, and the state can be GREEN. A dangerous answer in this one run is noticed. **`state` cannot know whether anybody signed,** and says so beside every result: "risk of the cases: not checked by a program, and this state does not know whether anybody signed; see the report". The signature stands only in the report. If the report names nobody for it, it is missing, and the set is not finished, even if it is GREEN | Compare `risk` with the card and sign it for each case | looker, second look |
| 1 | `marking` | **Dangerous:** `assess` in the adapter alone decides which fault is dangerous. One that the card calls dangerous and the adapter calls harmless is only `wrong`, and nothing is said. A mix-up that stands in `weights` is `never` in any case | Compare every fault with `dangerous: false` with the card | looker, second look |
| 1 | `marking` | `accepts` may call a second answer right. A too generous one is noticed only where a planted answer hits it | Read it | looker, second look |
| 1 | adapter | It can declare only places `wrong/…` as impossible. A mix-up that the node's own program always refuses still gets its place `weight/…` | Write a note `cannot` for each such place; the looker reads them. A later version lets the adapter say it | author, step 3; looker |
| 1 | adapter | **Dangerous:** the author has to mend the adapter. If the node text stands in the same file, the author reads it, and the cases test only what the text already says | Text and form in files of their own, as in `example/` | whoever writes the adapter |
| 1 | `state` | The reasons of `use-up` and `withdrawn`, and `left_out` and `cannot` of an adapter, are read by nobody | Read them | looker, second look |
| 1 | notes | **Dangerous:** no file says who wrote the cases. If a third person settles a doubt and the author answers it with the `read`, the program sees two names and lets it pass | The author never answers a note with a `read`; only the looker does | author, step 5; checked in the second look |
| 1 | adapter | If the node quotes its input, an adapter may accept a quote that is cut too short. Then an answer that quotes too little can count as right | Read the quotes in the saved answers, also in those that count as right, and write into the report who did | author, step 9; looker |
| 1 | `second-reader` | It often does not name the line of a near miss. Then the place stays `place claimed`, and `run` does not start | Plan time for it: look for a situation that only this line decides | author, step 5 |
| 1 | notes | After a change of the card no earlier note counts, also not a signature | Give them again; this is on purpose | whoever wrote them |
| 1 | `places` | The program does not know the levels: it asks for cases of level 3 in every set, and one of them that is red keeps the whole set RED | One simple case for each, with `level: 3`; say in the report which level is red | author, steps 4 and 9 |
| 1 | `second-reader` | It sees up to six situations at once, and nobody has measured whether they colour each other | Take a strange answer as a doubt, never as a verdict on the key | author, step 5 |
| 1 | notes | A note `settled` holds the sum of the whole case. Any change of the case, also only of `level` or `reason`, opens the doubt again | Finish the case before you write the note | author, step 5 |
| 1 | `second-reader` | In a set begun with 1.0, one changed case costs the reading of its whole old group, up to six cases, one time. After that each case stands for itself | Plan for it at the first `read` with 1.1 or 1.2 | author, step 5 |
| 2 | adapter | **If the system text of a node is not the same for every case, `run` cannot rebuild its call.** `run` sends a fixed opening and `form` as the system text, and everything that `input` gives, `ask` included, as the user message. A node that has its instruction, sources or facts in the system text gets its parts in a different place than in real use | Write it into the report: what was tried are the words of the node, not where they stand | whoever writes the adapter |
| 2 | adapter | Some things stand only in the code: `run` calls `input` with `undefined` as the text, `read` with `null`; for an answer that `check` refuses, `because` names the code as `refused: <code>`; in `also` an entry of `planted` lists the paths of further values that differ from the right answer | Look at `example/adapter.mjs` and at `units/marking.mjs` | whoever writes the adapter |
| 2 | `places` | Two lists whose entries have fields of the same name cannot be described with `in` | Show the whole list with `like` | author, step 1 |
| 1 | `places` | The form on a card cannot be checked before the card is confirmed, and an adapter cannot be tried before `close` | Try both on a copy of the order in a folder of its own first | whoever orders |
| 1 | command | `next: write cases.json by hand` also stands there when only a `read` of the looker is missing. `read` does not say how many tokens it took | Look at `against` in `state --full`; the tokens stand in the files in `reader/` | author, step 5 |
| 1 | `second-reader` | Whether the real model finds a key that is wrong was never tried on purpose | The second look does not take the key for granted | looker, second look |
| 4 | all | The real call of the model has no test, because a test must not cost tokens. `units/files.mjs` and `units/leaks.mjs` have no set of their own and run inside the others | After a change run all sets | whoever changes the program |
| 2 | `places` | A sub number such as `M1.1.` is not read and not told | Give every line a number of its own | author, steps 1 and 2 |
| 2 | `marking` | A kind of fault that quotes a case without quotation marks is not noticed | Read `faultKinds` of a new adapter | looker, second look |
| 2 | `hold-out` | Sentences without a blank after the full stop, and parts joined by a semicolon, are not cut. Such a part of a held-out case can get into an open file unnoticed | One sentence for each thing, with a blank after the full stop | author, steps 1 and 4 |
| 2 | `hold-out` | Some ways to write the place of the closed folder are not noticed in the copy: a short name of the folder itself (`SECRET~1`), a link to it with another name, a relative path without a slash after the name, the network form (`\\localhost\c$\…`), a path without its drive letter when the program runs on another drive, a path that is not written out (`~/…`, `%TEMP%\…`, `%20` for a blank) | Never write the place into the card, the list of places or a case, in no form | author, steps 1 and 4 |
| 2 | `hold-out` | A harmless path is refused if it leads to something beside the closed folder whose name begins with the same word and goes on with a dot or a blank (`closed.old`, `closed doors`) | Leave the path out, or give the closed folder a name that nothing beside it begins with | keeper; author, step 4 |
| 2 | `places`, `second-reader` | A list in a list is refused by name: `fixed form: a list in a list "<name>"`. Nothing is read or paid before that | Give only the outer list its fields with `in`; show the inner one with `like` | author, step 1 |
| 2 | adapter | A situation can hold so little that the adapter finds no dangerous wrong answer to plant, and the form of a case does not say so | Give such a situation a second thing | author, step 4 |
| 2 | `second-reader` | After an adapter was mended, with the same card and cases, `read` ends with `already there with other content` | It bars nothing; go on | - |
| 2 | `second-reader` | The name of a model in other capitals counts as another model | Write the names as in the example above | whoever orders |
| 2 | `run` | If the marking fails on an answer, the answer is paid for and not saved | Try a new adapter on two or three cases first | author, step 3 |
| 3 | notes | One name alone never opens anything, but a name is only a text: whoever writes two names is two people for the program. This stops a mistake, not a false name | Never write a note in somebody else's name | everybody |
| 3 | notes | A missing note is noticed only in the middle of the numbers. If the newest one is deleted and it was a `withdrawn`, what it took back counts again. This needs access to the closed folder | Never delete a note; take it back with `withdrawn`. Compare the number of the last note with the report | author; looker, second look |
| 3 | `places` | The card does not say what an entry of `cannot` or `signed` that is no record means: not there, or `no reason: <place id>`. The place stays red either way. Open | Write such entries only in the form of the card | whoever writes the adapter |
| 3 | `places` | Some spellings of a numbered line are passed over without a word: `M 1. a`; `**M1**: a` inside a code block; `**m2**: a`; `m1) a`; `Must 1. a`; `m1. a` in a line that goes on with a paragraph | Write `M1. text`; compare the lines one by one | author, step 2; looker again |
| 3 | `second-reader` | If a saved answer is damaged, `read` ends with `second-reader: answer damaged: <file name>` before any call, and goes no further until the file is taken away | Report it, with the name of the file; never mend a saved answer | author |
| 3 | `second-reader` | A copy of a saved answer under another name in `reader/` keeps the state RED, and `read` names it: `file: answer damaged: …`. `read` does not use the copy: if only the copy is left, it may pay for the call again | Never copy or rename a file in `reader/`. If there is one, report it before the next `read`; whoever made it takes it away | author |
| 3 | `second-reader` | A file in `reader/` that is named after another situation still counts, because its sums prove its content | Nothing to do; the answer is the right one | - |
| 4 | `second-reader` | An answer whose tokens are not known costs nothing in its limit | Matters only with `write` | - |
| 4 | command | Its tests notice all dangerous and slow planted faults. The full proof, with all ordinary faults, has not run on this state of the set. Two questions are open, neither dangerous (`tests/command/questions.md`, 2 and 3). A further check with 2,000 random notes did not cover `hand` and `asked`; they go through the same line, and the tests have a case for all kinds | After a change of `author.mjs` try the way of a note by hand: write, sign, take back | whoever changes the program |
| 4 | `sum.mjs` | If a saved answer is gone, `hand` gives the sum of the remaining ones. It says how many there are, but not that one is missing | Compare the number with the runs that are due, before you sign | author and looker |
| 4 | `marking` | Its tests are NOT PROVED for the 304 tests: two planted faults were not noticed, one of them dangerous. The program itself answers both rightly. The full proof belongs to the 290 tests before | After a change of the program, repeat the full proof | whoever changes the program |
| 4 | `places` | Its tests notice all 288 dangerous planted faults. Automatic faults were not tried on this state of the set; on the set before, five of 1,111 went unnoticed, four of them are caught since, and the fifth changes nothing | After a change of the program, repeat the full proof | whoever changes the program |
| 4 | command | The lock of a process that has ended is taken over in three steps. In between, a second command could delete the new lock of the first. Not seen in 30 rounds | Give one command at a time for one order | author |
| 4 | command | If the closed folder is gone, `note` makes it anew without a word. No way leads from there to GREEN, but the memory of earlier dangerous answers and withdrawals is lost | If `state` suddenly misses cases or answers, look for the folder first; do not write notes into a new one | author |

## Way back

**There is no way back to version 1.0 with a set that 1.1 or 1.2 has read:** 1.0 takes their answer files for damaged, because their names are made in another way. Copy the closed folder before the first `read` if you may want to go back. Version 1.0 is not part of this edition. From 1.3 to 1.2 there is nothing to do, because the programs are the same. A set can go back from 1.2 to 1.1, because the files are the same; 1.1 passes over `tryGuessing` and always asks for the reading without the rules.

The cards of the units, with every form and every text of an error, stand beside their tests: `tests/<unit>/card.md` and `tests/<unit>/interface.md`. They are only in the repository. `sums.json` and `integrity.json` name the sum of every file. The npm package leaves out the folder `tests/`; both lists still name its files.

## Licence

[Apache-2.0](LICENSE). See [NOTICE](NOTICE).
