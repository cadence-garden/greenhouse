# Intention card: `second-reader`

Case Author, version 1.2. **Draft 10, 2026-12-30** (new in 10: `blind` is asked only if the order says so; the unit itself is the same. New in 9: the name of a file comes from `ask` and `frame` together, so that a new file never gets the name of an old one; N3 is dangerous. New in 8: two old answers for one case count for nothing; the output of `read` stands only in `tests/command/card.md`. New in 6 and 7: an answer counts for its case, not for its group of six; the calls without rules are made once, at the end; M1, M2, M5, M7, M8, N5, N7, N8, the sections "Which answer counts", "When `blind` is asked" and "What is said before the first call"). **One AI node, another model than the writer's.** Forms: `interface.md`. Points marked (G) are guesses.

| Field | Value |
|---|---|
| **Who and why** | The author must not be the only one to check their own key. A second model reads only the card and the situations, answers as the node should, and names the lines that decide. A program compares; every difference goes back to the card as a doubt, never straight into the key |
| **Input** | the text of the confirmed card; the cases of the set; `inputOf(case)` and `markOf(case, answer)` of the adapter; the limit of tokens |
| **Result** | one file in `reader/` for each call, and `reader/doubts-<set8>.json` when every case has a `rules` answer that counts |
| **Must** | M1. The reader sees for each situation only `inputOf(case)` under a neutral name, in the order of the names, at most 6 situations in one call, and only situations that are **due** for this call. M2. There are two kinds of calls: `rules` has the card as its rules, and is made for every situation that is due. `blind` has no rules at all, and is made **once, at the end:** only when the command asks for it, see "When `blind` is asked". M3. A program compares the answer with the key through `markOf`, and the named lines with the `line` and `doubt` places of the case. M4. Every answer is saved at once, in a file of its own, before the next call. M5. A new run, also after a stop at any point, asks only what is due: the situations without an answer that counts for this call. A new or changed case costs only its own reading; no situation is asked again because another case was added, changed or removed. **Before the first call the output says how many calls will be paid for, and for which cases.** M6. All tokens of the order count against the limit, also those of failed calls and of answers that no longer count, also after a restart. M7. The result `reader` for `places.statusOf` is case id → the list of lines named in the `rules` call; if two answers count, only the lines that every one of them names. It needs no `blind` answer. M8. New and changed cases are asked in groups of their own, never together with cases that are read already. |
| **Must never** | N1. The reader gets the id, the key, the reason, a note or a place of a case, or another field of it. N2. A difference is written into the key or the case, or is asked away. N3. A finished file is written over, or a new answer is lost because its name is taken. N4. A call begins that the limit does not allow. N5. A situation without a `rules` answer, or with an unclear one, counts as agreeing; or a situation without a `blind` answer that counts is not told as "not tried whether it can be guessed". N6. Reader and writer are the same model. N7. An old answer counts although anything it answered has changed: the card, the form, the situation, the system text, the way the input is written, the model or the effort. N8. Of two answers that count, one is passed over without a word. |
| **When in doubt** | D1. A text came, but it cannot be read: it is the answer, it is saved and never asked again; its situations are `no-answer`. D2. The reader says that two readings can be defended: the doubt `two-readings`, whatever the mark. D3. No text came: the same call once more. If that fails too, the call stays open, the others go on, and the next run asks it again. |
| **Not part of it** | Closing a doubt (the author, then `state`); writing cases; the draw; the marking itself (`marking`) |
| **Dangerous** | N1, N2, N3, N4, N5, N6, N7, N8 |

## The groups

The name of a situation is `S-` + the first 8 hex signs of sha256(case id + `view`). **For the call that is asked for:** the situations that are due, in the order of their names; the first six are the first group, the next six the second, and so on. The groups are formed once, at the start of a run, after the saved files were read. **One call at a time.** One run makes only `rules` calls or only `blind` calls.

- After a stop the groups may differ from those of the run before. No answer depends on its group any more.
- A set that is read for the first time has the same groups and the same `ask` as in 1.0.

## Which answer counts

`frame` = sha256 over the system text, the model, the effort and the words `input 1`, joined by line breaks. `input 1` stands for the way the input is written: the list, `name` and `input`. **Whoever changes that way gives it the next number.** So `frame` covers everything about a question but the situations, and `inputSum` covers each situation.

