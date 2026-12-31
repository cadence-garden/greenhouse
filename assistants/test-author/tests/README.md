# The tests of the Test Author

**Edition 1.4.0:** no program and no older test was changed. A fresh reader, who had written none of them, looked once at `version-1-1/`, `version-1-2/` and `version-1-3/`, and said which wrong program would still pass. `version-1-4/` is new and closes what was found, 30 cases. Run it there with `node --test`, without `SUBJECT`. Eight faults were planted by hand, one at a time, on Windows: all are noticed. The programs were right in every point.

| `held.slow.test.mjs` | What it would notice |
|---|---|
| the clean helper | Another word in its command, so another tool or no confinement; a key or a token of the environment that reaches it; a kind of secret or held-out file whose reading does not end it at once, 23 kinds |
| its commands | A test that the helper wrote reads a file outside of its folder and of this version |
| the second reader | The reasons in `cannot` and `asked` do not reach it |
| the short way | `prove --program <file> --short` counts as a proof |

The five gaps in the tests of `ask.mjs` that `known-issues.md` names were not looked at again.

**Edition 1.3.1:** four new cases in `version-1-3/ask.test.mjs`, for a finding that the first reading puts at the place `same`. Before the mend all four were red. Eight faults were planted in the new lines by hand, one at a time, on Windows: all are noticed, two of them only since these cases were made sharper for it. The numbers of 1.3.0 below are without these four.

**Edition 1.3.0:** `version-1-3/` is new, 61 cases on Windows and 62 elsewhere: 50 and 51 in `ask.test.mjs`, 11 in `verdict.slow.test.mjs`. 36 faults were planted in the new programs by hand, one at a time, on Windows: all were noticed. No older test was changed. Like the others of 1.1 and 1.2 they were written by the same session as the program, and before it; a stand-in plays the model.

| File | What it would notice |
|---|---|
| `ask.test.mjs`, the reference | Anything but the card and its interface goes to the model; a reference that is there is overwritten; an answer in another form counts |
| the same file, the first reading | Something of its step is missing, among it what the reader did not get before 1.3; the value behind a word of the list is missing, wrong or cut without its length; the reference, a fault or a reason under `same` goes along; a gap is offered that `state` refuses; the tests have changed since `make`; `state` says `READY` before the second reading |
| the same file, the second reading | It runs before the first one or after a change; its word loses or doubles findings of the first, also one that the first put at the place `same` |
| the same file, answers and ends | Eight wrong forms of an answer count, or it is asked a third time; tokens of a refused try are lost; a call goes on after its limit of time or after the end of the program |
| `verdict.slow.test.mjs` | Another verdict, count of faults, place, unnoticed fault, state or hand-out than in edition 1.2.4, on eleven finished sets with saved answers. The expected values were taken from 1.2.4, where the file is green too |

**Not on Windows:** the case of a program that is ended by a signal. The stop itself is the code of the clean helper, now in `helper/end.mjs`; its cases stand in `version-1-2/`.

**Edition 1.2.4:** `version-1-2/helper.slow.test.mjs` now looks whether a stopped helper is really gone. Before, it compared only the word in the record, and was green on Linux although the helper went on there. The stand-in waits until the test, after the starter has returned, writes a file; whoever still runs then leaves a sign, and no sign may come. No test was taken out or loosened; the six cases that stop the helper check more, and these are new:

| Case | What it would notice |
|---|---|
| limit of time | The helper goes on after its time. The order still takes only whole minutes: the test shortens the minute from outside, in the clock of the process |
| a process that the helper started | Only the shell or the helper is stopped, not what it started |
| the check works | The same case with a copy of `start.mjs` whose stop does nothing. It must be seen to go on: if not, the sign proves nothing. The record must say that the helper could not be stopped, with exit code 3 |
| a process that no stop reaches | The starter waits for it, or the record says that all is gone |
| the starter is ended by `SIGHUP`, `SIGINT`, `SIGTERM`, three cases | The helper stays behind |

**What a system does not allow:** the last three cases exist only elsewhere than on Windows, so the set has 43 cases on Windows and 46 on Linux; on Windows a line in the output names them. Windows has no such signals between processes: a starter that is ended from outside is ended hard, and its helper goes on, as in all editions before. Ctrl+C in a window of Windows is not tested. The process group, and that ended processes which nobody has collected do not count, are used only elsewhere; the second of these has no case of its own. macOS runs none of these tests.

**Edition 1.2.3:** no program and no test was changed. The package for npm leaves this folder out; how it is packed, installed and started is tested by `scripts/pack-test.mjs` of the repository.

**Edition 1.2.2:** `version-1-2/helper.slow.test.mjs` takes the full name of the folder for temporary files. Before, 17 of its 23 tests were red where Windows gives that folder in a short form such as `RUNNER~1`. No other test was changed.

