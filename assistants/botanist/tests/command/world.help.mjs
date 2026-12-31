// Changed for version 1.1 on 2026-12-27: the prepared answers have the fields that `chain` of 1.1 gives.
// A project folder of its own for each call, a stand-in for `chain`, and the answers it gives. No model, no network.
// Where the card leaves a form open, it is evened out here and nowhere else.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const NOW = "2026-12-27T08:00:00.000Z";
export const SECRET = "Zoë pays the bill for flat 9"; // stands for words of a brief: no error may show them
export const COUNTS = "Duties 3: 3 ready, 0 waiting, 0 blocked. Limits 2.";
export const COST = "Paid answers 4, second attempts 1, taken over 2, tokens 1545";

const answer = (state, next, more = {}) => ({
  requestId: "job-1", about: "gärtner", state, next, station: "conflict", counts: { duties: 3, limits: 2, ready: 3, waiting: 0, blocked: 0, lookedThrough: 0 },
  questions: [], toRead: [], rules: [], limits: [], notes: [], lines: [], cost: { calls: 4, repeated: 1, carried: 2, input: 1200, output: 345 }, files: [], forecast: null, looked: null, ...more,
});
export const question = (id, words, more = {}) => ({ id, from: "evidence", for: ["D5"], question: words, texts: [], case: null, places: [], near: null, nearMore: 0, ...more });
const pair = (a, b) => ({ a, b, questionDigest: "0".repeat(64), rules: ["Save the notes.", "Never save on a Sunday."], lines: ["D1", "L2"], cases: [{ situation: "It is\nSunday." }, { situation: "It is Zoë's Monday." }] });
export const PAIRS = [pair("R1", "L2"), pair("R3", "L1")];

export const ANSWERS = {
  ready: answer("ready", "Build from rules and limits."),
  questions: answer("questions", "Answer the questions, then give a new order.", {
    counts: { duties: 6, limits: 2, ready: 3, waiting: 2, blocked: 1, lookedThrough: 0 },
    questions: [question("Q1", "Where do the notes lie?"), question("Q2", "Which of these two holds?", { from: "conflict", for: ["D6", "L2"], texts: ["Save the notes.", "Never save on a Sunday."], case: { situation: "A meeting ends on a Sunday." } })],
  }),
  hold: answer("hold", "Give a new order: too many pairs", { questions: [question("Q1", "61 pairs, 90000 tokens", { from: "hold", for: [] })] }),
  "to-read": answer("to-read", "Give toRead to Reader 2, then call read.", { questions: [question("Q1", "Where do the notes lie?")], toRead: PAIRS, notes: [{ type: "marked", for: ["D2"], text: "send" }] }),
  waiting: answer("waiting", "Call continue later: timeout", { station: "intent", counts: { duties: 0, limits: 0, ready: 0, waiting: 0, blocked: 0, lookedThrough: 0 }, cost: { calls: 1, repeated: 0, carried: 0, input: null, output: null } }),
  fault: answer("fault", "Stop: the records do not fit. Give them to whoever looks after the Botanist.", { counts: { duties: 3, limits: 2, ready: 2, waiting: 0, blocked: 0, lookedThrough: 0 }, lines: [{ id: "D3", kind: "duty", station: "evidence", state: "lost", waitsFor: "", owner: "" }] }),
};
// What must be printed, written down by hand from the table "The output".
export const OUT = {
  ready: ["ready: Build from rules and limits.", COUNTS, COST],
  questions: ["questions: Answer the questions, then give a new order.", "Questions: 2", "Q1 (D5): Where do the notes lie?", "Q2 (D6, L2): Which of these two holds?", "  - Save the notes.", "  - Never save on a Sunday.", "  case: A meeting ends on a Sunday.", "Duties 6: 3 ready, 2 waiting, 1 blocked. Limits 2.", COST],
  hold: ["hold: Give a new order: too many pairs", "Questions: 1", "Q1: 61 pairs, 90000 tokens", COUNTS, COST],
  "to-read": ["to-read: Give toRead to Reader 2, then call read.", "Questions: 1", "Q1 (D5): Where do the notes lie?", "To read: 2", "Notes: 1", "marked (D2): send", COUNTS, COST],
  waiting: ["waiting: Call continue later: timeout", "Duties 0: 0 ready, 0 waiting, 0 blocked. Limits 0.", "Paid answers 1, second attempts 0, taken over 0, tokens unknown"],
  fault: ["fault: Stop: the records do not fit. Give them to whoever looks after the Botanist.", "Duties 3: 2 ready, 0 waiting, 0 blocked. Limits 2.", COST],
};
// `read` without a file shows the pairs themselves, under their number.
export const OUT_READ = { ...OUT, "to-read": ["to-read: Give toRead to Reader 2, then call read.", "Questions: 1", "Q1 (D5): Where do the notes lie?", "To read: 2", { json: PAIRS }, "Notes: 1", "marked (D2): send", COUNTS, COST] };
export const CODE = { ready: 0, questions: 1, hold: 1, "to-read": 3, waiting: 4, fault: 5 };

