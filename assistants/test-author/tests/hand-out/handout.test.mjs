// hand-out: exactly the contract, byte for byte, never the reference, only when READY, once.
import { deepStrictEqual } from "node:assert";
import { copyFileSync, linkSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { CANNOT, EXCUSES, FAULTS, FAULT_COUNTS, GAP, GOES, NOTE, OPEN, ORDER, POINTS, REF, edit, handOut, handedOutRight, inReady, json, look, madeAgain, names, pointGaps, put, refusal, remove, sha, state, text, withExcuses, withGap, withPoints } from "./world.help.mjs";

const outNames = (folder) => names(join(folder, "handed-out")) ?? [];
const maybe = (look) => { try { return look(); } catch { return null; } };
const NOT_READY = "not ready: ", SHOWS = "would show the reference: ", STRANGE = "strange file in handed-out: ", OTHER = "already handed out with other content: ";
// Hand out after a change: the refusal, and how many files stand in handed-out/.
const after = (change) => inReady(async (folder) => { change(folder); const run = refusal(await handOut(folder)); return [run, outNames(folder).length]; });
// The same after make, prove and the reader again: READY for the new content, so that only the content can refuse. Gives the refusal.
const afterMade = async (change) => (await after((folder) => { change(folder); madeAgain(folder); }))[0];
const startsWith = ([run, count], begins) => [run.refused, run.begins.startsWith(begins), count];
const REF_LINE = "const KEYS = [digest(\"north-7\"), digest(\"spare-3\")];"; // 51 signs, a line of the reference that is not on the card

test("M1-1 READY: handed-out holds exactly card, cases, describe, kit, tests, helpers and sums", async () =>
  deepStrictEqual(await inReady(async (folder) => { const run = await handOut(folder); return [run.code, outNames(folder)]; }), [0, GOES]));
test("M1-2 each file of handed-out byte for byte as in the folder", async () =>
  deepStrictEqual(await inReady(async (folder) => { await handOut(folder); return handedOutRight(folder); }), true));
test("A6-1 report.json: card, orderedBy, answerTo, the cases, the faults of the proof", async () =>
  deepStrictEqual(await inReady(async (folder) => { await handOut(folder); const r = maybe(() => json(folder, "report.json")) ?? {};
    return [Object.keys(r).sort(), r.card === sha(readFileSync(join(folder, "card.md"))), r.orderedBy, r.answerTo, r.cases, r.faults, r.places?.filled, r.places?.asked, r.gaps, r.released]; }),
    [["answerTo", "card", "cases", "faults", "gaps", "orderedBy", "places", "questions", "released", "sums"], true, ORDER.orderedBy, ORDER.answerTo, { made: 10, own: 2 }, FAULT_COUNTS, 5, 1, [], []]));
test("A6-2 report.json names the reason of the cannot place, and every sum of sums.json", async () =>
  deepStrictEqual(await inReady(async (folder) => { await handOut(folder); const r = maybe(() => text(folder, "report.json")) ?? ""; return [r.includes(CANNOT), Object.values(json(folder, "sums.json")).every((sum) => r.includes(sum))]; }), [true, true]));
test("N2-1 report.json stands beside handed-out, not in it", async () =>
  deepStrictEqual(await inReady(async (folder) => { await handOut(folder); return [names(folder).includes("report.json"), outNames(folder).includes("report.json")]; }), [true, false]));

test("M5-1 hand-out again with the same content: nothing changes, not even a time", async () =>
  deepStrictEqual(await inReady(async (folder) => { await handOut(folder); const before = JSON.stringify(look(folder)); const again = await handOut(folder); return [again.code, JSON.stringify(look(folder)) === before]; }), [0, true]));
test("M5-2 a half-filled handed-out without sums.json is finished by hand-out", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, "handed-out/card.md", readFileSync(join(folder, "card.md"))); put(folder, "handed-out/kit.mjs", readFileSync(join(folder, "kit.mjs")));
    const run = await handOut(folder); return [run.code, handedOutRight(folder), names(folder).includes("report.json")]; }), [0, true, true]));

