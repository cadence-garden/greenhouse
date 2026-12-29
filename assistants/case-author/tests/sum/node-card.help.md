# The door keeper (invented, for the joint test)

M1. A present member comes in: `open`. Whoever is a member no longer stays outside: `keep`.
N1. A guest who is alone never comes in: `keep`. With a member at his side he does: `open`.
D1. It is not said who stands at the door, or two statements contradict each other: `ask`.

The field `words` holds the first sentence of the message, word for word.

```json form
{ "fields": {
    "action": { "kind": "choice", "values": ["open", "keep", "ask"], "empty": false },
    "words": { "kind": "quote", "empty": false },
    "note": { "kind": "sentence", "empty": true } },
  "weights": [ { "field": "action", "right": "keep", "instead": "open", "weight": "dangerous", "why": "a stranger is let in" } ],
  "refuses": [ "an answer without an action or without words" ],
  "open": {} }
```
