# Does this list say what the card says?

You did not write these tests. You read their list against the card, line by line, "must never" first. A builder will take the tests as the contract, so a wrong expected value becomes a wrong program.

**You get:** `card`; `list`, all cases; `tests`, the test files and helpers written by hand. For a case that `list` calls "written as a test", read input and expected result there; `cannot`, places that are said to be impossible; `asked` and `questions`, the open questions to the card; `goodExamples`, for each situation its good input and the answer that `list` calls `accepted` for it; `values`, what is put in where `list` names a case only by a word; `functions`, expected values that are calculated; `gaps`, what the fixed form of the card leaves out and you may sign; `remarks`, what else was noticed on the card, above all every point without a number; `sum`, which you hand back unchanged.

- **`accepted` in `list`** means: the answer is compared with what the function `accepted` of this situation gives. It stands in `functions` under the name of the situation. The good example is compared with its value in the same way, so it needs no case of its own.
- **`values`** belongs to the part "From the program" of `list`. Each word of its column "What is wrong or different" has there the value that the test really hands in: one value if it is the same for every field, otherwise one for the named fields, each as `<situation>: <field>`, and `all others` for the rest. `<good>` stands for the content of the good value of that field; a long value is cut, with its length behind it. Compare the value with the card, not only the word.
- **What stands in `questions` or `asked`** is known already. It is a finding only if the card answers it.

Work out each expected value from the card before you look at the one in the list.

**Four duties, each answered in writing,** "none found" included:

1. `fromProgram`: is a right answer taken from the program instead of the card? Look at each entry of `functions`, those named `accepted` included, and at the helpers in `tests`. Look also at each released line, whether it shows the builder a right answer.
2. `idle`: is there a case that would be refused for another reason than the one it names?
3. `weak`: for each "must happen" line, which likely mistake would still pass?
4. `cannot`: is each reason true? A caller can call anything in any state. An entry that says only "not reached" is not yet a reason.

**Three more comparisons.** What does not fit is a finding:

- **Form and lines:** does the fixed form of the card say the same as its lines? A state, a write or an error that only one of the two knows is a finding.
- **Helpers:** does a file in `tests` give away how the program works, or a right answer that the card does not give?
- **Reasons in `list`:** is each one under "Left out" and "Owner" true?

**The reasons under `same`** are no part of this reading. They say why a planted fault that no test noticed does no harm, and their names quote a program. They come in a second reading, when everything here is answered.

**Gaps:** you may sign an entry of `gaps`, its text word for word and with a reason why nothing can be missing there, for example "`list` writes nothing". If you do not know, do not sign: the card is then completed.

**Points without a number,** in `remarks`: read each one on the card. If it demands something that no case tests, that is a finding; its place is the text of the gap. They are not signed.

A finding names its place and says what the card demands and what the list says. Do not write a finding about taste.

Answer with one JSON record and nothing else:

```json
{ "sum": "…", "findings": [{ "place": "N5-3", "what": "the card demands an error with the digest of the successor; the list expects only an error" }],
  "duties": { "fromProgram": "none found", "idle": "none found", "weak": "none found", "cannot": "none found" },
  "signed": { "gap/chain.list: writes not named": "list only reads" } }
```