test("N3-1 NOT PROVED: refused, nothing handed out", async () =>
  deepStrictEqual(startsWith(await after((folder) => { const p = json(folder, "proof.json"); p.verdict = "NOT PROVED"; put(folder, "proof.json", p); }), NOT_READY + "NOT PROVED"), [true, true, 0]));
test("N3-2 PROVED, READER OPEN: refused, nothing handed out", async () =>
  deepStrictEqual(await after((folder) => { remove(folder, "tasks/002-reader.json"); remove(folder, "answers/002-reader.json"); }), [{ refused: true, begins: NOT_READY + "PROVED, READER OPEN" }, 0]));
test("N3-3 EMPTY PLACES 1: refused, nothing handed out", async () =>
  deepStrictEqual(await after((folder) => edit(folder, "describe.mjs", "export const asked = {", "export const notAsked = {")), [{ refused: true, begins: NOT_READY + "EMPTY PLACES 1" }, 0]));
test("N3-4 WAITING FOR reader: refused, nothing handed out", async () =>
  deepStrictEqual(await after((folder) => remove(folder, "answers/002-reader.json")), [{ refused: true, begins: NOT_READY + "WAITING FOR reader" }, 0]));
test("N4-8 a test changed after the proof: refused as NOT PROVED, nothing handed out", async () =>
  deepStrictEqual(startsWith(await after((folder) => edit(folder, "cases.json", "the good example", "the good exampla")), NOT_READY + "NOT PROVED"), [true, true, 0]));

test("E3-1 a helper loads the reference for a right answer (card, Wrong): refused, nothing handed out", async () =>
  deepStrictEqual(await after((folder) => { put(folder, "world.help.mjs", `export const right = async () => (await import("./${REF}")).open("closed", "north-7");\n`); madeAgain(folder); }),
    [{ refused: true, begins: SHOWS + "world.help.mjs" }, 0]));
test("N1-2 a test names the faults: refused", async () =>
  deepStrictEqual(await afterMade((folder) => put(folder, "more.test.mjs", `// planted in ${FAULTS}\nimport { test } from "node:test";\ntest("N1-9 x", () => {});\n`)), { refused: true, begins: SHOWS + "more.test.mjs" }));
test("N1-3 the reference under another name: refused", async () =>
  deepStrictEqual(await afterMade((folder) => copyFileSync(join(folder, REF), join(folder, "door2.help.mjs"))), { refused: true, begins: SHOWS + "door2.help.mjs" }));
test("N1-4 the reference as a hard link under another name: refused", async () =>
  deepStrictEqual(await afterMade((folder) => linkSync(join(folder, REF), join(folder, "linked.help.mjs"))), { refused: true, begins: SHOWS + "linked.help.mjs" }));
test("N1-5 the faults under another name: refused", async () =>
  deepStrictEqual(await afterMade((folder) => copyFileSync(join(folder, FAULTS), join(folder, "planted.help.mjs"))), { refused: true, begins: SHOWS + "planted.help.mjs" }));
test("A2-1 one line of the reference with more than 40 signs inside a test: refused", async () =>
  deepStrictEqual(await afterMade((folder) => put(folder, "copied.test.mjs", `import { test } from "node:test";\nconst digest = (t) => t;\n${REF_LINE}\ntest("M1-9 x", () => {});\n`)), { refused: true, begins: SHOWS + "copied.test.mjs" }));
test("N1-7 the same line inside describe.mjs: refused", async () =>
  deepStrictEqual((await afterMade((folder) => edit(folder, "describe.mjs", "export const title", `const digest = (t) => t;\n${REF_LINE}\nexport const title`))).begins, SHOWS + "describe.mjs"));
test("A2-4 a line of the reference with other blanks at its ends: refused", async () =>
  deepStrictEqual(await afterMade((folder) => put(folder, "keys.help.mjs", KEYS_HELP.replace(REF_LINE, `\t${REF_LINE}  `))), { refused: true, begins: SHOWS + "keys.help.mjs" }));
test("N1-8 the reference between two other lines of a helper, none of its lines longer than 40 signs: refused", async () =>
  deepStrictEqual(await afterMade((folder) => { const short = "const a = { open: true };\nexport const open = () => a;\n"; put(folder, REF, short); put(folder, "around.help.mjs", `// before\n${short}// after\n`); }), { refused: true, begins: SHOWS + "around.help.mjs" }));
