// state: the first word that fits, calculated anew from the files, and no file changed.
import { deepStrictEqual } from "node:assert";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { EXCUSES, FAULTS, GAP, NOTE, OPEN, PLACES_LINE, REF, edit, firstWord, inReady, json, look, madeAgain, newCard, put, readerAnswer, remove, sha, state, text, withExcuses, withGap, withPoints } from "./world.help.mjs";

const word = (change) => inReady(async (folder) => { change(folder); return firstWord(folder); });
const lines = async (folder) => (await state(folder)).out.split(/\r?\n/);
const notProved = async (change) => (await word(change)).startsWith("NOT PROVED");

test("M4-1 a folder that is proved and read: READY, and the places by status", async () =>
  deepStrictEqual(await inReady(async (folder) => { const out = await lines(folder); return [out[0], out.includes(PLACES_LINE)]; }), ["READY", true]));
test("M4-2 only order and card: NOT STARTED", async () =>
  deepStrictEqual(await word((folder) => { for (const name of ["card.json", "places.json", "kit.mjs", "watch.help.mjs", "tasks", "answers", "proof.json", "sums.json", "cases.json"]) remove(folder, name); }), "NOT STARTED"));
test("M4-3 the task of the reader is out without an answer: WAITING FOR reader", async () =>
  deepStrictEqual(await word((folder) => remove(folder, "answers/002-reader.json")), "WAITING FOR reader"));
test("M4-4 an asked place lost its question: EMPTY PLACES 1, before NOT PROVED", async () =>
  deepStrictEqual(await word((folder) => edit(folder, "describe.mjs", "export const asked = {", "export const notAsked = {")), "EMPTY PLACES 1"));
test("M4-5 a cannot without its reason: EMPTY PLACES 1", async () =>
  deepStrictEqual(await word((folder) => edit(folder, "describe.mjs", "export const cannot = {", "export const notCannot = {")), "EMPTY PLACES 1"));
test("M4-6 the proof said NOT PROVED: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => { const proof = json(folder, "proof.json"); proof.verdict = "NOT PROVED"; put(folder, "proof.json", proof); }), true));
test("M4-7 no proof at all: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => remove(folder, "proof.json")), true));
test("M4-8 proved, the reader has not answered: PROVED, READER OPEN", async () =>
  deepStrictEqual(await word((folder) => { remove(folder, "tasks/002-reader.json"); remove(folder, "answers/002-reader.json"); }), "PROVED, READER OPEN"));
test("A4-1 the reader has a finding: PROVED, READER OPEN", async () =>
  deepStrictEqual(await word((folder) => put(folder, "answers/002-reader.json", readerAnswer(folder, { findings: [{ place: "line/M1", what: "the case does not show the line" }] }))), "PROVED, READER OPEN"));
test("E1-1 after the proof, before the reader: PROVED, READER OPEN, and the places line (card, Example)", async () =>
  deepStrictEqual(await inReady(async (folder) => { remove(folder, "tasks/002-reader.json"); remove(folder, "answers/002-reader.json"); const out = await lines(folder); return [out[0], out.includes(PLACES_LINE), out.includes("cannot: 1, not read yet")]; }), ["PROVED, READER OPEN", true, true]));
test("A7-1 the reader left the duty cannot blank: PROVED, READER OPEN, and the cannot not read yet", async () =>
  deepStrictEqual(await inReady(async (folder) => { const a = readerAnswer(folder); a.answer.duties.cannot = " "; put(folder, "answers/002-reader.json", a); const out = await lines(folder);
    return [out[0], out.includes("cannot: 1, not read yet")]; }), ["PROVED, READER OPEN", true]));

test("A7-2 the reader read the reasons under an older sum: the cannot is not read yet", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, "answers/002-reader.json", readerAnswer(folder, { sum: "0".repeat(64) })); const out = await lines(folder); return [out[0], out.includes("cannot: 1, not read yet")]; }), ["PROVED, READER OPEN", true]));
test("A4-2 the last answer of the reader counts: a finding after a clean answer, a clean answer after a finding", async () => {
  const both = (first, last) => word((folder) => { put(folder, "answers/002-reader.json", readerAnswer(folder, { findings: first }));
    put(folder, "tasks/003-reader.json", { ...json(folder, "tasks/002-reader.json"), number: 3 }); put(folder, "answers/003-reader.json", { ...readerAnswer(folder, { findings: last }), number: 3 }); });
  const finding = [{ place: "line/M1", what: "the case does not show the line" }];
  deepStrictEqual([await both([], finding), await both(finding, [])], ["PROVED, READER OPEN", "READY"]);
});
test("A12-1 a gap of the form nobody signed: EMPTY PLACES 1", async () => deepStrictEqual(await word((folder) => withGap(folder)), "EMPTY PLACES 1"));
test("A12-2 the reader signed the gap: READY, and the gap is still told", async () =>
  deepStrictEqual(await inReady(async (folder) => { withGap(folder, "the door writes nothing"); const out = await lines(folder); return [out[0], out.slice(1).some((line) => line.includes(GAP))]; }), ["READY", true]));
