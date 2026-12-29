// A made folder of the door in every state, and the calls of the command. Shapes the card leaves open stand here once.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FILES } from "./fixture.help.mjs";

// The two names that must never go out; spelled in parts, so that no file of this set names them.
export const REF = ["reference", "mjs"].join(".");
export const FAULTS = ["faults", "mjs"].join(".");
export const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const HERE = dirname(fileURLToPath(import.meta.url));
const textOf = (name) => FILES[name === REF ? "REF" : name === FAULTS ? "FAULTS" : name];

// What goes out of the made folder (card, M1), sorted.
export const GOES = ["block.test.mjs", "card.md", "cases.json", "describe.mjs", "door.help.mjs", "kit.mjs", "sums.json", "watch.help.mjs"];
export const CANNOT = "an open door is not opened again";
export const PROVES = { "error/door/wrong key": "the key is not compared", "cell/door/closed/open": "the spare key is not known" };
export const FAULT_COUNTS = { dangerous: 2, usual: 10, noticed: 12, reason: 0, question: 0, missed: 0 };
export const ORDER = { orderedBy: "the planner", answerTo: "the builder", reader: "reader-b" };
export const PLACES_LINE = "places: 5 filled, 1 cannot, 1 asked";

const put = (folder, name, value) => {
  const file = join(folder, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof value === "string" || Buffer.isBuffer(value) ? value : JSON.stringify(value, null, 2) + "\n");
};
export { put };
export const text = (folder, name) => readFileSync(join(folder, name), "utf8");
export const json = (folder, name) => JSON.parse(text(folder, name));
export const there = (folder, name) => existsSync(join(folder, name));
export const remove = (folder, name) => rmSync(join(folder, name), { recursive: true, force: true });
export const edit = (folder, name, from, to) => {
  const now = text(folder, name);
  if (now.split(from).length !== 2) throw new Error(`not once in ${name}: ${from}`);
  writeFileSync(join(folder, name), now.replace(from, () => to));
};

// The sums of what the proof rests on (interface.md, "proof.json").
const proofSums = (folder) => {
  const sums = json(folder, "sums.json");
  for (const name of [REF, FAULTS, "places.json"]) sums[name] = sha(readFileSync(join(folder, name)));
  return sums;
};
export const readerAnswer = (folder, change = {}) => ({ number: 2, node: "reader", by: ORDER.reader,
  answer: { sum: sha(readFileSync(join(folder, "sums.json"))), findings: [], duties: { fromProgram: "none found", idle: "none found", weak: "none found", cannot: "the one reason read: an open door is not opened again" }, signed: {}, ...change } });

// A folder in the state READY: started, made, proved, read by the second reader.
export const ready = () => {
  const folder = mkdtempSync(join(tmpdir(), "hand-out-"));
  for (const name of ["card.md", "describe.mjs", "door.help.mjs", REF, FAULTS, "cases.json", "block.test.mjs", "kit.mjs", "sums.json", "list.md", "questions.md", "proof.txt", "watch.help.mjs"]) put(folder, name, textOf(name));
  const card = textOf("card.md");
  put(folder, "order.json", { sha256: sha(card), ...ORDER });
  for (const name of ["card.json", "places.json"]) put(folder, name, textOf(name));
  put(folder, "disagree.json", []);
  put(folder, "tasks/001-questions.json", { number: 1, node: "questions", text: "Find the questions of the card.", input: { card, vague: [], gaps: [] } });
  put(folder, "answers/001-questions.json", { number: 1, node: "questions", by: "writer-a", answer: { questions: [] } });
  put(folder, "proof.json", { card: sha(card), sums: proofSums(folder), faults: FAULT_COUNTS, places: PROVES, problems: [], verdict: "PROVED" });
  put(folder, "tasks/002-reader.json", { number: 2, node: "reader", text: "Read the list.", input: { card, list: textOf("list.md"), cannot: {}, asked: {}, gaps: [], functions: [], sum: sha(readFileSync(join(folder, "sums.json"))) } });
  put(folder, "answers/002-reader.json", readerAnswer(folder));
  return folder;
};
// The proof written again for the files as they are now, as a new prove would.
export const proveAgain = (folder) => { const proof = json(folder, "proof.json"); proof.sums = proofSums(folder); put(folder, "proof.json", proof); };
// As if make, prove and the reader had run again for the files as they are now: READY for the new content.
export const madeAgain = (folder) => {
  const sums = {};
  for (const name of readdirSync(folder).sort()) if (/\.(test|help)\.mjs$/.test(name) || ["block.test.mjs", "cases.json", "describe.mjs", "kit.mjs"].includes(name)) sums[name] = sha(readFileSync(join(folder, name)));
  put(folder, "sums.json", sums);
  proveAgain(folder);
  put(folder, "answers/002-reader.json", readerAnswer(folder));
};
// Another card, as if everything had run again for it. What is new in card.json and places.json is given.
export const newCard = (folder, change, { card: more = {}, places = [] } = {}) => {
  const card = change(text(folder, "card.md")), sum = sha(card);
  put(folder, "card.md", card);
  put(folder, "order.json", { ...json(folder, "order.json"), sha256: sum });
  put(folder, "card.json", { ...json(folder, "card.json"), sha256: sum, ...more });
  put(folder, "places.json", { card: sum, places: [...json(folder, "places.json").places, ...places] });
  put(folder, "proof.json", { ...json(folder, "proof.json"), card: sum });
  madeAgain(folder);
};
export const POINTS = ["Wish of the reading room.", "Keep the door quiet."];
export const pointGaps = (points) => points.map((point) => `point without a number: ${point}`);
// A card with these points without a number; "lines" are entries for describe.mjs.
export const withPoints = (folder, lines = "", points = POINTS) => {
  edit(folder, "describe.mjs", "export const lines = {", `export const lines = { ${lines}`);
  newCard(folder, (card) => `${card}\n## Notes\n\n${points.map((point) => `- ${point}\n`).join("")}`, { card: { gaps: pointGaps(points) } });
};
// The form of the card does not name the writes: one more place, a gap, that only the reader can sign.
export const GAP = "door.open: writes not named";
export const withGap = (folder, signed) => {
  const form = json(folder, "card.json").form;
  form.objects.door.actions.open = {};
  newCard(folder, (card) => card.replace("{ \"writes\": [] }", "{}"), { card: { form, gaps: [GAP] }, places: [{ id: `gap/${GAP}`, kind: "gap", what: "a gap of the form" }] });
  if (signed) put(folder, "answers/002-reader.json", readerAnswer(folder, { signed: { [`gap/${GAP}`]: signed } }));
};
// Reasons under "same" for usual faults that change nothing. Each name quotes the program of the door.
export const EXCUSES = { "need(true, \"wrong key\")": "the look after it refuses the same keys", "KEYS.includes(key)": "a digest never looks like a key", "digest(\"spare-3\"), digest(\"north-7\")": "the order of the keys does not matter" };
export const NOTE = "reasons not checked by a program";
// The same for questions under "open".
export const OPEN = { "includes(digest(key))": "is an empty key a key", "throw new Error(text)": "may the text of an error be longer" };
export const withExcuses = (folder, same = EXCUSES, open = {}) => { put(folder, FAULTS, `${text(folder, FAULTS)}export const same = ${JSON.stringify(same)};\nexport const open = ${JSON.stringify(open)};\n`); madeAgain(folder); };
export const inReady = async (look) => { const folder = ready(); try { return await look(folder); } finally { rmSync(folder, { recursive: true, force: true }); } };

