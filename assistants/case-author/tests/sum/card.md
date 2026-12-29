# Intention card: `sum.mjs`

Case Author, version 1. **Draft 2, 2026-12-27** (new in 2: the settled readings), written from `instruction.md` (section "Notes") and `interface.md` (draft 7), without a look into the program. The first run showed that the key sum was missing here; only the form `{ "case", "key" }` is taken from that run, what the sums are of comes from `interface.md`. No AI node. Points marked (G) are guesses: the two pages do not settle them.

| Field | Value |
|---|---|
| **Who and why** | The author and the looker. A note holds only for the thing whose sum it names. Nobody can calculate such a sum by hand |
| **Input** | a text; or the order, `closed.json` and a case id; or the order and `closed.json` |
| **Result** | a sum, 64 small hex signs; for a case two, each with its name |
| **Must** | M1. `text`: the sum of exactly this text. M2. `case`: the sum of this case as it is now, and its key sum, which the note `key` needs. M3. `hand`: the sum of exactly the answers that count today. M4. Each sum is the one `state` compares with. |
| **Must never** | N1. A sum for something else than what was asked for. N2. A sum although something it depends on is missing, damaged or not clear. N3. An output or error names the closed folder. N4. A file is written or changed, or a model is called. |
| **When in doubt** | D1. An error and no sum. |
| **Not part of it** | Whether the reason is true, whether somebody has read the answers, writing the note |
| **Dangerous** | N1, N2: a note would count for something it was not written for |

## Calls

| Call | Sum |
|---|---|
| `node sum.mjs text "<text>"` | sha256 of the text as UTF-8, word for word: blanks at the ends, line ends and signs stay as they are. For a gap the caller leaves out `gap/` |
| `node sum.mjs case <order.json> <closed.json> <case id>` | JSON `{ "case", "key" }`. `case`: sha256 of `JSON.stringify(case)`, the case from `cases.json`. `key`: sha256 of `JSON.stringify([right_choices, never_choices, risk])`, with `pairWeights` as the fourth entry if the case has them. Spacing and line ends of the file do not matter, the order of the fields does |
| `node sum.mjs hand <order.json> <closed.json>` | sha256 of the lines `<file name>:<sha256 of the file>`, sorted, each with `\n` at its end, for all files in `runs/` with the present `nodeDigest`, `inputSum`, `model` and `effort` |

- **The answers that count** (`hand`): `nodeDigest` and `inputSum` are calculated as in `tests/marking/card.md` from the adapter and the cases of today; `model` is `models.node` of the order, `effort` that of the order, `medium` if left out. Not counted: answers to another text, situation, model or effort, answers of cases that are not in the set, `runs/failed/`, and files that end in `.tmp`. The sum of a file is that of its bytes.
- **Paths** in the order that are not absolute count from the folder of `order.json`.
- **Output:** on the standard output, exit code 0. For `text` and `hand` other words may stand beside the sum, for example the number of answers, but no second sum (G).

## Errors

On the error output, in a sentence and without the trace of the program; no sum anywhere; exit code not 0 (`interface.md` has 2 for "could not run"). The wording is free, but it says **which thing** is at fault:

| When | Names |
|---|---|
| no command, or an unknown one | the command or the calls that exist |
| `text` without a text, or only blanks; more than one word after `text`, because the quotation marks are missing and the blanks between are lost (settled reading) | `text` |
| the order or `closed.json` is missing or damaged | `order`, `closed` |
| `closed.json` belongs to another order | `another order` |
| `cases.json` is missing or damaged | `cases` |
| `case`: no case with this id, or two. `hand`: two cases with one id (settled reading) | `case` |
| a file in `runs/` is damaged | `runs` or `answer` |
| no answer counts today: a signature for nothing (settled reading) | `answer` |

An error of the system is never passed on as it is, because its text names the closed folder.

## Examples

- **Right:** an answer is saved after the note was written: `hand` now gives another sum, and the note no longer counts.
- **Wrong:** the situation of a case was mended, and `hand` still counts its old answers.
- **Wrong:** `closed.json` of another order is given, and `case` gives the sum of a case with the same id there.
- **Borderline:** `cases.json` was saved again with other line ends and spacing, the content is the same: the same sum.
