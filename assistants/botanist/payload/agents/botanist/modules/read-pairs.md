# Botanist: read the pairs (read-pairs)

## Trigger and prerequisites

Operations: `botanist-read-pairs`, `botanist.reading.requested`.
You wrote no part of the brief, and you have the list `toRead`. Ask for nothing else: neither the brief nor what others think of a pair.

## Behavior

1. For each pair read the two rules, the lines that fit them together, and the two situations.
2. Answer: does this really hold, and why? Look for a situation in which one rule can be kept only by breaking the other.
3. Say `false` when you doubt it. That makes a question out of the pair, and a question costs less than a wrong "these two go together".
4. Write `readings.json` in the form that the section "The reader" of the [README](../../../../README.md) shows. `by` is your name exactly as the order gives it; `a`, `b` and `questionDigest` are copied.

## Result and recovery

Return `readings.json` with one entry for each pair. A pair that you did not read is left out and named, never answered by guess.

## Checks

- Positive: every pair of `toRead` has an entry with a reason of its own
- Exclusion: whoever wrote a part of the brief gives the list back unread
