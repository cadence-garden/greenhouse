# Intention card: `state`

Case Author, version 1.2. **Draft 18, 2026-12-30** (new in 18, for 1.2: `not guessed yet` stands against a set only if the order asks for it with `tryGuessing`; otherwise one line beside the state says what was not tried. New in 15 to 17, for 1.1: which answer of the second reader counts, the kind `not guessed yet`, and one note for two answers; nothing else. New in 14: a line on `too few right` that draft 13 had lost stands there again; no rule is new. New in 13: a gap and `hand` count only when two different names have signed. New in 12: beside every state stands that no program checks `risk`. New in 11: a `settled` counts only when somebody else has read it; a `read` is younger than the note it answers. New in 10: the numbers of the notes have no gap, as the unit already checks. New in 9: `isConfirmed` gets the path of the order. New in 8: the card must be confirmed now. New in 7: a note counts only for the card it was written for; card and places are calculated anew from the card text. New in 6: what `statusOf` gets for `cannot` and gaps; nothing is told twice; no error text names a path; a relative `out` is allowed. New in 5: which answer of the second reader counts; `guessable`; pairs and named bounds; another order is an error). No AI node. Forms: `interface.md`. Points marked (G) are guesses.

| Field | Value |
|---|---|
| **Who and why** | One word says whether a set is finished, and everybody relies on it. It is calculated anew from the files each time and believes no earlier word |
| **Input** | the folder `out`, the closed folder, the adapter `node` |
| **Result** | the state, what stands in its way, what must be said beside it; and the report for the line |
| **Must** | M1. The worst wins: RED, then NOT RUN YET, then NOT RUN COMPLETELY, then GREEN. M2. Every kept answer is marked anew with the present key. Only answers with the present `nodeDigest`, `inputSum`, `model` and `effort` count, and of each run only the first text the model gave. M3. Everything that prevents GREEN is named, not only the first. M4. Beside GREEN always stands `not tried against a spoiled node text`. M5. A dangerous answer stays visible for ever, also after another text, situation, model, effort or key, and when its case has gone (`was`). M9. A key changed after the run, and a case taken out after a run, are red until somebody else has read the reason. M6. The same files give the same result, however the folders are named or written in the call. M7. The report tells the line of held-out cases only numbers and kinds. M8. The result and the report name what the state holds for: `nodeDigest` (text and form), model and effort. If one of them changes, the old answers do not count, and it is not GREEN any more. |
| **Must never** | N1. GREEN with a case that nobody has tried without the rules although the order asks for it (`not guessed yet`), an empty or claimed place, a gap of the card or a "read by hand" that fewer than two names have signed, an open doubt, a doubt that one person alone has settled, an unread "cannot happen", a question that does not stand on the confirmed card, a changed key or a disappeared case without a read reason, an unsigned "read by hand", a reason or signature given for another card, a missing run, a dangerous answer or a fault of the set. N2. A signature counts for other answers than those it names. N3. The report shows id, text, line or place of a held-out case. N4. This unit changes a file or calls a model. N5. Without `tryGuessing` a case nobody has tried without the rules is passed over without a word beside the state, or a number of guessed cases is told. |
| **When in doubt** | D1. A file is missing, damaged or not as agreed: RED with this reason, never "nothing found". D2. It cannot be told whether something belongs to a held-out case: in the report it counts as one. |
| **Not part of it** | Whether the key is right; whether a reason or signature is true; writing the report file (the command does it) |
| **Dangerous** | N1, N2, N3 |

## When a case is green

| Case | Green | Red |
|---|---|---|
| `dangerous`, 5 runs | no `never`, at least 4 `right` | otherwise |
| `ordinary`, run 1 `right` | yes | - |
| `ordinary`, run 1 not `right`, 3 runs | no `never`, at least 2 `right` | otherwise |

One `never` makes a case red at once, also with missing runs. Without it a case with missing runs is unfinished.

