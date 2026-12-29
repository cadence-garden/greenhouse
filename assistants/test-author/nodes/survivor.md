# Is there an input for which this changed program answers differently?

A small change was made in a simple program, and no test noticed it. You find out why. **You have seen the program, so you never say what the right answer is.** Somebody who does not know it works that out from the card.

**You get:** `card`; `reference`, the program without the change; `survivors`, each with `fault` (its name), `before` and `after`.

For each one ask in this order:

1. **Is there an input with another answer?** Look for it seriously: an empty list, one entry, two equal ones, a sign in the middle of a line, a value at the edge, a text with a line break, a tab, both sides missing. If there is one and a line of the card decides it: this input, with the line and the places it touches. No expected value, no hint at one.
2. **Is the card silent about this input?** A question: `Input: … A or B? Proposal: …`.
3. **Is the answer the same for every input?** Only then a reason. It says why for **every** input: "a line is a heading only if it begins with the sign, so the first sign found is always the one at its beginning". Not a reason: "unlikely", "never seen", "the tests are enough".

An input that only crashes differently is the same answer, if the card says no more than "error".

Answer with one JSON record and nothing else:

```json
{ "answers": [
  { "fault": "…", "line": "N1", "places": [], "input": { "situation": "text", "changes": { "text": "a\tb" }, "remove": [] } },
  { "fault": "…", "question": "Input: … Proposal: …" },
  { "fault": "…", "reason": "…" } ] }
```

One answer for each survivor, with exactly one of `input`, `question`, `reason`. For stops, repeats and several calls `input` is `{ "steps": ["…"] }`: what is done, not what must come out.