**An entry of a saved file counts** for a case and a call if all of this is the same as today: the `call`, `frame`, `model` and `effort` of the file, and `case`, `name` and `inputSum` of the entry.

- **An entry whose `answer` is `null` counts too** (D1): a situation left out of an answer that came is `no-answer` and is not asked again.
- **The key, the reason, `risk` and `places` may change:** the reader never saw them. The answer is compared anew.
- **After a change of the card the `rules` answers count no more.** The `blind` answers go on counting as long as the fields of the node are the same, because `blind` shows nothing else of the card. That is as in 1.0.
- **A file of 1.0 has no `frame`.** It counts only as a whole: every one of its situations is still in the set with the same `name` and `inputSum`, and the `ask` calculated today from them, in the order of the file, is the `ask` of the file. Otherwise none of its entries counts.
- **The same proof for a file with a `frame`:** if its `frame` is that of today and all its situations are still there unchanged, its `ask` must come out as well. If not, the file is damaged.
- **Damaged** (`answer damaged: <file name>`) is also: a `frame` that is no sha256, and one case twice in one file.

**Two answers for one case and one call**

| What is saved | Then |
|---|---|
| two or more from files of 1.0, none with `frame` | **None of them counts.** The case is due and is read anew; `tell` names it in `anew`. In 1.0 an unchanged case was asked again when its group had changed, and one note could have settled the doubts of both answers |
| at least one with `frame`, and some from files of 1.0 | those with `frame` count, the old ones do not |
| two or more with `frame` | all count. In 1.1 nothing should bring this about, because a case with an answer that counts is not asked again. If it happens all the same, every one is compared, and **the doubts of all stand,** each kind once |

- **For two that count:** if one kind of doubt has different details, `detail` holds them all in the order of their `ask`, each as `<first 8 signs of its ask>: <detail>`, joined by ` · `, and the doubt has one more field, `asks`: these first 8 signs as a list. `state` then asks for a note that names both.
- If one of the answers is `null`, `no-answer` stands beside the doubts of the others. A line counts as named only if every `rules` answer names it. `guessable` only if every `blind` answer is `right`.

## When `blind` is asked

**Only if the order asks for it** with `tryGuessing: true` (new in 1.2); otherwise never. Then the command `read` decides it, by the closed list of kinds in `tests/command/card.md`, section `read`: once, when every case has a `rules` answer that counts and nothing else is open. This unit only makes the calls it is told to make, and does not look at the state.

- A case that is changed later loses its own `rules` answer and its own `blind` answer, not those of the others.
- An `answer` that is `null` counts in `blind` too: the case was tried and is not asked again. But it shows nothing. So `guessed` counts it, and the report on what can be guessed names it apart.

## What is said before the first call

This unit prints nothing. It hands the facts to `tell`, see "Interface"; the words stand in `tests/command/card.md`, section `read`. `tell` is called also when the limit then stops the first call.

## A question

**Input,** in both calls: a JSON list `[{ "name": "S-0afca894", "input": <inputOf(case)> }, …]`, nothing else.

**System text of `rules`:** `You decide what is right in one situation. These are the rules:` + blank line + the whole card text. Then the form of the answer: the fields of the node, and three more:

- `deciding`: the list of the ids of the lines of the card that decide this situation, or `[]`;
- `twoReadings`: `true` if another answer can be defended as well, otherwise `false`;
- `why`: one sentence.

**System text of `blind`:** it begins with `Choose one permitted answer.` Then the form of the answer with the fields of the node only.

**The fields of the node** come from the fixed form in the card text (`fields`: names, kinds, permitted values). Its `weights`, `refuses` and `open` never stand in the blind call.

## A field inside a list

A node can answer with a list of entries, each with the same fields. The fixed form says so with one word more: a field may have `"in": "<name>"`, where `<name>` is a field of the kind `list` in the same form.

```json
{ "fields": {
    "remark": { "kind": "sentence", "empty": true },
    "visitors": { "kind": "list", "empty": true },
    "verdict": { "kind": "choice", "values": ["allow", "deny"], "empty": false, "in": "visitors" },
    "passage": { "kind": "quote", "empty": false, "in": "visitors" } } }
```

