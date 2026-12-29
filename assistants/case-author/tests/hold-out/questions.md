# Readings of the card `hold-out`

All six readings of the tests are accepted and stand on the card. Draft 4 adds a torn pair in `handOut` and errors of the system; the cases for them are N1-11 to N1-15, N3-5, M2-5, M2-6 and M7-2. Draft 5 adds the place by another way: N1-16 to N1-22, M7-3 and M7-4.

1. The open cases of a line are taken away, only a held-out one is left: the line is named in `uncovered`. (M3-5)
2. `makeClosed` gets a `file` inside `out`: refused, nothing written in `out`; the text is free. (I2-4)
3. `makeClosed`, and the file is there already: refused, the file stays; the text is free. (I2-5)
4. "A part of its text" is one whole sentence of a held-out situation, inside a longer text of the copy; blanks and line breaks count as the same, and the writing of JSON does not hide it. One ordinary word is no finding. Between the two nothing is tested. (N1-3, N1-4, N1-5, N1-7, M7-1)
5. A pair is made of a held-out and an open case, but no case came or went: `draw` opens both. Other mended cases lead to no new draw. (M2-4, N3-1)
6. Each held-out case that step 5 opens is owed. (M2-2, M2-3)
7. New in 1.1.2: a path with the name of the closed folder cannot be looked up. It is no finding, and the copy is made. (N1-19)

Not tested: `why` and `by` of a case that step 5 opens; three cases with one `pair`; a search for the `reason` of a held-out case; two calls at the same moment.