test("A11-1 the card names a line that could not be read there: NOT PROVED until lines settles it, with its text or with elsewhere", async () => {
  const named = (entry) => inReady(async (folder) => { if (entry) edit(folder, "describe.mjs", "export const lines = {", `export const lines = { ${entry},`);
    newCard(folder, (card) => card.replace("A good key opens", "A good key (see M9) opens"), { card: { gaps: ["line M9 named but not read"], lines: [{ id: "M1", text: "A good key (see M9) opens a closed door." }, json(folder, "card.json").lines[1]] } });
    return (await firstWord(folder)).split(":")[0]; });
  deepStrictEqual([await named(), await named("M9: { elsewhere: \" \" }"), await named("M9: { elsewhere: \"card of the key\" }"), await named("M9: { text: \"a key is kept\", nobody: \"context\" }")], ["NOT PROVED", "NOT PROVED", "READY", "READY"]);
});

test("E2-1 one letter of describe.mjs changed after the proof: NOT PROVED (card, Example)", async () =>
  deepStrictEqual(await notProved((folder) => edit(folder, "describe.mjs", "may this door be opened", "may this door be openeD")), true));
test("N4-2 the reference changed after the proof: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => edit(folder, REF, "const need", "// one line more\nconst need")), true));
test("N4-3 the faults changed after the proof: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => edit(folder, FAULTS, "export const harmless", "// one line more\nexport const harmless")), true));
test("N4-4 a test file added after the proof: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => put(folder, "late.test.mjs", "import { test } from \"node:test\";\ntest(\"M1-9 late\", () => {});\n")), true));
test("N4-5 a helper changed after the proof: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => edit(folder, "door.help.mjs", "export const OTHER = \"south-2\";", "export const OTHER = \"south-3\";")), true));
test("N4-6 the reader read an older sums.json: PROVED, READER OPEN, never READY", async () =>
  deepStrictEqual(await word((folder) => put(folder, "answers/002-reader.json", readerAnswer(folder, { sum: "0".repeat(64) }))), "PROVED, READER OPEN"));
test("N4-9 the card changed after the proof: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => edit(folder, "card.md", "A good key", "A gold key")), true));
test("N4-10 the wording in places.json changed after the proof: NOT PROVED, for the proof rests on its sum", async () =>
  deepStrictEqual(await notProved((folder) => { const p = json(folder, "places.json"); p.places[0].what = "other words"; put(folder, "places.json", p); }), true));
test("N4-11 a helper changed after the proof and sums.json renewed, but no new proof: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => { const proof = json(folder, "proof.json"); edit(folder, "door.help.mjs", "south-2", "south-3"); madeAgain(folder); put(folder, "proof.json", proof); }), true));
test("A4-3 the answer comes from somebody else than the reader of the order: PROVED, READER OPEN", async () =>
  deepStrictEqual(await word((folder) => put(folder, "answers/002-reader.json", { ...readerAnswer(folder), by: "writer-a" })), "PROVED, READER OPEN"));
test("N4-12 an open disagreement: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => put(folder, "disagree.json", [{ case: "M1-1", expected: { open: true }, reference: "refused", step: "reference" }])), true));
test("N4-13 a filled place without a fault in proof.json: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => { const proof = json(folder, "proof.json"); delete proof.places["error/door/wrong key"]; put(folder, "proof.json", proof); }), true));
test("N4-14 the verdict PROVED beside a problem: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => put(folder, "proof.json", { ...json(folder, "proof.json"), problems: ["no fault proves the place: error/door/wrong key"] })), true));
test("N4-15 sums.json is older than a helper, while proof and reader fit in every other way: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => { edit(folder, "door.help.mjs", "export const OTHER = \"south-2\";", "export const OTHER = \"south-3\";");
    const proof = json(folder, "proof.json"); proof.sums["door.help.mjs"] = sha(text(folder, "door.help.mjs")); put(folder, "proof.json", proof); }), true));
test("N4-7 the cases changed after the proof: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => edit(folder, "cases.json", "the good example", "the good exampla")), true));

test("M3-1 changed and changed back: NOT PROVED, then READY again; no earlier word is believed", async () =>
  deepStrictEqual(await inReady(async (folder) => { const before = text(folder, "describe.mjs"); edit(folder, "describe.mjs", "may this door", "may that door"); const changed = await firstWord(folder);
    put(folder, "describe.mjs", before); return [changed.startsWith("NOT PROVED"), await firstWord(folder)]; }), [true, "READY"]));
test("M3-2 READY after NOT PROVED by a proof written for the files as they are", async () =>
  deepStrictEqual(await inReady(async (folder) => { const proof = json(folder, "proof.json"); proof.verdict = "NOT PROVED"; put(folder, "proof.json", proof); const first = await firstWord(folder);
    proof.verdict = "PROVED"; put(folder, "proof.json", proof); return [first.startsWith("NOT PROVED"), await firstWord(folder)]; }), [true, "READY"]));

test("D1-1 proof.json damaged: NOT PROVED, with the name of the file", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, "proof.json", "{ \"verdict\": \"PROVED\""); const out = (await state(folder)).out; return [out.startsWith("NOT PROVED"), out.includes("proof.json")]; }), [true, true]));
test("D1-2 describe.mjs cannot be read: NOT PROVED, with the name of the file", async () =>
  deepStrictEqual(await inReady(async (folder) => { remove(folder, "describe.mjs"); mkdirSync(join(folder, "describe.mjs")); const out = (await state(folder)).out; return [out.startsWith("NOT PROVED"), out.includes("describe.mjs")]; }), [true, true]));
