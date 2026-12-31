# Intention card: the one command `author.mjs`

Case Author, version 1.2. **Draft 7, 2026-12-30** (new in 7, for 1.2: the calls without rules are made only if the order asks for them with `tryGuessing`. New in 6: a `read` that was stopped says so and ends with 1. New in 5: one settled reading in "`read`", step 3. New in 4, for 1.1: what `read` asks and when, what it says before it pays, and `next:` after it. New in 3: the exports it needs from each unit; no command at all; new in 2: version 1.0 comes without `write`). No AI node of its own. Forms: `interface.md`. Points marked (G) are guesses.

| Field | Value |
|---|---|
| **Who and why** | Whoever works for the Case Author, and the keeper. One call for each step, so that nobody has to know the units or their order. The command only joins them; it decides nothing itself |
| **Input** | `order.json`; for all but `start` also `closed.json` |
| **Result** | what the unit gives, the next step in one line, and an exit code |
| **Must** | M1. Every command names the next step: `next: <command>` or `next: nothing`. M2. A command that is called again after a stop goes on, and does nothing twice. M3. `state` calculates everything anew and changes nothing. M4. `run` begins only when nothing but runs is missing, and never goes over the limit of the order. M5. `report.json` is written after every `run` and `hand-out`. M6. The model is called only by `read` and `run`. M7. Before `read` calls the model, it says how many calls it will pay for, and for which cases. M8. The calls without rules are made only if the order has `tryGuessing: true`, and only when nothing is open but what stands in the closed list under "`read`". |
| **Must never** | N1. What `start` and `state` print, an error text, or anything in `out` names a held-out case or the closed folder. N2. An exit code 0 of `state` or `run` without GREEN. N3. The error of a unit is swallowed or replaced by a milder one. N4. A file is changed by a command that only shows something. N5. Two commands that write work at the same time on one order. N6. `run` begins, or the state is GREEN, although the order asks whether the cases can be guessed and nobody has tried it. N7. Without `tryGuessing` the model is called without the rules, or a number of guessed cases is told that nobody has tried. |
| **When in doubt** | D1. An unknown command or option, or a missing file: the list of commands and "could not run". D2. A lock of a process that is no longer alive: taken over, with one line that says so. |
| **Not part of it** | Any rule of a unit; choosing a model; sending the result to anybody |
| **Dangerous** | N1, N2, N3, N6 |

## Version 1.2 has no `write` yet

- `next` and `give` answer `not in version 1.2`, exit code 2, and change nothing.
- Wherever `next:` would say `next`, it says `next: write cases.json by hand, see instruction.md`.
- `cases.json` is then written by the author; `state --full` names the places that are empty. The rows about `next` and `give` below hold from the version on that has `write`. Version 1.2 does not look for a unit `write`, also not if one is handed in.

## Commands

`node author.mjs <command> <order.json> [--closed <closed.json>] [...]`

| Command | Does | For whom |
|---|---|---|
| `start` | `card` and `places`: `out/card.json`, `out/places.json`. Prints the number of places and the gaps | the line |
| `next` | prints the next task of `write` as JSON | Case Author |
| `give <answer.json>` | checks and saves the answer | Case Author |
| `read` | the second reader, see "`read`" below; when every case has an answer with the rules that counts, `draw` | Case Author |
| `note <note.json>` | adds a note (all kinds of `interface.md`); number, time and `card` (the sum of the confirmed card) come from the program; the same note again for the same card changes nothing; a `read` answers the newest `settled`, `cannot`, `key` or `retired` note with its `about`, which must be of the present card; if that note is newer than the `read` that is there, the same `read` again is a new note. A `withdrawn` is the same note again only if no note it speaks of (`<kind>:<about>`) is newer; and any note given again in the same words after a `withdrawn` of it is a new note | Case Author, reader by hand |
| `use-up <case id> --why <text> --by <name>` | a held-out case that led to a change becomes open | Case Author |
| `hand-out` | the copy for the builder, and `report.json` | keeper |
| `run` | the rounds, always with `stop`; then `report.json` and the state | whoever has the released limit |
| `state` | the report for the line; with `--full` the full result, only for the keeper | everybody |
| `close <folder> <closed.json>` | makes `closed.json` and the closed folder | keeper |