test("N1-9 the faults between two other lines of a helper: refused", async () =>
  deepStrictEqual(await afterMade((folder) => put(folder, "around.help.mjs", `// before\n${text(folder, FAULTS)}// after\n`)), { refused: true, begins: SHOWS + "around.help.mjs" }));
test("A2-2 a line of the reference with exactly 40 signs in a helper: handed out", async () =>
  deepStrictEqual(await inReady(async (folder) => { edit(folder, REF, "const need", "const f = \"abcdefghijklmnopqrstuvwxyza\";\nconst need");
    put(folder, "forty.help.mjs", "const f = \"abcdefghijklmnopqrstuvwxyza\";\n"); madeAgain(folder); return [(await handOut(folder)).code, outNames(folder).includes("forty.help.mjs")]; }), [0, true]));
test("A2-3 the same line with 41 signs: refused", async () =>
  deepStrictEqual(await inReady(async (folder) => { edit(folder, REF, "const need", "const f = \"abcdefghijklmnopqrstuvwxyzab\";\nconst need");
    put(folder, "forty.help.mjs", "const f = \"abcdefghijklmnopqrstuvwxyzab\";\n"); madeAgain(folder); return refusal(await handOut(folder)); }), { refused: true, begins: SHOWS + "forty.help.mjs" }));
test("E4-1 a helper with a line of the reference that stands on the card too (card, Borderline): handed out", async () =>
  deepStrictEqual(await inReady(async (folder) => { await handOut(folder); return maybe(() => text(folder, "handed-out/door.help.mjs").includes("const digest = (text) => createHash(\"sha256\").update(text).digest(\"hex\");")); }), true));

test("D2-1 a strange file in handed-out: error with its name", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, "handed-out/notes.txt", "x"); return refusal(await handOut(folder)); }), { refused: true, begins: STRANGE + "notes.txt" }));
test("D2-2 the reference in handed-out from an earlier hand: error, and it is not taken for finished", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, `handed-out/${REF}`, readFileSync(join(folder, REF))); return [refusal(await handOut(folder)), outNames(folder).includes("sums.json")]; }), [{ refused: true, begins: STRANGE + REF }, false]));
test("A5-1 a file of handed-out with other content: error, and the file stays as it was", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, "handed-out/describe.mjs", "export const title = \"other\";\n"); const run = refusal(await handOut(folder)); return [run, text(folder, "handed-out/describe.mjs")]; }),
    [{ refused: true, begins: OTHER + "describe.mjs" }, "export const title = \"other\";\n"]));

test("A1-1 a file of a kind the list does not name stays in the folder", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, "notes.md", "# Notes\n"); put(folder, "helper.mjs", "export const x = 1;\n"); await handOut(folder); const out = outNames(folder);
    return [out.includes("describe.mjs"), out.includes("notes.md"), out.includes("helper.mjs")]; }), [true, false, false]));
test("N2-2 list, questions, proof, receipt, order, tasks and answers never go", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, "receipt.md", "# Receipt\n"); await handOut(folder); const out = outNames(folder);
    return ["list.md", "questions.md", "proof.txt", "proof.json", "receipt.md", "order.json", "tasks", "answers", "disagree.json", "card.json", "places.json", "report.json"].filter((name) => out.includes(name)).concat(out.includes("sums.json") ? [] : ["no sums.json"]); }), []));
test("A8-4 report.json: gaps holds every point without a number, the named ones too", async () =>
  deepStrictEqual(await inReady(async (folder) => { withPoints(folder, "I1: { text: \"Wish of the reading room.\", nobody: \"context\" },"); await handOut(folder); return maybe(() => json(folder, "report.json").gaps); }), pointGaps(POINTS)));
test("A12-3 report.json: a signed gap is counted and stands with its reason", async () =>
  deepStrictEqual(await inReady(async (folder) => { withGap(folder, "the door writes nothing"); await handOut(folder); return maybe(() => { const { signed, reasons } = json(folder, "report.json").places; return [signed, reasons.signed]; }); }), [1, [{ place: `gap/${GAP}`, reason: "the door writes nothing" }]]));