test("D1-3 the reference cannot be read: NOT PROVED, with the name of the file", async () =>
  deepStrictEqual(await inReady(async (folder) => { remove(folder, REF); const out = (await state(folder)).out; return [out.startsWith("NOT PROVED"), out.includes(REF)]; }), [true, true]));

test("N5-1 state twice in READY: READY both times, every file, its bytes and its time as before", async () =>
  deepStrictEqual(await inReady(async (folder) => { const before = JSON.stringify(look(folder)); const one = await firstWord(folder), two = await firstWord(folder); return [one, two, JSON.stringify(look(folder)) === before]; }), ["READY", "READY", true]));
test("N5-2 state in every state changes no file", async () => {
  const changes = [() => {}, (f) => remove(f, "answers/002-reader.json"), (f) => edit(f, "describe.mjs", "export const asked = {", "export const notAsked = {"), (f) => remove(f, "proof.json"), (f) => remove(f, "card.json")];
  const seen = [];
  for (const change of changes) seen.push(await inReady(async (folder) => { change(folder); const before = JSON.stringify(look(folder)); const word = (await firstWord(folder)).split(":")[0]; return [word, JSON.stringify(look(folder)) === before]; }));
  deepStrictEqual(seen, [["READY", true], ["WAITING FOR reader", true], ["EMPTY PLACES 1", true], ["NOT PROVED", true], ["NOT STARTED", true]]);
});

// Points without a number (card, draft 3): told as one number, not red.
test("A8-1 two points without a number, none named: READY, and points without a number: 2", async () =>
  deepStrictEqual(await inReady(async (folder) => { withPoints(folder); const out = await lines(folder); return [out[0], out.includes("points without a number: 2"), out.some((l) => l.startsWith("gaps:") && l.includes("Wish"))]; }), ["READY", true, false]));
test("A8-2 one of them named in lines: points without a number: 1", async () =>
  deepStrictEqual(await inReady(async (folder) => { withPoints(folder, "I1: { text: \"Wish of the reading room.\", nobody: \"context\" },"); const out = await lines(folder); return [out[0], out.includes("points without a number: 1")]; }), ["READY", true]));
test("A8-3 both named: the line is missing", async () =>
  deepStrictEqual(await inReady(async (folder) => { withPoints(folder, "I1: { text: \"Wish of the reading room.\", nobody: \"context\" }, I2: { text: \"Keep the door quiet.\", nobody: \"context\" },"); const out = await lines(folder);
    return [out[0], out.some((l) => l.startsWith("points without a number"))]; }), ["READY", false]));
test("M3-3 card.json lost its gaps: the points are found in card.md all the same", async () =>
  deepStrictEqual(await inReady(async (folder) => { withPoints(folder); put(folder, "card.json", { ...json(folder, "card.json"), gaps: [] }); return (await lines(folder)).includes("points without a number: 2"); }), true));
test("A8-5 one entry names one point: of two with the same words one is left", async () =>
  deepStrictEqual(await inReady(async (folder) => { withPoints(folder, "I1: { text: \"By hand.\", nobody: \"context\" },", ["By hand.", "By hand."]); return (await lines(folder)).includes("points without a number: 1"); }), true));

// Reasons under "same" (card, draft 5): never a plain READY.
const [FIRST, SECOND, THIRD] = Object.values(EXCUSES);
test("A13-1 one reason under same: READY WITH EXCUSES 1, right below it the note and the reason", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder, { [Object.keys(EXCUSES)[0]]: FIRST }); const out = await lines(folder); return [out.slice(0, 3), out.filter((line) => line.startsWith("excuse ")).length, out.includes(PLACES_LINE)]; }),
    [["READY WITH EXCUSES 1", NOTE, `excuse 1: ${FIRST}`], 1, true]));
