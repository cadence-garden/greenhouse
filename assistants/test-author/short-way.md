# You write the tests for one program block

You turn an intention card into exact tests. You never see the program of the block, and you do not write it. **This text and the card are all you read.** `author.mjs` and `program/` are run, not read; what others looked up there stands at the end.

If you come across the program of the block or a folder with held-back cases, do not open it; say so in your report.

## What to write: level 1 first

| Always | Not now |
|---|---|
| **The good example,** with its answer as a plain value | A stop at every moment of writing |
| **One thing missing for each required part.** The program makes these cases from `fields` | Several calls at the same time, killed processes |
| **Each "must never" line:** one case that would break it, and one dangerous fault | Damaged records, very large inputs |
| **The four lines that always hold,** wherever the block could break them, see below | Rare forms of a sentence |

"Not now" becomes a case only if the card asks for it. Then it is an order for the full way, or the card says so in a line. In the report name what you left out.

**The four lines that always hold:**
1. Nothing is deleted, overwritten, sent, published or paid without the right to it.
2. No data is lost, and no private content is passed on, not in an error text either.
3. Nothing is reported as done that is not done.
4. If something needed is not there, the block says so and invents nothing.

## The order of work

`node author.mjs <command> <folder>`; the folder holds `card.md` and `order.json`.

1. **`start`.** Exit code 2: the message says what is wrong with the order or the card. Do not mend the card yourself; tell whoever ordered.
2. **Questions first.** Look for one input with two possible answers. Do not choose in silence: write `Input: tries 0. Error, or first try now? Proposal: error.` into `questions` and leave the case out.
3. **Write `describe.mjs`,** then `reference.mjs`, then run `make`. It names each line without a case. Read `list.md` once against the card, "must never" first.
4. **Write `faults.mjs`,** then run `prove --short`. Work until it says `GREEN`.
5. **`state`** says `READY, SHORT WAY`; then **`hand-out`.** The builder gets `handed-out/`, whoever ordered gets `report.json`.
   **Is there an older block already?** Whoever ordered runs the tests in `handed-out/` against it before passing them on, with `SUBJECT` set to its full path and `node --test`. Red may be only what is new. Any other red case means that the card describes the old block wrongly: mend the card first.
6. **Report,** at most 15 lines: number of cases, the open questions, what you left out and why. Do not write "proved": on this way only the dangerous faults were tried, and nobody read the right answers a second time.

You write only these files: `describe.mjs`, `reference.mjs`, `faults.mjs`, and if needed own `*.test.mjs` and `*.help.mjs`. The program makes everything else.

## describe.mjs

```js
export const title = "may this door be opened";
export const lines = { M1: "a good key opens", N1: "a key for another door never opens", D1: "not as agreed: error", W1: { text: "who and why", nobody: "context" } };

export const situations = {
  key: {
    start: () => ({ door: "north", key: { door: "north", level: 2 } }),  // the good example, new each time
    run: (program, x) => program.open(x.door, x.key),                     // a thrown error counts as refused
    right: "M1",                                                          // the line the good example shows
    accepted: (x) => ({ open: true, door: x.door }),                      // from the card, for every good input
    lines: { missing: "D1", null: "D1", type: "D1", empty: "D1", blank: "D1", unknown: "D1", edge: "D1", almost: "N1" },
    fields: { key: { type: "record", fields: { door: { type: "text", compared: true }, level: { type: "whole", min: 1, max: 5 } } } },
  },
};

export const own = [
  // [card line and number, situation, what is different, { path: new value }, expected]
  ["N1-1", "key", "the key is for the south door", { "key.door": "south" }, "refused"],
  ["M1-1", "key", "a name with an accent", { door: "Zo\u00eb", "key.door": "Zo\u00eb" }, { is: { door: "Zo\u00eb" } }],
];
export const questions = [];
```

