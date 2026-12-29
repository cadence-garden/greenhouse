# Order: blank texts in `describe.mjs`, for `make`

From 2026-12-27, for the `make.mjs` of Test Author version 1. Written down by the tester; no other card says it yet.

- M1. Under `open`, `nobody` or `caseAuthor` of a card line, a blank text or something that is not a text counts as not given. The line then needs a case, and without one `make` tells a problem that names the line.
- M2. Under `leave` or `open` of a situation or of a field, a blank text or something that is not a text counts as not given. This kind of value then needs its card line, and without one `make` tells a problem that names the kind.
- M4. `elsewhere` of a card line, also in a folder without `places.json`: a blank text or something that is not a text counts as not given. The line then needs a case, as in M1.
- M5. A blank `leave` or `open` in a field is as if it were not there: a reason that the situation gives for the same kind counts.
- M3. A text that is not blank counts as before.
- N1. A folder with such an entry gets PROVED. `prove` begins with `make` and does not go on after a problem.

Known: with `M7: { open: "  " }` the line had no case, and `prove` said PROVED.

## Interface

`await make(folder)` gives `{ problems: ["…"] }` and more, as today. An empty list: nothing is wrong.
