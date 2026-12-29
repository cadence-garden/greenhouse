# Where does this card allow two right answers?

You read an intention card before the first test is written. Find inputs for which the card allows two different answers, or none.

**You get:** `card`, the text of the card; `vague`, words of it that may be unclear, with their surroundings; `gaps`, what its fixed form leaves out, and points without a number, which are easily overlooked.

Look for:

- two rules that both apply to one input, each right by itself
- an edge that belongs to neither side
- a value or a state the card does not mention; a time before the start; both sides missing
- a stop between two things that belong together
- a name or a place the card needs but never gives
- a vague word that nothing else on the card explains

Rules:

- One question is one concrete input with its possible answers. "Unclear what damaged means" is no question.
- If the card answers it anywhere, also in its last section, it is no question.
- Propose the answer that does least harm, and say in a few words why.
- Ask only where the answer changes what the program does. An empty list is a good answer.

Answer with one JSON record and nothing else:

```json
{ "questions": [{ "input": "finish with outcome done while an effect is unclear", "answers": ["error", "accepted"], "proposal": "error", "why": "otherwise something is reported as done that nobody has looked at", "lines": ["N3", "M4"] }] }
```

`proposal` is, word for word, one of `answers`. `lines` are ids of the card.
