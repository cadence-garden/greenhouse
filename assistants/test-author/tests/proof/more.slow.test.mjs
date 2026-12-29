// prove, the lines of drafts 3 to 5: blunt faults, normal runs, stops counted, reads of the program, time limits, slow faults, unread lines.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { FAULTS, edit, inStarted, json, problem, prove, put, sha, text, verdict } from "./world.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the command (author.mjs)");
const addFault = (folder, name, line, from, to, under = "dangerous") => edit(folder, FAULTS, `export const ${under} = {`, `export const ${under} = {\n  ${JSON.stringify(name)}: [${JSON.stringify(line)}, [${JSON.stringify(from)}, ${JSON.stringify(to)}]],`);
const setProves = (folder, proves) => edit(folder, FAULTS, /export const proves = .*\n/.exec(text(folder, FAULTS))[0], `export const proves = ${JSON.stringify(proves)};\n`);
const setPlaces = (folder, places) => edit(folder, "describe.mjs", /export const places = .*\n/.exec(text(folder, "describe.mjs"))[0], `export const places = ${JSON.stringify(places)};\n`);
const addOwn = (folder, row) => edit(folder, "describe.mjs", "export const own = [", `export const own = [\n  ${row},`);
const noCannot = (folder, id) => { const now = text(folder, "describe.mjs"), entry = new RegExp(`\\s*${JSON.stringify(id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: "[^"]*",?`);
  if (!entry.test(now)) throw new Error("no cannot for " + id); put(folder, "describe.mjs", now.replace(entry, "")); };
const setGaps = (folder, gaps) => { const c = json(folder, "card.json"); c.gaps = gaps; put(folder, "card.json", c); };
// A line named but not read stands on the card itself, so every program reads it there; the three sums follow the card.
const unread = (folder) => {
  const before = text(folder, "card.md"), card = before.replace("M1. A good key opens a closed door.", "M1. A good key opens a closed door, as M7 says.");
  if (card === before) throw new Error("the line M1 is not on the card");
  put(folder, "card.md", card); const sum = sha(card);
  const order = json(folder, "order.json"); order.sha256 = sum; put(folder, "order.json", order);
  const c = json(folder, "card.json"); c.sha256 = sum; c.lines = c.lines.map((l) => (l.id === "M1" ? { ...l, text: "A good key opens a closed door, as M7 says." } : l)); c.gaps = [...c.gaps, "line M7 named but not read"]; put(folder, "card.json", c);
  const p = json(folder, "places.json"); p.card = sum; put(folder, "places.json", p);
};
const setLine = (folder, entry) => edit(folder, "describe.mjs", "export const lines = {", `export const lines = { ${entry},`);
const outcome = (folder, run, begins) => [run.word, verdict(folder), problem(folder, begins)];
// An own test file of the door: the program as a module, and calls that give the error text instead of throwing.
const ownFile = (folder, name, tests, query = "") => put(folder, name, `import { deepStrictEqual } from "node:assert";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { GOOD, OTHER, SPARE } from "./door.help.mjs";
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)).href + ${JSON.stringify(query)});
const tried = async (run) => { try { return await run(); } catch (error) { return error.message; } };
${tests}
`);
const NORMAL = `test("M1-4 normal run: the good key opens a closed door", async () => deepStrictEqual(await tried(() => program.open("closed", GOOD)), { open: true }));`;
const SPARE_CASE = `test("M1-3 the spare key at a closed door, in a file of its own", async () => deepStrictEqual(await tried(() => program.open("closed", SPARE)), { open: true }));`;
const BASE = { "error/door/wrong key": ["the key is not compared"], "cell/door/closed/open": ["the spare key is not known"] };
// A second cell with a case: the spare key at an open door, and a fault that refuses every open door.
const secondCell = (folder) => {
  addOwn(folder, `["M1-2", "door", "the spare key at an open door", { state: "open", key: SPARE }, { is: { open: true } }]`);
  noCannot(folder, "cell/door/open/open");
  setPlaces(folder, { "M1-1": ["cell/door/closed/open"], "M1-2": ["cell/door/open/open"], "N1-1": ["error/door/wrong key"] });
  addFault(folder, "an open door is refused", "M1", "export const open = (state, key) => {", "export const open = (state, key) => {\n  need(state !== \"open\", \"wrong key\");");
};

