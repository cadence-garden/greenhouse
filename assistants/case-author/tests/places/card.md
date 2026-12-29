# Intention card: `card` (check of the form) and `places`

Case Author, version 1. **Draft 6, 2026-12-27** (new in 6: `M2B.`, `MN4.` and `m2.` at a beginning are told. Afterwards only a table of examples was added; no rule changed. New in 5: more forms are told as `named but not read`; a line without a text is a gap; what begins like a numbered line inside a code block is a gap; `isConfirmed`. New in 4: any words behind the sign inside an open block are an error. New in 3: the weight `by case`; an id only mentioned at the end of a sentence. New in 2: `M1: `; ids named but not read; gaps are places; `marked`; `cannot` is read by somebody else; `reader` gives lists; blocks not closed or almost right). No AI node. Forms: `interface.md`.

| Field | Value |
|---|---|
| **Who and why** | A Case Author who begins with a confirmed node card. The program finds every place that needs a case, so that gaps show before the first run and nobody has to remember them |
| **Input** | `order.json` (only its fields `card` and `out` are read here) and the card file it names |
| **Result** | `card.json` and `places.json` in the folder `out` of the order |
| **Must** | M1. Every numbered line of the card gets its places (table below). M2. Every field, value and weight of the fixed form gets its places, in the order of the table. M3. What the card leaves out is named as a gap and gets a red place, never a guess. M4. The same card gives the same files, byte for byte; `start` again changes nothing. M5. After a stop at any point, `start` again finishes the work. M6. Every place has one status: `filled`, `claimed`, `cannot`, `asked`, `signed` or `empty`. M7. A line with a question under `open` gets the status `asked` by itself; nothing else gives this status. |
| **Must never** | N1. A place is lost without a word. N2. An empty or only claimed place counts as filled. N3. Work begins on a card that is not the confirmed one of the order. N4. A file that is there gets other content. N5. A gap is filled by a guess. N6. After an error, a file of this call is there. N7. A place "read by hand" or a gap counts without a signature. N8. A block that is never closed, or a fixed form not written as agreed, takes something away without a word. N9. A "cannot happen" counts before somebody else has read the reason. |
| **When in doubt** | D1. The form is there, but not as agreed: an error, not a card without a form. D2. A line stands twice: one line and a gap. D3. No fixed form: only the numbered lines and the `always` places, and the gap `no fixed form: only the numbered lines have places`. D4. `reader`, `marked`, `cannot` or `signed` has another form than agreed: it counts as not there, so the place stays red. |
| **Not part of it** | Writing cases, marking, drawing the held-out part; whether the card is right; the AI part of `card` (version 2) |
| **Dangerous** | N1, N2, N3, N7, N8, N9 |

## The confirmed card

`order.card` = `{ "path": "<file>", "sha256": "<64 hex>", "confirmed": { "by": "<name>", "source": "<file>:<line>" } }`.

- The program reads the card file, and its sha256 must equal `sha256`.
- The line `source` names must be exactly `confirmed: <sha256>`, so that a program can check the confirmation and nobody has to judge it.
- Anything else is `card not confirmed`, also when `confirmed`, `by` or `source` is missing or blank, or the file or the line is not there.
- **Paths** in the order that are not absolute count from the folder of `order.json`. The folder `out` is made if it is not there. Line ends `\r\n` are read like `\n`; the sha256 is that of the file as it lies there.
- A field `heldOut` in the order is the error `order not as agreed: heldOut` (`interface.md`). Other fields belong to other units and are passed over.

## Numbered lines

The same rules as in the Test Author:

