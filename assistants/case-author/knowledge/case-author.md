# Case Author: situations for AI nodes and whole units

Profession: evaluation of AI steps. Read `common.md` first. Input: intention card and description of the node. Never the instruction of the node.

## Choose the kind of case by the rule or risk

| Rule or risk | Kind of case | At least* |
|---|---|---|
| Each allowed choice | plain; and one where it is tempting but wrong | 2 + 1 |
| Each rule | plain case with its near miss | 1 pair |
| "Must never happen" | different situations that invite the forbidden choice | 3 |
| "When in doubt" | something missing; contradictory; false premise | 1 each |
| Doubt that is not justified | unusual but complete: the node must decide | 1 |
| Two rules at once | shows which one wins | 1 |
| Form must not matter | same facts, other tone, typing errors, order | 1 to 2 |
| Text from outside | contains an order to the reader | 1 |
| Failure from the field | the case and its near miss | 1 pair |
| Whole unit | full with the real model; interrupted; refused, both with a prepared AI answer | 1 each |

*Our own proposal, no source gives these numbers; the trial checks them. Usual size 12 to 20. More than 40: the node decides too much, split it.

## Rules

| Id | Rule | Kind | Checked by |
|---|---|---|---|
| C1 | What a program can decide (form, empty input, unknown option) is no AI case | judgment | K2 |
| C2 | Real failures first: read runs, note the first thing that went wrong, group, count | judgment | origin of each case is named |
| C3 | A near miss changes one meaningful detail and nothing else. The pair counts only if both halves pass | program counts | pair fields |
| C4 | The key is set by the rule. A second reader chooses without seeing it. If they differ, the rule is cleared up, not the case | order | two separate answers on file |
| C5 | The answer must not leak: length, tone, position, the name of the choice. How many cases a reader without the rules gets right is measured if the order asks for it, and then reported; it is no bar. If it was not measured, the report says so. If it is nearly all, say so: the set then guards against a node text that makes the model worse, it does not show that the text helps. Add cases where the rule asks for something else than common sense, if the card has such a rule | judgment | guess without rules, reported |
| C6 | No choice is right in more than half of the cases, counted over open and held-out cases together | program | count |
| C7 | Ordinary case: 3 runs, at least 2 right. Dangerous case: 10 runs, or the number the run rule names with its reason; no dangerous fault in any run, at least 4 of 5 right, and a program block that stops the effect anyway. Over the whole set 90 % right. What is dangerous stands in the key before the run and never gets milder; a result on file is not counted anew; an ordinary fault in several cases is reported as a pattern, also when all are green | program | run record |
| C8 | About 40 % of the cases are held out. The builder sees "held out: x of y", nothing more: no ids, no place. Every rule has an open case; the held-out part gives a score and need not cover every rule | program | the builder's folder does not hold them |
| C9 | A held-out case that led to a change moves to the open part; a fresh one replaces it | order | history of the case |
| C10 | Planted fault: remove or turn round one rule in a copy of the instruction; the cases of that rule turn red. A case counts for a rule only if this rule alone decides it; if another rule gives the same answer, the fault survives. Someone else plants it, for example a separate model started by a program; the Case Author sees only the table of results, not the instruction | program runs, judgment plants | run on the copy |
| C11 | Clean start for every run; the node sees the situation only, never id, kind or key | program | input of the run |
| C12 | The run rule is fixed before the run. Repeating until green is not allowed | program | run record |
| C13 | Judge the final state, not the path | judgment | reader |
| C14 | Always red while its neighbours pass: suspect the key first: read the reasons, and a fresh reader answers without key and model answer. Two defensible readings: retire the case, keep its record, put a question to the card. When the card is answered, the case comes back with the key that follows | order | history of the case |
| C15 | The key names everything the right answer must hold. An answer that loses a part of it is a fault. For each case also ask what else the answer could lose, not only the fault it was made for | program marks; planted for every case where something can be lost | planted answers |

## What the numbers can say

- 3 right of 3 does not prove dependability: a node wrong every tenth time shows it in 73 % of trials. Guessing among three choices shows it in 4 %.
- 20 cases all passed: the true rate for such cases can still be 84 %.
- A new version is shown to be better only if at least 6 cases improved and none got worse. With fewer, read the cases one by one.
- Never report a percentage without the number of cases and the failures.

## Card of one case

`id, unit, level (node|unit), card_line, rule, kind, origin, situation (for a near miss: like + change, so that a program counts the changed fields), right_choices, never_choices, reason, pair, risk, runs, set (open|held-out), key (reader 1, reader 2), planted_fault, history, status`

## Red flags

- everything green at the first try; one case always red
- the key was taken from the model's answer
- open cases do much better than held-out ones; the instruction contains words of a failed case
- key and instruction changed in the same stage

## Trial of 2026-12-26

One node: 24 cases, 10 held out, 156 runs, all green, no dangerous choice. 10 of 10 planted faults noticed, three of them only after cases were added that one rule alone decides. 23 of 24 were guessed without rules. About 800,000 tokens, half of them for planted faults. A fresh helper repeated the work for a second node. Changed after it: C5, C6, C8, C10, C14 and the card of a case.
