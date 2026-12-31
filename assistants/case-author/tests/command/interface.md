# Case Author, version 1: folders, files and forms

Version 1.2. **Draft 13, 2026-12-30** (new in 13, for 1.2: `tryGuessing` in the order, and `blind` is asked only with it. new in 12: settled readings, marked as such, in `reader/` and `notes/`. New in 10 and 11, for 1.1: which answer of the second reader counts, and when `blind` is asked, section `reader/`. New in 9: a signed gap and `hand` need two different names. New in 8: `settled` needs a `read` too, and a `read` is younger than the note it answers. New in 7: a note belongs to one card, field `card`. New in 6: the form of `pairWeights`; `out` may be relative. New in 5: which answer of the reader counts; `pairWeights`). Every form stands here and only here; the cards of the units name it. Changes go through the writer of this page. Points marked (G) are guesses. The same as in the Test Author: numbered lines, the fixed form in the card, `places.json` as a list of `{ id, kind, what }`, files that are never written over, exit code 2 for "could not run".

## Two folders

The line that orders knows the folder `out`. So nothing that shows a held-out case may ever lie there.

| Folder | Who knows it | What lies in it |
|---|---|---|
| `out` | the line and the builder | `card.json`, `places.json`, `handed-out/<number>/`, `report.json` |
| closed folder | only the keeper and the Case Author | all cases, answers of `write`, reader, draws, notes, records |

The closed folder must not lie inside `out`, nor `out` inside it. **Honestly:** on one computer with one user this is no lock. It keeps the place out of every order, answer and report.

## `order.json`, from the line

```json
{ "card": { "path": "…", "sha256": "…", "confirmed": { "by": "…", "source": "<file>:<line>" } },
  "out": "<folder>", "node": "<file of the adapter>", "records": ["<file>"],
  "limitTokens": 400000, "effort": "medium",
  "models": { "node": "claude-opus-5-6", "writer": "claude-opus-5-6", "reader": "claude-sonnet-5-6" } }
```

- `card`: see `tests/places/card.md`. A path that is not absolute, `out` too, counts from the folder of `order.json`, in every unit. `records`: real runs and failures, `[]` says "there are none" (origin of the cases is then "made"). `models.reader` is another model than `models.writer`. `effort`: how hard the node under test thinks; `medium` if left out.
- **`tryGuessing`** (new in 1.2): `true` asks for the calls without the rules, see `reader/`. `false`, or no such field, does not ask for them. Any other value, also `null` or a text, is the error `order not as agreed: tryGuessing`.
- **A field about the held-out part is an error:** `order not as agreed: heldOut`.

## `closed.json`, from the keeper

`{ "order": "<sha256 of order.json>", "folder": "<closed folder>", "word": "<32 small hex signs>" }`. It lies outside `out`, and no order, answer or report names it. `word` is random; without it nobody can work out the draw.

## Files in the closed folder

| File | Written by | Changes later |
|---|---|---|
| `cases.json` | `write`; the author, when a case is mended | yes |
| `write/<number>.json` | `write`, one for each answer; this unit is not in version 1.2 | never |
| `reader/*.json` | `second-reader`, one for each answer | never |
| `draws/<number>.json` | `hold-out` | never; the highest number counts |
| `notes/<number>.json` | the author, a reader by hand | never |
| `lock.json` | the command that is writing; `start` keeps its own in `out` | it goes when the command ends |
| `runs/*.json`, `runs/failed/*.json` | `run`, one for each answer or failed call | never |

Numbers have three digits, from `001`. **A file that never changes** is written whole under another name (ending `.tmp`, which nobody reads), flushed to the disk, and then gets its name only if nobody has it.

**`tokens`** stands in every file of `write/`, `reader/` and `runs/`: `{ "in": <whole number>, "out": <whole number> }`, or `null` if unknown. So the used tokens of an order can be added up at any time.

## `cases.json`

A list. The field names are those of the older scripts this program grew from.

| Field | Content |
|---|---|
| `id` | `c-` and 6 small hex signs. Given once, from the sha256 of the first situation; it stays when the case is mended. Cases may be written by hand in this form; then the id is any 6 hex signs that no case has or had. **No running number:** a gap in the numbers would show how many cases are held out, and which |
| `places` | ids from `places.json` that this case fills, at least one |
| `card_line` | the line that decides |
| `kind`, `origin`, `reason` | texts, not blank |
| `risk` | `dangerous` or `ordinary` |
| `pair` | a text both halves have, or `null` |
| `order`, or `like` and `change` | the situation; a near miss is `like` with `change` |
| `right_choices`, `never_choices` | the key, lists of texts |
| `pairWeights` | only if the card has a weight `by case` (`tests/places/card.md`): `{ "<right> > <instead>": "dangerous" or "ordinary" }`, for each such pair this case can mix up; form and meaning in `tests/marking/card.md`, the unit `marking` reads it |
| `finding` | only for a red case with a settled key: what the node gets wrong. The case stays red |

