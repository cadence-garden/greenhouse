# review-form, version 1

The check of the form of an answer of `review`, as it ran in the proof of the node (38 of 44, below the bar). It needs no model and only Node's own modules.

- `question({ about, duties, built })` gives the question with its `inputDigest`. `duties` and `built` are lists of `{ ref, under, text }`.
- `read(text)` reads everything from the first `{` to the last `}` in the text of the model as one JSON object, and gives it or `null`. Two objects in one text give `null`.
- `check({ about, duties, built }, answer)` gives `true` for the right form and `false` for a refused one, without a reason: the proof had none either. It changes nothing.

**Call `check` on the answer as the model gave it, before anything is grouped.** In a grouped answer the passages under `also` do not count as named, so a right answer can be refused.

**Refused:** another `inputDigest`; not one finding for each duty in the order of the duties; an unknown result; a place that is no passage, or named twice in one list; `missing` with places, or another result without any; `changed` without differences, or another result with some; an empty note, or empty words; a passage that stands nowhere in the answer.

**Not refused, because the proof did not refuse it either:** a passage that stands in `plain` and elsewhere too; quoted words that are not in the passage. The proof counted both as ordinary faults. A note of only a zero-width space passes too (known issue).

**In the proof a refused answer was not asked again:** it counted as not right. Only a call that brought no answer at all was made once more, with the same input.
