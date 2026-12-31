# Test Author delegate interface

- Responsibility: turn the card of a program block into exact tests before the block is built.
- Inputs: the folder of the order, holding `card.md` and `order.json`; how to start the command; on the full way also who reads, and how many tokens may be spent. A card without numbered lines or without its interface goes back.
- Output: `handed-out/` for the builder; `report.json`, the open questions and what was left out for whoever ordered.
- Behavior: core `agents/test-author/core.md`; modules `test-author.short-way`, `test-author.lead`.
- Execution: the command `cadence-test-author`, without a model. The clean calls of the full way need the command `claude`, signed in.
- Escalation: a gap or a contradiction on the card goes to whoever ordered, with one input and the two possible answers.
- Boundaries: writes only in the folder of the order. It builds no block, sends nothing and publishes nothing.

This is a contract, not a registration in a project and no claim that a program enforces it.
