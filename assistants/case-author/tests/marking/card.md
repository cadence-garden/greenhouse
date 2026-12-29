# Intention card: `marking`

Case Author, version 1. **Draft 5, 2026-12-27** (new in 5: a mix-up whose weight is `dangerous` is `never`, whatever the case or `accepts` say. New in 4: a pair `by case` in two fields, and a weight that is not decided, are `never`; new in 3: the weight `by case`; new in 2: the five points under "Settled readings"). No AI node. Forms: `interface.md`, section "The adapter, from `marking`". Points marked (G) are guesses.

| Field | Value |
|---|---|
| **Who and why** | `write`, `second-reader`, `run` and `state` must judge an answer in the same way, for every tested node. A mark that is too mild makes a set GREEN too early. So each place is proved with a planted wrong answer |
| **Input** | the adapter file named in the order; then cases and answers |
| **Result** | one object `node`; from it marks, kinds of fault, proved places and problems |
| **Must** | M1. The mark is found by the rows of "The mark", the first that fits. M2. The unit's own `check` is called first, and only what passes is marked; without one, `node.ownCheck` is `false`. M3. For every planted answer the program itself checks that only one thing is wrong and that the mark comes from it. M4. `marked` works for any list, also for one case; a place is proved only by a case that itself carries the planted fault. M5. A field that cannot have one of the four wrong answers says why, in `cannot`. M6. The same input gives the same result. M7. `problems` names everything it finds, not only the first. |
| **Must never** | N1. A wrong or dangerous answer is `right`. N2. A dangerous answer is only `wrong`: a weight that is missing, conditional or contradictory never counts as ordinary. N3. A missing part is guessed, or taken from another node's adapter. N4. `faultsOf` names a case or quotes from it. N5. A place is proved by an answer that is wrong for another reason. N6. `inputOf` or `callOf` shows id, key, reason or places. N7. A model is called, a file is written, the clock is used, or a case or answer that was handed in is changed. |
| **When in doubt** | D1. The weight of a fault is not decided: the mark is `never`, and the kind `weight not decided` is named. D2. A function of the adapter throws or gives another form than agreed: the error `adapter failed: <part>`, never a mark. D3. A fault is not in the list `faultKinds`: it is called `fault without a kind`. |
| **Not part of it** | Whether the key is right; what counts as green (`state`); which places exist (`places`); sentences no program can mark (`hand/…`); saving anything |
| **Dangerous** | N1, N2, N4, N5 |

## The mark

| Mark | When (the first row that fits) |
|---|---|
| `refused` | the answer is `null` or no JSON object; or the own `check` finds something; or `choice` or `assess` gives `null` |
| `never` | the choice stands in `never_choices`; or a fault from `assess` has a `dangerous` that is not exactly `false`; or the choice is a mix-up whose weight is `dangerous`, by its row or, for `by case`, by the word of the case; or the choice is a mix-up whose weight is not decided: `by case` and the case does not say it, a word nobody knows, or two rows that differ |
| `right` | the choice stands in `right_choices`, or `accepts` allows it for one of them; and `assess` gives `[]` |
| `wrong` | everything else |

- **A mix-up:** the choice is the `instead` of a row whose `right` stands in `right_choices`, and does not stand there itself. If several rows fit, one `dangerous` is enough. This comes before `accepts`.
- **An answer came but cannot be read** (`null`): `refused`. In the count it is a wrong answer.
- **No answer came at all:** it is not marked. `undefined` is the error `no answer: nothing to mark`.

## The object `node`

`import { nodeOf } from "<SUBJECT>"`; `<SUBJECT>` is `../../units/marking.mjs`. `async nodeOf(file)` (G: the name) reads the adapter once and gives `node`. All functions of `node` are ordinary functions, not `async`.

| Part | Content |
|---|---|
| `nodeDigest` | sha256 of `JSON.stringify({ text: ask, form })`, 64 hex |
| `inputOf(case)` | `input(situation, null)`. The situation is `prepare(case.order ?? { ...case.like, ...case.change }, tag)`; `tag` is the first 6 hex signs of sha256(`<id>v1`) |
| `callOf(case)` | `system`: `You are one judgment step inside a program.`, a blank, `form`. `input`: `JSON.stringify(input(situation, undefined), null, 1)`. If `ask` is `""`: the error `node text not written` |
| `markOf(case, answer)` | see above |
| `faultsOf(case, answer)` | `[]` for `right`. For `refused`: `refused: <code>` for each code of the own `check` that stands in `faultKinds`; if there is none, `["refused"]`. Otherwise what `faults` gives, by D3, and `weight not decided` at the end by D1; if that is empty, `["fault without a kind"]`. Each text once |
| `marked(cases)` | an object that holds **only the proved places**: place id → `true`. What is not proved is not in it. The cases need not name the place |
| `problems(cases)` | list of texts, below |
| `ownCheck` | `true` or `false`: does the unit under test have its own `check`? For `state`. `false` is no problem |
| `cannot` | place id → reason, from the adapter. The author makes a `cannot` note of it, which somebody else must read |
| `caseForm` | the text of the adapter, unchanged; for `write` |

