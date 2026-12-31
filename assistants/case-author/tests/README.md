# The tests of the Case Author, version 1.2, edition 1.2.0

One folder for each program, written by other sessions than the program, from the card in the same folder. No model is called. `sums.json` in each folder names the sum of every file.

| Folder | Program | Proof with planted faults | Sum of its `sums.json` |
|---|---|---|---|
| `places/` | `units/places.mjs` | Short proof: all 288 dangerous planted faults noticed; automatic faults: not tried on this set. On the set before, five of 1,111 faults went unnoticed; four of them are caught since, the fifth changes nothing. | `18bec112f80c61f903409c264528f2d6c0a855bf89c3e19ec76598acfa4e61f3` |
| `marking/` | `units/marking.mjs` | NOT PROVED for the 304 tests: two planted faults were not noticed, one of them dangerous. The program itself answers both rightly. The full proof belongs to the 290 tests before. | `4d507625fe01dcb4f25b07c4130debaa73fb12fd705fbb3674e3199e7141e68b` |
| `hold-out/` | `units/hold-out.mjs` | 80 tests, nine of them new in 1.1.2 and two in 1.2.0. PROVED holds for the 69 before; for the new lines of the program and the new tests no faults were planted. | `aa311e58ca4e1c4d15a8e78aad37501f8afc919e62937b6a4657967079ad9c36` |
| `run/` | `units/run.mjs` | PROVED | `deef3fc1fd5a3bfb7bf3c2cc3fe36049c4461ebb5e66e5366af0d53bc8de57c8` |
| `sum/` | `sum.mjs` | Short proof: all dangerous planted faults noticed; automatic faults: not tried. | `499a6d9dc2be0240b7bf41bbaec00a2f974f17f0c37b2a84e3b5c1b7a54e1d53` |
| `second-reader/` | `units/second-reader.mjs` | 136 tests: 226 of 226 planted faults noticed, run in parts; no long proof. Accepted for level 1 by a second session, own run. | `7bc8a8cdecfd9890b4380a4c1b663545cb15d0c8efb132843229a6fd3f6b3c9e` |
| `state/` | `units/state.mjs` | 359 tests, eight of them new in 1.2.0. For the 351 before: 274 of 274 planted faults noticed, run in parts; no long proof; accepted for level 1 by a second session, own run. For the new lines no faults were planted. | `e061c103d901b129b1a7a5a122ab4151b3d9bb55bb71f10d9df6dd5eb7b05130` |
| `command/` | `author.mjs` | 38 tests, level 1 only, nine of them new in 1.2.0; for these no faults were planted. For the 29 before: 25 of 25 dangerous planted faults noticed one by one. NOT PROVED as a whole: no fault was planted for `start` (M1-1, M2-1). Accepted for level 1 by a second session, own run. | `aba50774932c9715c814ca97ea49b7b3bed5128c9aef361842d842966534e438` |
| `no-adapter/` | `author.mjs` with all units | 1 test, new in 1.1.1: red before the refusal was changed, green after it. No planted faults. | `94aef6d44785bcb7fd8ef70c18d28a3b9cca3e5bcf25dab4bc268d8a118c68a9` |

"Proof": faults were planted in a program on purpose, and the tests had to notice each one. PROVED means they noticed all. The programs `places`, `marking`, `run` and `sum` are the same as in 1.0, and so are their sets.

**Edition 1.2.0:** the reading without the rules happens only if the order has `tryGuessing: true`. Changed were the cards in `state/`, `command/`, `hold-out/` and `second-reader/`, their tests but those of `second-reader/`, and the programs `units/state.mjs`, `units/hold-out.mjs` and `author.mjs`; `units/second-reader.mjs` is byte for byte that of 1.1.4.

- **No expectation of an earlier test was changed.** Their orders now have `tryGuessing: true`, set in `state.help.mjs` and `world.help.mjs`; so they show that everything works as in 1.1 for an order that asks.
- **New:** G6-1 to G6-8 of `state`; I3-1 and I3-2 of `hold-out`; N7-1 (twice), N7-2, N7-3, N7-4 and V1-3 of `command`, and N7-5, M8-5 and N7-6 in its new file `example.test.mjs`, which takes the set of `example/` from `close` to GREEN with the real units.
- `interface.md` in `run/` and `sum/` is the older draft without the new field, because neither program uses the field.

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