- **Both questions** show such a list as a list of entries, and inside it the fields of one entry with their kinds and permitted values. The words are free. It does not matter where the fields stand in the form. `deciding`, `twoReadings` and `why` stay once for each situation, not for each entry.
- **A form without `in` gives the same question as before, byte for byte,** also with a list that stands alone. So `ask` and `frame` stay the same, and the saved answers go on counting.
- **The answer goes to `markOf` in the node's own form:** `{ "remark": "", "visitors": [{ "verdict": "deny", "passage": "…" }, …], … }`, all entries in their order, nothing sorted, joined or left out. The adapter alone decides whether the order counts. What is not a list of entries goes to `markOf` as it is.
- **Refused before the first call, also by `asksOf`.** The error holds: `wrong type` and the path, for example `fields.passage.in`, when `in` is no text · `no list "<name>"` when `in` names no field, the field itself, or one of another kind · `a list in a list "<name>"` when that list has an `in` of its own. So there is only one level.

## What a value looks like: `like`

A field of any kind but `choice`, inside a list or not, may have `like`: an example of its value, any JSON but `null`. Example: `"passage": { "kind": "quote", "empty": false, "like": { "text": "…", "ref": "…" } }`.

- **Both questions show it at its own field,** `blind` too. Without it the reader without rules cannot know the form; all its answers would be refused, and nothing would really be read.
- **It is only shown:** it makes no place, is compared with no answer, and changes nothing in the marking.
- **Refused before the first call, also by `asksOf`.** The error holds the path, for example `fields.passage.like`, and: `unknown word` at a `choice` · `wrong type` when it is `null`. `0`, `false`, `""`, `[]` and `{}` are values as any other.
- Without `like` the question stays as before, byte for byte.
- The unit `places` reads the form; the refusals of `in` and `like` may come from there.

## An answer

`{ "answers": [{ "name": "S-0afca894", <the fields of the node>, "deciding": ["M3"], "twoReadings": false, "why": "…" }, …] }`. The order in the list does not matter: the name decides.

| In the answer | Then |
|---|---|
| a situation is left out, or stands there more than once | its `answer` is `null`: `no-answer` |
| a name that was not asked | passed over; the others count |
| the text is no JSON, or has no list `answers` | every `answer` of this call is `null` |

## Files in `reader/`

A finished file is written whole under another name (ending `.tmp`, which nobody reads), flushed, and gets its name only if nobody has it. **A half file neither counts nor blocks.**

| File | Content |
|---|---|
| `<name of the first situation>-<call>-<file8>.json`, `<call>` = `rules` or `blind` | `{ "call", "ask", "frame", "model", "effort", "tokens": { "in", "out" }, "answers": [{ "name", "case", "inputSum", "answer": <object or null> }] }` |
| `failed-<ask8>-<number>.json`, number `001`, `002` … | `{ "ask", "tokens": { "in", "out" } or null }`: a call that brought no text |
| `doubts-<set8>.json` | see below |

- `ask` = sha256 over system text, input, model and effort, joined by line breaks; `<ask8>` = its first 8 signs. So it covers the whole call and shows that the file is whole. **Which answer counts is decided for each situation, as said above.** An old file stays, also when nothing in it counts any more.
- `<file8>` = the first 8 signs of sha256(`ask` + line break + `frame`). **Files of 1.0 keep their names,** made of the first 8 signs of `ask` alone. So a new file never has the name of an old one, although the question may be exactly the same (see the example with twelve cases). If the name is taken all the same, that is an error, and the file that is there stays.
- `inputSum` = sha256 of `JSON.stringify(inputOf(case))`.
- `answer` is the entry of the list as the model gave it.
- `failed` and `doubts` files have neither `-rules` nor `-blind` in their names, because `state` finds the answers by these words.

## Doubts

| `kind` | When |
|---|---|
| `no-answer` | there is no `rules` answer, or it is `null` |
| `other-answer` | `markOf` of the `rules` answer is not `right` |
| `other-line` | the case has `line` or `doubt` places, and none of their lines is in `deciding`; or `deciding` is no list |
| `two-readings` | `twoReadings` is anything but `false`, also if it is missing |

A case with `no-answer` has no other doubt and no line. `deciding` may name more lines than the case has places for.

**Guessable is no doubt:** if the `blind` answer is `right`, there is the note `guessable: <case id>`, for dangerous and ordinary cases alike.

`doubts-<set8>.json`: `{ "cases": <number>, "answered": <number>, "guessed": <number>, "doubts": [{ "case", "name", "kind", "detail" }], "notes": [ … ], "spent": { "in", "out" } }`, sorted by case id, then kind.

