# Intention card for a program block: `<name>`, what it is for in a few words

```
How to use this card (delete this block): replace the example, a small notebook, by your own content.
Every line gets a number of its own, no sub numbers. Number and text stand together: number, full stop, text.
In the fixed form [] or {} says "there is none". A word that is left out is a gap.
```

| Field | Content |
|---|---|
| **Who and why** | W1. A reader keeps notes, so that nothing is forgotten. |
| **Must happen** | M1. A new note is saved under its name. M2. The same note again gives the same answer and writes nothing. |
| **Must never happen** | N1. A saved note is replaced by another text. |
| **When in doubt** | D1. Anything that is not exactly as agreed is refused by an error, and nothing is written. |
| **Examples** | E1. Right: `milk` with "two bottles" is saved. E2. Wrong: `milk` with "one bottle" is saved after it. |
| **Not part of it** | X1. Deleting a note. |
| **Source** | S1. Who asked for it, and when. |

## Fixed form

```json form
{ "objects": { "note": {
  "fields": { "name": { "type": "name", "max": 40 }, "text": { "type": "text" } },
  "states": ["name free", "name taken"],
  "conditions": [],
  "actions": { "save": { "variants": ["same text", "other text"], "writes": ["note"], "key": ["name"] } },
  "errors": ["name is taken"]
} } }
```

## Interface

- I1. `import { save } from "<SUBJECT>"`
- I2. `save(dir, { name, text })` gives `{ saved: true, name }` or throws `name is taken`. It writes only into the folder `dir`.
- I3. `name`: small letters, digits and hyphens, at most 40. `text`: not blank.
