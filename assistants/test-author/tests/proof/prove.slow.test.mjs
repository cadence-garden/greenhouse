// prove with the fault for each place. Every case is a real proof of the made door folder, so all of them are slow.
import { deepStrictEqual } from "node:assert";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { COUNTS, FAULTS, NO_FORM, PROVES, REF, edit, files, inStarted, json, problem, prove, put, remove, sha, shown, text, there, verdict } from "./world.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the command (author.mjs)");
// A further dangerous fault for the door; name and text stand once.
const addFault = (folder, name, line, from, to) => edit(folder, FAULTS, "export const dangerous = {", `export const dangerous = {\n  ${JSON.stringify(name)}: [${JSON.stringify(line)}, [${JSON.stringify(from)}, ${JSON.stringify(to)}]],`);
const setProves = (folder, proves) => edit(folder, FAULTS, /export const proves = .*\n/.exec(text(folder, FAULTS))[0], `export const proves = ${JSON.stringify(proves)};\n`);
const summary = (folder, run, begins) => [run.word, run.code, verdict(folder), problem(folder, begins), shown(run, begins)];

test("M2-1 every filled place has its fault: PROVED, exit code 0, proof.json says PROVED", () =>
  deepStrictEqual(inStarted((folder) => { const run = prove(folder); return [run.word, run.code, verdict(folder), json(folder, "proof.json").problems]; }), ["PROVED", 0, "PROVED", []]));
test("M5-1 proof.json: the card, the sums of sums.json and of the reference, the faults and places.json, the faults counted, the place and its fault", () =>
  deepStrictEqual(inStarted((folder) => { prove(folder); const p = json(folder, "proof.json"), want = { ...json(folder, "sums.json") };
    for (const name of [REF, FAULTS, "places.json"]) want[name] = sha(readFileSync(join(folder, name)));
    return [Object.keys(p).sort(), p.card === sha(readFileSync(join(folder, "card.md"))), JSON.stringify(Object.entries(p.sums ?? {}).sort()) === JSON.stringify(Object.entries(want).sort()), p.faults, p.places]; }),
    [["card", "faults", "places", "problems", "sums", "verdict"], true, true, COUNTS, PROVES]));
test("M1-1 everything today's proof does: proof.txt is written and ends with the word", () =>
  deepStrictEqual(inStarted((folder) => { const run = prove(folder); return [there(folder, "proof.txt"), text(folder, "proof.txt").trimEnd().split(/\r?\n/).pop(), run.out.includes("Planted faults")]; }), [true, "PROVED", true]));

// A function that no case calls, so its planted faults are not noticed, and an entry under "same" or "open" that excuses them.
const excuse = (folder, book, value) => { edit(folder, REF, "export const open = ", "export const turns = (n) => n > 1;\nexport const open = "); edit(folder, FAULTS, "export const proves = ", `export const ${book} = { "export const turns": ${JSON.stringify(value)} };\nexport const proves = `); };
const BLANKS = ["  ", "\t", "\n", 5];
test("M1-10 a blank reason under same is no reason: NOT PROVED for two blanks, a tab, a line break and a number; a real reason: PROVED", () =>
  deepStrictEqual([...BLANKS, "the door keeps no count of turns"].map((value) => inStarted((folder) => { excuse(folder, "same", value); const run = prove(folder); return [run.word, problem(folder, "faults.mjs, \"same\": give the reason: export const turns")]; })),
    [...BLANKS.map(() => ["NOT PROVED", true]), ["PROVED", false]]));
test("M1-11 a blank question under open is no question: NOT PROVED for two blanks, a tab, a line break and a number", () =>
  deepStrictEqual(BLANKS.map((value) => inStarted((folder) => { excuse(folder, "open", value); const run = prove(folder); return [run.word, problem(folder, "faults.mjs, \"open\": give the question: export const turns")]; })),
    BLANKS.map(() => ["NOT PROVED", true])));

test("N2-1 an asked place lost its question: NOT PROVED, empty place named", () =>
  deepStrictEqual(inStarted((folder) => { edit(folder, "describe.mjs", "export const asked = {", "export const notAsked = {"); const run = prove(folder); return summary(folder, run, "empty place: error/door/no key"); }),
    ["NOT PROVED", 1, "NOT PROVED", true, true]));
test("N2-2 a filled place without any fault in proves: NOT PROVED", () =>
  deepStrictEqual(inStarted((folder) => { setProves(folder, { "error/door/wrong key": ["the key is not compared"] }); const run = prove(folder); return summary(folder, run, "no fault proves the place: cell/door/closed/open"); }),
    ["NOT PROVED", 1, "NOT PROVED", true, true]));