- It is written at the end of a run, and only when every case has a `rules` answer that counts. After `blind` calls there is a second file with another name.
- `<set8>` = the first 8 signs of sha256 over the sorted lines `<call> <case id> <file8 of the file>` of all entries that count (for a file of 1.0 the 8 signs in its name) and the sorted sums of the cases (sha256 of `JSON.stringify(case)`), all joined by line breaks. So a mended key gives a new file, and going back to an earlier card gives the old one.
- `spent` counts the files with at least one entry that counts, each file once. The field is not called `tokens`, so that nobody adds it up a second time.
- It is there already with other content: an error, and it stays.

## The limit

`used` = all known tokens in `write/`, `reader/`, `runs/` and `runs/failed/` of the closed folder. `big` = the most tokens of a single call in `reader/`, or 0 as long as there is none. A failed call without known tokens counts as `big`.

A new call, also a second try, begins only if `used + big < limit`. As `run` does; calls that are out do not come into it, because there is only one at a time.

If the limit does not allow a call that is due, nothing more is asked: `stopped: "limit of tokens"`. A later run with a higher limit goes on from the saved answers. Is only a call that failed twice left open, it is `stopped: "failed calls"`; otherwise `stopped` is `null`. In both cases a situation without a `rules` answer counts as `no-answer` in the result, has no line, and no file of doubts is written. A missing `blind` answer makes no doubt; only `guessed` shows it.

## Interface

`import { nameOf, situations, compare, compareAll, countingOf, asksOf, runReader } from "<SUBJECT>"`, where `<SUBJECT>` is the unit `units/second-reader.mjs` of version 1.1. `v1/` stays as it is.

| Call | Result |
|---|---|
| `nameOf(caseId)` | `S-xxxxxxxx` |
| `situations(cases, inputOf)` | `[{ name, case: <case id>, input }]` in the order of the names |
| `compare(c, rules, blind, markOf)` | `{ doubts: [...], note: <text or null>, deciding: [...] }`; `rules` and `blind` are entries of `answers` in a saved file, or `null` |
| `compareAll(c, rules, blind, markOf)` | the same as `compare`; `rules` and `blind` are lists `[{ answer, ask }]` as `countingOf` gives them. An empty list is the same as `null` in `compare` |
| `countingOf({ cardText, cases, inputOf, model, effort, files })` | `[{ case, rules: [{ answer, ask, file }], blind: [{ answer, ask, file }], anew: [<call>, …] }]`, one entry for each case in the order of the names; `anew`: the calls for which it is due only because of two old answers; an empty list means that the case is due for this call. `files`: the saved answer files as read, each with its name as `file`. A file without the list `answers` counts for nothing. It calls no model, reads and writes no file |
| `asksOf({ cardText, cases, inputOf, model, effort })` | `[{ call, ask, model, effort, cases: [<case id>, …] }]`: the calls of a set that was never read, `cases` in the order of the names. It calls no model, reads and writes no file. **Nothing decides by it any more** |
| `async runReader({ folder, cardText, cases, inputOf, markOf, limit, ask, model, effort, writerModel, call, tell })` | `{ answered, guessed, doubts, notes, reader, tokens, stopped }` |

- **`runReader` and `state` both use `countingOf` and `compareAll`:** one place says which answer counts. `ask` and `frame` are calculated in one place too. `countingOf` and `asksOf` have the same defaults for `model` and `effort` as `runReader`, and refuse the same cards and cases (not the limit and the writer, which they do not know).
- `call`: `rules` or `blind`, `rules` if left out. Only these calls are made. Anything else: `call not as agreed`, before the first call.
- `tell({ call, calls, cases: [<case id>, …], of, big, anew: [<case id>, …] })` is called exactly once in every run, before the first call, also with `calls` 0. `cases`: the cases that are due, in the order of the names; `of`: number of all cases; `big` as under "The limit"; `anew`: those of `cases` that have two old answers for this call, in the same order. Left out, nothing is said. After an error before the first call it is not called.
- `folder`: the closed folder. `model`: `claude-sonnet-5-6` if left out. `effort`: `medium` if left out.
- `answered`: number of cases with a `rules` answer that counts. `guessed`: number of cases with a `blind` answer that counts. `tokens`: all known tokens in `reader/`.
- `ask({ system, input, model, effort })`: see `interface.md`. These four and nothing beside them. The released program gives the default, `claude -p`.
- A case needs `id`, `places` and what `inputOf` and `markOf` read. The other fields are never read here, except for the sum of the case.