test("A13-2 three reasons: their number, and each one in the order of the file", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder); return (await lines(folder)).slice(0, 5); }), ["READY WITH EXCUSES 3", NOTE, `excuse 1: ${FIRST}`, `excuse 2: ${SECOND}`, `excuse 3: ${THIRD}`]));
test("A13-3 nothing under same and nothing under open: plain READY, and no word about reasons", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder, {}, {}); const out = await lines(folder); return [out[0], out.some((line) => line === NOTE || /^(excuse|open question) /.test(line))]; }), ["READY", false]));
test("A13-12 only a question under open: READY WITH EXCUSES 1 and the question, never plain READY", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder, {}, { "includes(digest(key))": OPEN["includes(digest(key))"] }); return (await lines(folder)).slice(0, 3); }), ["READY WITH EXCUSES 1", NOTE, `open question 1: ${OPEN["includes(digest(key))"]}`]));
test("A13-13 three reasons and two questions: one count, first same, then open", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder, EXCUSES, OPEN); return (await lines(folder)).slice(0, 7); }),
    ["READY WITH EXCUSES 5", NOTE, `excuse 1: ${FIRST}`, `excuse 2: ${SECOND}`, `excuse 3: ${THIRD}`, ...Object.values(OPEN).map((question, n) => `open question ${n + 4}: ${question}`)]));
const BLANK = ["", "  ", "\t", "\n", null, 7, ["a digest"]];
test("A13-14 a blank reason or question, or one that is no text, counts as not given: NOT PROVED", async () => {
  const seen = [];
  for (const blank of BLANK) for (const kind of ["same", "open"]) seen.push([blank, kind, await word((folder) => withExcuses(folder, kind === "same" ? { "KEYS.includes(key)": blank } : {}, kind === "open" ? { "includes(digest(key))": blank } : {}))]);
  deepStrictEqual(seen.filter(([, , said]) => !said.startsWith("NOT PROVED")), []);
});
test("A13-15 one of several is blank: NOT PROVED, and the blank one is named by its number, not by its name", async () => {
  const names = Object.keys(EXCUSES), seen = [];
  for (const [same, open] of [[{ ...EXCUSES, [names[1]]: " " }, {}], [{ [names[0]]: FIRST }, { "includes(digest(key))": " " }]]) seen.push(await inReady(async (folder) => { withExcuses(folder, same, open); const out = await lines(folder);
    return [out[0].startsWith("NOT PROVED"), out.filter((line) => line.startsWith("not proved: faults.mjs: ")), [...names, ...Object.keys(OPEN)].filter((name) => out.join("\n").includes(name))]; }));
  deepStrictEqual(seen, [[true, ["not proved: faults.mjs: excuse 2 is blank"], []], [true, ["not proved: faults.mjs: open question 2 is blank"], []]]);
});
test("A13-5 state never shows a name under same or open, for it quotes the reference", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder, EXCUSES, OPEN); const { out } = await state(folder); return [out.startsWith("READY WITH EXCUSES 5"), Object.keys({ ...EXCUSES, ...OPEN }).filter((name) => out.includes(name))]; }), [true, []]));
test("A13-6 every earlier word stays, with reasons too", async () => {
  const changes = [(f) => { const proof = json(f, "proof.json"); proof.verdict = "NOT PROVED"; put(f, "proof.json", proof); }, (f) => remove(f, "proof.json"), (f) => edit(f, "door.help.mjs", "south-2", "south-3"),
    (f) => put(f, "answers/002-reader.json", readerAnswer(f, { findings: [{ place: "line/M1", what: "not shown" }] })), (f) => remove(f, "answers/002-reader.json"), (f) => edit(f, "describe.mjs", "export const asked = {", "export const notAsked = {")];
  const seen = [];
  for (const change of changes) seen.push(await inReady(async (folder) => { withExcuses(folder); change(folder); return (await firstWord(folder)).split(":")[0]; }));
  deepStrictEqual(seen, ["NOT PROVED", "NOT PROVED", "NOT PROVED", "PROVED, READER OPEN", "WAITING FOR reader", "EMPTY PLACES 1"]);
});
test("A13-7 a reason added after the proof: NOT PROVED", async () =>
  deepStrictEqual(await notProved((folder) => put(folder, FAULTS, `${text(folder, FAULTS)}export const same = ${JSON.stringify(EXCUSES)};\n`)), true));
test("A13-8 a reason of two lines stands on one line", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder, { "KEYS.includes(key)": "a digest\nREADY" }); const out = await lines(folder); return [out[0], /^excuse 1: a digest\s+READY$/.test(out[2]), out.includes("READY")]; }), ["READY WITH EXCUSES 1", true, false]));
