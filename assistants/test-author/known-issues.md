# Known issues of the Test Author, version 1.3, edition 1.3.0

Collected 2026-12-27. **Level:** 1 normal work, 2 something is missing, 3 a crooked order, 4 stress; "full way": only there. "Open" means: not mended in 1.3.0. "Dangerous" means: the word `PROVED` or `READY` can say more than is true.

## Dangerous: the program does not notice it

| Level | Issue | Seen when | What to do |
|---|---|---|---|
| 4 | **In a slow test the proof does not ask whether the planted fault was noticed by the test's own check: any error counts as noticed.** A slow test that checks nothing can so be counted. Only for a "must never" line the proof does ask. In our own sets: 60 slow tests, all with a check of their own; in one of them, `hand-out` M2-1, the planted fault does not reach it | A case in `*.slow.test.mjs` breaks off with an error instead of comparing a result | The second reader looks whether every slow test has a check of its own. Open |
| 4 | **Some helpers are still loaded once and kept,** and answer for the later programs: helpers named `.ts` or `.mts`, a helper that keeps the program on `globalThis`, a folder reached through a junction, two files of a program that load each other | Faults stay unnoticed and the proof says `NOT PROVED`, although a case is meant for them. A red change under `harmless` can look green too | Name helpers `*.help.mjs`, keep nothing on `globalThis`, name the real path of the folder. A fault in a program of the last kind: try it alone, with `SUBJECT` set to a spoiled copy |
| 2 | **Numbered lines can be lost without a word.** They get no place and no gap, so `PROVED` says nothing about them | The end of a code block is forgotten, and a block inside a list point (`` - ```js ``) follows later: the lines between are gone. Seen on none of 101 real cards | After `start` compare the number of `lines` in `card.json` with the numbered lines on the card. No code blocks in list points. Open |
| 4 | **A process with an environment of its own gets the right program.** The proof passes the spoiled one on through `NODE_OPTIONS` | A test starts a process with `env: { … }` without `...process.env`. The planted fault is then "not noticed", or another case notices it and nobody sees the gap | Start processes with `env: { ...process.env, … }` |
| 1 | **The writer can see the reference.** The files lie in one folder | A session that writes expected values opens the folder of the order | Give the writer a folder of its own (full-way.md, "Keep A apart") |
| 2 | **Names are no proof.** `by` and `signed` are only texts | Somebody enters the name of the reader | The lead makes sure that the reader is another session |
| 2 | **A wrong reason under `same` hides a gap in the tests.** Whoever plants the faults and knows the reference also writes why an unnoticed fault does no harm. No program notices if nobody has read the reasons, and `hand-out` goes through. A new or changed reason does not call the reader back either: the answer of the reader holds only the sum of the test files, not of `faults.mjs` | `state` says `READY WITH EXCUSES <n>`, and lists the reasons; `report.json` holds them under `excuses` | The second reading, `ask.mjs same` (full-way.md, step 10). After `ask.mjs reader` a finding keeps `state` from `READY` until then; an answer that a helper gave and somebody saved by hand needs this finding too. The lead runs it again after each new or changed reason. Open |
| 1 | **`report.json` and the output of `state` can quote the reference: they are for the one who ordered, never for the builder.** A reason under `same` or a question under `open` may repeat a line of it | A reason repeats code, and somebody passes `report.json` on | The builder gets only `handed-out/`. Open |
| 4 | **Cases for stops, repeats and several calls stand in `list.md` only by name** | `written as a test`, `see the file` | The second reader also gets the test files and helpers; `ask.mjs reader` puts them in |
| 2 | **A helper reads a data file that is not handed out.** Only what is loaded with `import` or `new URL` is looked for | The builder's tests break off because a file is missing, or say something else than in the proof. None of 21 sets has this | Put the data into a `*.help.mjs`. After `hand-out` run the tests once from `handed-out/`, copied to another place |
| 3 | **The form and the prose of a card may contradict each other** | The form names a state that the lines exclude, or leaves one out | The second reader compares both |
| 1 | **Points without a number are not red** | `state` says `points without a number: <n>` | The second reader reads each one on the card; if it demands something that no case tests, that is a finding |
| 2 | **A span names only its first line.** `M1-M5` or `M1 to M5` does not say that M5 is missing | The card has spans, and a line in them was not read | Compare the ids in `card.json` with the card |
| 2 | **A line can be read with an empty text.** It keeps its places, so it is not forgotten; only its text is missing for the reader. In the table case no gap tells it | The number stands alone in a table cell, `\| M3. \| Shut \|`, or its content follows in list points below `M3:` | Write number and text into the same line, `M3. Shut`. Open |
| 4 | **Two writes in the other order are not planted by the program** | The block saves in two places | Plant one fault for each such pair, `nodes/near-miss.md` |
| 2 | **Short lines of the reference may go out.** Only whole lines of more than 40 signs are looked for | A helper repeats a short line of the reference | The writer never gets the reference; the second reader sees the helpers |
| 1 | **A list that is empty in the good example lends no good entry.** The cases "… after a good entry" then begin with `null`, and a program that never looks at the second entry stays green. Found by a second session in a set of a real order | The good example holds `[]`, and `cases.json` has cases "after a good entry" whose list begins with `null` | Put one good entry into the good example, or write an own case with a good entry first and a wrong one second. Planned, open |

## It shows, but it can mislead

| Level | Issue | Seen when | What to do |
|---|---|---|---|
| 2 | **`fsync` is refused in the proof.** It runs Node with `--permission`, and Node then refuses `fsyncSync`, `fdatasyncSync`, `fsync` and `writeFileSync` with `flush: true` | `red on reference: …` for nearly every case, although the same tests are green with `node --test`. The proof does not show the reason, `ERR_ACCESS_DENIED` | Put the lines below into a `*.help.mjs` and import it first in `describe.mjs` and in each own test file. Open |
| 1 | **`prove --short` breaks off inside the limits of a clean helper** when the set is large, over 1.5 s: Node allows no inspector there | `NO VERDICT … the run that notes the reached places failed`, `ERR_ACCESS_DENIED`, `Inspector`. Seen with one real order | Run the proof outside of the helper; change no permission. Planned, open |
| 1 | **A refusal of `hand-out` names the file, not the line,** and a fixed text of the card is refused too | `would show the reference: <file>`. Seen with one real order | Look for a line of more than 40 signs that stands in `reference.mjs` too. Release it before the proof: a release costs a new one. Planned, open |
| 1 | **A busy computer looks like an endless loop.** A run is stopped after 10 s without a sign of life | `Noticed only because the run never ended`, and the fault holds no loop; or `never ends` on the right program | Run again, one long proof at a time. Longer limit: `TEST_AUTHOR_LONGEST=20000` |
| 4 | **A test's own `timeout` is not applied in the proof; only the limit of the run counts,** 10 s without a sign of life | A fault answers wrongly and too late for the test, but within the limit of the run: the proof counts it as noticed. With `node --test` the test is red as well, only for another reason | Nothing is hidden. Do not rely on `timeout` as the only check of a case: a fault that is only slow is not noticed in the proof |
| 4 | **A test that waits for another process can hang for ever at the builder.** The proof stops such a run, plain `node --test` does not | The tests at the builder do not end | A limit of 60 seconds in the test itself, with a clear sentence (`nodes/fill.md`) |
| 4 | **A test that contains `import` lines as text stops the hand-out.** They are taken for real ones | `needs a file that is not handed out: <file>: <path>`, and the path stands only in a text. Sets that test a tool for tests are of this kind | Put the text together from two pieces, so that `from` and the path do not stand side by side |
| 4 | **A slow case that checks a duration.** On a full computer it turns red by itself, and a fault then counts as noticed although the test does not notice it | A case in `*.slow.test.mjs` compares times | Slow cases check a result, not a duration. The limit of 60 seconds is only there to end a test that hangs |
| 4 | **A slow case that calls `prove` itself is red inside the proof.** The proof starts slow runs with `--permission`, the inner `prove` inherits it, and the run that notes the reached places needs the inspector and gets `ERR_ACCESS_DENIED` | A case is green alone with `node --test` and red in the proof. Seen on M9-1 and M9-2 in `tests/proof/` | Only sets that test `prove` are of this kind. Run such cases alone too. Open |
| full way | **The tasks of the writer name no place for a question whose line already has cases** | The writer has a question to such a line and does not know where to put it | Into the export `questions` of `describe.mjs`; its form stands in `short-way.md`. Open |
| 2 | **`require` is refused in the proof,** for the program and for scripts of the folder, and so are helpers that are no `.mjs` file. Several spoiled programs share a process, and there `require` would give the copy of the one before | `… is loaded with "require" or is no .mjs file` | Load with `import`, and name helpers `*.help.mjs` |
| 2 | **NO VERDICT for lack of memory** | Exit code 2, `the process ended early` | Free memory, run again. There is no `proof.json` then, so nothing old counts |
| 4 | **A card with many states needs narrow faults.** A fault in saving also turns the cases of later states red | `the fault "…" is blunt, it also turns red: …` | Spoil the saving for one state only, or name the fault under `proves` for that state too, at most three places |
| 4 | **Stops inside a killed process are not counted** | `too few stops in the sweep`, although a test with `kill` covers the moments | Stop the same writes in a `*.sweep.test.mjs` too, without `kill` |
| 1 | **A usual line stops the hand-out** | `would show the reference: <file>` for a line that every program has | Write it otherwise, or release this one line with a reason: `harmless` in `describe.mjs` |
| 1 | **A question to the card stays open and the state is still `READY`.** This is a question in `describe.mjs`; one under `open` in `faults.mjs` gives `READY WITH EXCUSES` | `question: …` below `READY` | Send the questions with the hand-over; they do not stop it |
| full way | **An excused fault is not tried again in a large set** | The proof says that faults with a reason or a question were not tried | Run `prove --all` once before the hand-over |

## Limits of this version

- **The short way:** nobody reads the right answers a second time, only the dangerous faults are tried, and stops in the middle of writing are not tested.
- **`HN1 text`, without the full stop, is no line;** only a number with a point, `C2.1 text`, may stand without it. At most a gap tells it.
- **Dangerous: a number in bold, `- **HN1.** Text`, or in a heading, `### HN1. Text`, is no line.** Without an entry in `describe.mjs` the order goes through to `READY, SHORT WAY` with no case for this rule. Found by a second session on 2026-12-27, the same in 1.0; none of 57 real cards loses a line this way without a word. Write `HN1. Text`. Open, level 2.
- **After a change of the card an old case can stay green and no longer show its rule.** The whole `prove` finds it, `prove --short` does not. Seen on 2026-12-27 in a set with 304 cases: two such cases, one of them dangerous.
- **A neighbour that the order leaves out is not noticed,** level 1. Whoever orders asks for each input: does it come from another block?
- **Whether a real answer is real, no program knows,** level 2. It looks only that the file is there, that a case names it and that the name of the file stands somewhere in the text of the tests. A name in a comment beside a made-up answer passes too, and so does a real answer that was changed on the way in. Whoever accepts the set looks at the case itself.
- **"None yet" for a neighbour does not reach the builder,** level 3. The reason stands in `report.json`, not in `handed-out/`. Whoever orders passes it on. Open.
- **A step of the clean helper over several doublings writes several signal lines with the same number of tokens,** level 3. They are one signal. Open.
- **One real answer shows one form,** level 2. If the neighbour answers in several forms, one case each has to be written by hand.
- **The clean calls are tried only on small sets,** full way. The first look with the real model did not pass, 8 of 9 planted mistakes found; the cause is mended, and a second look with new mistakes found 8 of 8 (README, "Clean calls"). Not tried: large sets, cards with saved states. No real order has gone the new way, and what it costs as a whole is not measured.
- **`list.md` names a made case only by a word,** "smallest", "one too long", and not its value, full way and short way. `ask.mjs` gives the values to the second reader. Whoever reads only `list.md` looks into `cases.json`. Open.
- **A clean call cannot try anything out,** full way. The reader calculates in its head, and the reference is checked only for whether Node can read it; that it does not fit the card shows in `make` and `prove`.
- **A good example that only the program can give,** full way: `start` or `accepted` in `describe.mjs` uses the program. The reader then gets the function and no value, because the value would come from the reference.
- **A real answer of a neighbour is not shown to the second reader,** full way, only the tests that load it. The same with a helper before. Open.
- **The stop of a clean call has the limits of the stop of the clean helper,** the next points: it is the same code.
- **Up to edition 1.2.3 the clean helper was stopped only on Windows.** Elsewhere the record said that it was ended, but it went on. Mended in 1.2.4 with a process group. Tried with a stand-in for the model, never with a real helper outside of Windows; on Linux only by the tests on GitHub, on macOS not at all.
- **Dangerous: a process that leaves the process group of the clean helper is not stopped,** level 1, elsewhere than on Windows. A command that the helper starts in a group or session of its own is of this kind. On Windows it is a process whose parent has already ended. If it still holds the output of the helper, the record says `helperGone: false` and the exit code is 3. If it does not, nothing notices it, and the record says `true`: that speaks only of the group, on Windows of the shell and its output. After a stop look for processes left over. Open.
- **A hard end of the starting program leaves the clean helper running,** level 2: `SIGKILL`, also to the whole group of the starting program, because the helper has a group of its own since 1.2.4; on Windows every end of the starting program alone from outside. At each of these hard ends, and also at Ctrl+C or another signal, no record is written and the folder `clean-…` stays behind. Ctrl+Z on Linux and macOS halts only the starting program: the helper works on, and the limit of time waits. Open.
- **Some names count as held out for the clean helper,** level 1: a file or folder called `hub-only`, or whose name begins with `hidden` or `held`. A reading there ends the helper at once. Call nothing so that it needs.
- **The clean helper is on trial.** Its commands cannot limit the network. A signal says 0 of 1 parts, because one order is one part.
- **The changes of 1.1 were not proved with planted faults;** their tests stand in `tests/version-1-1/`.
- **Compared with the work of one helper alone only once:** one card, no saved states, no stops (full-way.md, "What it costs"). Both ways missed two of the harder faults there: digits of another script in a number, and the edge where a value reaches exactly the top.
- **Its own tests are not fully proved.** Of the faults the program plants by itself, 713 were not tried on the tests of `prove`, because each needs a case of minutes. Of its 23 own faults 22 were noticed; the 23rd changes nothing for any input. `tests/README.md` says it for each set.
- **12 points of the card of `prove` have no case of their own yet.** A second session tried them on the program, and it keeps them. The list stands in `tests/proof/questions.md`, under "For 1.1".
- **`watch.help.mjs` is loaded only once in a process of the proof, on purpose;** every other script of the folder is loaded anew for each program. It changes `node:fs` itself, and a second time it would watch its own watching. That is safe: it holds no program, and what it notes belongs to one call and is thrown away after it. Tried with three programs in one process: each gave the same counts and stops as alone.
- **Not tried:** the reference as a symbolic link in the folder (this computer refuses to make one), two commands on the same folder at the same moment, macOS. On Linux only the tests on GitHub run, no real order.
- **Nobody checks "cannot happen" by trying it.** The second reader reads the reasons.
- **Races** and parts of a text are no places of their own; that is planned for version 2.
- **A changed card needs a new folder.** `start` refuses the old one.

## The lines for `fsync`

Only the refusal by the permission counts as done; every other error goes through. A test that watches the flushes still sees each call.

```js
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
for (const name of ["fsyncSync", "fdatasyncSync"]) {
  const real = fs[name];
  fs[name] = (file) => { try { real(file); } catch (error) { if (error.code !== "ERR_ACCESS_DENIED") throw error; } };
}
syncBuiltinESMExports();
```
