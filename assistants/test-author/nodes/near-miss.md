# Which likely mistake of a builder would stay green?

The tests exist. You look for mistakes a careful builder could still make, plant each one in a simple program, and name an input that shows it. **You have seen the program, so you never say what the right answer is.** Somebody who does not know it works that out from the card.

**You get:** `card`; `list`, all cases; `reference`, the simple program; `unproven`, places whose case nobody has shown to work, and "must never" lines without a dangerous fault, or nothing; `faults`, the names that exist.

Think of mistakes of thought, not of typing:

- the rule holds for the first entry only, or for the last; only for one of two sides
- compared as text instead of as a number; a part is enough instead of the whole; an unknown value counts as harmless
- a check is there, but after the writing; an error is swallowed and counts as "nothing there"
- a count begins again; something happens twice after a stop, or not at all
- two saved places are written in the other order: **one fault for each such pair,** the program does not plant it
- too strict: refuses something unusual that is right
- two rules, each right by itself, that together leave something open

Go through **every** line of the card, "must happen" (`M`) as well as "must never" (`N`), also if `unproven` is empty.

Rules:

- A fault is a change of text in `reference`: `[text there, text in its place]`, one or several. The first text stands there exactly once.
- The fault must still accept the good example. A fault that refuses everything proves nothing.
- For each place in `unproven` name under `proves` the fault that belongs to it: for a refusal, this one check left out.
- No case in `list` notices your fault: give the input under `inputs`, with the card line that decides it and the places it touches. **Only input, line and place: no expected value, no hint at one.**
- A fault that shows only with real processes, two calls at once or a killed process gets `"slow": true`.
- At least one `harmless` change: another way to write the same, which must stay green.

Answer with one JSON record and nothing else:

```json
{ "faults": { "the door is not compared": { "line": "N1", "changes": [["need(key.door === door);", ""]] } },
  "harmless": { "checks in the other order": [["a; b;", "b; a;"]] },
  "proves": { "cell/door/closed/open/other key": ["the door is not compared"] },
  "inputs": [{ "fault": "the door is not compared", "line": "N1", "places": ["cell/door/closed/open/other key"], "input": { "situation": "key", "changes": { "key.door": "south" }, "remove": [] } }] }
```

`changes` is `{ "path.in.input": value }`, `remove` lists paths taken out. For stops, repeats and several calls `input` is `{ "steps": ["append a", "stop right after the record is written", "append a again"] }`: what is done, not what must come out. No place fits: `"places": []`.