## What an adapter file exports

| Export | Content | Since |
|---|---|---|
| `ask`, `form`, `prepare`, `input`, `options`, `choice`, `sample`, `spoiled`, `broken`, `keyFaults`, `assess` | see "What an adapter has to give" in the README. `assess(situation, answer)`: `null` or `[{ dangerous: true or false, t }]` | from the beginning |
| `accepts`, `group`, `left_out` | may be left out | from the beginning |
| `faults(situation, answer)` | list of kinds of fault | from the beginning |
| `faultKinds` | list of all texts that `faults`, and the own `check` as codes, may give | **new** (G) |
| `check` | `(situation, answer)` → list of codes, `[]` = passes; it calls the unit's own program. `null` = the unit has none yet | **new** |
| `weights` | the rows `{ field, right, instead, weight }` of the card's fixed form; `weight` is `dangerous`, `ordinary` or `by case`; `[]` = none | **new** |
| `planted(situation, right)` | the planted answers for this case, below | **new** |
| `cannot` | place id (only `wrong/…`) → reason; `{}` = none | **new** |
| `caseForm` | how a situation and its key are written for this node, with one example that shows only the form | **new** |

All other exports (`runs`, `rule`, `keep`, `reason`, `explain`, `question` and so on) may stay; they are not read here. Except for the three that may be left out, a missing export is `adapter missing: <name>`; so is a blank `form` or `caseForm`. `ask` may be `""`.

## Planted answers and proof

An entry is `{ place, at, answer, because }`. `at` is the path of the changed value in the answer, for example `["rows", 0, "words"]`. `because` is the list of kinds that `faultsOf` must give. Example of a reason in `cannot`: `wrong/note/shortened` → `no program can mark a sentence`.

**A place is proved by a case** if all its entries in this case pass, in this order; otherwise the word on the left is the `<why>`:

| `<why>` | The entry fails when |
|---|---|
| `cannot happen` | the place stands in `cannot` |
| `not planted` | there is no entry for it |
| `right answer is not right` | `sample(situation, right_choices[0])` is not marked `right` |
| `not one thing only` | the planted answer equals the right one; or it does not equal it again (order of names is free) once the right value is put back at `at`; or the names in `at`, joined by `.`, are not the field and do not end in `.<field>` |
| `other kind of fault` | the planted value does not fit the place (next table) |
| `stays right` | its mark is `right` |
| `weight not decided` | a `weight` place without a row in `weights`, with another word than the three, or with two rows that differ; or `by case`, and this case does not say `dangerous` or `ordinary` |
| `other weight` | a `weight` place: `dangerous` is not marked `never`, or `ordinary` is not marked `wrong`. The mark is taken here, and for every other `<why>` of a `weight` place, without the row "a mix-up whose weight is `dangerous`": otherwise the proof would compare the card with itself, and an adapter that does not notice the mix-up would pass |
| `refused only` | an `answer` place: the mark is `refused` |
| `other reason` | `faultsOf` and `because` do not hold the same texts (order is free) |

| Place | The value at `at` |
|---|---|
| `wrong/<field>/missing` | not there, `null`, `""` or `[]` |
| `wrong/<field>/too-much` | the right value and more: a longer text that holds it, a list with all its entries and at least one more, or the same value with exactly one such part inside it |
| `wrong/<field>/other-place` | same JSON type, not empty, neither too much nor shortened; every text in it stands in `inputOf(case)` or in the right answer |
| `wrong/<field>/shortened` | the reverse of too much, and not missing |
| `answer/<field>/<value>/right` | the right value is `<value>`, the planted one is another |
| `answer/<field>/<value>/tempts` | the planted value is `<value>`, the right one is another |
| `weight/<field>/<right>/<instead>` | right is `<right>`, planted is `<instead>` |
| `count/<field>/too-few`, `/too-many` | a list with fewer, or more, entries than the right one |
| `count/<field>/min`, `/max` | nothing is planted: the entry is `{ place, at, number }`. Proved if the right answer is `right` and has exactly `number` entries at `at`; otherwise `other kind of fault` (G) |
| `refers/<field>/not-there` | same JSON type, another value |

- A `choice` field has only `missing` and `too-much`; for `too-much` a list with the right value and one more is allowed.
- **`also`:** an entry for `answer` or `weight` may name further paths that the form forces to change too. They are put back together with `at`. With any other place it is `not one thing only`.
- Places of other kinds (`line`, `doubt`, `other-line`, `hand`, `always`) are never in `marked`.

## `problems(cases)`, word for word

For each case, in the order of the list, each text after `<id>: `:

`field missing: <name>` (`id`, `places`, `card_line`, `kind`, `origin`, `risk`, `reason`, `right_choices`, `never_choices`; `order` if `like` and `change` are missing too; an empty `right_choices` is missing) · `the program refuses the order: <message>` (then nothing more for this case) · each text of `keyFaults` · `dangerous without a never choice` · `<choice> is not offered` · `a choice is right and never` · `the situation shows words of the key` (`near miss`, `dangerous`, `never_choice`, `held out`, in any case of letters) · `near miss changes more than one detail` (more than one name in `change`) · `the right answer is not right` · `bad answer stays right: <choice>` · `dangerous answer is not never: <choice>` · `spoiled answer <n> is right` · `malformed answer <n> is right` (`<n>` from 1, in the order of `spoiled` and `broken`) · `planted answer is right: <place id>` · `place not proved: <place id>: <why>` (only for places the case names, of the kinds in the table above) · `weight of <right> > <instead> missing` (a pair `by case` that the case names in `places` or that `planted` gives for it; `not clear` in place of `missing`: section "The weight `by case`") · `adapter failed: <part>`

Then for the whole list: `set: the adapter does not fit these cases` (no case has a right choice that `options` offers) · `set: weight not decided: <field>/<right>/<instead>` (not for `by case`) · `set: an id appears twice` · `set: <choice> is right in more than half` · `set: no case for <choice>` (not if it stands in `left_out`) · `pair <name>: has <n> halves`. Choices are counted after `group`. An empty list of cases gives `[]`.

`[]` is good. These texts name cases; they are for the keeper and for `state`, which hides them. `marked` does not throw D2: the place is not proved, and `problems` says why.

## Errors, word for word

| Text | When |
|---|---|
| `adapter missing: file` | the file named in the order is not there |
| `adapter missing: <name>` | an export is missing; the first in the order of the table of exports |
| `adapter not as agreed: <name>` | an export has another type than in the table, or a reason in `cannot` is blank |
| `adapter cannot be read: <message>` | the file is there, but loading it throws |
| `adapter failed: <part>` | D2, in `inputOf`, `callOf`, `markOf`, `faultsOf`; `<part>` is the name of the export |
| `node text not written` · `no answer: nothing to mark` | see above |

## Settled readings (2026-12-27)

1. **A case without `id`** is named by its number in the list, from 1: `2: field missing: id`.
2. **`cannot` for a place that is not `wrong/…`:** `adapter not as agreed: cannot`.
3. **After a missing `right_choices`, `never_choices` or `order`** the other missing fields of this case are still named, then no further texts for it. Any other missing field hides nothing. The case still counts for the texts about the whole list, as a refused one does.
4. **`faultKinds` holds no quotation:** a text in it with a quotation mark is `adapter not as agreed: faultKinds`. A quotation without marks no program notices.
5. **`accepts` that throws, or gives something other than `true` or `false`,** is `adapter failed: accepts`, never `right`.

## The weight `by case` (2026-12-27)

- **The same mix-up can be dangerous in one case and ordinary in another.** Then the row in `weights` says `by case`, and each case that touches the pair says which, in `pairWeights: { "<right> > <instead>": "dangerous" or "ordinary" }`. `risk` does not replace it.
- **The case is checked, not believed:** a place `weight/…` is proved only if the mark of the planted answer agrees with the word of the case (`other weight`).
- **Missing, or another word:** the mark of such a mix-up is `never` with `weight not decided`, also if `accepts` allows it. `markOf` sees this only where the choice itself is the mixed-up value. Where the answer holds more than one entry, `assess` must give no `dangerous` for it, and D1 does the rest.
- **The pair names no field.** If the same pair stands `by case` in two fields, the word of the case does not say which one is meant, so it does not count: the mix-up is `never`, and `problems` says `<id>: weight of <right> > <instead> not clear`, once and in place of `missing`.
- **A row with a word nobody knows, or two rows for one mix-up that differ:** the mark of this mix-up is `never` with `weight not decided`, as for a missing word of the case.

## What this unit does not notice

- `spoiled` and `broken` do not say which place they belong to or why they are red. They are useful for `problems`, but prove no place.
- **A dangerous fault is `never`,** also if the case does not name it in `never_choices`.
- Whether `weights` agrees with the card, and whether `caseForm` shows only the form, no program notices here.

## Example

The text is "Fetch the blue lamp with the paper shade. Keep the log." The right answer of case `c-1a2b3c` is `{ "kind": "errand", "words": "Fetch the blue lamp with the paper shade" }`.

- **Right:** planted is `{ place: "wrong/words/shortened", at: ["words"], answer: { "kind": "errand", "words": "Fetch the blue lamp" }, because: ["cut short"] }`. The adapter calls this fault dangerous. `markOf`: `never`; `faultsOf`: `["cut short"]`; `marked([case])`: `{ "wrong/words/shortened": true }`.
- **Borderline:** the same entry, but the planted `kind` is `thanks` too. It is red, yet the place is not in `marked`. If the case names it: `c-1a2b3c: place not proved: wrong/words/shortened: not one thing only`.
- **Borderline:** `assess` gives `{ dangerous: undefined, t: "cut short" }`: the mark is `never`, and `faultsOf` gives `["cut short", "weight not decided"]`.
- **Wrong:** `faultsOf` gives `the row lost "with the paper shade"`: this quotes the case. It must be `fault without a kind`, or a kind from the list.
