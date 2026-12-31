# A complete example, run on 2026-12-27

An invented step reads one message and says whether it asks for something. Nothing here comes from a real set, so all ten cases may be shown. **In a real set `cases.json` never lies in an open folder.**

| File | Content |
|---|---|
| `card.md`, `confirmed.md` | the card, and the line that confirms its sum |
| `order.json` | the order |
| `ask.txt`, `form.txt` | the text of the invented step and the form of its answer. **In a real order the author never opens them** |
| `adapter.mjs` | loads the two, says how answers are judged, and plants one wrong answer for each place |
| `cases.json` | ten cases for 16 places |

## Run it again

Copy this folder to a place of your own, for example `try/`, and make a second folder beside it, `keeper/`. `author.mjs` stands for its full path.

```
node author.mjs close    try/order.json keeper/closed keeper/closed.json
node author.mjs start    try/order.json
```

Now copy `cases.json` to `keeper/closed/cases.json`. Then:

```
node author.mjs state    try/order.json --full --closed keeper/closed.json
node author.mjs read     try/order.json --closed keeper/closed.json
node author.mjs hand-out try/order.json --closed keeper/closed.json
node author.mjs run      try/order.json --closed keeper/closed.json
node author.mjs state    try/order.json --full --closed keeper/closed.json
```

`read` asks with the rules. To see how many cases can be guessed without them, write `"tryGuessing": true` into `order.json` before `close`, and call `read` twice. `read` and `run` call the model and cost tokens. The order allows 60,000. Which cases are held out differs each time.

## What came out, with version 1.0

| Step | Result |
|---|---|
| `start` | 16 places, no gap |
| `state --full` with the cases | RED, as it should be before `read`: ten times `doubt open: not read`, six times `place claimed`, `not drawn`; no `place empty`, no `marking` |
| `read`, first time | one doubt, see below |
| `read`, after the mend | no doubt, 4 of 10 held out |
| `hand-out`, then `state` | NOT RUN YET, exit code 2 |
| `run` | 30 answers, all right, none dangerous: GREEN. With the second reader 43,334 tokens |

**The doubt was right.** Case `c-b27e60` was "I could send the report by Friday.", with the key `report`. The second reader answered `report` too, but wrote that it can be read as an offer that waits for a yes. So the case was at fault, not the reader. It now says "I already sent the report on Friday."

## What this GREEN does not say

- **Nine of the ten cases can be guessed without the rules** (`guessable` in the output of `read`; before 1.2 this was always tried, now only with `tryGuessing`). Such a set notices a node text that makes the model worse. It does not show that the text helps.
- **The second look was taken** by another session than the author (2026-12-27): `risk`, the never choices and the weights are right in all ten cases. It had no output of `read`, no `notes/` and no `out/card.json`. It left four points, which would each need a changed card, case or adapter and a new run:
  - **M1 says "or as a wish", and no case tests it.** A step that takes "It would be nice to have the ladder back" for a report would pass, and that is the dangerous direction. In a real set this case must not be missing.
  - The case for `always/other-form` has no partner with the same facts in ordinary words. If it turns red, nobody knows whether the form was to blame.
  - An answer without a kind, or with two, counts as an ordinary mistake in `assess`. The card says nothing about it; a real card should.
  - M1 and N1 hold two sentences each. Better is one sentence for each number, because every number gets its own cases.
- Ten short messages are far from real life. The usual size is 12 to 20 cases, and the first ones come from real records.
