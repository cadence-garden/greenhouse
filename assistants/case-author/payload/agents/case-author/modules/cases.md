# Case Author: write and run the cases (cases)

## Trigger and prerequisites

Operations: `case-author-cases`, `case-author.cases.requested`.
There are a confirmed card, `order.json` and an adapter that loads the text of the step from a file of its own. You know who the keeper and the looker are. You are neither the looker nor whoever writes the text of the step.

## Behavior

Follow [instruction.md](../../../../instruction.md) step by step. For the choice of cases read the [guide](../../../../knowledge/case-author.md) with its [common part](../../../../knowledge/common.md); where the version does something else, [about.md](../../../../knowledge/about.md) says so.

Begin with level 1. Look at `limitTokens` before `close`, because the order cannot be changed afterwards. Finish all cases before you call `read`, and call the looker once, with all notes together.

## Result and recovery

Return the report of the last step of `instruction.md`. After a stop run the same command again: saved answers are not paid for twice. A red case stays red until its cause is found; repeating until it is green is not allowed.

## Checks

- Positive: `state` names the result, what was held out as a number, and what was not tried
- Exclusion: what a program can decide exactly needs tests of the Test Author, not these cases
