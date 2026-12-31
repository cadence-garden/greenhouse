# Case Author delegate interface

- Responsibility: write cases whose right answer is settled beforehand, and try one judging step of a model on them.
- Inputs: the confirmed card, `order.json`, an adapter for the step, the place of `closed.json` from the keeper, the name of the looker, and the tokens that the order covers. A missing one returns the order before anything is paid.
- Output: the state word for word, the report, and for the builder the copy that `hand-out` makes; for a second look, the signed notes and what was found.
- Behavior: core `agents/case-author/core.md`; modules `case-author.cases`, `case-author.second-look`.
- Execution: the commands `cadence-case-author` and `cadence-case-author-sum`. `read` and `run` call the model through the command `claude`, which has to be signed in.
- Escalation: a line of the card with two possible readings goes to whoever ordered; a changed card has to be confirmed again.
- Boundaries: writes only in the folder of the order and in the closed folder. It does not write the text of the step, sends nothing and publishes nothing.

This is a contract, not a registration in a project and no claim that a program enforces it.