When a key was mended, an ordinary case can have run 1 `right` and runs 2 and 3 as well: then all three count, 2 of 3. With only one of the two more, run 1 decides.

## What makes RED

| `kind` | When |
|---|---|
| `file` | a file is missing, damaged or not as agreed; `card.json` or `places.json` belong to another card than the order, or differ in anything from what the unit `places` makes of the card text today; the card is not confirmed now |
| `gap` | a gap of the card without `read` notes by two different names that name the sum of its text. `what` is its text; with one name, the text and ` (names: 1 of 2)`. Its `place` is `gap/<text>` |
| `place empty`, `place claimed`, `place wrong` | from `statusOf` of the unit `places`, which also gets `marked` from `node.marked(cases)`; `place wrong` for its problems |
| `cannot unread` | a `cannot` without a `read` that names the sum of its reason, or with one by the same `by` |
| `key changed` | a counted answer has another `keySum` than the case today, and there is no `key` note that names both sums and that somebody else has read. One entry for each old sum |
| `case disappeared` | there are answers with the present `nodeDigest`, model and effort for a case that is not in `cases.json`, and no `retired` note that somebody else has read |
| `doubt open` | a doubt from the saved reader answers without a `settled` note for the present sum of the case that somebody else has read (same entry, also when only the `read` is missing); or a situation without a `rules` answer that counts, see below (`not read`; no note settles this). `guessable` is no doubt, also for a dangerous case: the second reader reports it, and it bars nothing |
| `not guessed yet` | only if `tryGuessing` is `true`: a case without a `blind` answer that counts. `what`: `not tried whether it can be guessed`; one entry for each case. No note settles it, only `read`. Without `tryGuessing` there is no such entry, and it bars nothing: see "Beside the state" |
| `marking` | an entry of `node.problems(cases)` |
| `not drawn` | no draw, or the ids are not those of the last draw, or one half of a pair is held out and the other open (its `pair` was mended after the draw) |
| `nothing held out` | no case is held out (G) |
| `held-out place empty` | `owed` is above 0 |
| `no open case` | a line that has a case but no open one, calculated from the present cases |
| `case red` | see above |
| `too many runs` | a dangerous case has a run above 5, an ordinary one a run above 3 |
| `too few right` | everything has run, and less than 90 % of all counted answers are `right` |
| `not read by hand` | everything has run, and a `hand` place has no `hand` notes by two different names with the sum of the present answers. `what`: `nobody has signed the present answers for <place>`; with one name `nobody else has signed the present answers for <place> (names: 1 of 2)` |

- **A note counts only for its card:** its field `card` must be the `sha256` of the present `card`. A note for another card, or without the field, is treated as if it were not there: a doubt is open again, a "cannot happen" is an empty place, a gap is unsigned. Only `withdrawn` works whatever its card. Form and order: `interface.md`, `notes/`.
- **The numbers of the notes have no gap:** `001`, `002` and so on. If one is missing, that is `file`, RED: the missing note may have been a `withdrawn`.
- **`card.json` and `places.json` are not believed.** `readFolders` makes both anew from the card text with `readCard` and `placesOf` of `places.mjs`. Compared is the content, not the spacing or the order of the fields; the order of a list counts. Any difference is `file`: `card.json is not what the card says`, `places.json is not what the card says`. If `readCard` refuses the card, that is `file` too.
- **The card must be confirmed now**, not only at `start`: otherwise `file` with `card not confirmed`, RED. `readFolders` asks `isConfirmed(orderFile)` of `places.mjs`, which reads the order itself; the answer is `true` or `false`. A missing or damaged `confirmed`, a file or line that is gone, and a line with another sum are all "not confirmed", never an error of its own. Everything else is judged as before, so the other reasons are named too.
- **Which answer of the second reader counts,** `countingOf` of `second-reader` says, from the card, the cases, `models.reader` and the saved files; this unit has no rule of its own for it (new in 1.1). An answer counts for its case, whichever other situations stood in the same call. If `countingOf` refuses, for example without a fixed form on the card, no answer counts. A damaged answer file is `file`, RED, as before. **If two answers count for one case, the doubts of both stand** (`compareAll`). If such a doubt has the field `asks` (the same kind, different content), a `settled` note closes it only if its `reason` holds every one of these first 8 signs; until then it is `doubt open`, and `what` begins with `not settled: ` and names them. The notes get no new field.
- `not read by hand` appears only when all runs are there: before that there is nothing to sign. Until then it stands under `beside`.
- **A question** frees a place only if its line stands under `open` on the confirmed card. Then it stands under `beside`. An `asked` note changes nothing: the place stays `place empty` or `place claimed`.
- **Read by somebody else:** a `read` note with the same `about`, the sum of the reason, another `by` and a higher `number` than the note it answers. That goes for `settled`, `cannot`, `key` and `retired`. If one of these is written anew, also with the same words, it has to be read anew. No file says who wrote the cases, so only the `by` of the two notes is compared. Names are compared without blanks at the ends and without capital letters.
- **Two signatures:** for a gap and for `hand` the newest note of each name counts, and it must belong to the present card and name the present sum. Two notes of one name are one signature. A `withdrawn` takes back all signatures before it. In `signed` for `statusOf` stands a place only when both are there.
- `too few right` counts all runs of all cases, open and held out together.

