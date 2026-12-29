# Intention card: `card` and `places`

Test Author, version 1. **Version 1.0, 2026-12-27** (new: the answers to the questions of the tester; points without a number; findings of the acceptance). What is found later goes into 1.1, unless it is dangerous. No AI node. Forms: `interface.md`. Built by the writer of this card, tested by another session.

| Field | Value |
|---|---|
| **Who and why** | A Test Author who begins with a card. The program finds what needs a case, so that nobody has to remember it |
| **Input** | A folder with `order.json` and `card.md` |
| **Result** | `card.json`, `places.json`, `kit.mjs`, `watch.help.mjs` |
| **Must** | M1. Every numbered line of the card gets one place. M2. Every field, cell, condition, stop, repeat, other content and error text of the fixed form gets one place, in the order of `interface.md`. M3. What is left out of the form is named as a gap and gets a red place; a point without a number is named as a gap. M4. The same card gives the same files, byte for byte; `start` again changes nothing. M5. After a stop at any point, `start` again finishes the work. M6. For each place the status is `filled`, `cannot`, `asked`, `signed` or `empty` |
| **Must never** | N1. A place is lost without a word. N2. An empty place counts as filled. N3. Work begins on a card that is not the one of the order. N4. A file that is there gets other content. N5. A gap is filled by a guess. N6. After an error, a file of this call is there. N7. A gap is filled by a case, by `cannot` or by `asked`. N8. A fenced block that was never closed, or a fixed form not written as agreed, takes something away without a word |
| **When in doubt** | D1. The form is there, but not as agreed: error, not a card without a form. D2. A line stands twice: one place and a gap. |
| **Not part of it** | Tasks, cases, proof; whether the card is right; races and parts of a text |
| **Dangerous** | N1, N2, N3, N7, N8 |

## Interface

`import { readCard, placesOf, statusOf, start } from "<SUBJECT>"`; `<SUBJECT>` is `program/start.mjs`. All four are ordinary functions, not `async`.

| Call | Result |
|---|---|
| `readCard(text)` | the content of `card.json` |
| `placesOf(card)`, `card` from `readCard` | the list `places` of `places.json` |
| `statusOf(places, { lines, caseIds, fields, places, cannot, asked, signed })` | `{ filled, cannot, asked, signed, empty, problems }`: five lists of place ids in the order of `places`, and a list of texts. `lines`, `places`, `cannot`, `asked` as in `describe.mjs`, `caseIds` all ids of cases, own ones (`N5-1`) and made ones (`N5 append: …`), `fields` the described fields as `chain.previous`, `signed` the reasons of the second reader by place id. What is left out counts as "there is none". A described field without a place, such as `dir`, is no problem |
| `start(folder)` | `{ places: <number>, gaps: [...] }`, and the files are written |

## Numbered lines

- `M1. ` or `M1: ` anywhere in the prose: one capital letter, one or two digits, full stop or colon, blank or end of the line, not in the middle of a word. New: also a table cell at the beginning of a row that holds only the id (`| U1 |`).
- The text goes to the next id, the end of the cell, or the end of the list point or paragraph, whichever comes first. **It goes on in the next lines of the file** up to an empty line, a line of dashes, a new list point, a table row, a heading or fenced code; the lines are joined with one blank each. A heading and a table row are one line; for `| U1 |` it is the next cell. Blanks at its ends do not belong to it.
- An id that is only mentioned at the end of a sentence ("because of M7.") is no second line, if the line itself stands elsewhere. With text behind it ("because of M7. Then more.") it is a second line and gives the gap `line M7 stands twice`; a program cannot tell the two apart.
- **An id of this form that the card names, but that was not read as a line,** is a gap (`(see M9)`, `| M9, M10 |`). It may be a false alarm, such as `R1` in an example; it is only reported.
- Nothing inside fenced code counts, its first and last line included. A block begins with three or more `` ` `` or `~` at the beginning of a line, at most three blanks before them, and ends with a line that holds only the same sign, at least as often. A line that begins with `` ``` `` and has another `` ` `` behind it is a sentence.
- **A point without a number** is a gap: every list point, table row and paragraph from which no numbered line was read. In 1.0 it is told and gets no place, because nearly every card has some.
  - A list point begins with `-`, `*`, `+`, `1.` or `1)` and a blank. It and a paragraph go on as far as the text of a numbered line does. A point under a numbered one is a point of its own.
  - Not told: headings (`#`), fenced code, the head of a table (the first row, if a line of dashes follows), and what has neither a letter nor a digit, such as a line of dashes. The section "Interface" is told like any other.
  - The gap names the first 60 signs: the lines joined, every run of blanks as one blank, without the sign of the list point and without the outer `|` of the row, no blank at the ends. Everything else, such as `**`, stays. An emoji is one sign. Two points with the same signs give the gap twice.
  - A point that only mentions a line ("because of M7.") is told. A paragraph that holds a numbered line is not told.
