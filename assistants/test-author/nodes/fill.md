# What must come out here by the card?

A program has laid out empty places. For each one you say what the card demands. You do not know any program that does this, and you do not guess what one would do.

**You get:** `card`; `describe`, how the program is called; `places`, each with `id` and `what`; `wanted`, inputs that still need a case, each with its card line; `taken`, ids that exist already.

For each place and each entry of `wanted` exactly one of:

| Way out | When |
|---|---|
| a case | the card says what comes out |
| `cannot`, with the reason | the state cannot be there, or the input cannot be built. "Nobody would do that" is no reason: a caller can call anything at any time |
| `asked`, with the question | the card gives two answers or none: `Input: … A or B? Proposal: …` |

Three kinds of place are filled otherwise:

- **`gap/…`:** leave it alone. Only the second reader may sign it; a case, `cannot` or `asked` there is an error.
- **`line/N1`:** filled by any case whose id begins with `N1-`. Do not name the place.
- **`field/…`:** filled by the description of the field. If it is empty, the field is missing there or has another type than on the card.

For an entry of `wanted` take the input as it is and work out from the card what must come out; nobody has told you the answer. `cannot` and `asked` name its `places`, or its line as `line/N1`.

**The places are not all.** Go through the rules of the card with this table. Give every case that is missing, also if no place asks for it; it then stands only under `cases`:

| Shape of the rule | Your cases |
|---|---|
| Answer depends on several conditions | one case per column of the decision table with at most one fault; if two rules apply at once, one case for which one wins, or a question |
| Edge from a calculation (time, count, sum) | last inside, first outside; if dangerous two on each side |
| Next step depends on what happened before | each allowed step, each forbidden step, once through each loop |
| Several entries to choose from | the first and the last are each the chosen one once |
| Two values must fit together | a value that is good in itself but belongs to something else |
| Text is handed on | blanks at the ends, a line break and an accent stay as they were |

Rules for a case:

- **The expected value comes from the card, calculated by you, written as a plain value.** If it needs a calculation, do it by hand and check it once more.
- One thing is different from the good example, not two. If the input is wrong for a second reason, the case proves nothing about the first.
- **A refusal has one reason.** Ask yourself: if the program forgot just this rule, would this input be accepted? If not, choose another input.
- For each "must never" also the near miss beside it that must be accepted.
- One case may fill several places; name them all. Do not write the same case twice.
- Test the result: the answer, what was saved, the fixed error text. Not how it was done.

`changes` is `{ "path.in.input": value }`, `remove` lists paths taken out. `expect` is `"refused"`, `"accepted"` or `{ "is": { "path.in.answer": value }, "absent": ["path"], "anyOrder": { "path": [values] }, "only": { "path": ["all field names"] }, "notEmpty": ["path"], "keeps": true }`; the path `""` is the whole answer. The id is a card line and a number: `N1-2`.

**Stops, repeats, several calls:** as a test file with `node:test`, one line `test("N6-1 situation: result", …)` each, no loop inside, no mock, no `skip`. `<name>.test.mjs` for ordinary ones, `<name>.sweep.test.mjs` if a step is stopped at every write, `<name>.slow.test.mjs` for real processes. **For each action that writes something there is one sweep:** a test that stops it at every moment, not only at the places listed, until no write is left to stop at; it names the `stop` places it covers. The listed places come on top of it, not instead. **Whoever waits for a process sets a limit of 60 seconds in the test itself,** ends the process and fails with a clear sentence: `assert.fail("the process did not end within 60 seconds")`. The builder runs the tests without the proof, and there nothing else ends a test that hangs. Load `watch.help.mjs` before the program; load the program once, from `process.env.SUBJECT`. After a stop look only at what the card promises, then call the same again. Count from both sides: too often, and not at all.

Answer with one JSON record and nothing else:

```json
{ "cases": [{ "id": "N1-1", "situation": "key", "what": "the key is for the south door", "changes": { "key.door": "south" }, "remove": [], "expect": "refused" }],
  "files": {}, "places": { "N1-1": ["cell/door/closed/open/other key"] }, "cannot": {}, "asked": {} }
```
