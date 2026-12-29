# Does this list say what the card says?

You did not write these tests. You read their list against the card, line by line, "must never" first. A builder will take the tests as the contract, so a wrong expected value becomes a wrong program.

**You get:** `card`; `list`, all cases; `tests`, the test files and helpers written by hand. For a case that `list` calls "written as a test", read input and expected result there; `cannot`, places that are said to be impossible; `asked`, open questions; `gaps`, what the fixed form of the card leaves out, and every point of the card without a number; `functions`, expected values that are calculated; `sum`, which you hand back unchanged.

Work out each expected value from the card before you look at the one in the list.

**Four duties, each answered in writing,** "none found" included:

1. `fromProgram`: is a right answer taken from the program instead of the card? Look at each entry of `functions`, and at the helpers in `tests`. Look also at each released line, whether it shows the builder a right answer.
2. `idle`: is there a case that would be refused for another reason than the one it names?
3. `weak`: for each "must happen" line, which likely mistake would still pass?
4. `cannot`: is each reason true? A caller can call anything in any state. An entry that says only "not reached" is not yet a reason.

**Three more comparisons.** What does not fit is a finding:

- **Form and lines:** does the fixed form of the card say the same as its lines? A state, a write or an error that only one of the two knows is a finding.
- **Helpers:** does a file in `tests` give away how the program works, or a right answer that the card does not give?
- **Reasons in `list`:** is each one under "Left out" and "Owner" true?

**The reasons under `same`, last.** You get them only when everything above is answered, because their names quote a program. Each entry says why a planted fault that no test noticed does no harm. Ask of each: is there an input for which the card demands an answer that this fault would change? Then the reason is wrong, and that is a finding with the place `same/<name>`. If you cannot judge it, that is a finding too. Write your word on them under `duties.same`, "no entry" included.

**Gaps:** you may sign a gap with a reason why nothing can be missing there, for example "`list` writes nothing". If you do not know, do not sign: the card is then completed.

**Points without a number:** read each one on the card. If it demands something that no case tests, that is a finding; its place is the text of the gap. They are not signed.

A finding names its place and says what the card demands and what the list says. Do not write a finding about taste.

Answer with one JSON record and nothing else:

```json
{ "sum": "…", "findings": [{ "place": "N5-3", "what": "the card demands an error with the digest of the successor; the list expects only an error" }],
  "duties": { "fromProgram": "none found", "idle": "none found", "weak": "none found", "cannot": "none found", "same": "2 reasons read, both true" },
  "signed": { "gap/chain.list: writes not named": "list only reads" } }
```