test("M7-1 a fault that also turns the case of another cell red (card, Blunt): NOT PROVED, the fault named as blunt with that case", () =>
  deepStrictEqual(inStarted((folder) => { secondCell(folder); setProves(folder, { ...BASE, "cell/door/open/open": ["an open door is refused"] }); const run = prove(folder);
    return [...outcome(folder, run, "the fault \"the spare key is not known\" is blunt, it also turns red: M1-2"), json(folder, "proof.json").places["cell/door/open/open"]]; }),
    ["NOT PROVED", "NOT PROVED", true, "an open door is refused"]));
test("M7-2 the same fault named for the other cell too: both cells proven, PROVED", () =>
  deepStrictEqual(inStarted((folder) => { secondCell(folder); setProves(folder, { ...BASE, "cell/door/open/open": ["an open door is refused", "the spare key is not known"] }); const run = prove(folder);
    return [run.word, verdict(folder), json(folder, "proof.json").places]; }),
    ["PROVED", "PROVED", { "cell/door/closed/open": "the spare key is not known", "cell/door/open/open": "an open door is refused", "error/door/wrong key": "the key is not compared" }]));
test("N7-1 one fault named for four places: NOT PROVED, said once, and it proves none of them", () =>
  deepStrictEqual(inStarted((folder) => { setProves(folder, { "error/door/wrong key": ["the key is not compared"], "cell/door/closed/open": ["the spare key is not known", "the key is not compared"], "cell/door/open/open": ["the key is not compared"], "error/door/no key": ["the key is not compared"] });
    const run = prove(folder); const p = json(folder, "proof.json");
    return [...outcome(folder, run, "one fault for more than three places: the key is not compared"), p.problems.filter((x) => x.startsWith("one fault for more than three places")).length, "error/door/wrong key" in p.places]; }),
    ["NOT PROVED", "NOT PROVED", true, 1, false]));

test("M8-1 an own file with a case of a place and no normal run: NOT PROVED, only no normal run is said", () =>
  deepStrictEqual(inStarted((folder) => { ownFile(folder, "more.test.mjs", SPARE_CASE); setPlaces(folder, { "M1-3": ["cell/door/closed/open"], "N1-1": ["error/door/wrong key"] }); const run = prove(folder);
    return [...outcome(folder, run, "no normal run in the file: more.test.mjs"), problem(folder, "the fault \"the spare key is not known\" does not prove"), problem(folder, "no fault proves the place: cell/door/closed/open")]; }),
    ["NOT PROVED", "NOT PROVED", true, false, false]));
// Card draft 5, "Past the proof": loading the program again with an addition such as ?start=1 is all right.
test("M8-2 the same file with a normal run, loaded again with ?start=1: PROVED, the place proven by the case of the file", () =>
  deepStrictEqual(inStarted((folder) => { ownFile(folder, "more.test.mjs", `${NORMAL}\n${SPARE_CASE}`, "?start=1"); setPlaces(folder, { "M1-3": ["cell/door/closed/open"], "N1-1": ["error/door/wrong key"] }); const run = prove(folder);
    return [run.word, verdict(folder), json(folder, "proof.json").places["cell/door/closed/open"]]; }), ["PROVED", "PROVED", "the spare key is not known"]));
test("M8-3 a normal run that the fault turns red: the place is not proven", () =>
  deepStrictEqual(inStarted((folder) => { ownFile(folder, "more.test.mjs", `test("M1-4 normal run: the spare key opens a closed door", async () => deepStrictEqual(await tried(() => program.open("closed", SPARE)), { open: true }));\n${SPARE_CASE}`);
    setPlaces(folder, { "M1-3": ["cell/door/closed/open"], "N1-1": ["error/door/wrong key"] }); const run = prove(folder);
    return outcome(folder, run, "the fault \"the spare key is not known\" does not prove the place: cell/door/closed/open"); }), ["NOT PROVED", "NOT PROVED", true]));

test("N8-1 a case that reads the file of the program: NOT PROVED, loads the program past the proof", () =>
  deepStrictEqual(inStarted((folder) => { ownFile(folder, "peek.test.mjs", `${NORMAL}\ntest("M1-6 the program, read as a text, knows the spare key", () => deepStrictEqual(readFileSync(resolve(process.env.SUBJECT), "utf8").includes("spare-3"), true));`);
    setPlaces(folder, { "M1-1": ["cell/door/closed/open"], "M1-6": ["cell/door/closed/open"], "N1-1": ["error/door/wrong key"] }); const run = prove(folder);
    return outcome(folder, run, "loads the program past the proof: M1-6"); }), ["NOT PROVED", "NOT PROVED", true]));