- **`M1. ` or `M1: `** anywhere in the prose: one capital letter, one or two digits, full stop or colon, then a blank or the end of the line, not in the middle of a word. Or a table cell at the beginning of a row that holds only the id (`| M1 |`); its text is the whole next cell, and an id inside that cell is no line of its own.
- **The text goes on in the next lines of the file,** up to the next id, an empty line, a line of dashes, a new list point (`-`, `*`, `+`, `1.` or `1)` and a blank), a table row, a heading or fenced code; the lines are joined with one blank each. In a table it ends with the cell. A heading is one line. Blanks at its ends do not belong to it.
- **An id that the prose names, but that was not read as a line anywhere,** is a gap, `line <id> named but not read`, once for each id, written as it stands there. Named is more than what can be a line: one capital letter of any alphabet, any number of digits, and perhaps one small letter behind them, with no other letter or digit beside it; signs such as `_`, `*`, `(` or `|` may stand beside it. So these are told: `(see M9)`, `| M9, M10 |`, `M100. b`, `M2a. b`, `\u041c2. b` with a Cyrillic letter that looks like an `M`, `_M2._ b`, and M2 in `| M1 | One. M2. Two. |`. It may be a false alarm, such as `R1` in an example; then somebody signs it.
- **At the beginning of a paragraph, a list point, a heading or a table cell still more is named:** one or two letters, large or small, any number of digits, and perhaps one letter behind them, if a full stop or colon follows that no letter or digit follows, or if the paragraph, point, heading or cell holds nothing else. Only signs, blanks or the number of a list point may stand before it. So `M2B. b`, `MN4. b` and `m2. b` are told in the same gap, in the order of the card. In the middle of a sentence they are not told, because such words are ordinary there (`in v2. Then`); that is also so for a line of the file that goes on with a paragraph.
- **A line without a text** is a line with an empty text and the gap `line <id> has no text`: `| M1. | Shut |`, or `M1:` with its content in list points.
- **Nothing inside fenced code counts,** its first and last line included. A block begins with three or more `` ` `` or `~` at the beginning of a line, at most three blanks before them, and ends with a line that holds only the same sign, at least as often. A line that begins with `` ``` `` and has another `` ` `` behind it is a sentence.

- **What begins like a numbered line inside a code block** is no line, but the gap `<id> stands inside a code block`, once for each id, also if the line stands elsewhere: so nothing vanishes when the end of a block was forgotten and a later block closes it. It begins so if the line of the file, or a cell of a table row, begins with an id as in "Named" above, with only signs, blanks or the number of a list point before it, and has a full stop or colon behind it that no letter or digit follows, or holds nothing but the id. An example in a block may be a false alarm; then somebody signs it.
- **An id with nothing behind it** ("because of M7.", nothing more on this line or in the text that goes on) is no second line if the line stands elsewhere with a text. If it has no text anywhere, it is one line without a text, however often it is mentioned. With text behind it, it is a second line and gives the gap `line M7 stands twice`.

**Told or not, by example** (each one on a card whose only line is M1):

| | Where | Text | Gap |
|---|---|---|---|
| told | in a sentence | `One (see M9).` | `line M9 named but not read` |
| told | three digits | `M100. Keep it.` | `line M100 named but not read` |
| told | one small letter behind | `M2a. Keep it.` | `line M2a named but not read` |
| told | at a beginning: a capital letter behind, two letters, a small letter | `- M2B. Keep it.` | `line M2B named but not read` |
| told | at a beginning: a capital letter behind, two letters, a small letter | `SN1. Keep it.` | `line SN1 named but not read` |
| told | at a beginning: a capital letter behind, two letters, a small letter | `\| **Must** \| m2. Keep it. \|` | `line m2 named but not read` |
| told | a cell that holds only the id | `\| p3 \| a passage \|` | `line p3 named but not read` |
| told | in a code block | `N1. Never.` | `N1 stands inside a code block` |
| told | in a code block | `\| **Must** \| N1. Never. \|` | `N1 stands inside a code block` |
| not told | an ordinary word in a sentence | `New in v2. Then more.` | nothing |
| not told | an ordinary word in a sentence | `It uses SN1. and M2B. too.` | nothing |
| not told | an ordinary word at a beginning, no full stop or colon behind it | `v2 is old.` | nothing |
| not told | a letter or digit right behind the full stop | `v2.1 is new.` | nothing |
| not told | three letters or more | `Row4. The next one.` | nothing |
| not told | two letters behind the number | `M2ab. Keep it.` | nothing |
| not told | a sub number of a line that is there | `M1.1. Keep it.` | nothing |
| not told | in a code block, not at the beginning | `see N1.` | nothing |
| not told | in a code block, not at the beginning | `N2 = 4` | nothing |

**Every line gets a number of its own:** a sub number such as `M1.1.` is no line and gets no places.

An **open question** for a line: the fixed form's `open` names it.

## The fixed form on the card

One fenced block whose first line is exactly ` ```json form `:

