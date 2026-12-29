# Questions to the card

1. The 13 questions of the first round are answered, 2026-12-27, and TESTED: all as proposed, except 8 (the second reader gets the whole limit of the order, because it takes off the used tokens itself) and 4 (start and state hide every text of a unit that works in the closed folder; hand-out only a text that names a case or the closed folder).
2. state stops at an error of its own that no unit gave (for example a damaged copy in out/handed-out). Is its text printed, or only the sentence about the closed part? The card allows both, because the text shows nothing of the closed folder. Proposal: the sentence, to be safe. NOT TESTED.
3. Two people sign, then the first signs again in the same words. Is that the same note again, although the newest note is the other one's? Either way the state stays the same. Proposal: yes, no new note, because of a signature the newest of each name counts. NOT TESTED.
4. New in 1.1. Every answer with the rules is there after a read, and something else than a doubt stands in the way of the calls without rules, for example a claimed place. Does this first read already end with 1? The card says 1 when these calls 'are due and have to wait (the last row of the table)', and that row belongs to step 3. Proposal: 0, only the next read ends with 1. NOT TESTED.
5. New in 1.1, settled: the limit or failed calls stop read, with the rules or without them: it says 'stopped: <why>' and ends with 1 (M2-15, M2-16).
6. New in 1.1. In which order do the kinds stand after 'first clear up'? The example of the card has 'doubt open 2, place claimed 1', the table of the state has them the other way round. Proposal: the order of the state. The tests take both orders (M8-4).
7. New in 1.1. A saved answer with the rules is damaged, so its case is due for the rules. Does read stop with the error of the unit, or tell 'file: <what>' and go on? Taken: the unit refuses before the first call, so read prints 'second-reader: answer damaged: <file name>', exit 2 (N3-10).
8. New in 1.1. Every case is read and tried, and a damaged file lies there: exit code of read? By the card 0, because no doubt is open and nothing waits. NOT TESTED.

None of these questions stops level 1. Case numbers that are not in `steps.test.mjs` belong to the later levels.

## Left out of level 1

| Level | What |
|---|---|
| 2 | Missing words, options and files of a command, a note that is not as agreed, a unit that refuses, signatures and gaps that are still open |
| 3 | Damaged or copied answer files (`file: <what>` in `read`, only the number in `state` and `run`), old files of 1.0 with two answers, reasons read by their own writer, withdrawals |
| 4 | Stops at every place, a killed process, two commands at once |