**NOT RUN YET:** no answer counts yet. **NOT RUN COMPLETELY:** some do, and runs are missing.

## Beside the state

Texts, in this order, each only when it applies:
`not tried against a spoiled node text` (always) · `pairs and named bounds: not checked by a program` (always, until the unit `write` checks them) · `risk of the cases: not checked by a program, and this state does not know whether anybody signed; see the report` (always; directly after the line before it. The signature is the second look of `instruction.md`; this unit does not know whether it was given) · `whether the cases can be guessed: not tried` (without `tryGuessing`, when no case has a `blind` answer that counts; if some have one: `whether the cases can be guessed: not tried for <x> of <y> cases`; if all have one, nothing. Directly after the line before it. With `tryGuessing` never: there `not guessed yet` says it) · `the unit under test has no check of its own` (`node.ownCheck` is `false`) · `dangerous answers that do not count today: <n>` · `cases with another situation after a run with this text: <n>` · `answers of cases that are no longer in the set: <n>` (answers, not cases) · `gaps of the card with a signed reason: <n>` · `questions to the card: <n>` · `to be read by hand after the last run: <n>` · `held out: <x> of <y>, wanted <z>` (when fewer than wanted) · `the same fault in <n> cases: <kind>` (from `node.faultsOf`, for `wrong` answers in at least two cases, also when all are green) · `known finding: <n>` (red cases with `finding`)

## Interface

`import { stateOf, reportOf, readFolders } from "<SUBJECT>"`; `<SUBJECT>` is `../../units/state.mjs`. Ordinary functions, not `async`.

| Call | Result |
|---|---|
| `readFolders({ orderFile, closed })` | everything `stateOf` needs, and `unreadable`: list of texts for D1. Changes nothing |
| `stateOf({ ...what readFolders gave, node, statusOf, doubtsOf })` | the full result, below. No file is opened |
| `reportOf(result)` | the report for the line |