const parsed = (text) => { try { return { json: JSON.parse(text) }; } catch { return { noJson: text }; } };

export function snapshot(folder, at = "") {
  return Object.fromEntries(readdirSync(join(folder, at), { withFileTypes: true }).flatMap((one) => {
    const path = at ? `${at}/${one.name}` : one.name;
    return one.isDirectory() ? [[path, "folder"], ...Object.entries(snapshot(folder, path))] : [[path, readFileSync(join(folder, path)).toString("hex")]];
  }));
}
export function newFolder(files = {}) {
  const folder = mkdtempSync(join(tmpdir(), "botanist-command-"));
  for (const [name, content] of Object.entries(files)) { mkdirSync(dirname(join(folder, name)), { recursive: true }); writeFileSync(join(folder, name), content); }
  return folder;
}
export const clear = (folder) => rmSync(folder, { recursive: true, force: true });

function argvOf({ argv, call = {}, json = null }) {
  if (argv) return argv;
  const words = [call.command, call.requestId, call.file].filter((word) => word !== undefined);
  if (json !== null) words.splice(json, 0, "--json");
  return words;
}
// The JSON under "To read" may take one line or several: question 3.
function withPairs(out) {
  const from = out.findIndex((line) => /^To read: \d+$/.test(line)) + 1;
  if (!from) return out;
  const rest = out.slice(from).findIndex((line) => /^(Notes: \d|Duties \d)/.test(line));
  const to = rest < 0 ? out.length : from + rest;
  return to === from ? out : [...out.slice(0, from), parsed(out.slice(from, to).join("\n")), ...out.slice(to)];
}

// x: { call | argv, json (place of --json), files, answer, throws, sync, now }. Gives what a caller can see.
// The folder of the project is never the present one, so a program that takes the present one is noticed.
export async function play(program, x) {
  const root = newFolder(x.files);
  const [out, err, calls] = [[], [], []];
  const argv = argvOf(x).map((word) => (typeof word === "string" ? word.replace("<root>", root) : word));
  const chain = (...input) => {
    calls.push(input.length === 1 ? { ...input[0], ...(input[0]?.root === root ? { root: "<root>" } : {}) } : input);
    if (x.throws && x.sync) throw thrown();
    return (async () => { await null; if (x.throws) throw thrown(); return structuredClone(x.answer); })();
  };
  // kit.mjs calls a function that stands as a value of a case, so an error can also stand here ready made.
  const thrown = () => (typeof x.throws === "function" ? x.throws() : x.throws);
  const before = snapshot(root);
  let clock;
  let code;
  try {
    code = await Promise.race([
      program.main({ argv, root, out: (text) => { out.push(text); }, err: (text) => { err.push(text); }, chain, ...(x.now === undefined ? {} : { now: x.now }) }),
      new Promise((done) => { clock = setTimeout(() => done("no answer"), 5000); }),
    ]);
  } catch (error) { code = `main threw ${error?.name}`; } finally { clearTimeout(clock); }
  const changed = JSON.stringify(snapshot(root)) !== JSON.stringify(before);
  clear(root);
  // A path in an error may be the given one or the whole one: question 5.
  const short = (line) => (typeof line === "string" ? line.replaceAll(`${root}\\`, "").replaceAll(`${root}/`, "") : line);
  return { code, out: argv.includes("--json") && out.length ? [parsed(out.join("\n"))] : withPairs(out), err: err.map(short), calls, changed };
}
// Refused as the card wants it: exit code 2, nothing printed, one line of error, `chain` not called, no file changed.
const isRefusal = ({ code, out, err, calls, changed }) => code === 2 && !out.length && err.length === 1 && /^botanist: [^\r\n]*\S$/.test(err[0]) && !calls.length && !changed;
export async function playOrRefuse(program, x) {
  const seen = await play(program, x);
  if (isRefusal(seen)) throw new Error("refused");
  return seen;
}