- **`start` is the same as in the Test Author:** it makes the places and calls no model. The other steps of a new set follow through `next:`.
- **`run` is ready** when the full state has nothing against it but `not read by hand`, `case red` and `too few right`. Otherwise it calls no model. So `not guessed yet` keeps it waiting; that entry is there only with `tryGuessing`.
- **`next:`** is the first that fits: `give` or `next` (a place is empty, a doubt is open), `read` (a situation without an answer with the rules that counts, no draw for these cases, or nothing against the set but the four kinds under "`read`", `not guessed yet` among them), `next` again (only another case helps: `place claimed`, `place wrong`, `marking`, `no open case`, `nothing held out`), `hand-out` (no copy with these open cases), `run` (runs are due, and no answer that counts is dangerous: after one, `run` makes no call any more), `note` (something waits for a signature), `nothing`.
- **Output:** JSON on the standard output, then `next: …` on the error output. Commands for the Case Author print as the first line on the error output `closed: not for the line`.
- **Lock:** `lock.json` in the closed folder, `start`: in `out`, with the process id and the time. `state`, `next` without a broken-off answer, and `start` for a finished step need none.
- **`report.json`** is replaced as a whole. It is the only file in `out` that changes.

## `read`

1. **With the rules:** if a case is due for `rules`, only these calls are made (`runReader` with `call: "rules"`). Then `draw`, as soon as every case has an answer that counts. The command ends here; it never goes on to step 2 in the same call.
2. **Without the rules,** only if the order has `tryGuessing: true`: if no case is due for `rules`, and every entry under `against` of the full state is one of `not guessed yet`, `not read by hand`, `case red`, `too few right`, the `blind` calls that are due are made. **The list is closed:** any other kind, also one that comes later, keeps them waiting.
3. **Otherwise** no model is called. **Settled reading:** for each entry of the kind `file` there is one line more after the first: `file: <what>`, without `closed: ` at the beginning. The first line names no file. `run` and `state` without `--full` show only the number.

If the draw is missing although every case has an answer with the rules, for example after a stop, `read` first draws and then looks at step 2.

**What it says,** on the error output, before the first call and also when there is none:

| When | First line |
|---|---|
| step 1 | `asks: 1 call with the rules for 2 of 9 cases` |
| step 2 | `asks: 2 calls without the rules for 9 of 9 cases` |
| nothing is due any more | `asks: nothing, every case is read and tried` |
| nothing is due with the rules, and the order does not ask for step 2 | `asks: nothing, every case is read; the order does not ask whether they can be guessed` |
| step 3 | `asks: nothing, every case is read; not tried yet whether they can be guessed, first clear up: doubt open 2, place claimed 1` |

- **Without `tryGuessing`** (new in 1.2) there is no step 2, and a `read` with nothing due ends with 0 unless a doubt is open. If every case has a saved answer without the rules, for example in a set begun with 1.1, the line is `asks: nothing, every case is read and tried`. In the JSON `guessed` is the number of cases tried without the rules, and `null` if the order does not ask and none was tried.
- With calls there is a second line: `cases: c-0ae71f, c-41d2b7`. The first line names no case, so it can go into a report.
- If answers are saved already, the first line of steps 1 and 2 goes on: `; the biggest call so far had 11,000 tokens` (G).
- **Two old answers:** if two files of 1.0 answer the same case for this call, neither counts, and the case is read anew. For each such case there is one line more, in the order of the names, after `cases:`:

```
asks: 1 call with the rules for 2 of 9 cases
cases: c-0ae71f, c-41d2b7
asked anew: c-41d2b7, two old answers
```

  It is said in step 1 and in step 2, each for its own calls, and only while the case is due. It names a case, so it stays where the line `cases:` stays. The command does not find this out itself: `tell` hands over `anew`, the list of these cases.
- **Settled reading:** a `read` that has not finished every call says `stopped: <why>` on the error output, after the calls, for example `stopped: limit of tokens` or `stopped: failed calls`, and ends with 1. What is paid stays saved.
- **Exit code:** 1 if the `read` was stopped, if a doubt is open, or if `blind` calls are due and have to wait (the last row of the table); otherwise 0, also when nothing is due any more. `not guessed yet` alone is no finding.

