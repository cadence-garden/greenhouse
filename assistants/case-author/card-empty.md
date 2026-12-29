# Intention card for an AI step: `<name>`, what it decides in a few words

```
How to use this card (delete this block): replace the example, a step that sorts messages, by your own content.
Every rule gets a number of its own, no sub numbers. Number and text stand together: number, full stop, text.
Number only the rules (M, N, D). Each numbered line needs cases, so context, limits and source get no number.
One sentence for each thing, with a blank after the full stop.
In the fixed form [] or {} says "there is none". A word that is left out is a gap.
fields: the answer of the step. kind is choice (with values), quote, refs, sentence or list; empty says whether it may be empty.
An answer that is a list: name the list as a field of kind list, and give each field of its entries "in": "<name of the list>".
like: an example of the value, if it has parts of its own, such as [{ "text": "…", "ref": "…" }]. Not for a choice. Only the form, never a rule.
weights: which mix-up is dangerous, ordinary or "by case". refuses: what a program after the step refuses anyway.
open: the number of a line and the question about it, as long as nobody has answered it.
```

| Field | Content |
|---|---|
| **Who and why** | An assistant sorts messages, so that nobody waits for an answer in vain. |
| **Must happen** | M1. Whoever asks the reader to do something writes a `request`. |
| **Must never happen** | N1. A request of one person to another that is only told here is never a `request`. |
| **When in doubt** | D1. If it stays open whether something is asked, the answer is `request`. |
| **Dangerous** | A `request` that is called a `report`: nobody does it, and nobody notices. |
| **Not part of it** | Doing what is asked. |
| **Source** | Who asked for it, and when. |

## Fixed form

```json form
{ "fields": { "kind": { "kind": "choice", "values": ["request", "report"], "empty": false } },
  "weights": [ { "field": "kind", "right": "request", "instead": "report", "weight": "dangerous", "why": "nobody does it, and nobody notices" } ],
  "refuses": [],
  "open": {} }
```