test("M2-2 the fault of another place, noticed by another case only (card, Wrong): the place is not proven", () =>
  deepStrictEqual(inStarted((folder) => { setProves(folder, { "error/door/wrong key": ["the key is not compared"], "cell/door/closed/open": ["the key is not compared"] }); const run = prove(folder);
    return summary(folder, run, "the fault \"the key is not compared\" does not prove the place: cell/door/closed/open"); }), ["NOT PROVED", 1, "NOT PROVED", true, true]));
test("N5-1 a fault that also refuses the good example does not count for a place", () =>
  deepStrictEqual(inStarted((folder) => { addFault(folder, "the door never opens", "M1", "return { open: true };", "throw new Error(\"wrong key\");");
    setProves(folder, { "error/door/wrong key": ["the key is not compared"], "cell/door/closed/open": ["the door never opens"] }); const run = prove(folder);
    return summary(folder, run, "the fault \"the door never opens\" does not prove the place: cell/door/closed/open"); }), ["NOT PROVED", 1, "NOT PROVED", true, true]));
test("M4-1 two faults named for a place, the first does not prove it, the second does: proven by the second, no problem that none proves it", () =>
  deepStrictEqual(inStarted((folder) => { setProves(folder, { "error/door/wrong key": ["the key is not compared"], "cell/door/closed/open": ["the key is not compared", "the spare key is not known"] }); prove(folder);
    return [json(folder, "proof.json").places["cell/door/closed/open"], problem(folder, "no fault proves the place: cell/door/closed/open")]; }), ["the spare key is not known", false]));
test("M2-4 cannot and asked places need no fault (card, Borderline)", () =>
  deepStrictEqual(inStarted((folder) => { const run = prove(folder); const p = json(folder, "proof.json"); return [run.word, "cell/door/open/open" in p.places, "error/door/no key" in p.places]; }), ["PROVED", false, false]));
test("D2-1 proves names a fault that does not exist: NOT PROVED", () =>
  deepStrictEqual(inStarted((folder) => { setProves(folder, { ...Object.fromEntries(Object.entries(PROVES).map(([k, v]) => [k, [v]])), "error/door/wrong key": ["the key is not compared", "a fault nobody planted"] }); const run = prove(folder);
    return summary(folder, run, "proves names an unknown fault: a fault nobody planted"); }), ["NOT PROVED", 1, "NOT PROVED", true, true]));
test("D2-2 proves names a place that does not exist: NOT PROVED", () =>
  deepStrictEqual(inStarted((folder) => { setProves(folder, { ...Object.fromEntries(Object.entries(PROVES).map(([k, v]) => [k, [v]])), "cell/door/ajar/open": ["the spare key is not known"] }); const run = prove(folder);
    return summary(folder, run, "proves names an unknown place: cell/door/ajar/open"); }), ["NOT PROVED", 1, "NOT PROVED", true, true]));

test("N1-1 a dangerous fault that does not load: NOT PROVED", () =>
  deepStrictEqual(inStarted((folder) => { addFault(folder, "a text that is not there", "N1", "need(KEYS.has(key));", ""); const run = prove(folder); return [run.word === "PROVED", verdict(folder) === "PROVED"]; }), [false, false]));
test("N1-2 a dangerous fault that no case notices: NOT PROVED", () =>
  deepStrictEqual(inStarted((folder) => { addFault(folder, "the error says something else", "N1", "\"wrong key\");", "\"bad key\");"); const run = prove(folder); return [run.word, verdict(folder)]; }), ["NOT PROVED", "NOT PROVED"]));
// The text of the fault is found, but the program with it does not load; and a fault that ends the process of the run.
test("N1-3 a dangerous fault whose program does not load: NOT PROVED, the fault named", () =>
  deepStrictEqual(inStarted((folder) => { addFault(folder, "the door does not load", "N1", "return { open: true };", "return { open: true ;"); const run = prove(folder);
    return summary(folder, run, "dangerous fault does not load, change it: the door does not load"); }), ["NOT PROVED", 1, "NOT PROVED", true, true]));
test("N1-4 a dangerous fault that ends the process: the run broke off, NO VERDICT, exit code 2, no proof.json (card, D1)", () =>
  deepStrictEqual(inStarted((folder) => { addFault(folder, "the door ends the run", "N1", "need(KEYS.includes(digest(key)), \"wrong key\");", "process.exit(0);"); const run = prove(folder);
    return [run.word.startsWith("NO VERDICT"), run.code, there(folder, "proof.json")]; }), [true, 2, false]));