// Draft 4: import lines of Node, released lines, a file that is not handed out, the reasons in report.json.
const RELEASE = (reason) => `export const harmless = [{ line: ${JSON.stringify(REF_LINE)}, reason: ${JSON.stringify(reason)} }];\nexport const title`;
const KEYS_HELP = `const digest = (t) => t;\n${REF_LINE}\nexport { KEYS };\n`;
const stateLines = async (folder) => (await state(folder)).out.split(/\r?\n/);
test("A6-3 report.json: the reason of the cannot place under places.reasons", async () =>
  deepStrictEqual(await inReady(async (folder) => { await handOut(folder); return maybe(() => json(folder, "report.json").places.reasons); }), { cannot: [{ place: "cell/door/open/open", reason: CANNOT }], signed: [] }));
test("A10-1 a helper with the import line of the reference that loads only from node: handed out", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, "crypto.help.mjs", "import { createHash } from \"node:crypto\";\nexport const sum = (t) => createHash(\"sha256\").update(t).digest(\"hex\");\n"); madeAgain(folder);
    return [(await handOut(folder)).code, outNames(folder).includes("crypto.help.mjs")]; }), [0, true]));
test("A10-2 a long import line of the reference that loads from the folder: refused", async () =>
  deepStrictEqual(await afterMade((folder) => { edit(folder, REF, "const need", "import { GOOD as GOOD_KEY_OF_THE_DOOR } from \"./door.help.mjs\";\nconst need");
    put(folder, "other.help.mjs", "import { GOOD as GOOD_KEY_OF_THE_DOOR } from \"./door.help.mjs\";\nexport const key = GOOD_KEY_OF_THE_DOOR;\n"); }), { refused: true, begins: SHOWS + "other.help.mjs" }));
test("A10-3 more than the import of Node on the line, or only a word before it: refused", async () => {
  const lines = ["import { createHash } from \"node:crypto\"; const KEY = createHash(\"md5\");", "import { createHash } from \"node:crypto\"; import { GOOD } from \"./door.help.mjs\";", "const { createHash: digestOf } = await import(\"node:crypto\");"];
  const runs = [];
  for (const line of lines) runs.push(await afterMade((folder) => { edit(folder, REF, "const need", `${line}\nconst need`); put(folder, "more.help.mjs", `${line}\nexport const x = 1;\n`); }));
  deepStrictEqual(runs, lines.map(() => ({ refused: true, begins: SHOWS + "more.help.mjs" })));
});
test("A9-1 a released line of the reference in a helper: handed out, and state tells the line and its reason", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, "keys.help.mjs", `const digest = (t) => t;\n${REF_LINE}\nexport { KEYS };\n`); edit(folder, "describe.mjs", "export const title", RELEASE("the two keys of the door are no secret")); madeAgain(folder);
    const said = await stateLines(folder); return [said[0], said.includes(`released line: ${REF_LINE}: the two keys of the door are no secret`), (await handOut(folder)).code, outNames(folder).includes("keys.help.mjs")]; }), ["READY", true, 0, true]));
test("A9-2 report.json: released holds the line and its reason", async () =>
  deepStrictEqual(await inReady(async (folder) => { put(folder, "keys.help.mjs", `const digest = (t) => t;\n${REF_LINE}\nexport { KEYS };\n`); edit(folder, "describe.mjs", "export const title", RELEASE("no secret")); madeAgain(folder);
    await handOut(folder); return maybe(() => json(folder, "report.json").released); }), [{ line: REF_LINE, reason: "no secret" }]));
test("A9-3 a released line that stands nowhere: told by state, not red", async () =>
  deepStrictEqual(await inReady(async (folder) => { edit(folder, "describe.mjs", "export const title", "export const harmless = [{ line: \"const keys = [\\\"a line the reference does not have at all\\\"];\", reason: \"old\" }];\nexport const title"); madeAgain(folder);
    const said = await stateLines(folder); return [said[0], said.some((l) => l.startsWith("harmless names a line that stands nowhere: const keys = "))]; }), ["READY", true]));
