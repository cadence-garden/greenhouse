# Test Author: write the tests on the short way (short-way)

## Trigger and prerequisites

Operations: `test-author-short-way`, `test-author.tests.requested`.
The folder holds `card.md` and an `order.json` without `reader`. This is the usual way, for normal work.

## Behavior

Follow [short-way.md](../../../../short-way.md) from the first line to the last. **It and the card are all you read of this package.** Do not open the README, the guides or the programs for it.

## Result and recovery

Return the report that its last step asks for, in at most 15 lines, with the path of `handed-out/`. When `start` answers with exit code 2, return its message and stop: the card or the order is wrong, and running it again does not help.

## Checks

- Positive: `state` says `READY, SHORT WAY` before `hand-out`
- Exclusion: an order with `reader`, or a card that asks for stops, money or private data, belongs to `test-author.lead`
