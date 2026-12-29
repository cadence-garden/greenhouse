# Intention card: `proof` with the fault for each place

Test Author, version 1. **Draft 6, 2026-12-27** (new: the last line for a card without a fixed form, word for word; draft 5: faults under `slow` count for "must never" lines; draft 4 brought M10, a line named but not read; draft 3 brought M7 to M9 and N7 to N9, after the acceptance). No AI node. Forms: `interface.md`. Built by one session, tested by another. Base: a copy of `prove.mjs`, `faults.mjs`, `one-run.mjs`, `kit.mjs`; everything they do today stays.

| Field | Value |
|---|---|
| **Who and why** | Whoever relies on the tests. A place with a case proves nothing if the case is red for another reason: in one block a name that stood twice was refused for another field, and the missing check stayed hidden |
| **Input** | A folder after `make`, with `reference.mjs` and `faults.mjs` |
| **Result** | `proof.json`, `proof.txt` and one word: `PROVED` or `NOT PROVED` |
| **Must** | M1. Everything today's proof does. M2. Each filled place except `line` and `field` has a dangerous or slow fault in `proves` that turns one of **the cases of this place** red, while the good example of that case stays green. M3. An empty place, an open disagreement and a gap inside the form that nobody signed are each named and prevent PROVED. M4. A fault named in `proves` is tried against all cases of its places, also in a large set that otherwise stops at the first red case. M5. `proof.json` holds the sums of everything it rests on. M6. For each action of the form that writes something, a sweep stops it at **every** moment, in a `*.sweep.test.mjs`. The places for stops come on top of it, not instead. M7. A fault that proves a `cell` or a `condition` leaves the cases of all other cells and conditions green, except those for which `proves` names it too. M8. Each own test file with a case that must be proven names a **normal run**, which stays green under the fault. M9. The sweep of an action really stopped at no fewer moments than the card names writes for it. M10. Each line that the card names and that could not be read there (`line <id> named but not read`) is settled in `lines` |
| **Must never** | N1. **PROVED although a dangerous fault was not tried,** did not load or was not noticed. N2. **PROVED although a place is empty** or not proven. N3. PROVED after `--short`, or `proof.json` written by it. N4. PROVED for files that changed during the run. N5. A fault that also refuses the good example counts for a place. N6. A run that broke off leaves an old PROVED behind. N7. One fault counts for more than three places. N8. A test that reaches the right program instead of the spoiled one goes on quietly. N9. A result counts that came after the time limit of its run |
| **When in doubt** | D1. The run itself broke: NO VERDICT, as today, exit code 2, and no `proof.json`. D2. `proves` names a fault or a place that does not exist: a problem |
| **Not part of it** | Whether the card was read rightly; trying what "cannot happen"; races and parts of a text (version 2) |
| **Dangerous** | N1 to N9 |

## The gaps

| On the card | Effect |
|---|---|
| no fixed form | PROVED is possible. The last line is then, as one line, `PROVED, no fixed form: states, stops and repeats have no places`, so that nobody copies a bare PROVED. In `proof.json` `verdict` stays `PROVED` |
| a form with a gap | the place `gap/…` is red until the card is completed or the second reader has signed a reason |

## Problems, word for word (new ones)

`empty place: <place id>` · `no fault proves the place: <place id>` · `the fault "<name>" does not prove the place: <place id>` · `proves names an unknown fault: <name>` · `proves names an unknown place: <place id>` · `no sweep over all moments: <object>.<action>` · `disagreement open: <case id>` · `files changed during the proof: <name>` · `places.json is missing: run start first` · `places.json does not belong to card.md: a changed card needs a new folder`

New in draft 3: `one fault for more than three places: <name>` · `the fault "<name>" is blunt, it also turns red: <case id>` · `no normal run in the file: <file>` · `too few stops in the sweep: <object>.<action>: <moments> of <writes>` · `loads the program past the proof: <case id>`

New in draft 4: `line <id> named but not read` · `elsewhere is only for a line that is named but not read: <id>`

**When there is a sweep:** a test in a `*.sweep.test.mjs` names under `places` at least one `stop/<object>/<action>/…` of this action. It is asked for also if all places for stops are `cannot` or `asked`. Whether the test really tries every moment the program cannot see; the second reader looks at it.

All problems come together, those of today first. At the beginning of a full run the old `proof.json` is removed (N6).

## A line that is named but not read

The gap alone makes NOT PROVED (M10), in `make` too, until `lines` of `describe.mjs` names the id in one of two ways:

- **with its text:** `M7: "it is kept"` or `M7: { text: "…", nobody: "…" }`. From then on it is a line like any other and needs a case, or `nobody`, `caseAuthor` or `open`;
- **with `elsewhere`,** for a line of another card: `M7: { elsewhere: "card of the store" }`. It needs no case. A blank text settles nothing.

`elsewhere` on a line that stands on this card is a problem of its own, otherwise it would excuse a line that has no case. The second reader sees every `elsewhere` in `list.md`, in the table of the lines. A point without a number is told and not red. All this holds only for a folder made by `start`.

## A "must never" line needs a dangerous fault

One under `dangerous`, or one under `slow` that a slow case noticed. The slow one counts only if all of this holds:

- its run ended by itself within the time limit;
- the case turned red by its own check, not by a crash;
- the same case is green on the right program.

Otherwise the problem is as today: `"must never" line <id> has no dangerous fault in faults.mjs`.

## When a fault proves a place

All of these, for at least one fault that `proves` names for the place:

1. It is named for at most three places.
2. One of the cases of this place is red, and its good examples are green. For a case of the table (`own` or made) that is the good example of its situation. For a case in an own file these are the good examples of all situations **and** every normal run of this file.
3. For a `cell` or a `condition`: no case of another cell or condition is red, unless `proves` names this fault for one of the places of that case.

If no fault proves the place, each fault named for it is reported: with `is blunt` if only point 3 fails, otherwise with `does not prove the place`. Point 1 is reported once for each fault, and such a fault proves nothing.

**Normal run:** a test whose name goes on after its id with `normal run`, for example `test("M1-4 normal run: two records, one after the other", …)`. A program that always gives nothing must turn it red; that no planted fault does is no problem here, unlike with other own cases. Without one, the places of the cases in this file are not proven, and only `no normal run in the file` is said for them.

**Moments:** `watch.help.mjs` notes the number of each write at which it stopped. All tests in `*.sweep.test.mjs` that name a `stop` place of the action count together, each number once, on the right program. A stop inside a process of its own (`kill`) is not seen.

**Past the proof:** a test that reads or copies the file of the program. Loading it again with an addition such as `?start=1` is all right, and so is a Node process that a test starts: it gets the spoiled program too. **Known limit:** a process started with an environment without the `NODE_OPTIONS` of the proof gets the right program, and nobody sees it.

## Example

The place `cell/chain/previous unknown/append/other value` has the case `N5-3` and the fault "an unknown previous is let through". The fault is planted: `N5-3` is red, the good example green, so the place is proven. **Wrong:** `N5-3` stays green because the call is refused for its name, and another case notices the fault: the place is not proven. **Blunt:** "every call except the good example gives null" turns `N5-3` red and the cases of all other cells too: it proves nothing. **Borderline:** a place with the status `cannot` or `asked` needs no fault.

**Known limit:** two writes in the other order are not planted by the program. The node `near-miss` is told to name such a fault for each pair of saved places.
