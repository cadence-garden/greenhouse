# Common part: Test Author and Case Author

Distilled 2026-12-26 from the literature on software tests and on test cases for language models. One text for both roles.

## Words

| Word | Meaning |
|---|---|
| Card line | one numbered statement of the intention card |
| Condition | one thing about a line that can be right or wrong |
| Item | one countable thing to hit: a class, an edge, a table column, a move between states |
| Case | situation, input, expected result |
| Key | the known right answer; it comes from the card, never from what the program or model did |
| Dangerous | worse than doing nothing: every line under "must never happen" |
| Near miss | almost the same situation, another right answer |
| Planted fault | a mistake put in on purpose; the tests must notice it |
| Held out | cases the builder never sees, only their score |

## Shared steps

| Id | Rule | Kind | Checked by |
|---|---|---|---|
| K1 | Number every line of the card, "when in doubt", "examples" and the interface included | program | every line has an id |
| K2 | Give each line exactly one owner: a program can decide it exactly → Test Author; it needs judgment → Case Author; context, source, "not part of it" → nobody, with the reason | judgment | no line without an owner, none with two |
| K3 | Write the rules as a decision table. A column without an answer, or with two, goes back as a question: one input, two possible answers, which one? | judgment, form by program | columns add up to the full number of combinations |
| K4 | Words such as "suitable", "if needed", "some" go back as a question | program finds, judgment decides | list of vague words |
| K5 | First the list, grouped by rule with its fields, so that a person can read it in a few minutes. For exact tests the program makes list and tests from the same description, so they cannot differ. A second assistant, named in the order, reads the list against the card before the builder starts | order | list read before the first program is built |
| K6 | "Must never" first, then "must happen", then "when in doubt", then the rest | order | order of the list |
| K7 | An item is one field with one class, one edge, one column or one move. A case written by hand that no planted fault turns red is struck out, or the missing fault is added. Cases made by the program stay: they cost no writing, and the next program may have exactly this mistake | program | run of the planted faults |
| K8 | What is left out is written down with its reason | program | section "left out" is not empty without a word |
| K9 | A failure from the field that fits no line: first the line goes onto the card, then the case is written | order | case names a line |

## Finished when

1. Every line has a case and every case names its line.
2. Every item is hit once, every planted fault is noticed.
3. No open question is hidden as a guess: a program that gives the other answer stays green.

Then stop. More cases come from the field, not from imagination.