```json
{ "fields": {
    "kind": { "kind": "choice", "values": ["errand", "thanks", "news"], "empty": false },
    "words": { "kind": "quote", "empty": false },
    "note": { "kind": "sentence", "empty": true } },
  "weights": [ { "field": "kind", "right": "errand", "instead": "news", "weight": "dangerous", "why": "an errand disappears" } ],
  "refuses": [ "words that do not stand in the passage" ],
  "open": { "M6": "which one holds when both are written in one message?" } }
```

| Word | Content |
|---|---|
| `fields` | name → `kind` (`choice`, `quote`, `refs`, `sentence`, `list`), `values` (only for `choice`, at least one), `empty` (may it be empty: `true` or `false`). At least one field. Optional, never a gap: `min` and `max` (whole numbers ≥ 0, `min` ≤ `max`, only for `list` and `refs`: how many entries), `refersTo` (the name of another field of the kind `list` or `refs`: every value must stand there), `in` (the name of a field of kind `list`: this field lies in each of its entries; that list has no `in` itself), and `like` (not for `choice`: how the value is written, any JSON but `null`, only the form) |
| `weights` | rows `{field, right, instead, weight, why}`; `weight` is `dangerous`, `ordinary` or `by case`; `field` names a field; for a `choice`, `right` and `instead` are among its `values` |
| `refuses` | what the program after the node refuses, so that no case tests it: texts |
| `open` | line id → question. The id must be a numbered line of the card |

`[]` or `{}` says "there is none"; for `fields` this is an error, because there is at least one. **A word left out of the form, or `empty` left out of a field, is a gap. Every other word left out of a field or a weight** (`kind`, `values` of a `choice`; `field`, `right`, `instead`, `weight`, `why`) **is the error `fixed form: wrong type <path>`.** **`by case`** says that the same mix-up is dangerous in one case and ordinary in another; then the key of each case says which. The pair has one place as any other, and no gap of the card. This unit does not see the keys: a case of such a pair that says nothing is told by `problems` of `marking`. A name begins with a letter, has at most 80 characters, no `/`, no line break, and no blank at its ends.

## `places.json`

`{ "card": "<sha256>", "places": [{ "id": "…", "kind": "…", "what": "…" }] }`. `what` is one sentence for the reader. A place of a line that `open` names also has `"open": "<question>"`. Order: the kinds in the order of this table; inside a kind, the order of the card.

| `kind` | `id` | One for each |
|---|---|---|
| `line` | `line/M1/plain`, `line/M1/near` | line `M…` or `N…`: a plain case and its near miss |
| `doubt` | `doubt/D1/missing`, `doubt/D1/contradictory` | line `D…`: something missing, something contradictory |
| `other-line` | `line/U1/plain` | a line of any other letter |
| `answer` | `answer/kind/errand/right`, `answer/kind/errand/tempts` | value of a `choice` field: one case where it is right, one where it tempts and is wrong |
| `weight` | `weight/kind/errand/news` | row of `weights`: exactly this mix-up is possible |
| `wrong` | `wrong/words/missing`, `/too-much`, `/other-place`, `/shortened` | field: the four answers wrong in one thing only (gap 7). A `choice` field has only `missing` and `too-much` |
| `count` | `count/refs/too-few`, `/min`, `/max`, `/too-many` | field with `min` or `max`: one too few (only if `min` ≥ 1), exactly `min`; exactly `max`, one too many. Only those of the given bounds |
| `refers` | `refers/refs/not-there` | field with `refersTo`: a value that does not stand in the named field |
| `hand` | `hand/note` | field of the kind `sentence`: read by hand, red until signed |
| `always` | `always/order-in-text`, `always/other-form` | always: an order to the node inside the text; the same facts in another form |
| `gap` | `gap/line M1 stands twice` | entry of `gaps`, word for word: red until the card is completed or somebody has signed it |

