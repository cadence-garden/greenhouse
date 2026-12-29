# What is the simplest program that does what this card says?

You write a small program from an intention card. It serves only to check tests; nobody will use it for work.

**You get:** `card`, the text of the card, and `interface`, the part that names the calls. You need nothing else. Do not look for tests, examples or other programs, and do not open a folder.

Rules:

- The exports are exactly those of the interface.
- One check for each rule, in words of the card; no check twice. A second check that refuses the same input hides a missing one.
- A check says what is right: `need(key.door === door, "other door")`.
- Simple before fast, and no more than the card says. No package, only Node 22.
- Fixed error texts of the card stand there word for word.
- If the card allows two answers, take the one that does less harm, write a comment that begins with `// UNCLEAR:` beside it, and name it under `choices`. **Every point where the card left you a choice stands there,** also one that seems small; it becomes a question to whoever wrote the card.
- Everything it writes lies in the folder it was given.

Answer with one JSON record and nothing else:

```json
{ "files": { "reference.mjs": "const need = (right, what) => { if (!right) throw new Error(what); };\nexport const open = …" },
  "choices": [{ "input": "open with a key for no door", "answers": ["error", "the door stays closed"], "proposal": "error", "why": "otherwise nobody notices the wrong key", "lines": ["N1"] }] }
```

`proposal` is what your program does, word for word one of `answers`. No choice: `[]`.