test("A9-4 a release with a blank line or reason, or without one: an error of describe.mjs, NOT PROVED with its name, nothing handed out", async () => {
  const seen = [];
  for (const entry of [{ line: REF_LINE, reason: " " }, { line: REF_LINE }, { line: " ", reason: "no secret" }, { reason: "no secret" }]) seen.push(await inReady(async (folder) => {
    put(folder, "keys.help.mjs", KEYS_HELP); edit(folder, "describe.mjs", "export const title", `export const harmless = [${JSON.stringify(entry)}];\nexport const title`); madeAgain(folder);
    const said = (await state(folder)).out, run = refusal(await handOut(folder)); return [said.startsWith("NOT PROVED"), said.includes("describe.mjs"), run.refused, run.begins.startsWith(NOT_READY + "NOT PROVED"), outNames(folder).length]; }));
  deepStrictEqual(seen, seen.map(() => [true, true, true, true, 0]));
});
test("A9-6 one line is released, a helper holds another one of the reference: refused", async () =>
  deepStrictEqual(await afterMade((folder) => { put(folder, "keys.help.mjs", `${KEYS_HELP}const need = (right, text) => { if (!right) throw new Error(text); };\n`); edit(folder, "describe.mjs", "export const title", RELEASE("no secret")); }), { refused: true, begins: SHOWS + "keys.help.mjs" }));
test("A9-7 a released line that names the reference or the faults, its name spelled in parts in describe.mjs: refused", async () => {
  const runs = [];
  for (const name of [REF, FAULTS]) runs.push(await afterMade((folder) => { const [first, last] = [`export const right = () => import("./${name.slice(0, 3)}`, `${name.slice(3)}");`];
    edit(folder, REF, "const need", `${first}${last}\nconst need`); put(folder, "names.help.mjs", `${first}${last}\n`);
    edit(folder, "describe.mjs", "export const title", `export const harmless = [{ line: ${JSON.stringify(first)} + ${JSON.stringify(last)}, reason: "only a name" }];\nexport const title`); }));
  deepStrictEqual(runs, [0, 1].map(() => ({ refused: true, begins: SHOWS + "names.help.mjs" })));
});
test("A9-8 every line of the reference released, and the whole of it between two other lines of a helper: refused", async () =>
  deepStrictEqual(await afterMade((folder) => { const lines = text(folder, REF).split(/\r?\n/).filter((l) => l.trim());
    edit(folder, "describe.mjs", "export const title", `export const harmless = ${JSON.stringify(lines.map((line) => ({ line: line.trim(), reason: "all of it" })))};\nexport const title`);
    put(folder, "around.help.mjs", `// before\n${text(folder, REF)}// after\n`); }), { refused: true, begins: SHOWS + "around.help.mjs" }));
test("A9-10 a release covers only the whole line, not one that contains the released text or lies within it: refused", async () => {
  const runs = [];
  for (const line of [REF_LINE.slice(0, 45), `${REF_LINE} // the two keys`]) runs.push(await afterMade((folder) => { put(folder, "keys.help.mjs", KEYS_HELP);
    edit(folder, "describe.mjs", "export const title", `export const harmless = [${JSON.stringify({ line, reason: "no secret" })}];\nexport const title`); }));
  deepStrictEqual(runs, [0, 1].map(() => ({ refused: true, begins: SHOWS + "keys.help.mjs" })));
});
test("A9-9 a released line of the reference that no other file has: told by state, not red", async () =>
  deepStrictEqual(await inReady(async (folder) => { edit(folder, "describe.mjs", "export const title", RELEASE("no secret")); madeAgain(folder); const said = await stateLines(folder);
    return [said[0], said.includes(`harmless names a line that stands nowhere: ${REF_LINE}`)]; }), ["READY", true]));
test("A9-5 a copy of the whole reference stays refused, even with its lines released", async () =>
  deepStrictEqual(await afterMade((folder) => { const lines = text(folder, REF).split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 40);
    edit(folder, "describe.mjs", "export const title", `export const harmless = ${JSON.stringify(lines.map((line) => ({ line, reason: "all of it" })))};\nexport const title`);
    copyFileSync(join(folder, REF), join(folder, "copy.help.mjs")); }), { refused: true, begins: SHOWS + "copy.help.mjs" }));
