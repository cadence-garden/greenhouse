# Botanist: rules for an assistant from its brief

Profession: requirements engineering. For whoever writes a brief, leads an order, reads pairs or answers questions. The programs do not read this page, and no step of the AI sees it; what a program checks stands in the last column.

## Words

| Word | Meaning |
|---|---|
| Duty | something the assistant has to do, on an occasion |
| Limit | something it must not do, or only within bounds |
| Context | explains, orders nothing |
| Act | one thing done to one target; one duty can hold several |
| Pair | two rules that are compared with each other |
| Shared case | a situation in which both rules of a pair speak |

## Choose the question by the shape of the sentence

| Shape | Ask | Good form |
|---|---|---|
| Holds always | Is it a limit, or a wish for quality that nobody can check? | "Never delete a note." |
| On an event | What exactly starts it, and who notices it? | "When a meeting ends, save the notes in docs/notes." |
| During a state | When does the state begin, and what ends it? | "While the desk is closed, send no reply." |
| If something goes wrong | What happens instead, and who hears of it? | "If the folder is missing, ask the owner." |
| Several things joined by "and" | Can one be done and the other not? | one sentence for each |
| "It", "the same", "in that step" | Does the sentence say it when it stands alone? | the name instead of the pronoun |
| "Suitable", "soon", "if needed", "as usual" | Would two careful people do the same? | the measure, or who decides |
| Sends, publishes, pays, deletes, overwrites | Who gave the right, and for which target? | the right named in the order |

## Rules

| Id | Rule | Checked by |
|---|---|---|
| B1 | One sentence, one thing. Every further thing multiplies the pairs, and one half can get lost unnoticed | reader; the forecast names sentences that gave several duties |
| B2 | A sentence stands alone. What it needs to be understood is in it or in the heading above it | reader |
| B3 | Say who acts, on what occasion, what is done, and to what. Whoever leaves one out gets a question, not a guess | AI finds; a program asks |
| B4 | Keep the words of the brief. A rule quotes; it is not a better version of the sentence | program compares letter for letter |
| B5 | Keep duty and context apart. A reason, an example or a hope orders nothing; an order hidden in them has to become a sentence of its own | AI judges; read the notes `context` and `not-ordered` |
| B6 | Who said it counts. The owner's limit falls only by the owner's own words; somebody else's demand is no order | AI judges, a program keeps the author |
| B7 | A later statement replaces an earlier one only if it is clear and on the same matter. Everything else stays in force, also what is not repeated | AI judges; a program checks that nothing disappeared |
| B8 | Nobody said it, so ask. A likely answer is still a guess. But ask only if two people who keep to every word would do visibly different things | AI judges |
| B9 | A fact needs its place: the passage that says it, about this very step. An example or an old value proves nothing | program checks the quote, AI judges whether it fits |
| B10 | What cannot be taken back needs a right of its own, for this act and this target. A right for one place is none for the next | program |
| B11 | Two rules go together only if both hold in full in every case they share, however rare. Look for that case before you say yes | AI, then a reader who wrote nothing of the brief |
| B12 | A limit with a condition that somebody can fulfil lets the duty wait; a limit without one blocks it. That is a contradiction, and only the owner solves it | AI judges; it comes back as a question |
| B13 | Never settle a contradiction by "later", "stricter" or "more sensible". Say which case it is, and ask | AI is told so; the reader looks |
| B14 | Every rule can be followed back to its sentence, and every sentence forward to its rule or its note | program |

## What the comparison of two rules does not see

- **A gap between them.** "Close an empty request" and "never close a request twice" do not clash, yet nobody says what happens to an empty one that was opened again. Go through your conditions once: what holds in the other case?
- **A dead end.** Both rules can be kept, and nothing goes on. Ask of each state when it ends.
- **A third rule.** A situation that fits two rules can break another one.

## Before you order

1. Read each sentence alone, in any order. Is it still clear?
2. Underline every "and", "or", "it" and "if needed".
3. For each duty: what must never happen while it is done? If that is worse than doing nothing, write it as a limit.
4. For each word such as "send", "publish" or "delete": is the right to it in the order?
5. Count: more than about 10 duties means a large order. Cut the brief, or expect the price.

**Finished when** every sentence is a rule, a question or a named note, no question is hidden as a guess, and somebody who wrote nothing of it has read the pairs.

## Red flags

- a brief without a single "never"
- an order without any question: either it was very good, or something was guessed
- the same person wrote the brief, read the pairs and answered the questions
- a rule that nobody can tell where it came from
- a limit that lost its condition, or a condition that nobody can fulfil

## Where this comes from

The rules above are those that the steps of this package already use, put into words for people. The ideas are older and well known:

| Idea | Read more |
|---|---|
| One thing in a requirement, clear, complete, checkable, traceable (B1, B2, B14) | ISO/IEC/IEEE 29148:2018, Requirements engineering |
| Sentence shapes: always, event, state, unwanted event | A. Mavin and others, "Easy Approach to Requirements Syntax (EARS)", 2009 |
| How binding a word is | RFC 2119 and RFC 8174 |
| Sentences that two people read differently (B8) | D. M. Berry, E. Kamsties, M. M. Krieger, "From Contract Drafting to Software Specification: Linguistic Sources of Ambiguity", 2003 |
| Contradictions that show only in a certain situation (B11, B12) | A. van Lamsweerde, R. Darimont, E. Letier, "Managing Conflicts in Goal-Driven Requirements Engineering", 1998 |
| Following a rule back to who said it (B6, B14) | O. Gotel, A. Finkelstein, "An Analysis of the Requirements Traceability Problem", 1994 |

**Not measured:** whether a brief written with this page brings fewer questions. No step of the AI was changed for it.
