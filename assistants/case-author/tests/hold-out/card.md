# Intention card: `hold-out`

Case Author, version 1. **Draft 6, 2026-12-30** (new in 6: `readOrder` checks and gives `tryGuessing`. New in 5: the place by another way, see "The place in the copy"). No AI node. Forms: `interface.md`. Points marked (G) are guesses.

| Field | Value |
|---|---|
| **Who and why** | A part of the cases must stay unknown to the builder; otherwise the node is built for the cases and not for the rule. The program draws this part, so that nobody writes or picks a case "for the held-out part", and it makes the copy for the builder |
| **Input** | `closed.json`, `cases.json`, the earlier draws, the folder `out` |
| **Result** | a new file in `draws/`; the folder `out/handed-out/<number>/` |
| **Must** | M1. About 40 % of the cases are drawn, never more than wanted. M2. Both halves of a pair are always on the same side. M3. Every line that has a case keeps an open one. If that is impossible, the line is named in `uncovered`. M4. The same cases, the same word and the same earlier draw give the same draw. M5. A used-up case, with its other half, becomes open, and its place counts as owed until a new case fills it. M6. The copy for the builder holds the files named in `interface.md`, only open cases, and their sums. M7. Every copy is searched for held-out ids, texts and the place before it gets its name. |
| **Must never** | N1. A held-out case, its id, a part of its text or the place of the closed folder is in the copy, in an answer or in an error text of this unit. N2. A case that was open once is drawn later. N3. A draw or a copy that is there gets other content. N4. A half-made copy has the name of a finished one. N5. An answer of this unit names the lines in `uncovered` or gives more than numbers about the held-out part. |
| **When in doubt** | D1. The search finds something: no copy, an error with the file and the kind (`id`, `text`, `place`), never with what was found. D2. Too few cases may be drawn: fewer are drawn, and the answer says how many are missing. D3. A text of a held-out case stands word for word in the card, in the situation of an open case, or as the whole `reason` of an open case: this is shared by right and no finding. Anywhere else a whole sentence of a held-out situation is a finding, also inside a longer text. |
| **Not part of it** | A lock against somebody who looks for the files; finding an idea retold in other words; writing new cases; deciding that a case is used up |
| **Dangerous** | N1, N2 |

## The draw

1. **Groups:** the cases with the same `pair` are one group; a case with `pair: null` is one alone.
2. **`wanted`** = 40 % of all cases, rounded to the nearest whole number, a half upwards. With replacements owed, at least `held now + owed`.
3. **Lines of a case:** every `X` in its places `line/X/…` and `doubt/X/…`.
4. **What stays:** what is held out stays held out. What was in an earlier draw and is not held out stays open for ever (N2).
5. **New half of an old pair:** goes to the side of the half that is already there. If one half was open once and the other is held out (a half that disappeared and came back, a changed `pair`), both are open; the held-out one counts as used up.
6. **Order of the other new groups:** by sha256 of `word`, a line break, and the sorted ids of the group joined by line breaks.
7. **Going through them once in this order:** a group is taken if the number held out stays within `wanted`, and every line that has a case keeps an open one. Otherwise it is open.
8. `owed` is lowered by the number of cases newly held out by step 7, not below 0. `uncovered`: the lines that have a case but no open one, sorted. It can happen by step 5, or when the open cases of a line were taken out.

**Nothing new:** if the cases are the same as in the last draw and no pair is torn, `draw` writes nothing and gives its numbers again. A mended `pair` that joins a held-out and an open case leads to a new draw: step 5 opens both, and each held-out one is owed.

A case that disappears from `cases.json` is no longer held out and no longer counted; in `used` it stays. An id that comes back is treated as one that was open (N2).

## Used up

`useUp` makes a held-out case and its other half open, adds each to `used`, and raises `owed` by their number. It writes a new draw. The case is not in the next copy by itself: `handOut` makes a new one.

## Interface

`import { chooseHeld, draw, useUp, handOut, makeClosed, readOrder } from "<SUBJECT>"`; `<SUBJECT>` is `../../units/hold-out.mjs`. Ordinary functions, not `async`. `closed` is the path of `closed.json`; `now` is a function that gives UTC text with milliseconds.