- **Vague words:** the list of today's `make.mjs`.

## Gaps, word for word

In this order; those of an object in the order of its words in `interface.md`:

`no numbered line` · `line <id> stands twice` · `line <id> named but not read` (in the order of the card) · `point without a number: <its first 60 signs>` (in the order of the card) · `no interface` · `no fixed form: states, stops and repeats have no places` · `<object>: <word> not named` (`fields`, `states`, `conditions`, `actions`, `errors`) · `<object>.<action>: writes not named` · `<object>.<action>: key not named` (only if it writes something; an action with neither word gives one gap, `writes not named`)

The gaps after `no fixed form` lie inside a form. Each of them is also a place `gap/<text>`, after all other places. The gaps before it are only reported.

## Errors, word for word

| Text | When |
|---|---|
| `no card: <folder>`, `no order: <folder>` | the file is missing |
| `order not as agreed: <field>` | missing, unknown, blank or of a wrong form; `order not as agreed: no JSON` if it cannot be read |
| `card does not match the order` | other sum |
| `already there with other content: <file>` | a file of the result is there and differs |
| `fenced code not closed: line <number>` | a block is open at the end of the card, or a line with the same sign, at least as often and with at most three blanks before it, has any words behind it inside the block, such as `` ```js example `` or `` ``` not the end ``. To show such a line inside a block, begin the block with more signs or with the other sign. The number is the line of the file where the open block begins, from 1 |
| `fixed form: not as agreed, line <number>` | the first line of a block, also in a quotation or a list point, names `json` and `form` in any writing but is not exactly `` ```json form ``; or an ordinary block holds a record with the word `objects` at the top, in any writing, also if it is no right JSON and begins with this word. Four or more blanks before `` ```json form `` give this error too, although they begin no block. The number is that of its first line |
| `fixed form: no JSON` · `fixed form: more than one` · `fixed form: a name stands twice` | the whole block |
| `fixed form: unknown word <path>` · `fixed form: wrong type <path>` · `fixed form: name not allowed <path>` · `fixed form: stands twice <path>` | one place, for example `chain.actions.append.wirtes` or `chain.states[2]`; the last one for an entry repeated in a list. `wrong type <path>` also tells a part that is missing in a field: `type`, `of` of a `list`, `fields` of a `record`, `values` of `oneOf`. `unknown word <path>` also tells a `key` that names no field: `chain.actions.append.key.previos`; if `fields` is left out, only the gap is told |

The first error ends the call. A test looks for the beginning of the text.

## Problems of `statusOf`, word for word

`two statuses: <place id>` · `unknown place: <place id>` · `unknown case: <case id>` · `no reason: <place id>` (blank text in `cannot`, `asked` or `signed`) · `only the second reader can sign a gap: <place id>` (a gap in `places`, `cannot` or `asked`) · `only a gap can be signed: <place id>`. A place with a problem counts as empty (N2).

## Example

The form in `interface.md`, on a card with the lines `M1. ` and `N5. `, gives 16 places: 2 `line`, 2 `field`, 6 `cell`, 2 `stop`, 1 `repeat`, 1 `other`, 2 `error`, and no gap if the card has an interface and no point without a number. `| **Source** | Wish of the reading room. |` gives `point without a number: **Source** | Wish of the reading room.` **Borderline:** `"writes": []` gives no stop, no repeat and no gap. Without the word `writes`: the same places and one more, red: `gap/chain.append: writes not named`. **Wrong:** `"wirtes": ["record"]` is taken as a gap; it is an error, because the stops would be lost.
