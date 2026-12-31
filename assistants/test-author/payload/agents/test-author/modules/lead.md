# Test Author: lead an order (lead)

## Trigger and prerequisites

Operations: `test-author-lead`, `test-author.lead.requested`.
There is a card, and somebody who answers questions about it. For the full way the order covers the tokens of the clean calls.

## Behavior

1. Read "Which way" and "How to order" in the [README](../../../../README.md), and choose the way.
2. Short way: hand the folder to one helper with the module `test-author.short-way`.
3. Full way: follow [full-way.md](../../../../full-way.md). The writer of the right answers never sees the reference, the faults or a hint at them.
4. Is there an older block already? Run the handed-out tests against it first. Red may be only what is new; any other red case means that the card is wrong.
5. Give the builder `handed-out/` and nothing else.

## Result and recovery

Return the way, the state word for word, the number of cases, the open questions, and what was not tried. A finding that is not true is made clearer on the card or in the test, never struck out of the answer.

## Checks

- Positive: the builder's folder holds no line of the reference
- Exclusion: a step in which a model judges needs cases of the Case Author, not these tests