test("N9-1 a case red only because its time ran out: it does not prove the place", () =>
  deepStrictEqual(inStarted((folder) => {
    addFault(folder, "the spare key answers late", "M1", "return { open: true };", "if (digest(key) === KEYS[1]) return new Promise((done) => setTimeout(() => done({ open: true }), 4000));\n  return { open: true };");
    ownFile(folder, "late.test.mjs", `${NORMAL}\ntest("M1-8 the spare key opens in time", { timeout: 1500 }, async () => deepStrictEqual(await tried(() => program.open("closed", SPARE)), { open: true }));`);
    setPlaces(folder, { "M1-8": ["cell/door/closed/open"], "N1-1": ["error/door/wrong key"] }); setProves(folder, { "error/door/wrong key": ["the key is not compared"], "cell/door/closed/open": ["the spare key answers late"] });
    const run = prove(folder); return outcome(folder, run, "the fault \"the spare key answers late\" does not prove the place: cell/door/closed/open"); }), ["NOT PROVED", "NOT PROVED", true]));
// The time limit of the run is 10 s without a sign of life (N9). A wrong answer after it, and a run that never ends by itself.
test("N9-2 a fault whose wrong answer comes only after the time limit of the run, the case without a time limit of its own: it does not prove the place", () =>
  deepStrictEqual(inStarted((folder) => {
    addFault(folder, "the spare key is refused late", "M1", "return { open: true };", "if (digest(key) === KEYS[1]) return new Promise((done, fail) => setTimeout(() => fail(new Error(\"wrong key\")), 15000));\n  return { open: true };");
    ownFile(folder, "late.test.mjs", `${NORMAL}\ntest("M1-8 the spare key opens", async () => deepStrictEqual(await tried(() => program.open("closed", SPARE)), { open: true }));`);
    setPlaces(folder, { "M1-8": ["cell/door/closed/open"], "N1-1": ["error/door/wrong key"] }); setProves(folder, { "error/door/wrong key": ["the key is not compared"], "cell/door/closed/open": ["the spare key is refused late"] });
    const run = prove(folder); return outcome(folder, run, "the fault \"the spare key is refused late\" does not prove the place: cell/door/closed/open"); }), ["NOT PROVED", "NOT PROVED", true]));
test("N9-3 a run that hangs proves no place", () =>
  deepStrictEqual(inStarted((folder) => {
    addFault(folder, "the spare key never answers", "M1", "return { open: true };", "if (digest(key) === KEYS[1]) return new Promise(() => setInterval(() => {}, 1000));\n  return { open: true };");
    ownFile(folder, "hang.test.mjs", `${NORMAL}\ntest("M1-9 the spare key opens", async () => deepStrictEqual(await tried(() => program.open("closed", SPARE)), { open: true }));`);
    setPlaces(folder, { "M1-9": ["cell/door/closed/open"], "N1-1": ["error/door/wrong key"] }); setProves(folder, { "error/door/wrong key": ["the key is not compared"], "cell/door/closed/open": ["the spare key never answers"] });
    const run = prove(folder); return outcome(folder, run, "the fault \"the spare key never answers\" does not prove the place: cell/door/closed/open"); }), ["NOT PROVED", "NOT PROVED", true]));

// A "must never" line whose only fault stands under slow, and a slow case for it.
const slowOnly = (folder, check) => {
  const dangerous = /"the key is not compared": \[.*\],\n/.exec(text(folder, FAULTS))[0];
  edit(folder, FAULTS, dangerous, "");
  edit(folder, FAULTS, "export const harmless = {", `export const slow = {\n  ${dangerous}};\nexport const harmless = {`);
  ownFile(folder, "door.slow.test.mjs", `test("N1-2 the key of another door, in a slow file", async () => ${check});`);
};
test("A4-1 the fault of a must-never line under slow, noticed by a slow case by its own check: PROVED", () =>
  deepStrictEqual(inStarted((folder) => { slowOnly(folder, `deepStrictEqual(await tried(() => program.open("closed", OTHER)), "wrong key")`); const run = prove(folder);
    return [run.word, verdict(folder), problem(folder, "\"must never\" line N1")]; }), ["PROVED", "PROVED", false]));
