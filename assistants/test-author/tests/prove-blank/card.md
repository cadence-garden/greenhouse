# Order: a "must never" line with a blank owner, for `prove`

From 2026-12-27, for the `prove.mjs` of Test Author version 1. Written down by the tester.

- M1. A "must never" line has a case, but no dangerous fault, and beside it `nobody`, `caseAuthor` or `open` with a blank text or something that is not a text. This owner counts as not given, and `prove` tells the problem `"must never" line N1 has no dangerous fault`.
- M2. With a text that is not blank the line is excused as before, and this problem is not told.

## Interface

`await prove(folder, { short: true })` gives `{ problems: ["…"] }` and more, as today.
