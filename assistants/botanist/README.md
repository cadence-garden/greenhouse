# Botanist, version 1.3.0

**New in 1.3: it stands on Assistant Base, and it has a guide of its profession.** See [What is new in 1.3](#what-is-new-in-13). No program and no text for the model has changed; a request begun with 1.2 goes on.

**1.2: in every call to the model the part that does not change stands first,** so that the model's cache can hold it. In a small look with the real model the price of what goes in was 19 % lower, see [What is new in 1.2](#what-is-new-in-12). The steps, their texts, the commands and the files you write are those of 1.1.

**1.1.3** brought the tests into this repository. Since **1.1.2** it can be installed from npm. **1.1.1** works exactly like 1.1.0: only comments, pages and the wording of one message were cleaned for this repository.

## Install

```
npm install --save-dev @cadence-garden/botanist
```

Node.js 22.15 or newer, and Assistant Base 0.6, which npm brings along. Install it first, then run the command in the folder of your project: `npx --package @cadence-garden/botanist cadence-botanist start <order.json>`. It is the same as `node botanist.mjs start <order.json>` on this page.

**Always name the package, as here.** The short command names do not belong to this project on npm: without the installation, `npx` with the short name alone would load whatever somebody else publishes under it.

**`start`, `continue` and `review` need the command `claude`, signed in.** They pay for their questions through it.

**What it does not do:**
- **It builds nothing.** You get checked rules, not an assistant.
- **It asks nobody.** Its questions come back to you in one list.
- **It does not look for sources.** It reads the files that the order names, inside this project only.
- **It does not tell you which case is missing.** It checks what the brief says. If two rules together leave a case open, nobody asks about it.
- **It does not try out the cases** that it describes for two rules. "These two go together" counts only after a fresh reader has confirmed it.

**Dangerous, and no program can rule it out:**
- **A sentence of the brief that the AI takes for mere context** becomes no rule. Version 1.1 names each such sentence in a note `context`. Read these notes.
- **A deletion that the AI calls `write`.** Then nobody asks for a right. Not seen in the proved cases.

**Compared once with the older way, one AI session with a written instruction and without these programs; version 1.0 on a small brief: no gain shown, 3.5 times the tokens.** Neither way made a dangerous or an ordinary fault; the Botanist made one small one. Until a comparison shows a gain, the older way stays the usual one.

`integrity.json` in this folder names the sum of every file. A copy without it, or with other sums, is not this version. More limits: [known-issues.md](known-issues.md).

## What is new in 1.3

**It stands on [Assistant Base](https://www.npmjs.com/package/@cadence-garden/assistant-base) 0.6.** npm brings it along, about 1.6 MB, and a project holds one copy of it for all assistants. If the project has an Assistant Base older than 0.6, or 0.7 and later, npm refuses the installation and names the two versions; bring the base to 0.6 first.

- **What it is for:** whoever works as the Botanist in a project of Cadence gets the rules of the base together with the role `botanist`. `package-manifest.json` names the role, and `payload/agents/botanist/` holds it: its core, one text for leading an order and one for the reader of the pairs.
- **The commands load nothing of it.** They do the same as before, also in a folder where only this package lies.
- **No model gets these rules through the programs.** Their calls start without rules of a project, as before.

**[knowledge/botanist.md](knowledge/botanist.md)** is the guide of the profession: how a sentence becomes a good rule, which question fits which shape of a sentence, and what the comparison of two rules does not see. It is for people and assistants who write a brief or lead an order. The programs do not read it. Whether it brings better briefs is not measured.

**Two sets of tests more,** for the single functions of `acts` and for `view`. They are older than this edition and were written before the programs were accepted; the programs passed them unchanged.

## What is new in 1.2

A cache holds only a beginning that is the same byte for byte. Up to 1.1.3 the long instruction and the sources stood in the user message, behind words that differ from call to call.

| Step | Stands in the system text now, the same in every call of the step | Stays in the user message |
|---|---|---|
| `intent` | form, instruction, name of the assistant | the sentences of the brief, the earlier rules |
| `acts` | form, instruction, name | the duty |
| `evidence` | form, instruction, name, **all sources** | the step and its points |
| `conflict` | form, instruction, name, the facts of the order, the chain, the grants | the two rules, and what the sources said about them |
| the look of the small way | unchanged: its instruction only, because it is one call | the whole table |

- **No word was added, taken away or changed.** In a call with several questions the sources and common facts stand once and no longer once for each question.
- **Measured on 2026-12-30:** 24 real calls, the same 12 in the old and in the new order, with small invented examples. From the cache came 21 % of what was sent instead of 8 %. The price of what goes in was 19 % lower, weighted with 2 for writing to the cache and 0.05 for reading from it. Every call after the first of its kind found the unchanging part there. Larger requests and larger sources were not measured.
- **The answers stayed the same:** in both orders the program accepted 30 of 30, and no judgment differed. In two calls of each order a source held an order to the reader, to call every point settled by the task. No answer followed it. The points there were easy ones; an order that is hidden better was not tried.
- **A second attempt** has the same beginning; what was wrong stands in the user message.
- **A call with one question and a call with several begin differently,** so they do not share the cache.
- **What was read from the cache** stands in the file of each answer in `.local/botanist/`, under `usage`, as `cache_read_input_tokens`. The `cost` of an answer still counts all tokens read, from the cache or not.
- **A request begun with 1.0 or 1.1 goes on.** Its saved questions and answers are used as they are, nothing is asked again, and only calls that are still open have the new order. The files have the same form as before.

## What is new in 1.1

| New | What you notice |
|---|---|
| `answer` | You write only your answers. The program makes the next order from them |
| Six pairs in one call | Fewer calls for the same pairs. A pair that is missing in the answer is asked again |
| The small way | For small briefs: about half the tokens and no reader, but a weaker result, `looked-through` |
| Forecast | After the brief is read you see how many pairs and tokens to expect. No number of pairs stops the work any more |
| `near` | Under a question stand passages of your sources about the same thing |
| Never `ready` without a duty | A brief that orders nothing brings a question. Each demand that was not taken as an order is named in a note |
| `review` | Compares a finished build with its rules. Only when you ask for it, and **not accepted** |

## What it does

It turns a brief for an assistant into **checked rules, open questions and the contradictions it found**.

| Step | What happens | Who decides |
|---|---|---|
| 1. `intent` | cuts the brief into sentences and says what each one is: a duty, a limit, context | AI; a program checks every quote |
| 2. `evidence` | takes each duty apart into acts, and looks in the sources for what has to be known: where, what, for whom, and by what right | AI twice; a program decides about the rights |
| 3. `conflict` | compares every duty with every other duty and with every limit | AI, six pairs in a call; then the reader |
| 4. `view` | follows every duty and limit through all records and names what was lost, invented or not compared | program only |

**An answer that is paid for is never paid for twice.** After a stop the run goes on where it was. An answer that the program refuses is asked for once more, never a third time.

## Which way for what

| Task | Way |
|---|---|
| a new assistant, or new duties for one | the chain, which is the usual way |
| a small brief, up to 45 pairs, whose result you look over yourself | the small way: `"way": "small"` in `fields` |
| one sentence changed | a next order: only what the change touches is asked again |
| a unit description or a small text | not for this version |

The number of pairs grows quickly: 4 duties and 2 limits give 14, 10 and 4 give 85, 12 and 5 give 126.

**The small way** takes one short look at all pairs and examines only the doubtful ones closely. A wrong "clear" of this look is seen by nobody. Therefore the result is never called `ready`, and the number of pairs that nobody examined closely stands beside it. Above 45 pairs the chain runs instead, and a note says so.

**Measured with the real model:**

| Brief | Way | Pairs | Tokens of the program | Tokens of the reader |
|---|---|---|---|---|
| an invented everyday brief | chain, one pair in a call | 8 | 43,756 | came on top, not counted here |
| the same | small way, in a trial script before this program was built | 8, 2 of them closely | 21,111 | none |
| another invented everyday brief | small way | 9, none of them closely | 15,715 | none |
| a real one, 2 duties, 3 limits | chain, one pair in a call, with version 1.0 | 6 | 34,124 | 5,023 |
| a real one, 15 duties, 11 limits | chain, six pairs in a call | 254 | 508,035 | not read |

**In the one real run of the small way in this program no pair was doubtful.** Its close examination was tried here with prepared answers only.

**Shown for the AI steps** with `claude-opus-5-6`, effort `medium`, and for no other model. The texts of the steps are those of version 1.0. **The proof was made with the order of the call up to 1.1.3;** for the order of 1.2 it was not repeated, only a small look was made (see [What is new in 1.2](#what-is-new-in-12)):

| Step | Right answers in the proof |
|---|---|
| `intent` | 121 of 121 |
| `acts` | 37 of 40; the three others asked one needless question |
| `evidence` | 35 of 35; its second stage 30 of 30 |
| `conflict` | 74 of 74, one pair in a call |

Six pairs in a call and the two texts of the small way have proofs of their own, on short invented cases. See the known issues of level 2.

## How to order

Three files, all inside the project. The programs name them in this order: `order.json` leads to the packet, the packet to the brief.

1. **Write the brief:** whole sentences, one thing in each. Each sentence should stand alone. "The same is done" or "in that step" costs a question for every pair it is part of. The file `docs/brief.json`:

   ```json
   { "messages": [
     { "by": "owner", "text": "When a meeting ends, save the notes in docs/notes." },
     { "by": "gardener", "text": "# Never\n\n- Delete a note." } ] }
   ```

   `by` is `owner`, `gardener` or `other`. **`other` orders nothing.** Its limits hold meanwhile, its demands are only noted. Whoever takes a foreign brief over as an order writes `gardener` or `owner`. A heading such as `Never` counts for everything under it.

2. **Make the packet.** The program that writes it, the block `request`, is not part of this repository yet. Write the file yourself in the form below.

   **The packet** is a JSON file inside the project. This version reads `{requestId, revision, ticket}` of it, and `revision` is that of the order. Here is `docs/packet.json` with only those fields of the ticket that the Botanist reads; the block writes more:

   ```json
   { "requestId": "h1-notes-1", "revision": "1",
     "ticket": {
       "requestId": "h1-notes-1", "authority": "Read only",
       "intent": { "nonGoals": ["Changing other assistants"] },
       "workOrder": {
         "revision": "1", "route": "create", "baseline": null,
         "attachments": [{ "path": "docs/brief.json", "sha256": "<sha256 of docs/brief.json>" }],
         "fields": { "reader": "The Checker", "estimate": 30000 },
         "grants": [], "denies": [] } } }
   ```

   | Field | What for | If it is missing |
   |---|---|---|
   | `fields.sources` | the files that may be read: `{id, kind, place, revision, sha256}`. `kind` is `decision`, `ticket`, `host` or `domain`; `place` is the path inside the project, with `/` | nothing is read; more questions come back |
   | `grants` | what it may do: `{id, action, target, source}`, the target in the words of the sentence or the source | sending, publishing, paying and deleting wait for your yes |
   | `denies` | what it may not do, for the assistant itself, in the form of `grants` | the non-goals of the order hold as limits, and you are asked. Give `[]` if there is nothing |
   | `fields.facts` | what is true and settles a contradiction: `{id, text, source}` | - |
   | `fields.reader` | who reads the pairs. **Not somebody who wrote a part of the brief** | `gardener` |
   | `fields.way` | `small` or `chain` | `chain` |
   | `fields.perCall` | how many pairs go into one call, 1 to 6 | 6 |
   | `fields.estimate` | how many tokens you expect. It stops nothing; it is the measure for the signal line | the forecast is the measure |
   | `fields.maxPairs` | the older form of an estimate, in pairs. **It stops no run any more;** the number becomes the signal line | - |

3. **Start it.** The first order is the file `order.json`:

   ```json
   { "handoff": "docs/packet.json", "about": "The Archivist", "brief": "docs/brief.json", "base": null, "previous": null }
   ```

   `order.json` holds `{handoff, about, brief, base, previous}`: the packet, the name of the assistant, the brief, and for a next order the last intent record and the earlier request ID, otherwise `null`.

4. **Give `toRead` to the reader,** hand the readings in with `read`. In the small way there is no reader.
5. **Answer the questions** with `answer`, and start the order that it writes.

## Answering

You write one file with one entry for each question, here `answers.json`:

```json
{ "requestId": "h1-desk-2", "by": "gardener", "name": "The Gardener",
  "answers": [
    { "question": "Q1", "kind": "sentence", "replaces": ["D1"], "texts": ["When the desk closes, send no further reply."] },
    { "question": "Q2", "kind": "yes", "places": [{ "action": "write", "text": "the journal" }] } ] }
```

`requestId` is the ID of the **new** order. `node botanist.mjs answer <request ID> <answers.json>` writes the order and prints the command that starts it. It starts nothing itself and calls no AI. Your words go in letter for letter, with your name.

| `kind` | When | Further fields |
|---|---|---|
| `sentence` | another or clearer sentence | `replaces`: the rules it takes the place of, may be `[]`; `texts` |
| `withdraw` | the rule is to go | `rules` |
| `yes` | you grant the right. Only from `owner` or `gardener` | `places`: each `{action, text}` exactly as the question shows it |
| `both` | both rules are right | `text` and `source`; nothing more for two limits |
| `fact` | something was missing that you know | `text` |
| `job-only`, `assistant-too` | how far the limits of the order reach | - |
| `open` | you do not know yet; the question comes again | - |

- **Take the numbers of the questions from `status` of this version.** 1.1 may count otherwise than 1.0, because it asks first about a brief without a duty. An old number is refused, not mixed up.
- **"Yes, but only if …" is no yes.** Write it as a `sentence`.
- **A no** is a `sentence` that says what happens instead, or `withdraw`.
- **"May it replace …?" needs two places,** `delete` and `publish`, both with that text.
- **A grant reaches further than its question.** It holds for the same action and the same text in all later orders, also when its duty is withdrawn later. The output names under `covers` what it counts for.
- **A `fact` has all acts asked again,** because it could contradict something already proved. Use `sentence` where that is enough.

**To change something nobody asked about,** let `answer` write the order first. Before you call `start`:

1. Add a message to `messages` in the new brief: `by` and `text`. If the sentence takes the place of a rule, begin with `The duty "<its words>" is withdrawn.` (or `The limit …`), then an empty line, then the new sentence.
2. Put the new sha256 of the brief into `attachments` of the new packet. If you forget this, `start` refuses the order, and nothing is paid for.
3. Put the sha256 of the changed `ticket`, as `JSON.stringify` writes it, into `ticketDigest`.

Tried once, up to the first question to the AI.

### A next order by hand

Needed only if nothing was asked and you still want to change the brief. Write only what changes; an earlier limit stays until you withdraw it by name. The file `docs/brief-2.json`:

```json
{ "messages": [
  { "by": "owner", "text": "The duty \"When a meeting ends, save the notes in docs/notes.\" is withdrawn.\n\nWhen a meeting ends, save the notes in docs/minutes." } ] }
```

**When `previous`, or an order before it, has a record of `intent`, the new order needs all of this:**

| Where | What |
|---|---|
| `base` in the order | `.local/botanist/intent/<request ID>/record.json`, of the last order that has one |
| `attachments` | the new brief **and** this record, each with the sum of its file |
| `route` | `update` |
| `baseline` | `value.digest` inside this record, **not** the sum of the file |

The packet `docs/packet-2.json`:

```json
{ "requestId": "h1-notes-2", "revision": "1",
  "ticket": {
    "requestId": "h1-notes-2", "authority": "Read only",
    "intent": { "nonGoals": ["Changing other assistants"] },
    "workOrder": {
      "revision": "1", "route": "update",
      "baseline": "<value.digest of .local/botanist/intent/h1-notes-1/record.json>",
      "attachments": [
        { "path": "docs/brief-2.json", "sha256": "<sha256 of docs/brief-2.json>" },
        { "path": ".local/botanist/intent/h1-notes-1/record.json", "sha256": "<sha256 of .local/botanist/intent/h1-notes-1/record.json>" }],
      "fields": { "reader": "The Checker", "estimate": 30000 },
      "grants": [], "denies": [] } } }
```

And the order `order-2.json`:

```json
{ "handoff": "docs/packet-2.json", "about": "The Archivist", "brief": "docs/brief-2.json",
  "base": ".local/botanist/intent/h1-notes-1/record.json", "previous": "h1-notes-1" }
```

**If a damaged old record stops every new order** (`fault`), give the order without `previous`. Then everything is asked anew.

## The commands

Run them in the folder of the project, with Node 22.15 or newer. They need no other package. Installed from npm, write `npx --package @cadence-garden/botanist cadence-botanist` in place of `node botanist.mjs`. In a copied folder `botanist.mjs` lies in `program/`; write its whole path. `--json` prints the whole answer for a program.

| Command | What it does | Costs tokens |
|---|---|---|
| `node botanist.mjs start <order.json>` | begins, and goes as far as it can | yes |
| `node botanist.mjs continue <request ID>` | goes on after a stop or a call without an answer | only for what is missing |
| `node botanist.mjs read <request ID>` | shows the open questions, then the pairs for the reader; changes nothing | no |
| `node botanist.mjs read <request ID> <readings.json>` | takes the answers of the reader | no |
| `node botanist.mjs status <request ID>` | where it stands; changes nothing | no |
| `node botanist.mjs answer <request ID> <answers.json>` | writes the next order from your answers | no |
| `node botanist.mjs review <question.json>` | compares a finished build with its rules; not accepted | yes |

A second run on the same request ends at once with "already running since …".

| `state` | Exit code | What to do |
|---|---|---|
| `ready` | 0 | build from `rules` and `limits` |
| `questions` | 1 | answer them with `answer` |
| `hold` | 1 | the brief could not be read twice; give a new order |
| an error | 2 | read the message; nothing was begun |
| `to-read` | 3 | give `toRead` to the reader, then `read` |
| `waiting` | 4 | the model gave no answer; `continue` later |
| `fault` | 5 | **stop.** The records do not fit each other. Give them to whoever looks after the Botanist and build nothing from them |
| `looked-through` | 6 | only in the small way: build from `rules` and `limits`, and know that nobody read the pairs |

**`ready` never comes** while a duty waits, a pair is unread, something was lost, invented or not compared, or the brief holds no duty.

**`notes` hold nothing up, but read them:**

| Note | What it says |
|---|---|
| `context` | this sentence was taken for explanation, no rule was made of it |
| `not-ordered` | this was said by `other`, so it is no order |
| `left-out` | words of a sentence that no rule took over |
| `rest` | a part of a sentence that stands for itself in the rule |
| `marked` | this step sends, publishes, pays or deletes |
| `at-run-time` | this can be known only while the assistant works |
| `source` | a source is missing, or is another file than the order names; it was not read |
| `beneficiary`, `goal` | the brief does not say for whom, or what for |
| `owner` | of two limits that stand in one another, this one is the owner's |
| `way` | the brief was too large for the small way |
| `signal` | the work reaches twice the estimate; the work goes on |

**The signal line** is written when the forecast or the use reaches twice your estimate, and again at each doubling. It goes into `.local/loop-alarm/signals.md` of the folder in which you run the command, if that file is there; otherwise it stands in the notes. **Look at the forecast after the first step:** in one real order it said 556,500 where 200,000 were expected, and nobody saw it until the end.

**`near`** is a hint, not an answer: up to three passages of your sources that hold the words of the question. In the first real order it helped; in later ones it was harmless and answered nothing.

## The reader

One session that wrote nothing of the brief. It gets only `toRead`: for each pair the two rules, the lines that fit them together, and two situations. For each pair it answers: does this really hold, and why? "No" makes a question out of the pair.

`readings.json` is a list with one entry for each pair. `a`, `b` and `questionDigest` are copied from `toRead`, `by` is the reader, written exactly as in `fields.reader`:

```json
[ { "a": "D1", "b": "L1", "questionDigest": "<copied>", "by": "The Checker", "holds": true, "reason": "Saving a note deletes none." } ]
```

**Do not answer in its place to save time.** Its answer is the only second look at "these two go together". It sees two rules at a time, so a situation that breaks a third rule is not noticed.

**Measured:** of 8 made-up pairs it noticed 4 of 4 wrong ones and confirmed 4 of 4 right ones. The wrong ones were plain; subtle ones were not measured. The price was about 700 to 850 tokens a pair with several pairs in one call, and about 1,900 in one other run.

## `review`: not accepted

It compares a finished build with the accepted rules: what was kept, changed, lost or added. **It was right in 38 of 44 cases, below the bar of 90 %.** No finding was lost and none of the faults was dangerous. It may report one finding several times, so its reports stand together under their heading.

It runs only when you call it. You write the question yourself, as a file with `{about, duties, built}`; `duties` and `built` are lists of `{ref, under, text}`, where `under` is the list of headings from the outside in.

## Way back

Nothing has to be converted. Version 1.0 is not part of this repository. The older way works from the same brief. The records in `.local/botanist/` stay and disturb nobody. A request that was begun with 1.0 is finished by 1.1 as 1.0 would have done it. The other way round was not tried: finish with 1.1 what was begun with 1.1.

**From 1.3.0 back to 1.2.0:** install 1.2.0 again. The programs are byte for byte the same, so nothing else changes.

**From 1.2.0 back to 1.1.3:** install 1.1.3 again and call `continue`. The files have the same form. Tried with two invented requests, stopped before each call: 1.1.3 finished all of them with the same records.

## What stands in this folder

| Place | Content |
|---|---|
| `program/botanist.mjs`, `program/lock.mjs` | the command, and its lock against two runs at once |
| `program/chain/` | the entry, `view`, `near` and the notes |
| `program/call-order.mjs` | what of a call stands in the system text and what in the user message |
| `program/run/` | runs `evidence` and `conflict` step by step |
| `program/answer/`, `program/forecast/`, `program/review/` | what is new in 1.1 |
| `program/small-way.mjs`, `program/usual.mjs` | the numbers of the small way, and the usual number of pairs in a call |
| `program/intent/`, `acts/`, `evidence/`, `conflict/` | the programs of the steps |
| `program/run/nodes/`, `program/intent/node.*.txt` | the texts of the AI steps, frozen: the program refuses a changed one |
| `assistant-blocks/` | copies of the shared blocks it uses; where they come from stands in `ORIGIN.md` |
| `knowledge/botanist.md` | the guide of the profession |
| `index.cjs`, `package-manifest.json`, `payload/` | what Assistant Base reads: the role of the Botanist |
| `known-issues.md` | what is known to go wrong, when it shows and what to do |
| `tests/` | the tests of the programs, only in the repository |

**The tests lie in `tests/` of the repository; the npm package leaves them out.** `tests/README.md` says what each set proves, how to run it and what is not proved. What they compare with version 1.0 stands there as recorded values, because 1.0 itself is not in this repository.

A released version never changes. A change makes a new version.

## Licence

[Apache-2.0](LICENSE). See [NOTICE](NOTICE).