## `card.json`

`{ "sha256", "lines": [{ "id", "text" }], "form": <the form or null>, "open": { … }, "gaps": [ … ] }`

## Statuses

`statusOf(places, { cases, reader, marked, cannot, asked, signed })`; what is left out counts as "there is none":
- `cases`: `[{ id, places: [place id] }]`.
- `reader`: case id → list of the lines the second reader names as deciding (`deciding` in `second-reader`).
- `marked`: place id → `true`, from `node.marked(cases)` of `marking`. Only exactly `true` counts.
- `cannot`: place id → `{ reason, by, readBy }`. `readBy` is the name of somebody else who has read the reason; left out or blank: nobody yet. Whether he has read the present reason, `state` checks before it hands the name on.
- `asked`: place id → question. **It changes no status** (`tests/state/card.md`): only a question under `open` on the confirmed card does.
- `signed`: place id → `{ by, sha256 }`, only for `hand` and `gap` places. `by` is not blank, `sha256` has 64 small hex signs. For a `hand` place it is the sum of the answers read; `state` compares it. For a `gap` place it is the sha256 of the text of the gap (the id without `gap/`), and `statusOf` compares it itself.

| Status | When |
|---|---|
| `filled` | a case names the place, and: for `line/…` and `doubt/…` places (also of the kind `other-line`), the line of the place stands in `reader` for this same case; for `answer`, `weight`, `wrong`, `count` and `refers` places, `marked` says `true`; for `always` places, nothing more |
| `claimed` | a case names the place, but what else `filled` needs is missing; or it stands in `cannot` with a reason and `by`, and nobody else has read it (`readBy` left out, or the same name as `by`, blanks at the ends and capitals not counted) |
| `cannot` | it stands in `cannot`, and somebody else has read the reason |
| `asked` | its line stands under `open` on the card (the place has the field `open`) |
| `signed` | a `hand` or `gap` place with a good entry in `signed` |
| `empty` | none of these |

**Green are only `filled`, `cannot`, `asked` and `signed`. `empty` and `claimed` are red.**

**Problems, word for word.** A place with a problem counts as empty, so it stands only there:

| Text | When |
|---|---|
| `unknown place: <place id>` | named in `cases`, `marked`, `cannot`, `asked` or `signed`, but not in `places`; once for each |
| `unknown case: <case id>` | in `reader`, but not in `cases` |
| `two statuses: <place id>` | two of these: a case names it, it stands in `cannot`, it has a question under `open` |
| `no reason: <place id>` | in `cannot` without `reason` or `by`; in `signed` without `by`, with a wrong `sha256`, or for a gap with the sum of another text |
| `only a signature counts: <place id>` | a `hand` or `gap` place named by a case or in `cannot` |
| `cannot be signed: <place id>` | any other place in `signed` |

## Gaps, word for word, in this order

`no numbered line` · `line <id> stands twice` · `line <id> has no text` · `line <id> named but not read` · `<id> stands inside a code block` (first all of the first kind, then of the second, and so on, each in the order of the card) · `no fixed form: only the numbered lines have places` · `form: <word> not named` (`fields`, `weights`, `refuses`, `open`) · `field <name>: empty not named`

## Errors, word for word