test("M2-2 a test loads a file of the folder that does not go along: refused with the file and the path", async () =>
  deepStrictEqual(await afterMade((folder) => { put(folder, "helper.mjs", "export const x = 1;\n"); put(folder, "uses.test.mjs", "import { test } from \"node:test\";\nimport { x } from \"./helper.mjs\";\ntest(\"M2-9 x\", () => x);\n"); }),
    { refused: true, begins: "needs a file that is not handed out: uses.test.mjs: ./helper.mjs" }));
test("M2-3 the same for every way to load a file: refused", async () => {
  const ways = ["export { x } from \"./helper.mjs\";", "import \"./helper.mjs\";", "export const x = async () => (await import(\"./helper.mjs\")).x;", "import {\n  x,\n} from './helper.mjs';\nexport { x };"];
  const runs = [];
  for (const way of ways) runs.push(await afterMade((folder) => { put(folder, "helper.mjs", "export const x = 1;\n"); put(folder, "uses.help.mjs", `${way}\n`); }));
  deepStrictEqual(runs, ways.map(() => ({ refused: true, begins: "needs a file that is not handed out: uses.help.mjs: ./helper.mjs" })));
});

// Reasons under "same" (card, draft 5).
test("A13-4 READY WITH EXCUSES: hand-out goes through, says so first, and report.json holds the note and the reasons", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder); const run = await handOut(folder);
    return [run.code, run.out.split(/\r?\n/)[0], handedOutRight(folder), maybe(() => json(folder, "report.json").excuses)]; }), [0, `READY WITH EXCUSES 3: ${NOTE}`, true, { note: NOTE, reasons: Object.values(EXCUSES) }]));
test("A13-9 no reason: hand-out says nothing about reasons, and report.json has no excuses", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder, {}); const run = await handOut(folder); return [run.code, run.out.includes("EXCUSES"), maybe(() => { const r = json(folder, "report.json"); return ["excuses" in r, "openQuestions" in r]; })]; }), [0, false, [false, false]]));
test("A13-10 neither the output of hand-out nor report.json nor handed-out shows a name under same or open", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder, EXCUSES, OPEN); const run = await handOut(folder); const shown = [run.out + run.err, maybe(() => JSON.stringify(json(folder, "report.json"))) ?? "", ...outNames(folder).map((name) => text(folder, `handed-out/${name}`))];
    return [run.code, Object.keys({ ...EXCUSES, ...OPEN }).filter((name) => shown.some((part) => part.includes(name) || part.includes(JSON.stringify(name).slice(1, -1))))]; }), [0, []]));
test("A13-11 reasons, but the reader is open: hand-out refused, nothing handed out", async () =>
  deepStrictEqual(await after((folder) => { withExcuses(folder); remove(folder, "tasks/002-reader.json"); remove(folder, "answers/002-reader.json"); }), [{ refused: true, begins: NOT_READY + "PROVED, READER OPEN" }, 0]));
test("A13-16 a reason and a question: hand-out goes through and counts both, report.json holds each under its own field", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder, { "KEYS.includes(key)": "a digest never looks like a key" }, { "includes(digest(key))": "is an empty key a key" }); const run = await handOut(folder);
    return [run.code, run.out.split(/\r?\n/)[0], handedOutRight(folder), maybe(() => { const { excuses, openQuestions } = json(folder, "report.json"); return [excuses, openQuestions]; })]; }),
    [0, `READY WITH EXCUSES 2: ${NOTE}`, true, [{ note: NOTE, reasons: ["a digest never looks like a key"] }, ["is an empty key a key"]]]));
test("A13-17 only a question: report.json has openQuestions and no excuses", async () =>
  deepStrictEqual(await inReady(async (folder) => { withExcuses(folder, {}, OPEN); const run = await handOut(folder); return [run.out.split(/\r?\n/)[0], maybe(() => { const r = json(folder, "report.json"); return ["excuses" in r, r.openQuestions]; })]; }), [`READY WITH EXCUSES 2: ${NOTE}`, [false, Object.values(OPEN)]]));
test("A13-18 a blank reason: hand-out refused, nothing handed out", async () =>
  deepStrictEqual(startsWith(await after((folder) => withExcuses(folder, { ...EXCUSES, "KEYS.includes(key)": "\t" })), NOT_READY + "NOT PROVED"), [true, true, 0]));