// Every helper file of a set is loaded fresh for each program. A helper that keeps the program at its top,
// two dangerous faults that only the cases of an own file see through that helper, and harmless changes, a green one before a red one.
const helperSet = (folder, { through = "load.help.mjs", files = ["half.test.mjs"] } = {}) => {
  put(folder, "keep.help.mjs", `import { resolve } from "node:path";\nimport { pathToFileURL } from "node:url";\nexport const program = await import(pathToFileURL(resolve(process.env.SUBJECT)).href);\nglobalThis.helperLoads = (globalThis.helperLoads ?? 0) + 1;\nexport const loads = () => globalThis.helperLoads;\n`);
  if (through === "load.help.mjs") put(folder, "load.help.mjs", `export { program, loads } from "./keep.help.mjs";\n`);
  const cases = [["M1-21", "half"], ["M1-22", "ajar"]];
  files.forEach((file, i) => put(folder, file, `import { deepStrictEqual } from "node:assert";\nimport { test } from "node:test";\nimport { GOOD } from "./door.help.mjs";\nimport { program, loads } from "./${through}";\n`
    + (files.length === 1 ? cases : [cases[i]]).map(([id, state]) => `test("${id} the good key opens a ${state} door", async () => { let got; try { got = await program.open("${state}", GOOD); } catch (error) { got = error.message; } deepStrictEqual([got, loads()], [{ open: true }, 1]); });\n`).join("")));
  for (const [, state] of cases) addFault(folder, `a ${state} door is refused`, "N1", "export const open = (state, key) => {", `export const open = (state, key) => {\n  need(state !== "${state}", "wrong key");`);
};
const harmlessToo = (folder) => edit(folder, FAULTS, "export const harmless = { ", "export const harmless = { \"the key is checked once more\": [\"-\", [\"return { open: true };\", \"need(KEYS.includes(digest(key)), \\\"wrong key\\\");\\n  return { open: true };\"]], \"a half door is refused, said harmless\": [\"-\", [\"export const open = (state, key) => {\", \"export const open = (state, key) => {\\n  need(state !== \\\"half\\\", \\\"wrong key\\\");\"]], ");
const RED_HARMLESS = "must stay green, but is red: a half door is refused, said harmless";
test("N1-5 a helper keeps the program at its top: both dangerous faults noticed, PROVED; a red harmless change after a green one is told: NOT PROVED", () =>
  deepStrictEqual([inStarted((folder) => { helperSet(folder); const run = prove(folder); return [run.word, verdict(folder)]; }),
    inStarted((folder) => { helperSet(folder); harmlessToo(folder); const run = prove(folder); return [run.word, verdict(folder), problem(folder, RED_HARMLESS)]; })],
    [["PROVED", "PROVED"], ["NOT PROVED", "NOT PROVED", true]]));
test("N1-6 the same through a helper of a helper", () =>
  deepStrictEqual([inStarted((folder) => { helperSet(folder, { through: "load.help.mjs" }); edit(folder, "load.help.mjs", "./keep.help.mjs", "./deep.help.mjs"); put(folder, "deep.help.mjs", `export * from "./keep.help.mjs";\n`); const run = prove(folder); return [run.word, verdict(folder)]; }),
    inStarted((folder) => { helperSet(folder); edit(folder, "load.help.mjs", "./keep.help.mjs", "./deep.help.mjs"); put(folder, "deep.help.mjs", `export * from "./keep.help.mjs";\n`); harmlessToo(folder); const run = prove(folder); return [run.word, verdict(folder), problem(folder, RED_HARMLESS)]; })],
    [["PROVED", "PROVED"], ["NOT PROVED", "NOT PROVED", true]]));
test("N1-7 a helper loaded with createRequire: fresh, or refused by its name, never PROVED with the old program", () =>
  deepStrictEqual(inStarted((folder) => {
    helperSet(folder); put(folder, "keep.help.cjs", `const { pathToFileURL } = require("node:url");\nconst { resolve } = require("node:path");\nmodule.exports = { program: require(resolve(process.env.SUBJECT)) };\nglobalThis.helperLoads = (globalThis.helperLoads ?? 0) + 1;\nmodule.exports.loads = () => globalThis.helperLoads;\n`);
    put(folder, "load.help.mjs", `import { createRequire } from "node:module";\nconst kept = createRequire(import.meta.url)("./keep.help.cjs");\nexport const program = kept.program;\nexport const loads = kept.loads;\n`);
    harmlessToo(folder); const run = prove(folder);
    return [run.word === "PROVED", problem(folder, RED_HARMLESS) || run.out.includes("keep.help.cjs")]; }), [false, true]));