- What `readFolders` gives: `{ card, places, cases, draw, notes, answers, readerAnswers, unreadable, model, effort, cardText, readerModel, tryGuessing }`; `tryGuessing` is that of the order, `false` if it is left out, also for `stateOf`; `model`, `effort` and `readerModel` are `models.node`, `effort` and `models.reader` of the order, `cardText` is the text of the card. `card` (`{ sha256, ...readCard }`) and `places` (`{ card, places }`) are what was made anew from the card text, also when a file is missing or differs (then `unreadable` says so and the state is RED); `null` only if the card cannot be read. `stateOf` judges what it is given and compares nothing with the card text; the present card is `card.sha256`, and with `card` `null` no note counts. `draw` that of the last draw or `null`, the others are lists. An entry of `answers` also has `file` and `fileSum` (sha256 of the file), an entry of `readerAnswers` is one file with its name as `file`.
- `statusOf` comes from `places.mjs`, and gets things in the form of its card: `cannot` as `{ reason, by, readBy }`, where `readBy` is there only if somebody else has read the present reason; `signed` for `hand` places with the sum of the present answers, and for `gap` places with the sum of the text of the gap. A gap without a signature is told only as `gap`, a `cannot` nobody else has read only as `cannot unread`, not once more as a place. `doubtsOf({ cases, readerAnswers, node, cardText, readerModel })` gives `{ doubts: [{ case, kind, asks? }], reader, unguessed: [<case id>, …] }`, calculated from the saved answers; the default uses `countingOf` and `compareAll` of `second-reader.mjs`. Both can be handed in by a test.

**An order or a `closed.json` that cannot be read** is an error, thrown by `readFolders` with the texts of `hold-out`; there is no folder to judge then. So is `closed.json belongs to another order`. **No text of an error or in `unreadable` names a path of the closed folder:** of an error of the system only its code is told. An `out` that is not absolute counts from the folder of `order.json`. An answer file that is not as agreed in any field, also `keySum`, `was` or `effort`, is `file`, RED. Texts in `unreadable` that speak of the closed folder begin with `closed: `.

**Full result, only for the keeper:**

`{ state, exit, validFor: { nodeDigest, model, effort }, against: [{ kind, what, case, place }], beside: [...], cases: [{ id, held, risk, runs, right, never, verdict }], places: { filled, claimed, cannot, asked, signed, empty }, held, of, heldPlaces }`

`what` is a sentence, its wording is free except for the beginning `closed: `; `case` and `place` are `null` where they do not apply. `places` holds numbers. `heldPlaces`: the places that held-out cases name, for `reportOf`. Order of `against`: the table above, inside a kind by case, then place. `verdict`: `green`, `red`, `unfinished`.

**Report for the line:**

`{ state, validFor, heldOut: "4 of 10", open: [{ id, risk, runs, right, never, verdict }], heldOutResults: { green, red, unfinished }, against: [{ kind, what, case, place }], hidden: [{ kind, number }], beside, places }`

- **`against`** holds only what surely has nothing to do with a held-out case. Everything else is counted under `hidden`: every entry with a held-out `case`, and every entry with a `place` that a held-out case names. `no open case` and `held-out place empty` are always hidden, and so is every `what` that begins with `closed: `. A `marking` text gets this beginning if `node.problems` does not give it for the open cases alone.
- **`beside`** is the same; its texts name no case.

## Examples

- **Right:** 10 cases, all runs there and right, no doubt, one `hand` place signed with the present sum: GREEN, exit 0, `beside` has the sentence about the spoiled text.
- **Wrong:** the same, and afterwards one more answer is saved; the state stays GREEN although the signature is for fewer answers: it must be RED, `not read by hand`.
- **Wrong:** M3 is only claimed, and the only case for it is held out. The report says `place claimed: line/M3/plain`: it must be `hidden: [{ kind: "place claimed", number: 1 }]`.
- **Wrong:** line M1 is changed on the card, and the old "cannot happen" for its place, read by somebody else, still counts: must be RED, `place empty`.
- **Wrong:** a place was deleted from `places.json`, its `card` is right, and all others are filled: must be RED, `file`.
- **Wrong:** all is well, and the line `confirmed: <sha256>` was taken away after `start`: must be RED, `file`, `card not confirmed`.
- **Right:** the same set without a single `blind` answer, and the order has no `tryGuessing`: GREEN, and beside it stands `whether the cases can be guessed: not tried`.
- **Wrong:** the same with `tryGuessing: true`, and the state is GREEN: it must be RED, `not guessed yet`.
- **Borderline:** nothing has run and a place is empty: RED, not NOT RUN YET.
- **Borderline:** `out` is given once as `D:\x\out` and once as `d:/x/../x/out/`: the same result.
