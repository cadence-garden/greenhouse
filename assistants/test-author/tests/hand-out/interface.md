# Test Author, version 1: commands, files and forms

**Version 1.0, 2026-12-27** (new: the answers to the questions of the tester; points without a number; findings of the acceptance). What is found later goes into 1.1, unless it is dangerous. Every form stands here and only here; the cards of the units name it. Changes go through the writer of this page. Points marked (G) are guesses.

## Commands

`node author.mjs <command> <folder>`; the folder holds the work for one card.

| Command | Does | Changes files |
|---|---|---|
| `start` | checks order and card, writes the empty places | yes, once |
| `next` | gives the next task for an AI node | writes the task |
| `give <file>` | checks the answer to the last task and saves it | yes |
| `make`, `prove`, `prove --short`, `check` | as today; `make` and `prove` also look at the places. `make` and `prove` read the lines, the form and the gaps from `card.md` again, in the same way as `start`; so a changed `card.json` cannot hide a line | as today |
| `hand-out` | makes the folder for the builder | yes, once for each proven state |
| `state` | says where the work stands; costs nothing | never |

Exit code: 0 good, 1 a finding about the work, 2 the command could not run. An error is one line on the error output.

## Files in the folder

| File | Written by | Changes later |
|---|---|---|
| `order.json`, `card.md` | whoever orders | never; a changed card needs a new folder |
| `card.json`, `places.json`, `kit.mjs`, `watch.help.mjs` | `start` | never |
| `tasks/<number>-<node>.json`, `answers/<number>-<node>.json` | `next`, `give` | never; a second try gets the next number. Numbers have three digits, from `001` |
| `describe.mjs`, `reference.mjs`, `faults.mjs`, `filled.help.mjs`, own `*.test.mjs`, `*.help.mjs` | `give`, from the answers; or by hand, as today | yes |
| `cases.json`, `block.test.mjs`, `list.md`, `questions.md`, `sums.json`, `disagree.json` | `make` | with each `make` |
| `proof.json`, `proof.txt` | `prove`, only without `--short` | with each `prove` |
| `handed-out/`, `report.json` | `hand-out` | no |

**`order.json`:** `{ sha256, orderedBy, answerTo, reader }`, all four texts that are not blank, nothing else. `sha256`: of `card.md`, 64 small hexadecimal signs. `reader`: the second assistant who reads the list.

## `card.json`

```json
{ "sha256": "…", "lines": [{ "id": "M1", "text": "…" }], "interface": "…", "form": null, "gaps": ["…"], "vague": [{ "word": "several", "around": "…" }] }
```

- `interface`: the text of the section whose heading begins with the word "Interface" (a small first letter counts too), without the heading, up to the next heading of the same or a higher level, without blanks at its ends; several such sections stand one after the other with an empty line between them; `null` if there is none.
- `form`: the fixed form as it stands on the card; `null` if there is none.
- `gaps`: word for word as in `card-places.md`. A `point without a number: <its first 60 signs>` is told and not red.

## The fixed form on the card