**Edition 1.2.1:** only texts, comments and example data were changed; the names and the number of the tests are the same, but for the two large cards in `start/`, now called `shelf` and `counter`. Both are invented, with the size and the shape of the real ones they replace. Tried on 1,051 faults planted in `program/start.mjs`: the new cards notice the same 145 as the old ones, test by test. The planted faults in the table below were tried before this edition, not again with it.

**Version 1.2:** `version-1-2/` holds the tests of the neighbours and of the start of a clean helper, 39 cases at first, 43 on Windows and 46 elsewhere since edition 1.2.4, run in the same way. The first 39 were written before the programs and were red then; all by the same session as the program, so the review reads them too. No model is called: a stand-in plays it.

**Version 1.1:** `version-1-1/` holds the tests of what is new: line numbers, the short way, the proof of large sets. Run them there with `node --test`, without `SUBJECT`. **They were written by the same session as the change,** so the review reads them too.

**Two older tests were changed, because 1.1 answers otherwise on purpose:** `start/` M1-8 no longer demands that `AM2.`, `M6.1` and `| U123 |` are passed over; `start-files/` I3-2 no longer demands that an order without `reader` is refused. All other files are those of 1.0. The planted faults in the table below were tried with 1.0, not again with 1.1.

One folder for each program. They were written by other sessions than the program, from the card in the same folder. The folders are copies, unchanged but for the two tests above and the texts of this edition; `sums.json` names the sums of their files. No model is called.

**The cards and texts call each other by their first names:** `card-places.md` is `start/card.md`, `card-proof.md` is `proof/card.md`, `card-hand-out-state.md` is `hand-out/card.md`. `card-next-give.md` belongs to the commands `next` and `give`, which this version does not have.

**The cards in these folders differ from each other, and that is no mistake:** each one is the card as it stood when its tests were written, and later additions to the cards are not in the older folders.

| Folder | `SUBJECT` | Cases | Planted faults | Sum of its `sums.json` |
|---|---|---|---|---|
| `start/` | `../../program/start.mjs` | 136 | The 135 cases before the last addition: every planted fault was noticed; the added case N2-30 was tried with its own three faults, all noticed. | `34726795b2391fcfce9d24ad9f705134c8e4e5ad715281810e4872b6ae84e63f` |
| `start-files/` | `../../program/start.mjs` | 19 | PROVED: every planted fault was noticed. | `1c61ed0e00d6e5f60886400ee4182f00554f9cce7d29fcc2455c62b075a789d6` |
| `hand-out/` | `../../program/hand-out.mjs` | 114 | Short proof: all 78 dangerous planted faults noticed; automatic faults: not tried. The one slow fault turns its test red by a crash of the helper, not by the test's own check; the quick test M1-1 catches the same fault by its check. | `5971d6d7395ffbf9eec412a5d209c752a10d74c7fd555133422fba3f8f652a8c` |
| `proof/` | `../../author.mjs` | 50 | 50 of 50 green on this version; the runner before its last mend is red in N1-5, N1-6 and N1-7, as it must be. Its own planted faults on the final files: 22 of 23 noticed; the 23rd changes nothing for any input (it takes out a line of the reference that no folder of tests can reach). The harmless change stays green. 713 automatic faults not tried. | `25ceb350b0e9d233fe45e48c3a7ecf165deed42e5235a0e8224ea980fdeee4a3` |
| `make-blank/` | `../../program/make.mjs` | 11 | Short proof: all 12 dangerous planted faults noticed; automatic faults: not tried. | `7291aebc428fa2321a2173fd6ac131cfb8958948c3a9bdb45dd85d886f9eb895` |
| `prove-blank/` | `../../program/prove.mjs` | 5 | Short proof: all 5 slow planted faults noticed; it has no dangerous ones; automatic faults: not tried. | `1a0a5ea251613dff1322214045980ddb7f66b25adc782ea5eb2f28b730e9a424` |

**The short proofs ran once more on the final `program/one-run.mjs` of version 1.0, `db257945…`,** and every fault was noticed: `start` 113 of 113, `start-files` 15 of 15, `hand-out` 78 of 78, `make-blank` 12 of 12, `prove-blank` 5 of 5 slow ones.

`proof/questions.md` was written before the last mend of the runner: N1-5 to N1-7 are green on this version, and a test's own `timeout` is not applied in the proof.

**Run one folder from inside it,** for example `tests/start/` in PowerShell, then in sh:

```
$env:SUBJECT = "../../program/start.mjs"; node --test --test-concurrency=1
SUBJECT=../../program/start.mjs node --test --test-concurrency=1
```

`proof/` takes some minutes: each case is a whole proof. The tests write only into the folder for temporary files. **For `version-1-2/` the full name of that folder may have only plain signs:** English letters, digits and `_ . : / \ -`, so no blank.
