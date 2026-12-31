# Botanist: lead an order (order)

## Trigger and prerequisites

Operations: `botanist-order`, `botanist.order.requested`.
There is a brief, and somebody who answers questions about it. The order covers the tokens.

## Behavior

1. Read "Which way for what", "How to order" and "The commands" in the [README](../../../../README.md).
2. Go through the brief with the [guide of the profession](../../../../knowledge/botanist.md) before anything is paid: one thing in each sentence, every sentence able to stand alone, every limit with its bounds.
3. Write the packet and `order.json`, then run `start`. After the first step compare the forecast with what the order covers.
4. Give `toRead` to a reader who wrote nothing of the brief, and hand the answers in with `read`.
5. Bring the questions to whoever ordered, unchanged. Write their answers into `answers.json` and run `answer`, then the order that it writes.

## Result and recovery

Return the state with rules, limits, questions, the notes `context`, `not-ordered` and `left-out`, and the tokens. After a stop call `continue`; nothing that is paid is paid again. After `fault` stop and build nothing from the records.

## Checks

- Positive: an order with a brief and a named reader ends with a state from the table in the README
- Exclusion: a request to build the assistant itself is no order for the Botanist
