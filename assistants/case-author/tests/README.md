# The tests of the Case Author, version 1.1, edition 1.1.4

One folder for each program, written by other sessions than the program, from the card in the same folder. No model is called. `sums.json` in each folder names the sum of every file.

| Folder | Program | Proof with planted faults | Sum of its `sums.json` |
|---|---|---|---|
| `places/` | `units/places.mjs` | Short proof: all 288 dangerous planted faults noticed; automatic faults: not tried on this set. On the set before, five of 1,111 faults went unnoticed; four of them are caught since, the fifth changes nothing. | `18bec112f80c61f903409c264528f2d6c0a855bf89c3e19ec76598acfa4e61f3` |
| `marking/` | `units/marking.mjs` | NOT PROVED for the 304 tests: two planted faults were not noticed, one of them dangerous. The program itself answers both rightly. The full proof belongs to the 290 tests before. | `4d507625fe01dcb4f25b07c4130debaa73fb12fd705fbb3674e3199e7141e68b` |
| `hold-out/` | `units/hold-out.mjs` | 78 tests, nine of them new in 1.1.2. PROVED holds for the 69 before; for the new lines of the program and the new tests no faults were planted. | `b319bbb6a59940cf19c0d95e944af9e1246041e28d11d848e8a725c4f75389a2` |
| `run/` | `units/run.mjs` | PROVED | `deef3fc1fd5a3bfb7bf3c2cc3fe36049c4461ebb5e66e5366af0d53bc8de57c8` |
| `sum/` | `sum.mjs` | Short proof: all dangerous planted faults noticed; automatic faults: not tried. | `499a6d9dc2be0240b7bf41bbaec00a2f974f17f0c37b2a84e3b5c1b7a54e1d53` |
| `second-reader/` | `units/second-reader.mjs` | 136 tests: 226 of 226 planted faults noticed, run in parts; no long proof. Accepted for level 1 by a second session, own run. | `329fb21e9699172834d62ae0f63b5a7704d03d0926a095a1bb71df1f625ad8be` |
| `state/` | `units/state.mjs` | 351 tests: 274 of 274 planted faults noticed, run in parts; no long proof. Accepted for level 1 by a second session, own run. | `555f2bca78e1ec575955b1a76298f2b20b7f04fe96e90600e620a0c291ed37cb` |
| `command/` | `author.mjs` | 29 tests, level 1 only: 25 of 25 dangerous planted faults noticed one by one. NOT PROVED as a whole: no fault was planted for `start` (M1-1, M2-1). Accepted for level 1 by a second session, own run. | `37ac4323304977c23317434ee1f4c9b0737ed2cb31aacb174d0f3069ec000547` |
| `no-adapter/` | `author.mjs` with all units | 1 test, new in 1.1.1: red before the refusal was changed, green after it. No planted faults. | `94aef6d44785bcb7fd8ef70c18d28a3b9cca3e5bcf25dab4bc268d8a118c68a9` |

"Proof": faults were planted in a program on purpose, and the tests had to notice each one. PROVED means they noticed all. The programs `places`, `marking`, `run` and `sum` are the same as in 1.0, and so are their sets.

**Edition 1.1.4:** M6-4 and M6-6 of `state` wrote a detour in a path with backslashes, which on Linux are signs of a name like any other. They now take the separator of the system; what they demand is the same, and on Windows they write the same paths as before. No program was changed, and no planted fault was tried again. All nine sets run on Windows and on Linux.

**Edition 1.1.3:** no program and no test was changed. The package for npm leaves this folder out; how it is packed, installed and started is tested by `scripts/pack-test.mjs` of the repository.

**Edition 1.1.2:** `hold-out` finds the closed folder in the copy also by another way to it, see "The place in the copy" in `hold-out/card.md`. Six of the new tests (N1-16, N1-17, N1-18, N1-20, N1-21, N1-22) were red before the change and are green after it. The tests of `hold-out` now take the long name of the folder for temporary files; before, M6-1 and I2-1 were red where Windows gives a short one. Only this set ran again.

**Edition 1.1.1:** the invented words in the test data of `marking`, `places`, `run` and `state` and some names were exchanged, and `no-adapter/` is new. What the tests check is the same. The proofs above were made with the words before and were not repeated.

**All programs together:** 1.1 was tried on one real order, see the README above.

Run one set from inside its folder; `SUBJECT` names the program. For example in `tests/marking/`, PowerShell and then sh:

```
$env:SUBJECT = "../../units/marking.mjs"; node --test --test-concurrency=1
SUBJECT=../../units/marking.mjs node --test --test-concurrency=1
```

For `command/` and `no-adapter/` it is `../../author.mjs`, for `sum/` `../../sum.mjs`. The tests write only into the folder for temporary files.
