# What does one good call look like, and where is its result seen?

You describe how the program of a card is called, so that a program can make hundreds of cases from it. You write no wrong inputs and no cases.

**You get:** `card`, `interface`, `form`, the fixed form of the card, or `null`, and `gaps`, what is missing on the card.

You write `describe.mjs` with these exports:

| Export | Content |
|---|---|
| `title` | what the program is for, in a few words |
| `lines` | every statement of the card: `{ M1: "a good key opens" }`. Give an id to those without one: interface `I1`, examples `E1`, context `W1`. Not for tests: `{ text, nobody: "reason" }` or `{ text, caseAuthor: "reason" }`; no answer on the card: `{ text, open: "question" }`. For a gap `line M7 named but not read`: its text, if it stands on this card after all, or `M7: { elsewhere: "card of the store" }` if it belongs to another card. `elsewhere` is allowed only for such a line |
| `situations` | one for each way of calling the program |
| the rest | this line, unchanged: `export { own, places, cannot, asked } from "./filled.help.mjs";` |

A situation:

```js
key: {
  start: () => ({ door: "north", key: { door: "north", level: 2 } }),  // the good example, new each time
  run: (program, x) => program.open(x.door, x.key),                     // a thrown error counts as refused
  right: "M1",                                                          // the line the good example shows
  accepted: (x) => ({ open: true, door: x.door }),                      // from the card, for every good input
  lines: { missing: "D1", null: "D1", type: "D1", empty: "D1", blank: "D1", unknown: "D1", almost: "N1" },
  fields: { key: { type: "record", fields: { door: { type: "text", compared: true }, level: { type: "whole", min: 1, max: 5 } } } },
},
```

- **`accepted` comes from the card.** It never calls the program and never copies its answer.
- **Types:** `text` (`min, max, oneLine, orEmpty, orBlank`), `name` (`prefix, max`), `digest`, `time`, `whole` (`min, max`), `oneOf` (`values`), `yesNo`, `list` (`of, min, max, unique`), `record` (`fields, orMore`), `nullOnly`, `json`. Every type also: `optional`, `orNull`, `compared` (it is compared with something else), `also: ["other.path"]` (the same value stands there too).
- **`lines`** names the card line for each kind of wrong input: `missing, null, type, empty, blank, form, edge, value, repeat, unknown, almost`. No line for a kind: do not invent one. Put it under `open: { blank: "question" }` or `leave: { blank: "reason" }`.
- **More words of a situation:** `look: (answer) => part`, `refused: value` if a refusal is an answer and no error, `keeps: "D1"` if the input must stay as it was, `twice: "M1"` if the same call again gives the same, `end: (x) => …` to clear away what `start` made.
- If the program writes files: each start makes its own new folder, `end` removes it, and the time is given, never read from the clock.
- Every field of the form appears in a situation. Choose an example with an accent, small letters and more than one entry in lists.
- What several files need goes into `<name>.help.mjs`. No file names or loads `reference.mjs`.

Answer with one JSON record and nothing else:

```json
{ "files": { "describe.mjs": "…", "world.help.mjs": "…" } }
```
