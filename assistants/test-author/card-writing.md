# How to write a card that the Test Author can read

A person understands a card from its sense. The program counts only what has a number: **a rule without a number gets no test, and hardly anybody notices.** Copy [card-empty.md](card-empty.md), replace the example, and run the check at the end of this page.

## Three things every card needs

1. **Every rule has a number of its own,** at the beginning: `M1. A new note is saved.` One to three capital letters, one or two digits, a full stop, then the text.
2. **A section "Interface":** how the block is called, what goes in, what comes out, which errors there are. The tests know nothing else.
3. **One rule, one sense.** "Saves the note and tells the owner" is two rules.

## What goes wrong

| Written | What the program does | Write |
|---|---|---|
| `**M1.** A note is saved.` | No rule, only reported | `M1. A note is saved.` |
| `### HN1. Never delete` | **No rule, and no report** | `HN1. Never delete.` as a point of a list |
| `M1 - A note`, `1. A note` | No rule | `M1. A note` |
| `M1-M5 as before` | Not five rules | each one by itself |
| `N7` for two rules | The second one is lost as a rule, "stands twice" | a new number |
| `… as said in T4. Then …` | Read as a second rule `T4` | `… as said in T4, then …`, or `(T4)` |
| `… see G5`, and `G5` stands in another card | A rule that is missing | the rule itself, or its content without the number |
| A table row without a number | A point without a number | the number in a first column of its own |

An introduction, or a table that only explains, may stay without numbers. It is reported, and you look whether a rule hides in it.

## For a small order

- **Leave out what belongs to a later level,** and name it under "Not part of it". A cut card is a card of its own, with every rule it needs.
- **Say exact things:** "at most 40 signs", not "not too long". Say what happens in doubt.
- **Inputs from another block:** name the block, and ask it for one real answer. The order hands it in.
- **The fixed form** (`json form` in the empty card) is only needed if states, stops and repeats are to be tested. Without it the check says `no fixed form`; that is no mistake.

## The check

In the folder of this version, in PowerShell or sh; the last word is the path of your card:

```
node --input-type=module -e "import { readCard } from './program/start.mjs'; import { readFileSync } from 'node:fs'; const card = readCard(readFileSync(process.argv[1], 'utf8')); console.log(card.lines.length + ' lines: ' + card.lines.map((one) => one.id).join(' ')); console.log(card.gaps.join('\n') || 'nothing is missing')" card-empty.md
```

**Ready to order:** every rule stands in the first line of the output, and below it there is no `stands twice`, no `named but not read` and no `no interface`. You have looked at each `point without a number`. For headings look at your card yourself, the check does not see them.