**Errors, before the first call, by their beginning.** None names a case id or a place.

| Text | When |
|---|---|
| `limit not as agreed` | not a whole number above 0 |
| `the model of the writer is not named` | `writerModel` is left out |
| `reader must differ from the writer: <model>` | both are the same, also by default |
| `two situations with one name: <name>` | |
| `the input names its case: <name>` | the JSON of `inputOf(case)` holds the id or a whole place id of this case |
| `no form of the answer in the card` | the card text has no fixed form that can be read (G) |
| `answer damaged: <file name>` | a finished answer file cannot be read, or its name does not fit (with `frame`: `<file8>`; without: the first 8 signs of `ask`), or as said under "Which answer counts" (G) |

**An error of the system,** or of a broken file in `write/` or `runs/`, is never passed on as it is, because it names the closed folder or quotes a case. Its own text is free. If it can be seen before the first call, no call is made.

After the calls: `already there with other content: <file name>` (the file of the doubts).

## Examples

- **Right:** 8 cases, the limit is enough: 2 groups; 2 `rules` calls and 2 files. Later, when nothing else is open, 2 `blind` calls and 2 more files. One `rules` answer names only N2 for a case placed on `line/M3/plain`: the doubt `other-line`, and `reader` gives `["N2"]` for it, so `places` counts the place as only `claimed`.
- **Wrong:** the input holds the `reason` of the case (N1). A situation is left out of an answer, and the report has no doubt about it (N5).
- **Right:** 8 cases are read. One situation is changed and one case is added: exactly 1 `rules` call with these 2 situations. Before it `tell` was called once, with these 2 cases and `of` 9.
- **Right, with `tryGuessing`:** all is read, one doubt is open: `read` asks nothing and says why. The doubt is settled, and somebody else has read the note: the next `read` makes the `blind` calls. Then `run` may start.
- **Right:** a case is taken out: no call. Only the key of a case is mended: no call, a new file of doubts.
- **Right:** one word of the card is changed outside the fields: all `rules` answers are due, no `blind` answer is.
- **Wrong, dangerous:** one word of the card is changed, and an old `rules` answer still counts. A permitted value in the form, the model, the effort, or one sign in the situation is changed, and an old answer of either call still counts.
- **Wrong, dangerous:** a file of 1.0 holds six situations, one of them is changed, and an entry of this file still counts, for the changed case or for one of the other five.
- **Wrong, dangerous:** the order asks for it with `tryGuessing`, no `blind` answer was ever asked for, and the state is GREEN, or `run` starts.
- **Wrong, dangerous:** case A gets the text that case B had, and the answer to B counts for A.
- **Wrong, dangerous:** two files of 1.0 answer the same case with the same kind of doubt but different content, one note settles this kind, and the doubt is closed. Right: neither counts, the case is due, and `tell` names it in `anew`.
- **Wrong, dangerous:** two answers with `frame` count, one is a doubt and one is right, and the doubt is gone.
- **Wrong, dangerous:** files of 1.0 hold the cases {1-6}, {7-12}, {1,2,4,5,6,7} and {8-12}, in the order of the names, because case 3 was taken out for a time; now all twelve are in the set, unchanged. Eleven cases have two old answers and are due; case 3 has one and is not. The first new group is {1,2,4,5,6,7}: the same question and the same `ask` as in an old file. **Wrong:** the old file is written over, the new answer is lost after it was paid for, the old answer is taken for the new one, or the cases stay due for ever. **Right:** the new answer gets a file of its own, the old one stays byte for byte, and the next run asks nothing.
- **Right:** after the new reading the answer with `frame` counts alone; the case is not due any more, and `anew` is empty.
- **Borderline:** the process is killed after the first of two `blind` calls: the next `read` makes only the second. The same with `rules`.
- **Borderline:** a doubt comes up again after the `blind` calls, because a case was changed: `rules` for this case, then the doubt, then `blind` for this case only.
- **Borderline:** a changed case is changed back: no call, its first answer counts again.
- **Borderline:** a file of 1.0 with six situations, one of them changed: all six are due. None changed, but the set has grown by one: only the new one is due.
- **Borderline:** the author mends the key after a doubt: nothing is asked again, the answers are compared anew, and a new file of doubts stands beside the old one.
- **Borderline:** every call uses 20 tokens and the limit is 60: two calls are made; the third would begin only at 61.