**Sum of a case:** sha256 of `JSON.stringify(case)`.

**`keySum(case)`:** sha256 of `JSON.stringify([right_choices, never_choices, risk])`: what decides about an answer. If the case has `pairWeights`, it is the fourth entry of this list, because it decides too whether an answer is dangerous.

## The adapter, from `marking`

`marking.mjs` makes one object `node` out of the file named in the order. The other units know the tested node only through it:

| Part | Content |
|---|---|
| `nodeDigest` | 64 hex: text and form of the node |
| `inputOf(case)` | the situation as the node sees it, **without** the text of the node, and without id, key, reason, places |
| `callOf(case)` | `{ system, input }`: the two texts of the real call |
| `markOf(case, answer)` | `right`, `wrong`, `never` (a dangerous answer) or `refused` (not in the agreed form, also `null`) |
| `faultsOf(case, answer)` | list of short texts: the kinds of fault. They name no case and quote nothing from it |
| `marked(cases)` | place id → `true`: for an `answer`, `weight` or `wrong` place, a planted wrong answer has turned red for this one reason. Without it such a place is only `claimed` |
| `caseForm` | text: how a situation and its key are written for this node; `write` puts it into its task |
| `ownCheck` | `false` if the unit under test has no check of its own; `state` says so |
| `problems(cases)` | list of texts: everything that is wrong with the set: planted wrong answers that stay right, a pair without two halves, a dangerous case without a dangerous answer, a choice that is right in more than half of the cases (C6), and so on. `[]` is good |

**`inputSum(case)`:** sha256 of `JSON.stringify(node.inputOf(case))`, 64 hex.

## The model call

`ask({ system, input, model, effort })` answers `{ text, in, out }`; or `{ text: null, in, out }` when the call failed and the tokens are known; or `null` when it failed and nothing is known. It is handed in from outside. The released program gives the default, `claude -p`.

## `runs/`, one file for each answer

Name: `<case id>-<run>-<first 16 of nodeDigest>-<first 16 of inputSum>-<first 8 of sha256(model + "\n" + effort)>.json`. Content:

`{ "case", "run": 1, "nodeDigest", "inputSum", "model", "effort", "keySum", "text", "answer": <object or null>, "was", "tokens", "at" }`

- **An answer is known by case, run, `nodeDigest`, `inputSum`, `model` and `effort`.** It is never replaced. A changed node text, situation, model or effort begins with run 1 anew by itself; the old answers stay.
- `text` is what the model wrote, `answer` the first JSON object in it, or `null`. **An unreadable text is an answer too:** its mark is `refused`, a wrong answer, and the run is never asked again. So the first text the model gives for a run is the one that counts. Only a call that brought no text at all is tried again.
- **`keySum`** is the key at the run. If the key is another one today, the answer is marked anew, and the change must be explained (note `key`).
- **`was`** is the mark at the run. It counts for nothing: whoever needs a mark calculates it anew. It only keeps a dangerous answer visible when the key changes or the case goes.
- A failed call: `runs/failed/<the same name>-<try>.json`, `{ "case", "run", "try", "tokens", "at" }`.

## `reader/`

The form of the files stands in `tests/second-reader/card.md`. `state` needs only this: the file name contains `-rules` or `-blind`; the file has `call` (`rules` or `blind`), `tokens`, and for each situation `case`, `inputSum` and `answer` (object or `null`), either as a list `answers` or, for a single situation, directly in the file. Files of 1.1 also have `frame`. **Settled reading:** a file whose name does not fit its content is refused by `countingOf`, and so by `state`. With a damaged file the other whole answers go on counting, the state is RED with `file`, and the line shows only the number of such files under `hidden`, no name. **Which answer counts, only `countingOf` of `second-reader` says** (new in 1.1): the card, the form, the situation, the model and the effort must be those of today. So a mended case is asked again, and only this case; after a change of the card all `rules` answers are due, and after a change of the reader's model or effort all answers. `rules` is asked first; `blind` only if the order asks for it with `tryGuessing` (new in 1.2), once, at the end, when nothing else keeps the runs back. Saved `blind` answers count in the same way with and without the field.

A **doubt** is known by case, kind and `inputSum`. `state` calculates the doubts anew from the saved answers with `compareAll`.

## `draws/`

`{ "number", "cases": [ids], "held": [ids], "used": [{ "case", "why", "by", "at" }], "wanted": 5, "owed": 0, "uncovered": ["M3"], "at" }`

- `cases`: all cases known at this draw. `held`: those held out now. `used`: all that were held out once and are open now.
- `wanted`: how many should be held out. `owed`: how many used-up cases have no replacement yet. `uncovered`: lines without an open case.

## `notes/`