test("A4-2 the same, but the slow case breaks instead of checking: NOT PROVED, the line has no dangerous fault", () =>
  deepStrictEqual(inStarted((folder) => { slowOnly(folder, `deepStrictEqual((await tried(() => program.open("closed", OTHER))).toUpperCase(), "WRONG KEY")`); const run = prove(folder);
    return outcome(folder, run, "\"must never\" line N1 has no dangerous fault"); }), ["NOT PROVED", "NOT PROVED", true]));

// The log of the door, swept: the stop places of open, the fault that writes nothing, and the sweep itself.
const swept = (folder, from) => {
  noCannot(folder, "stop/door/open/log/after");
  addFault(folder, "the log is not written", "M1", "writeFileSync(join(tmpdir(), \"door-log-\" + process.pid), key);", "");
  put(folder, "log.sweep.test.mjs", `import { under } from "./watch.help.mjs";
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { GOOD } from "./door.help.mjs";
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)).href);
test("M1-4 normal run: the good key opens a closed door", async () => { let got; try { got = await program.open("closed", GOOD); } catch (error) { got = error.message; } deepStrictEqual(got, { open: true }); });
test("M1-9 the door stopped right after each write of its log: every stop up to the last write is reached", async () => {
  const reached = [];
  for (let number = ${from}; number <= 5; number++) { const now = { stop: { number, when: "after" } }; try { await under(now, () => program.open("closed", GOOD)); } catch {} if (!now.dead) break; reached.push(number); }
  deepStrictEqual(reached.length > 0 || ${from} > 1, true);
});
`);
  setPlaces(folder, { "M1-1": ["cell/door/closed/open"], "N1-1": ["error/door/wrong key"], "M1-9": ["stop/door/open/log/after"] });
  setProves(folder, { ...BASE, "stop/door/open/log/after": ["the log is not written"] });
};
test("M9-1 a sweep that stopped at the one write of open: no sweep problem, the stop place proven", () =>
  deepStrictEqual(inStarted((folder) => { swept(folder, 1); const run = prove(folder); const p = json(folder, "proof.json");
    return [problem(folder, "no sweep over all moments"), problem(folder, "too few stops in the sweep"), p.places["stop/door/open/log/after"], run.code === 2]; }, { form: "writes" }),
    [false, false, "the log is not written", false]));
test("M9-2 a sweep that names the stop place but never stopped: NOT PROVED, too few stops, 0 of 1", () =>
  deepStrictEqual(inStarted((folder) => { swept(folder, 2); const run = prove(folder); return outcome(folder, run, "too few stops in the sweep: door.open: 0 of 1"); }, { form: "writes" }),
    ["NOT PROVED", "NOT PROVED", true]));

test("M10-1 a line named but not read and not in lines: NOT PROVED, the gap named", () =>
  deepStrictEqual(inStarted((folder) => { unread(folder); const run = prove(folder); return outcome(folder, run, "line M7 named but not read"); }), ["NOT PROVED", "NOT PROVED", true]));
test("M10-2 the same line settled with elsewhere: PROVED without a case", () =>
  deepStrictEqual(inStarted((folder) => { unread(folder); setLine(folder, "M7: { elsewhere: \"card of the store\" }"); const run = prove(folder); return [run.word, verdict(folder)]; }), ["PROVED", "PROVED"]));
test("M10-3 elsewhere with a blank text settles nothing: NOT PROVED", () =>
  deepStrictEqual(inStarted((folder) => { unread(folder); setLine(folder, "M7: { elsewhere: \"  \" }"); const run = prove(folder); return outcome(folder, run, "line M7 named but not read"); }), ["NOT PROVED", "NOT PROVED", true]));
test("M10-4 elsewhere on a line that stands on this card: NOT PROVED, a problem of its own", () =>
  deepStrictEqual(inStarted((folder) => { edit(folder, "describe.mjs", "M1: \"a good key opens a closed door\"", "M1: { text: \"a good key opens a closed door\", elsewhere: \"card of the store\" }"); const run = prove(folder);
    return outcome(folder, run, "elsewhere is only for a line that is named but not read: M1"); }), ["NOT PROVED", "NOT PROVED", true]));
test("A5-1 a point without a number is told, not red: PROVED", () =>
  deepStrictEqual(inStarted((folder) => { setGaps(folder, ["point without a number: Keep the door quiet."]); const run = prove(folder); return [run.word, verdict(folder)]; }), ["PROVED", "PROVED"]));
