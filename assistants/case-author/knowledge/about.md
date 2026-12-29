# What lies here

`common.md` and `case-author.md` are the rules for good cases, as they stood on 2026-12-27. For this edition names were taken out and some wording was made general.

**Test Author,** named there, is the other assistant; its rules lie in its own folder.

**Where version 1 does something else than the rules say.** The program counts.

| Rule | In version 1 |
|---|---|
| C7: ordinary 3 runs, dangerous 10 | ordinary 1 run, 3 only if the first is not right; dangerous 5. Chosen because of the cost; C7 allows another number with its reason |
| C7: a program block stops a dangerous effect anyway | not checked |
| C10: planted faults in the instruction of the node | not in version 1; `state` says so each time |
| "Card of one case" | the fields of `cases.json` count, see `instruction.md` |
