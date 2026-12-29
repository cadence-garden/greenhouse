# Test Author: exact tests for program blocks

Profession: software test design. Read `common.md` first. Input: the intention card, with its description of the block. Never the program.

## Choose the technique by the shape of the rule

| Shape | Technique | At least |
|---|---|---|
| One field, values treated in groups | equivalence classes | 1 per class |
| Order: number, length, count, date | boundary values: last inside, first outside; if dangerous also the neighbours | 2 per edge; if dangerous 4: two inside, two outside |
| Answer depends on several conditions together | decision table | 1 per column with at most one fault, plus the pairs that cancel each other out |
| Next step depends on what happened before | state table | 1 per allowed move, 1 per forbidden move |
| Loop: ask, answer, ask again | round trip | once through each loop |
| Settings with no rule between them | base choice: one normal case, change one value at a time | 1 + the other values |
| Text with a fixed form (digest, time) | form classes: too short, too long, wrong letter, something after the end, other spelling of the same value, right form but impossible value | 1 per class |
| True for every input | property: twice = once; write then read = same; order does not matter | 1 per property, fixed seed |

| Our block | Backbone | Add |
|---|---|---|
| Validates a card | classes per field | one bad field per case, edges of lengths and counts |
| Compares revisions or digests | decision table | near miss in the last character, **both sides missing** |
| Decides the next step | state table | forbidden moves, loops |
| Records a result | state before and after | same record twice, earlier content kept |

## Rules

| Id | Rule | Kind | Checked by |
|---|---|---|---|
| T1 | Every field walks the list: missing, `null`, wrong type, empty, blank, ordinary, unusual but valid, one bad among good, a value the language converts silently. **Put the bad value on every side that holds the field**: on one side only it is refused as a difference and the missing check stays hidden. An *almost equal* value (blank at the end, other letter case, `01` for `1`) goes on one side only, once for each record. With many fields: one case per check, and one per field only where a forgotten field would go unnoticed. With several options to choose from, the first and the last are each the chosen one once. Each class needs a card line, a question or a written reason; the program reports the ones without | program | table of fields and classes is full |
| T2 | Every possible answer appears in a case, the positive one too | program | set of expected answers |
| T3 | One bad value per case; exception: two that cancel each other out | program counts, judgment for the exception | - |
| T4 | Each "must never" line has at least one dangerous fault, named by hand: a likely mistake of a builder. For all other entries the run shows what they catch | judgment | planted faults |
| T5 | Check the result, not calls or inner functions. The record counts as a result when it is what was promised | judgment | rebuild without change of behaviour stays green |
| T6 | One behaviour per test; the name says situation and result | judgment | reader |
| T7 | No loop, condition or calculated expected value inside a test. Small named helpers are allowed, also one that turns a crash into an answer. The test file may walk through a table of finished cases whose expected values are plain | program | scan of the test file |
| T8 | No mock. If one seems needed, the block does two jobs: question to whoever designed it | judgment | scan of the test file |
| T9 | Before the program exists: run against stand-ins that always give one and the same answer. Each test fails on at least one, by its own check, not because a file is missing. This proves the wiring, not the quality | program | run of the stand-ins |
| T10 | **The strongest proof.** Before the program exists: spoil a simple reference written from the card. After green: spoil the real program. Once per rule (condition turned round, `<` to `<=`, `&&` to `||`, emptied list, two checks swapped). A survivor goes to the Test Author as "this input gives this answer, is that right by the card?", without code. It gets a case, a question, or a written reason why the answer stays the same for every input; a reason that no longer fits is reported | program | run of the spoiled programs |
| T11 | After green look once at coverage: code no test reaches is a question ("who asked for this?"), not a target number | program | coverage report |
| T12 | `todo`, `skip`, `only` are not allowed in a counted run | program | scan of the test file |
| T13 | Tests of an entry or a joint plant faults **inside** the program, not only in a wrapper around it: argument ignored, answer of a part dropped, error passed over. Seen on 2026-12-26: the wrapper's faults were all noticed, five of 16 inside by nothing | program | planted faults |

## Form of the list

`id | card line | condition | technique and item | input | expected`; the dangerous faults stand in a list of their own (T4)

## Duties of the reader of `list.md` (K5)

The program names the places, the reader judges. The reader answers each of the four in writing, "none found" included:

1. **A right answer taken from the program under test:** an expected value that is a function reading the answer or calling the program. It must come from the card.
2. **An idle own case:** only a fault that refuses everything turns it red, so it proves nothing.
3. **A "must happen" line with only a weak case:** ask of each such line, "which likely mistake would still pass?"
4. **A place that "cannot happen":** is the reason true for every input? A caller can call anything in any state.

## Red flags

- expected value copied from the output, or calculated by the same formula
- only friendly values from the middle; no case that expects "accept"
- a test was changed because the program answered differently, without a line of the card
- a harmless rebuild breaks many tests
- 100 % coverage used as proof: it shows what ran, not what was checked

## Trial of 2026-12-26

A real block that writes receipts, 133 cases written from the card alone, 0.3 s. The block passed all: no fault in it. Then 35 faults were planted in the real block; two of them change nothing in its behaviour. Of the other 33 the old check noticed 22, the new tests 31. After a second part (200 cases, 0.5 s) all 33. Most of what the old check missed had the bad value on one side only, or one of three times never checked for its form.

**Programs that touch files (belongs to T8).** Each test makes its own new folder and removes it; no test needs another; the test sets file times and the present time, none reads the clock. What the computer does not allow (a link to a file on Windows) is named in the list and given to the reviewer.