// The subject is a module: `await state(folder)` gives the lines that state says, the first one is the word;
// `await handOut(folder)` hands out, or fails with an error whose text is the one line of the command. A question of this set.
if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program (program/hand-out.mjs)");
// Asked for at each call: the proof tries several programs in one process, and a helper is loaded there only once.
const program = () => import(pathToFileURL(resolve(process.env.SUBJECT)).href);
// What a call prints itself counts as its output too.
const asRun = async (call) => { const write = process.stdout.write; let printed = "";
  process.stdout.write = (part) => { printed += part; return true; };
  let run;
  try { run = await answerOf(call); } finally { process.stdout.write = write; }
  return { ...run, out: printed + run.out }; };
const answerOf = async (call) => { try { const lines = await call(); return { code: 0, out: Array.isArray(lines) ? lines.join("\n") + "\n" : "", err: "" }; }
  catch (error) { return { code: 1, out: "", err: String(error?.message ?? error) }; } };
export const state = (folder) => asRun(async () => (await program()).state(folder));
export const handOut = (folder) => asRun(async () => (await program()).handOut(folder));
export const handOutCall = async (folder) => (await program()).handOut(folder);
export const firstWord = async (folder) => (await state(folder)).out.split(/\r?\n/)[0];
// An error: refused, and its text begins with the given one.
export const refusal = (run) => ({ refused: run.code !== 0, begins: run.err.split(/\r?\n/)[0] });
// Every file under a folder with its bytes and its time of change.
export const look = (folder) => {
  const out = {};
  const walk = (dir, at) => { for (const name of readdirSync(dir).sort()) { const file = join(dir, name), rel = at ? `${at}/${name}` : name;
    if (statSync(file).isDirectory()) walk(file, rel); else out[rel] = [sha(readFileSync(file)), statSync(file).mtimeMs]; } };
  if (existsSync(folder)) walk(folder, "");
  return out;
};
export const names = (folder) => (existsSync(folder) ? readdirSync(folder).sort() : null);
// handed-out holds exactly what goes, each byte for byte as in the folder.
export const handedOutRight = (folder) => {
  const out = join(folder, "handed-out");
  return JSON.stringify(names(out)) === JSON.stringify(GOES) && GOES.every((name) => sha(readFileSync(join(out, name))) === sha(readFileSync(join(folder, name))));
};
// The tests of handed-out/ alone, in a new folder, against the program of the door in a third place.
export const runHandedOut = (folder) => {
  const copy = mkdtempSync(join(tmpdir(), "alone-")), program = mkdtempSync(join(tmpdir(), "door-"));
  try {
    cpSync(join(folder, "handed-out"), copy, { recursive: true });
    writeFileSync(join(program, "open.mjs"), textOf(REF));
    const run = spawnSync(process.execPath, ["--test", ...readdirSync(copy).filter((name) => name.endsWith(".test.mjs"))],
      { cwd: copy, encoding: "utf8", env: { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== "NODE_TEST_CONTEXT")), SUBJECT: join(program, "open.mjs") }, timeout: 60000 });
    return run.status;
  } finally { rmSync(copy, { recursive: true, force: true }); rmSync(program, { recursive: true, force: true }); }
};
export const HELP_DIR = HERE;