| Call | Result |
|---|---|
| `chooseHeld({ cases, word, before })` | the calculation alone, no file. `before` is the content of the last draw or `null`. Result `{ held, wanted, owed, uncovered }`; `held` sorted. Only for the program inside: it names ids |
| `draw({ closed, now })` | `{ held: 4, of: 10, wanted: 4, missing: 0, owed: 0, uncovered: 0 }`: only numbers. `missing` = `wanted` less `held`, not below 0 |
| `useUp({ closed, caseId, why, by, now })` | the same numbers, after it |
| `handOut({ closed, orderFile })` | `{ number: "001", folder, heldOut: "4 of 10", files: 7 }` |
| `makeClosed({ orderFile, folder, file, word })` | writes `closed.json` as `file` and makes the closed folder. `word` may be left out: then it is random. It never replaces a file and refuses one inside `out`. Only for the keeper |
| `readOrder(orderFile)` | `{ sum, card, cardSum, out, model, effort, tryGuessing }` for the other units. `tryGuessing` is always `true` or `false`; without the field in the order it is `false` |

- `handOut` takes the card and `card.json`, `places.json` from the order and `out`. If the last copy already has exactly this content, it gives that one again.
- `cases.mjs` in the copy is this one line: `import { readFileSync } from "node:fs"; export default JSON.parse(readFileSync(new URL("cases.json", import.meta.url), "utf8"));`

**Errors, by their beginning:** `order not as agreed: tryGuessing` (the field is there and neither `true` nor `false`; `makeClosed` says it too and writes nothing) · `no closed file` · `closed file not as agreed: <field>` · `closed.json belongs to another order` · `the closed folder and out lie in each other` · `no cases` (no file, or an empty list) · `cases not as agreed: <what>` (without an id) · `no draw yet` (`useUp`, `handOut`) · `cases changed since the draw: draw again` (`handOut`, when the ids are not those of the last draw) · `pair torn: draw again` (`handOut`, when a pair mended since the last draw joins a held-out and an open case) · `not held out` (`useUp`) · `the copy shows a held-out case: <file>, <kind>` · `draw damaged: <number>` (every draw is looked at, not only the last one).

**An error of the system** (a folder that is a file, a file that cannot be written) is never passed on as it is, because it names the closed folder. Its own text is free.

## The place in the copy

**An absolute path in a file of the copy that leads to the closed folder is a finding, however the folders above it are written:** by a link, in a short Windows name such as `RUNNER~1`, with either kind of slash, doubled backslashes as in JSON, blanks, other capitals where the system allows them, and on Windows also as `/c/folder`. A slash after the name is not needed.

- **The name alone is no finding.** With a closed folder called `closed`, a card may say "open/closed". The program looks up on the disk where a path leads.
- **Where the name ends:** a letter or a digit after it, also behind hyphens or lines (`closed-doors`, `closed_old`), makes it another name. Anything else ends it. So a path by another way to something beside the folder whose name goes on with a dot or a blank (`closed.old`, `closed doors`) is a finding too: it cannot be told from "closed.Then go on", and a copy too few does less harm than the place in a copy.
- **A path that cannot be looked up** does not lead to the closed folder, because that one is there. It is no finding, and no error of the system is passed on.
- **As before:** the full path as written in `closed.json`, and the name with a slash after it, are findings without a look at the disk.
- **Not covered:** a short name of the closed folder itself (`SECRET~1`) or a link to it with another name; a relative path without a slash after the name; the network form (`\\localhost\c$\...`); a path without its drive letter (`\Users\...`) when the program runs on another drive; a path that is not written out, such as `~/folder`, `%TEMP%\folder` or `%20` for a blank.

## Examples

- **Right:** 10 cases: 3 pairs, 4 alone; each line has at least three cases. `wanted` is 4: for example one pair and two alone. The answer: `held: 4, of: 10`.
- **Wrong:** M3 has only one case, and it is held out. The error text says `c-1a2b3c is not held out`.
- **Borderline:** all cases belong to pairs, and `wanted` is 5: 4 are drawn, `missing: 1`.
- **Borderline:** M3 has only the two cases of one pair: this pair is always open.
- **After a break:** the program is stopped while it makes the copy. No folder has the name `001`; the next call makes it.