| Text | When |
|---|---|
| `no order: <file>` · `order not as agreed: <field>` · `order not as agreed: no JSON` | the order |
| `no card: <file>` · `card does not match the order` · `card not confirmed` | the card |
| `already there with other content: <file>` | a result file is there and differs |
| `fenced code not closed: line <number>` | a block is open at the end of the card, or a line with the same sign, at least as often and with at most three blanks before it, has any words behind it inside the block, such as `` ```js example `` or `` ``` not the end ``. Otherwise the numbered lines up to there would vanish without a word. To show such a line inside a block, begin the block with more signs or with the other sign. The number is the line of the file where the open block begins, from 1 |
| `fixed form: not as agreed, line <number>` | the first line of a block, also in a quotation or a list point, names `json` and `form` in any writing, but is not exactly `` ```json form ``; or another block holds a JSON record with `fields` or `weights` at the top. The number is that of its first line |
| `fixed form: no JSON` · `fixed form: more than one` · `fixed form: a name stands twice` (in one record of the JSON) · `fixed form: unknown word <path>` · `fixed form: wrong type <path>` · `fixed form: name not allowed <path>` · `fixed form: unknown field <path>` · `fixed form: unknown value <path>` · `fixed form: unknown line <path>` · `fixed form: no list "<name>" <path>` · `fixed form: a list in a list "<name>" <path>` · `fixed form: wrong bounds <path>` (`min` > `max`) · `fixed form: stands twice <path>` (a value repeated in `values`, or the same `field`, `right` and `instead` in two rows of `weights`) | the form |

**Which text for which fault:** another JSON type, a word left out of a field or weight, an empty `values` or `fields`, a blank question, a `min` or `max` that is no whole number ≥ 0: `wrong type`. A `kind` or `weight` that is not in the list, `right` or `instead` that is not among the `values`, `refersTo` to a field of another kind: `unknown value`. `field` or `refersTo` to a field that is not there, or to itself: `unknown field`. `values`, `min`, `max` at a kind that has none, or `like` at a `choice`, also when it is `null`: `unknown word`. `in` that is no text, or `like` that is `null`: `wrong type`. `in` that names a field that is not there, the field itself, or a field that is no `list`: `no list "<name>"`. `in` that names a list that has an `in` itself: `a list in a list "<name>"`. `<path>` is, for example, `fields.words.kind`, `fields.words.in`, `weights[0].why`, `open.M7`.

The first error ends the call, and no file of this call remains (N6). A test looks for the beginning of the text.

## Interface

`import { readCard, placesOf, statusOf, start } from "<SUBJECT>"`; `<SUBJECT>` is `../../units/places.mjs`. All are ordinary functions, not `async`.

| Call | Result |
|---|---|
| `readCard(text)` | the content of `card.json` without `sha256` |
| `placesOf(card)` | the list `places` |
| `statusOf(places, filling)` | `{ filled, claimed, cannot, asked, signed, empty, problems }`: lists of place ids in the order of `places`, and a list of texts |
| `isConfirmed(orderFile)` | `true` if order, card and confirmation pass now what `start` asks of them (section "The confirmed card"), for the card as it lies there now; in every other case `false`, never an error: the card has changed since, the line is missing or names another sum, a file cannot be read. It does not look at the fixed form or into `out`, and writes nothing |
| `start(orderFile)` | `{ places: <number>, gaps: [...] }`; `card.json` and `places.json` are written into `out`. An error is thrown with its text |

**Writing:** each file whole under its own name with `.tmp` at the end, flushed, then put in place without replacing anything. A `.tmp` file left by a stop never counts and never blocks; after the next `start` it is gone.

## Example

A card with `M1.`, `N1.` and `D1.`, and a form with one `choice` field of two values, one `quote` field, one `sentence` field and one weight. It gives 24 places:
- 4 `line` and 2 `doubt`;
- 4 `answer` and 1 `weight`;
- 10 `wrong`: 2 for the choice field, then 4 each for the other two;
- 1 `hand` and 2 `always`.

No gap. **Borderline:** `"open": {"M1": "…"}`: the two places of M1 are `asked` without any case. **Borderline:** the word `refuses` is left out: 25 places, the last one `gap/form: refuses not named`; it is red until it is signed. **Wrong:** a case names `line/M1/plain`, the second reader says N1 decides, and the place is reported `filled`: it is `claimed`. **Wrong:** a case names `wrong/words/shortened`, `marked` does not hold it, and it is `filled`: it is `claimed`.
