# The tests of the Case Author, version 1.3, edition 1.3.0

One folder for each program, written from the card in the same folder, by other sessions than the program. **Two exceptions:** the tests that are new since 1.2.0, named below, were written by the same session that changed the programs; so was `wrong-keys/`. A fresh reader looked at them once, see edition 1.3.0. No model is called. `sums.json` in each folder names the sum of every file.

| Folder | Program | Proof with planted faults | Sum of its `sums.json` |
|---|---|---|---|
| `places/` | `units/places.mjs` | Short proof: all 288 dangerous planted faults noticed; automatic faults: not tried on this set. On the set before, five of 1,111 faults went unnoticed; four of them are caught since, the fifth changes nothing. | `18bec112f80c61f903409c264528f2d6c0a855bf89c3e19ec76598acfa4e61f3` |
| `marking/` | `units/marking.mjs` | NOT PROVED for the 304 tests: two planted faults were not noticed, one of them dangerous. The program itself answers both rightly. The full proof belongs to the 290 tests before. | `4d507625fe01dcb4f25b07c4130debaa73fb12fd705fbb3674e3199e7141e68b` |
| `hold-out/` | `units/hold-out.mjs` | 80 tests, nine of them new in 1.1.2 and two in 1.2.0. PROVED holds for the 69 before; for the new lines of the program and the new tests no faults were planted. | `aa311e58ca4e1c4d15a8e78aad37501f8afc919e62937b6a4657967079ad9c36` |
| `run/` | `units/run.mjs` | PROVED | `deef3fc1fd5a3bfb7bf3c2cc3fe36049c4461ebb5e66e5366af0d53bc8de57c8` |
| `sum/` | `sum.mjs` | Short proof: all dangerous planted faults noticed; automatic faults: not tried. | `499a6d9dc2be0240b7bf41bbaec00a2f974f17f0c37b2a84e3b5c1b7a54e1d53` |
| `second-reader/` | `units/second-reader.mjs` | 136 tests: 226 of 226 planted faults noticed, run in parts; no long proof. Accepted for level 1 by a second session, own run. | `7bc8a8cdecfd9890b4380a4c1b663545cb15d0c8efb132843229a6fd3f6b3c9e` |
| `state/` | `units/state.mjs` | 360 tests, eight of them new in 1.2.0 and one in 1.3.0. For the 351 before: 274 of 274 planted faults noticed, run in parts; no long proof; accepted for level 1 by a second session, own run. For the new lines no faults were planted. | `f4e899b934eb52849aed9224b4ff97a7cbf7c55e554cf1158c0e6adfe029ddaa` |
| `command/` | `author.mjs` | 39 tests, level 1 only, nine of them new in 1.2.0 and one in 1.3.0; for these no faults were planted. For the 29 before: 25 of 25 dangerous planted faults noticed one by one. NOT PROVED as a whole: no fault was planted for `start` (M1-1, M2-1). Accepted for level 1 by a second session, own run. | `f565ff5f3cda05ee549d84e8e1738739482fe78b9a2b5b59d78af47ce35736ef` |
| `no-adapter/` | `author.mjs` with all units | 1 test, new in 1.1.1: red before the refusal was changed, green after it. No planted faults. | `94aef6d44785bcb7fd8ef70c18d28a3b9cca3e5bcf25dab4bc268d8a118c68a9` |
| `wrong-keys/` | `author.mjs` with all units | 14 tests, new in 1.3.0. Two faults were planted by hand, both noticed: a wrong answer that is only `wrong` passes as right, and the doubt names another case. | `0601db6fd44bacc933d3e9d9f7a511f6fa8fefc430958b3086e7acd7e23816b7` |

"Proof": faults were planted in a program on purpose, and the tests had to notice each one. PROVED means they noticed all. The programs `places`, `marking`, `run` and `sum` are the same as in 1.0, and so are their sets.

**Edition 1.3.0:** no program and no older test was changed. A fresh reader, who had written none of them, looked once at the tests that are new since 1.2.0 and at `wrong-keys/`, and said which wrong program would still pass. Three gaps were found and closed: G6-9 of `state` (the line on guessing also stands beside RED and NOT RUN YET), N7-7 of `command` (a third `read` asks nobody without the rules), and `wrong-keys/` now compares which case the doubt names. The three faults, planted again, are noticed.

`wrong-keys/` is new: in the set of `example/` one key after the other is turned round, and a stand-in for the second reader answers by the card. It proves what the programs make of the answer. Whether a real model finds a wrong key is not shown by it. A case whose key is right and whose `risk` or never choices are wrong is not tried there either.

**Edition 1.2.0:** the reading without the rules happens only if the order has `tryGuessing: true`. Changed were the cards in `state/`, `command/`, `hold-out/` and `second-reader/`, their tests but those of `second-reader/`, and the programs `units/state.mjs`, `units/hold-out.mjs` and `author.mjs`; `units/second-reader.mjs` is byte for byte that of 1.1.4.

- **No expectation of an earlier test was changed.** Their orders now have `tryGuessing: true`, set in `state.help.mjs` and `world.help.mjs`; so they show that everything works as in 1.1 for an order that asks.
- **New:** G6-1 to G6-8 of `state`; I3-1 and I3-2 of `hold-out`; N7-1 (twice), N7-2, N7-3, N7-4 and V1-3 of `command`, and N7-5, M8-5 and N7-6 in its new file `example.test.mjs`, which takes the set of `example/` from `close` to GREEN with the real units.
- `interface.md` in `run/` and `sum/` is the older draft without the new field, because neither program uses the field.

**Edition 1.1.4:** M6-4 and M6-6 of `state` wrote a detour in a path with backslashes, which on Linux are signs of a name like any other. They now take the separator of the system; what they demand is the same, and on Windows they write the same paths as before. No program was changed, and no planted fault was tried again. All sets run on Windows and on Linux.

**Edition 1.1.3:** no program and no test was changed. The package for npm leaves this folder out; how it is packed, installed and started is tested by `scripts/pack-test.mjs` of the repository.

**Edition 1.1.2:** `hold-out` finds the closed folder in the copy also by another way to it, see "The place in the copy" in `hold-out/card.md`. Six of the new tests (N1-16, N1-17, N1-18, N1-20, N1-21, N1-22) were red before the change and are green after it. The tests of `hold-out` now take the long name of the folder for temporary files; before, M6-1 and I2-1 were red where Windows gives a short one. Only this set ran again.

**Edition 1.1.1:** the invented words in the test data of `marking`, `places`, `run` and `state` and some names were exchanged, and `no-adapter/` is new. What the tests check is the same. The proofs above were made with the words before and were not repeated.

**All programs together:** 1.1 was tried on one real order, see the README above.

Run one set from inside its folder; `SUBJECT` names the program. For example in `tests/marking/`, PowerShell and then sh:

```
$env:SUBJECT = "../../units/marking.mjs"; node --test --test-concurrency=1
SUBJECT=../../units/marking.mjs node --test --test-concurrency=1
```

For `command/`, `no-adapter/` and `wrong-keys/` it is `../../author.mjs`, for `sum/` `../../sum.mjs`. The tests write only into the folder for temporary files.
