# Tests for proof, handed out again 2026-12-27

- Card draft 6, with the interface in this folder.
- 50 cases in two files: more.slow.test.mjs (19) and prove.slow.test.mjs (31). block.test.mjs is left out.
- New: M1-10 and M1-11: a reason under `same` and a question under `open` are texts with at least one visible sign. Two blanks, a tab, a line break or a number count as not given, so the verdict is not PROVED.
- New, for N1 and N9:
  - N1-3: a dangerous fault whose program does not load;
  - N1-4: a dangerous fault that ends the process, which gives NO VERDICT (card, D1);
  - N9-2: a wrong answer that comes only after the time limit of the run, 10 s without a sign of life; the case has no time limit of its own;
  - N9-3: a run that hangs, also without a time limit of its own.
- New: every helper file of a set is loaded fresh for each program.
  - N1-5: a helper keeps the program at its top. Both dangerous faults, which only the cases of an own file see through it, are noticed. A red change under `harmless` is told after a green one.
  - N1-6: the same through a helper of a helper.
  - N1-7: a helper loaded with `createRequire`: fresh, or refused by its name, never PROVED with the old program. On the mended runner it is refused by its name: NO VERDICT.
  - N1-8: two test files of one run share a helper: one copy within the run.
- `questions.md`: the questions to the card with their proposals, and the list of points for 1.1. The known issues of the release point to it.
- All cases green on the tester's own program, run from a fresh copy of this folder alone.
- Run one file at a time: SUBJECT=<the module of your prove command> node --test --test-concurrency=1 <file>.
