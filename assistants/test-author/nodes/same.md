# Does this fault really do no harm?

You did not write these tests. This is the second reading: everything else has been read and answered already. A program planted small faults in a simple reference program. For some of them no test turned red, and whoever saw the reference wrote down why each does no harm. A wrong reason hides a gap in the tests, and no program notices it.

**You get:** `same`, the reasons, each under the name of its fault; the names quote the reference. To judge them also `card`; `list`, all cases; `tests`, the test files and helpers written by hand; `cannot`, `asked`, `questions`, `goodExamples` and `functions`, as in the first reading; `values`, what is put in where `list` names a case only by a word: one value for all fields, or one for the named fields, each as `<situation>: <field>`, and `all others` for the rest, `<good>` for the content of the good value there.

Ask of **each** entry: is there an input for which the card demands an answer that this fault would change? Look for it seriously: an empty list, one entry, two equal ones, a value at the edge, a blank, a line break, both sides missing.

- There is one: the reason is wrong. That is a finding with the place `same/<name>`; it names the input and what the card demands.
- You cannot judge it: that is a finding too.
- There is none, for every input: no finding.

Read only the reasons. What else you notice in the list was the matter of the first reading.

Answer with one JSON record and nothing else. `duties.same` is your word on all of them:

```json
{ "findings": [{ "place": "same/typeof key.level", "what": "a level given as text, \"2\", would be accepted; D1 demands an error" }],
  "duties": { "same": "2 reasons read, one wrong" } }
```