## Exit codes

| Code | `state`, `run` | Others |
|---|---|---|
| 0 | GREEN | done |
| 1 | RED | a finding: gaps (`start`), doubts (`read`) |
| 2 | NOT RUN YET | could not run |
| 3 | NOT RUN COMPLETELY | – |
| 4 | could not run | – |

`run` that ended by the limit or by failed calls gives the state as it is then, and `ended` says why.

## Errors, word for word

`not in version 1.2` (`next`, `give`) · `unknown command: <word>` · `unknown option: <word>` · `missing: <what>` (`command`, `order.json`, `--closed`, a file or a word of the command) · `not started` · `not ready to run: <kind> <number>, …` · `busy: <command> since <time>` · `note not as agreed: <field>` · `read by the same: <name>` (`by` of a `read` is that of the note it reads) · `no cases` (`read`). Errors of a unit are printed as the unit gives them, after its name: `places: card not confirmed`. **Of an error of the system,** from whatever unit or step, only the code is printed: `<unit or command>: files cannot be read or written (<code>)`, for example `run: files cannot be read or written (EEXIST)`; its own text would name the file with the full path. If a text could show something of the closed folder and the command is `start` or `state`, only `closed: something is wrong in the closed part` is printed (N1); the keeper sees the text with `--full`. `hand-out` prints this sentence only if the text names a case or the closed folder.

## Way back

Older scripts, which are not part of this edition, can read `handed-out/<number>/cases.mjs`. Going back means calling them again.

## Interface

`import { main } from "<SUBJECT>"`; `<SUBJECT>` is `author.mjs` of version 1.2. `async main(args, { print, printError, now, ask, units })` gives the exit code; `print` and `printError` get one text for each line. `ask`, `now` and `units` can be handed in by a test, all six together; what is left out is the real one. Started by hand, the file calls `main` with `process.argv` and sets the exit code.

The command needs these exports, under the names of the files:

| Unit | Exports |
|---|---|
| `places` | `start` |
| `marking` | `nodeOf` |
| `hold-out` | `readOrder` (it reads `card`, the full path, `out` and `tryGuessing`), `readClosed` (it reads `folder`), `makeClosed`, `draw`, `useUp`, `handOut` |
| `second-reader` | `runReader` with `call` and `tell`; `countingOf`; `defaultAsk` only if no `ask` is handed in |
| `run` | `due`, `runRounds` |
| `state` | `readFolders`, `stateOf`, `reportOf` |

## Example

- **Right:** a new order: `start` (24 places, no gap, exit 0, `next: next`), then `next` and `give` until nothing is empty, `read` (two doubts, exit 1, `next: next`), two `mend` tasks, `read` (the mended cases), with `tryGuessing` once more `read` (without the rules), `hand-out`, `run` (GREEN, exit 0, `next: note` or `nothing`).
- **Wrong:** `run` with one empty place: exit 4, `not ready to run: place empty 1`, and no call of the model.
- **Wrong:** a held-out case file is damaged, and `state` prints its name: it must print only `closed: something is wrong in the closed part`, and RED.
- **Borderline:** all runs are right and a `hand` place is not signed: RED, exit 1, `next: note`.
- **Wrong, dangerous:** the order has `tryGuessing: true`, every case is read and every doubt settled, nobody made the calls without rules, and `run` starts.
- **Right:** two files of 1.0 answer the case c-41d2b7: it is asked again, and `asked anew: c-41d2b7, two old answers` stands before the call. The next `read` does not say it again.
- **Wrong, dangerous:** the same, and `read` pays for the case without the line, or one of the two old answers counts.
- **Wrong:** a place is claimed, and `read` makes the calls without rules all the same.
- **Right, without `tryGuessing`:** 9 cases are read, no doubt: exit 0, `next: hand-out`. A second `read` calls nobody, exit 0.
- **Right, with `tryGuessing`:** 9 cases are read, no doubt: exit 0, `next: read`. The second `read` makes the calls without rules, exit 0, `next: hand-out`.
- **Borderline, with `tryGuessing`:** the set is GREEN, then one case is changed: `read` asks only for this case with the rules; once nothing else is open, the next `read` asks only for this case without them.
- **Borderline:** the order is given as `./order.json` from another folder: the same result.