What only a person or another session can say. One file for each: `{ "number", "kind", "about", "by", "reason", "sha256", "card", "at" }`. For one `kind` and `about` the highest number counts; for the two signatures, `hand` and `read` on `gap/…`, the highest number of each name.

**A note belongs to one card.** `card` is the sha256 of the confirmed card at the time of the note: `card.sha256` of the order. The command `note` puts it in; whoever hands in a note does not give it.

- A note of any kind counts only if its `card` is the present one. After a change of the card each reason and each signature has to be given anew, because it may not hold for the new text. That goes for `read`, `hand`, `key` and `retired` too.
- **Settled reading:** the texts of a note (`about` and the sums) are compared as they stand, sign by sign, capitals included. For names the rule at the end of this section stays.
- **The highest number is chosen first, then its card is looked at.** If the newest note of a `kind` and `about` belongs to another card, none counts; an older one does not come back, also if the card is changed back.
- **`withdrawn` is the exception:** it withdraws whatever its `card` is, also without one. Otherwise the note it took back could count again.
- A note without `card` (written before this draft) is not damaged and does not count. A `card` that is there and is not 64 hex: the note is damaged.
- The same note handed in again for another card is a new note.

| `kind` | `about` | `sha256` | Says |
|---|---|---|---|
| `settled` | `<case id>/<kind of doubt>` | sum of the case | why the key holds in spite of the doubt. Counts only with a `read` by somebody else. If the case changes later, the doubt is open again |
| `cannot` | place id | `null` | this place cannot happen, because … |
| `read` | place id | sha256 of the `reason` of the `cannot` | somebody else has read the reason and agrees |
| `read` | the `about` of a `settled`, `key` or `retired` note | sha256 of the `reason` of that note | the same |
| `read` | `gap/<text of the gap>` | sha256 of the text of the gap | this gap of the card may stay, because … Counts only when two different names have signed it |
| `asked` | place id | `null` | the question to the card stands in `reason`. **It changes nothing in the state:** the place stays red until the card is confirmed with the question under `open`, or completed |
| `key` | `<case id>/<keySum at the run>` | present `keySum` | why the key was changed after a run |
| `retired` | case id | `null` | why the case was taken out after a run |
| `withdrawn` | `<kind>:<about>` of an earlier note | `null` | this note does not count any more |
| `hand` | place id of the kind `hand` | sum of the answers read, see below | these answers were read by hand, and they are good. Counts only when two different names have signed it |

**One name alone never turns RED into GREEN.** A `settled`, `cannot`, `key` or `retired` needs a `read` by somebody else. A gap and `hand` need two notes with the same `about`, the same `sha256` and two different names; the reasons may differ. A `withdrawn` on a signature takes back all signatures given before it, whoever gave them.

`by` and `reason` are never blank. Names are compared without blanks at the ends and without capital letters. The `by` of a `read` is another one than the `by` of the note it answers, and its `number` is higher: nobody can have read a note that was not there yet. So a new note with the old words needs a new `read`.

**Sum of the answers read:** sha256 of the lines `<file name>:<sha256 of the file>` for all files in `runs/` with the present `nodeDigest`, `inputSum`, `model` and `effort`, sorted, each line with `\n` at its end. One new answer changes it, and the signature no longer counts.

## `handed-out/<number>/`, for the builder

`card.md`, `card.json`, `places.json`, `cases.json` (only the open cases), `cases.mjs` (hands on `cases.json`, for older scripts), `README.md`, `sums.json` (file name → sha256). `README.md` says `held out: x of y` and nothing more about it. Not in it: `history.md`, `run-rule.md`, `draws/`, `notes/`, `reader/`, `runs/`, the place of the closed folder.

## `report.json`, for the line

The form stands in `tests/state/card.md`. Of held-out cases it holds only numbers and kinds. It is replaced as a whole after every `run` and `hand-out`; besides `lock.json` it is the only file in `out` that changes.

## Commands

`node author.mjs <command> <order.json> [--closed <closed.json>]`. The commands and what each one does stand in `card.md`. `start` makes only card and places, as in the Test Author.

| Exit code | `state` and `run` | Others |
|---|---|---|
| 0 | GREEN | done |
| 1 | RED | a finding |
| 2 | NOT RUN YET | could not run |
| 3 | NOT RUN COMPLETELY | - |

For `state` and `run`, "could not run" is 4 (G): 2 is taken there.

## Which unit reads what

| Unit | Reads | Writes |
|---|---|---|
| `places` | `order.json`, card | `out/card.json`, `out/places.json` |
| `write` | `places.json`, card, records | `cases.json`, `write/` |
| `marking` | the adapter file | - |
| `second-reader` | card, `cases.json`, `node.inputOf`, `node.markOf` | `reader/` |
| `hold-out` | `closed.json`, `cases.json`, `draws/` | `draws/`, `out/handed-out/` |
| `run` | `cases.json`, `node`, `runs/`, tokens of the closed folder | `runs/` |
| `state` | everything | nothing |