test("N1-8 two test files of one run share a helper: one copy within the run, each file's fault noticed, PROVED", () =>
  deepStrictEqual(inStarted((folder) => { helperSet(folder, { files: ["half.test.mjs", "ajar.test.mjs"] }); const run = prove(folder); return [run.word, verdict(folder)]; }), ["PROVED", "PROVED"]));

test("M3-1 a gap in the form that nobody signed: NOT PROVED, the gap named as an empty place", () =>
  deepStrictEqual(inStarted((folder) => { const run = prove(folder); return summary(folder, run, "empty place: gap/door: errors not named"); }, { form: "gap" }), ["NOT PROVED", 1, "NOT PROVED", true, true]));
// The last line is one line, "PROVED, no fixed form: …" (the exact sentence comes with card draft 6).
test("A1-1 no fixed form: PROVED, with the line beside the word", () =>
  deepStrictEqual(inStarted((folder) => { const run = prove(folder); return [run.word, verdict(folder)]; }, { form: "none" }), [`PROVED, ${NO_FORM}`, "PROVED"]));

test("N3-1 --short never says PROVED and writes no proof.json", () =>
  deepStrictEqual(inStarted((folder) => { const run = prove(folder, "--short"); return [run.lines.some((l) => l.trim() === "PROVED"), there(folder, "proof.json")]; }), [false, false]));
test("N3-2 --short after a full proof leaves proof.json as it was", () =>
  deepStrictEqual(inStarted((folder) => { prove(folder); const before = text(folder, "proof.json"); prove(folder, "--short"); return text(folder, "proof.json") === before; }), true));
test("N4-1 a file changes during the proof: NOT PROVED, the file named", () =>
  deepStrictEqual(inStarted((folder) => {
    put(folder, "note.help.mjs", "export const note = 1;\n");
    // The proof lets a test write only into its own folder, so the file is changed from outside, by a process started
    // before prove. It waits until sums.json appears, which make writes after the sums are noted and before the runs begin
    // (both found by the builder).
    const note = JSON.stringify(join(folder, "note.help.mjs")), sums = JSON.stringify(join(folder, "sums.json"));
    spawn(process.execPath, ["-e", `const fs = require("node:fs"), end = Date.now() + 300000; const look = () => { if (fs.existsSync(${sums})) fs.appendFileSync(${note}, "// once more\\n"); else if (Date.now() < end) setTimeout(look, 50); }; look();`], { stdio: "ignore" });
    const run = prove(folder); return summary(folder, run, "files changed during the proof: note.help.mjs"); }), ["NOT PROVED", 1, "NOT PROVED", true, true]));
test("D1-1 an old PROVED and a run that breaks off: NO VERDICT, exit code 2, no proof.json", () =>
  deepStrictEqual(inStarted((folder) => { prove(folder); const was = verdict(folder); put(folder, "describe.mjs", "throw new Error(\"broken\");\n"); const run = prove(folder);
    return [was, run.code, run.out.includes("NO VERDICT"), there(folder, "proof.json")]; }), ["PROVED", 2, true, false]));
test("N6-2 an old PROVED and a run that finds a problem: proof.json says NOT PROVED", () =>
  deepStrictEqual(inStarted((folder) => { prove(folder); edit(folder, "describe.mjs", "export const asked = {", "export const notAsked = {"); prove(folder); return verdict(folder); }), "NOT PROVED"));
test("A2-1 all problems come together: an empty place and a place without a fault in one run", () =>
  deepStrictEqual(inStarted((folder) => { edit(folder, "describe.mjs", "export const asked = {", "export const notAsked = {"); setProves(folder, { "error/door/wrong key": ["the key is not compared"] }); prove(folder);
    return [problem(folder, "empty place: error/door/no key"), problem(folder, "no fault proves the place: cell/door/closed/open")]; }), [true, true]));
test("M6-1 an action that writes and no sweep over all moments: NOT PROVED, the action named", () =>
  deepStrictEqual(inStarted((folder) => { const run = prove(folder); return summary(folder, run, "no sweep over all moments: door.open"); }, { form: "writes" }), ["NOT PROVED", 1, "NOT PROVED", true, true]));
test("A3-1 the same with the stops all cannot: the sweep is asked for even so", () =>
  deepStrictEqual(inStarted((folder) => { prove(folder); return [problem(folder, "no sweep over all moments: door.open"), problem(folder, "empty place: stop/")]; }, { form: "writes" }), [true, false]));