One fenced block whose first line is exactly ` ```json form `. A block that is meant as the form but written in another way (`JSON form`, `~~~json form`, or `json` alone with `objects` at the top) is an error, and so is a fenced block that is never closed: `card-places.md`. A card without a form can still be worked on, as today; then only the numbered lines have places.

```json
{ "objects": { "chain": {
  "fields": { "previous": { "type": "digest", "orNull": true }, "value": { "type": "json" } },
  "states": ["previous unknown", "previous free", "previous taken"],
  "conditions": [],
  "actions": { "append": { "variants": ["same value as the successor", "other value"], "writes": ["record"], "key": ["previous"] } },
  "errors": ["unknown previous", "already has a successor"]
} } }
```

| Word | Content |
|---|---|
| `objects` | what the program offers, by name: `chain`, `records`, `alone`. At least one |
| `fields` | name → type and its words, as in `describe.mjs`: `text`, `name`, `digest`, `time`, `whole`, `oneOf`, `yesNo`, `list`, `record`, `nullOnly`, with `optional`, `orNull`, `compared`, `also`. New: `json`, any value JSON can hold, `null` too |
| `states` | what may already be there before a call. "Nothing there yet" is a state too |
| `conditions` | what may be true beside the state: "a question is open" |
| `actions` | name → `variants` (may be left out), `writes` (every place saved, in this order), `key` (the fields that say "the same thing again"; each one stands under `fields`, an inner one as `a.b`) |
| `errors` | the fixed texts, word for word |

- `[]` or `{}` says "there is none"; both signs are right for every word. A word that is left out is a **gap**: a red place of its own, never guessed (decided 2026-12-26). `variants` left out is no gap.
- A name begins with a letter, has at most 80 characters, no `/`, no line break and no blank at its ends; a name of an object, a field or an action also has no `.`, `[` or `]`, because these stand in the ids. A text under `errors` is free, but not blank and on one line.

## `places.json`

`{ "card": "<sha256>", "places": [{ "id": "…", "kind": "…", "what": "…" }] }`. `what` is one sentence for the reader. Whether the file still belongs to the card is seen by `card` and by each `id` and `kind`, not by the wording of `what`.

| `kind` | `id` | One for each |
|---|---|---|
| `line` | `line/M1` | numbered line |
| `field` | `field/chain.previous`; inside a record `a.b`, in a list of records `a[].b` | field, inner ones too. The wrong inputs for it come from `make`, as today |
| `cell` | `cell/chain/previous free/append/other value` | state × action × variant. Without variants the last part is missing; without states the state is `any` |
| `condition` | `condition/loan/a question is open/finish` | condition × action × variant |
| `stop` | `stop/chain/append/record/half` and `…/after` | write: stopped in the middle, stopped right after |
| `repeat` | `repeat/chain/append` | action that writes: the same call again |
| `other` | `other/chain/append` | action that writes and has a `key`: the same key, other content |
| `error` | `error/chain/unknown previous` | fixed text |
| `gap` | `gap/chain.append: writes not named` | gap inside the form |

Order: the lines, then each object with its kinds in the order of this table, and after all objects every `gap`. Inside a kind the order of the card; cells by state, then action, then variant. Races and parts of a text come with version 2.

## How a place is filled

`describe.mjs` has three more exports for the places, all optional (a fourth one, `harmless`, stands in `card-hand-out-state.md`):

```js
export const places = { "N5-1": ["cell/chain/previous taken/append/other value", "error/chain/already has a successor"] };
export const cannot = { "cell/chain/previous free/append/same value as the successor": "a free previous has no successor" };
export const asked = { "stop/chain/append/record/half": "Input: … Proposal: …" };
```

| Status | When |
|---|---|
| `filled` | a case names it in `places`. A line is filled only by a case with its own id, or by `nobody` or `caseAuthor` with a reason that is not blank; the case of another line that names it does not fill it, and is no problem. A field is filled if a situation describes it |
| `cannot` | it stands in `cannot` with a reason |
| `asked` | it stands in `asked` with its question, or its line has `open`, also if the line has cases as well |
| `signed` | only for a `gap`: the second reader has signed a reason for it |
| `empty` | none of these. **Empty is red** |

A `gap` can only be `signed` or `empty`; it goes away with a completed card, in a new folder. Two statuses for one place are an error, and so is a name that no place or no case has.

**A point without a number** is named in `lines` under an id of its own that the card does not have; the text of the entry begins with the signs the gap tells: `I1: "Wish of the reading room."` for `point without a number: Wish of the reading room.`. From then on it is a line like any other for `make`: it needs a case, or `nobody`, `caseAuthor` or `open`. One entry names one point.

**A line that the card names and that could not be read there** (`line <id> named but not read`) is settled in `lines` with its text, or with `{ elsewhere: "<where it belongs>" }` if it is a line of another card. `elsewhere` on a line that stands on this card is an error. The rest stands in `card-proof.md`.

## Tasks and answers

- **Task:** `{ number, node, text, input }`. `text` is the text of the node. A task names no folder.
- **Answer:** `{ number, node, by, answer }`; `by` names the session that gave it. The forms of `answer` stand in `card-next-give.md`.
- **`filled.help.mjs`** is written by `give` from all answers with cases and exports `own`, `places`, `cannot`, `asked`. The `describe.mjs` of the node `example` hands these four on: `export { own, places, cannot, asked } from "./filled.help.mjs";`.
- **Order of the nodes:** `questions`, `reference`, `example`, `fill`, `near-miss`, `survivor`, `reader`. `reference` comes before every expected value exists.
- **The input of `reference` has exactly two fields,** `card` (the text of `card.md`) and `interface` (from `card.json`). The same for every later try.

## `faults.mjs`, one export more

`export const proves = { "<place id>": ["<name under dangerous>"] }`. Each action that writes also needs a test in a `*.sweep.test.mjs` that stops it at every moment and names one of its `stop` places. Each filled place except `line` and `field` needs at least one dangerous fault that turns one of **its** cases red while the good example stays green.

## When it is PROVED

All of these, otherwise NOT PROVED: no empty place, a gap in the form included; every dangerous fault tried and noticed; every usual fault noticed, or with a reason or a question; every filled place proven; no open entry in `disagree.json`; the sums are those of this run. **A card without any fixed form** can be PROVED; the last line is then `PROVED, no fixed form: states, stops and repeats have no places`.

`proof.json`: `{ card, sums, faults: { dangerous, usual, noticed, reason, question, missed }, places: { "<place id>": "<fault>" }, problems: ["…"], verdict }`. `sums`: all files of `sums.json`, and `reference.mjs`, `faults.mjs`, `places.json`. `verdict`: `PROVED` or `NOT PROVED`.

## What `state` says

The first that fits, from the top: `NOT STARTED`, `WAITING FOR <node>` (a task is out), `EMPTY PLACES <number>`, `NOT PROVED`, `PROVED, READER OPEN`, `READY WITH EXCUSES <number>` (entries under `same` or `open` in `faults.mjs`), `READY`. Below it: gaps, places by status, questions. The points without a number stand there as one number, `points without a number: <number>`; those named in `lines` no longer count, and at 0 the line is missing. It calculates everything anew and believes no earlier word.

## One shared `watch.help.mjs`

Three sets have it, in two versions. They differ in one thing: **a write that is refused, for example a link to a name that exists already, at the very moment of the stop.** In the first set it is a moment for the stop like any other. In the two others the error goes through, and the stop is lost. **Right is the one of the first set:** a process can be killed there too. Version 1 takes this one and adds one line, which notes the number of each write at which it stopped, for `proof`: sha256 `e5043620809907196c4314ae02bb7842202c4de73ee88b92e7587efb30fc5c2c`.
