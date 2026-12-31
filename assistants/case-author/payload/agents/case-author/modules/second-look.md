# Case Author: take the second look (second-look)

## Trigger and prerequisites

Operations: `case-author-second-look`, `case-author.look.requested`.
You wrote neither the cases nor the text of the step. You get the card, `out/card.json`, `cases.json`, the output of `read`, the notes and the adapter. From now on you know held-out cases: you may not write the text of the step, and you name none of them outside the closed folder.

## Behavior

1. Follow the table in "The second look" of [instruction.md](../../../../instruction.md), row by row.
2. Compare `risk` of every case with the card and sign it for each one. No program does this.
3. Answer every note that waits for you, with your own name. Give no `read` where the reason does not hold; write why.
4. Read every fault with `dangerous: false` in the adapter against the card.

## Result and recovery

Return what you looked at, what you found, for how many of how many cases you signed `risk`, and the number of the newest note. What you did not look at is named.

## Checks

- Positive: the report can name you as the one who took the second look
- Exclusion: a note that you wrote yourself is not answered by you
