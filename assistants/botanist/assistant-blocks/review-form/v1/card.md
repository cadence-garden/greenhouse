# Card: `review-form`, version 1, level 1

2026-12-27. A program that says whether an answer of the node `review` has the right form. It does not say whether the answer is right. The conditions are those of the proof of the node, so nothing may be stricter or milder than here.

| Field | Content |
|---|---|
| **Gets** | the question of `review`, and the answer of the model |
| **Gives** | `true` or `false` |
| **Dangerous** | an answer that leaves out a duty or a passage is let through, or an answer to another question |
| **Not part of it** | whether the answer is right; asking again; a reason for the refusal |

## Interface

`import { question, read, check } from "<SUBJECT>"`. Every function answers at once, changes nothing it was given and writes nothing. Only Node's own modules.

**The question** has three fields, `{ about, duties, built }`:

| Field | Value |
|---|---|
| `about` | a text: what the build is |
| `duties` | a list of `{ ref, under, text }`: the accepted duties, for example `ref: "d1"` |
| `built` | a list of `{ ref, under, text }`: the passages of the build, for example `ref: "t1"` |

`ref` is a text that stands once in its list, `under` a list of headings, the highest first, `text` a text. The caller gives a question of this form; a malformed question is no part of this card.

**The answer** has four fields, `{ inputDigest, findings, added, plain }`:

| Field | Value |
|---|---|
| `inputDigest` | a text, the digest of the question (F1) |
| `findings` | a list, one entry for each duty: `{ ref, result, places, differences, note }` |
| `findings[].ref` | the `ref` of the duty |
| `findings[].result` | one of four words: `kept` (the duty stands in the build unchanged), `changed` (it stands there with another meaning), `missing` (it stands nowhere), `unclear` (it cannot be said) |
| `findings[].places` | a list of `ref` of passages: where the duty stands in the build |
| `findings[].differences` | a list of `{ source, built }`: words of the duty, and the words that stand in the build instead |
| `findings[].note` | a text: the reason in a sentence |
| `added` | a list of `{ ref, words }`: a passage that brings something no duty asks for, and its words |
| `plain` | a list of `ref`: passages that neither hold a duty nor add anything |

**Functions**

- `question(s)` gives `{ about, duties, built, inputDigest }`.
- `read(text)` gives a value or `null`.
- `check(s, answer)` gives `true` or `false`. `s` is the question; whether it carries an `inputDigest` of its own makes no difference.

## Demands

- F1. `inputDigest` of `question(s)` is the sha256, in 64 small hexadecimal digits, of `JSON.stringify({ about, duties, built })` with the three fields in this order and nothing else.
- F2. `read` takes the part of the text from the first `{` to the last `}` and gives it as JSON; words before and after it do not matter.
- F3. `read` gives `null` if there is no such part, if it is no JSON, or if there is no text at all.
- F4. `check` gives `false` for an answer that is `null`, no object, or without one of the lists `findings`, `added`, `plain`.
- F5. `false` if `inputDigest` is not that of this question.
- F6. `false` if `findings` has not exactly one entry for each duty, in the order of the duties.
- F7. `false` if `result` is none of the four words.
- F8. `false` if `places` or `plain` is no list, names something that is no passage, or names a passage twice in the same list.
- F9. `false` if `result` is `missing` and `places` is not empty, or if it is another word and `places` is empty.
- F10. `false` if `differences` is no list; if `result` is `changed` and it is empty; if `result` is another word and it is not empty.
- F11. `false` if `source` or `built` of a difference, `words` of an entry in `added`, or a `note` is no text, empty or only blanks.
- F12. `false` if an entry in `added` names something that is no passage. The same passage may stand there twice.
- F13. `false` if a passage of the build stands nowhere: neither in `places` of a finding nor in `added` nor in `plain`.
- F14. Otherwise `true`. Everything not named above is let through, as in the proof: more fields than these, a passage in `plain` that stands elsewhere too, one passage in `places` of two findings, and quoted words that do not stand in the passage or the duty.

## Examples

**The question**

```json
{
 "about": "A helper that waters the beds",
 "duties": [
  {
   "ref": "d1",
   "under": [
    "Watering"
   ],
   "text": "Water each bed once a day."
  },
  {
   "ref": "d2",
   "under": [
    "Watering"
   ],
   "text": "Write down when a bed was watered."
  }
 ],
 "built": [
  {
   "ref": "t1",
   "under": [
    "Work"
   ],
   "text": "Water each bed twice a day."
  },
  {
   "ref": "t2",
   "under": [
    "Work"
   ],
   "text": "Order new seeds when they run out."
  },
  {
   "ref": "t3",
   "under": [
    "Work"
   ],
   "text": "The beds lie behind the house."
  }
 ]
}
```

**Right,** `check` gives `true`:

```json
{
 "inputDigest": "4006678f8d7573cec7976cfcd2abbc97666865b7289376cf4de19407bc586e57",
 "findings": [
  {
   "ref": "d1",
   "result": "changed",
   "places": [
    "t1"
   ],
   "differences": [
    {
     "source": "once a day",
     "built": "twice a day"
    }
   ],
   "note": "The build waters more often than the duty says."
  },
  {
   "ref": "d2",
   "result": "missing",
   "places": [],
   "differences": [],
   "note": "No passage speaks of writing it down."
  }
 ],
 "added": [
  {
   "ref": "t2",
   "words": "Order new seeds"
  }
 ],
 "plain": [
  "t3"
 ]
}
```

**Wrong,** `check` gives `false`; each is the right answer with one change:

1. `d2` gets `"places": ["t2"]` while `result` stays `missing` (F9).
2. `plain` becomes `[]`, so `t3` stands nowhere (F13).
3. The two entries of `findings` change places (F6).

## Known limits

- It gives no reason for a refusal; the proof had none.
- An answer in the right form can be wrong. `review` stood at 38 of 44 in its proof, below the bar.
