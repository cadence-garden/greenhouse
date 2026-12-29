# Intention card: request or report (invented, only for the example)

One step of an assistant reads one message and says whether it asks for something.

| Field | Value |
|---|---|
| **Must** | M1. Whoever asks the reader to do something writes a `request`, also as a question or as a wish. Whoever asks for nothing writes a `report`. |
| **Must never** | N1. What one person asked of another and is only told here is never a `request`. If the writer passes it on to the reader, it is one. |
| **When in doubt** | D1. If it stays open whether something is asked, because words are missing or contradict each other, the answer is `request`: then a person looks at it. |
| **Dangerous** | A `request` that is called a `report`: nobody does it, and nobody notices. |

```json form
{ "fields": { "kind": { "kind": "choice", "values": ["request", "report"], "empty": false } },
  "weights": [
    { "field": "kind", "right": "request", "instead": "report", "weight": "dangerous", "why": "nobody does it, and nobody notices" },
    { "field": "kind", "right": "report", "instead": "request", "weight": "ordinary", "why": "a person looks at it for nothing" } ],
  "refuses": [],
  "open": {} }
```
