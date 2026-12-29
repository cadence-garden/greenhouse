# Intention card: `hand-out` and `state`

Test Author, version 1. **Draft 6, 2026-12-27** (new: `READY WITH EXCUSES`, also for faults under `open`; draft 4: released lines, `import` lines of Node, a missing file; draft 3: points without a number). No AI node. Forms: `interface.md`. Built by one session, tested by another.

| Field | Value |
|---|---|
| **Who and why** | The builder gets the contract and nothing that shows a program; whoever ordered the tests sees at any time where they stand |
| **Input** | A folder in any state |
| **Result** | `hand-out`: `handed-out/` and `report.json`. `state`: the lines below, on the standard output |
| **Must** | M1. `handed-out/` holds exactly `card.md`, `cases.json`, `describe.mjs`, `kit.mjs`, all `*.test.mjs`, all `*.help.mjs`, `sums.json`, each byte for byte. M2. The tests run there without the rest of the folder. M3. `state` calculates everything anew from the files. M4. `state` says the first word that fits (`interface.md`), then gaps, places by status, questions, disagreements. M5. `hand-out` again with the same content changes nothing; after a stop it finishes the work |
| **Must never** | N1. **`reference.mjs` or `faults.mjs` in `handed-out/`,** also not under another name, as a link, or inside another file. N2. `list.md`, `questions.md`, `proof.txt`, `proof.json`, `receipt.md`, `report.json`, tasks or answers there. N3. Anything handed out before `READY`. N4. `READY` or `PROVED` for files that changed since the proof or since the look of the second reader. N5. `state` changes a file. N6. A half-filled `handed-out/` looks finished |
| **When in doubt** | D1. A file cannot be read, or `proof.json` is damaged: `NOT PROVED`, with the name of the file. D2. A file that is not named above lies in `handed-out/`: error |
| **Not part of it** | Sending the folder; judging the work of the builder |
| **Dangerous** | N1, N3, N4 |

## How

- The list of files is a list of what **may** go, never of what may not.
- **Content:** a file that names `reference.mjs` or `faults.mjs` stops the call. So does one that holds a whole line of more than 40 signs of `reference.mjs`, already the first one, compared without the blanks at its ends. Three kinds of lines never stop it: a line that `card.md` has too; a line of nothing but `import` that loads only from `node:`; a released line.
- **Released lines:** `export const harmless = [{ line, reason }]` in `describe.mjs`, word for word, both not blank. An entry with a blank line or reason is an error of `describe.mjs`: `make` breaks off, `state` says `NOT PROVED` with the name of the file. It releases only this line, never a copy of the whole file and never the name of one. `make` shows each to the second reader in `list.md`, `state` says `released line: <line>: <reason>`, and the builder finds them in `describe.mjs` and in `report.json` under `released`. An entry that is no such line of the reference, or that no other place of the files needs, is told by `state`: `harmless names a line that stands nowhere: <line>`. It is not red.
- `sums.json` is written last (N6). A folder without it is not finished.
- `READY`: PROVED, and the last answer of `reader` holds the sum of today's `sums.json` and no finding.
- **`READY WITH EXCUSES <number>`** (decided 2026-12-27) stands in place of `READY` if `same` or `open` in `faults.mjs` holds one or more entries. The number counts both. Right below it: `reasons not checked by a program`, then one line for each entry, first all of `same`, `excuse <number>: <reason>`, then all of `open`, `open question <number>: <question>`, each in the order of `faults.mjs`. **One count runs over both kinds:** with one of each `excuse 1: …`, `open question 2: …`. Line breaks in a text become blanks. The names of the entries are not shown, because they quote the reference.
  - `hand-out` goes through and prints `READY WITH EXCUSES <number>: reasons not checked by a program` before its own line. `report.json` holds `excuses: { note: "reasons not checked by a program", reasons: ["…"] }` for `same` and beside it `openQuestions: ["…"]` for `open`, each only if it is not empty. Exit codes as for `READY`.
  - **A blank entry,** or one that is not a text, counts as not given: `NOT PROVED`, below it `not proved: faults.mjs: excuse <number> is blank` or `not proved: faults.mjs: open question <number> is blank`, and nothing is handed out. `prove` refuses it too.
  - If `prove` said `NOT PROVED`, `state` says that. Without an entry in either all is as before.
- **`cannot` counts as red until the second reader has read the reasons.** The rule for `READY` gives this already: the reasons lie in files of `sums.json`, and the answer of `reader` must hold the duty `cannot`. A new or changed reason changes the sum, so it has to be read again. Until then `state` says at best `PROVED, READER OPEN`, and below it `cannot: <number>, not read yet`.
- **Points without a number** (`interface.md`, "How a place is filled"): `state` tells only how many are not named in `lines`, as `points without a number: <number>`, and not each one among the gaps. They are not red. The second reader gets all of them in `gaps`, the named ones too, before `READY`; one that demands something no case tests is a finding, and a finding prevents `READY`. `gaps` in `report.json` holds them all.

## Errors, word for word

`not ready: <what state says>` · `would show the reference: <file>` · `strange file in handed-out: <file>` · `already handed out with other content: <file>` · `needs a file that is not handed out: <file>: <path>` (M2: a file loads another one of the folder that does not go along)

## `report.json`

`{ card, orderedBy, answerTo, cases: { made, own }, places: { filled, cannot, asked, signed }, gaps, questions, released, faults, sums }`; `places` as numbers, `cannot` and `signed` also as a list with their reasons under `places.reasons`: `{ cannot: [{ place, reason }], signed: [{ place, reason }] }`, `released` as `[{ line, reason }]`, empty if there is none, `faults` as in `proof.json`.

## Example

`state` after the proof: `PROVED, READER OPEN`, below it `places: 14 filled, 1 cannot, 1 asked`. One letter in `describe.mjs` is changed: `NOT PROVED`. **Wrong:** `world.help.mjs` loads `./reference.mjs` for a right answer, and the folder goes out. **Borderline:** a helper calculates a digest in the same way as the reference, in one line that stands on the card: allowed.