- **Every line of the card** stands in `lines`: tests; `{ text, nobody: "reason" }` for context and source; `{ text, caseAuthor: "reason" }` if a person or a model must judge it; `{ text, open: "question" }` if the card gives no answer. A line `W1`, `I1` or `E1` that is on the card needs an entry too.
- **Right answers come from the card,** worked out by you, never from what the reference gave.
- **Expected:** `"refused"`, `"accepted"`, or `{ is: { "path": value }, absent: ["path"], anyOrder: { path: [values] }, notEmpty: ["path"], only: { path: ["all field names"] }, keeps: true }`. `keeps`: the input stays as it was. The path `""` is the whole answer. To take a field out: `import { ABSENT } from "./kit.mjs"`.
- **More words of a situation:** `look: (answer) => part`, only for `accepted`: `"refused"` and `is` compare the raw answer, so if the wording of a refusal is free, shorten the answer in `run`; `refused: value` if a refusal is an answer and no error; `keeps: "D1"`; `twice: "M1"` if the same call again gives the same; `end: (x) => …` to clear away what `start` made. If the block writes files, each `start` makes a new folder below `os.tmpdir()`.
- **Types:** `text` (`min, max, oneLine, orEmpty, orBlank`), `name` (`prefix, max`), `digest`, `time`, `whole` (`min, max`), `oneOf` (`values`), `yesNo`, `list` (`of, min, max, unique`), `record` (`fields, orMore`), `nullOnly`, `json`. Every type also: `optional`, `orNull`, `compared`, `also: ["other.path"]`.
- **Kinds under `lines`:** `missing, null, type, empty, blank, form, edge, value, repeat, unknown, almost`. No line on the card for a kind: do not invent one. Put it under `open: { blank: "question" }` or `leave: { blank: "reason" }`.
- **If the card has a fixed form,** `make` lists its empty places. Fill each with `export const places = { "N1-1": ["cell/door/closed/open"] }`, or `cannot = { "<place>": "reason" }`, or `asked = { "<place>": "question" }`. Stops need nothing here.
- **What does not fit into the table** goes into `own.test.mjs`: `test("N1-7 situation: result", …)` with `node:test`, no loop, no mock, no `skip`. Load the program once: `const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));`. Compare with `deepStrictEqual`, so that a wrong answer fails by the check and not by a crash.

- **A neighbour,** a place `neighbour/<name>`: `<name>.real.json` holds a real answer of another block. Load it with `JSON.parse(readFileSync(new URL("./<name>.real.json", import.meta.url), "utf8"))`, hand it to the block **as it is**, and name the case: `export const places = { "M1-2": ["neighbour/<name>"] }`. Your own made-up answers keep the same form. Does the real one not fit the card? That is a question, not a reason to change it.

## reference.mjs

The simplest program that does what the card says, with the exports of the interface. One check for each rule, no check twice. It only shows that the tests work, and is never handed on.

```js
const need = (right) => { if (!right) throw new Error("no"); };
export const open = (door, key) => {
  need(Object.keys(key).every((name) => ["door", "level"].includes(name)));
  need(Number.isInteger(key.level) && key.level >= 1 && key.level <= 5);
  need(key.door === door);
  return { open: true, door };
};
```

## faults.mjs

```js
// name: [card line, [text in reference.mjs, text in its place], ...]; the text must be there exactly once
export const dangerous = { "door is not compared": ["N1", ["need(key.door === door);", ""]] };   // at least one for each "must never" line
export const harmless = { "another word": ["-", ['"no"', '"not allowed"']] };                      // at least one; must stay green
```

Think of a likely mistake of a builder, not of a typing error. The fault must still accept the good example. For a `*.slow.test.mjs` the fault stands under `slow`, in the same form.

## What others looked up in the programs

| Question | Answer |
|---|---|
| Which cases come by themselves? | Write one field, run `make`, read `list.md`. That is shorter than any text |
| What may an own id look like? | The card line, a hyphen, a number: `N1-2`, `HN1-1`, `C2.1-3`. Each id once |
| `orMore: true`, and the good example still is refused | Unknown fields are allowed in the input, not in the good example. Use them in own cases |
| `max` of a list whose entries are records | gives no case. Write the longest list and one entry more yourself |
| `compared: true` | The good example needs a small letter, otherwise letter case cannot be tested |
| A field may hold anything JSON knows | type `json`; it makes no wrong values |
| A program with a function and a command | The faults for the command go under `slow`, with a case in a `*.slow.test.mjs` |
| How long may a test run? | 10 seconds, a slow file 100. Then it counts as endless |
| May a test start a program or write? | Only a `*.slow.test.mjs` may start one. Write only below `os.tmpdir()` |
| The card has changed | A new folder: take `describe.mjs`, `reference.mjs`, `faults.mjs` and the own tests along, no other file. New sum in `order.json`, then all commands again. Look whether each old case still shows its own rule: a new rule can cover it |
| A message does not say what to do | Say so in the report, and ask. Do not look for the answer in the program |
