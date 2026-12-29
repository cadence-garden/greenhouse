# Readings of the card `run`

Draft 4 of the card did not settle these; draft 5 takes the readings over. The numbers stay, because the names of the tests use them.

1. **What does `failed` count: calls, or runs that failed twice?** Taken: calls, as with `asked`. So two failed tries are `failed: 2`. (M7-2)
2. **A run failed twice, and a later call of the unit fails on it again.** `<try>` would be 1 and 2 once more, but those names are taken. Taken: nothing is replaced and every failed call is kept with its tokens, so there are four files. The number in the later names is free. (N1-1)
3. **`used` of `spentIn`:** taken as the known tokens only, because `unknown` and `big` stand beside it. `used` of `runRounds` has `big` for each unknown call, as the card says. (M5-2, D2-1)
4. **The limit and unknown tokens:** "`used` = all known tokens" stands in "The limit", D2 says that an unknown call counts as the biggest one. Taken: D2 holds for the limit too, always with the biggest call known now. (D2-1, D2-2)
5. **`create` throws:** taken: the answers of the calls that are still out are saved if their own files can be written (M3). (I1-2)
6. **`big` and failed calls:** the card says "a single call in `runs/`". Taken: a failed call in `runs/failed/` never makes `big` greater. (M5-2, M5-3)
7. **"The first JSON object" of a text:** taken literally. Reading from the first `{` to the last `}` would find nothing in a text with two objects. (M8-2)

Not tested: an empty text (`""`) as an answer; `ask` that throws instead of giving `null`; a file in `runs/failed/`, `write/` or `reader/` that is JSON but has another form; two calls of the unit at the same moment, except for one run that both save (N1-6, R1-4); what follows `cases not as agreed: `; the wording of printed lines, only that no case stands in them.
