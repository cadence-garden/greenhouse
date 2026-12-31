// A small project, and a stand-in for the model that keeps every call as it came. No test calls a model.
// SUBJECT: the folder with botanist.mjs, chain/, run/ and intent/ of the program under test.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inFirstOrder } from "../first-order.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the folder of the program, the one with botanist.mjs");
const SUBJECT = resolve(process.env.SUBJECT);
export const program = await import(pathToFileURL(join(SUBJECT, "chain/index.mjs")));
export const layout = await import(pathToFileURL(join(SUBJECT, "call-order.mjs")));
export const sum = (text) => createHash("sha256").update(text).digest("hex");

// The texts as the model has to get them. Their sums stand here once more, so that a changed text and a changed sum in the program are noticed.
const file = (name) => readFileSync(join(SUBJECT, name), "utf8");
const node = (path) => ({ text: file(`${path}.text.txt`), form: file(`${path}.form.txt`) });
export const NODES = { intent: node("intent/node"), acts: node("run/nodes/acts"), evidence: node("run/nodes/evidence"), conflict: node("run/nodes/conflict") };
export const LOOK = file("run/nodes/look.text.txt");
const LIST = file("run/nodes/list.frame.txt");
export const FRAMES = { acts: LIST, evidence: LIST, conflict: file("run/nodes/conflict.together.txt") };
export const ALONE = "You are one judgment step inside a program. ";
export const TEXTS = sum(JSON.stringify([NODES, LOOK, FRAMES]));

// ---------- the order: eight duties, two limits, two sources, a fact, a chain and a grant ----------
const ABOUT = "The Archivist";
const SOURCES = [
  { id: "s1", kind: "decision", place: "docs/places.md", revision: "1", text: "Meeting notes live in docs/notes.\nThe list hangs in the hall.\n" },
  { id: "s2", kind: "domain", place: "docs/people.md", revision: "3", text: "Dana sits in the kitchen.\nZoë is away.\n" },
];
const END = "When a meeting ends";
const DUTIES = [["save", "the notes", "write"], ["print", "the list", "run"], ...[1, 2, 3, 4, 5, 6].map((number) => ["count", `box ${number}`, "read"])];
export const BRIEF = { messages: [
  ...DUTIES.map(([does, thing]) => ({ by: "owner", text: `${END}, ${does} ${thing}.` })),
  { by: "gardener", text: "# Never\n\n- Delete a note.\n- Move a box." },
] };
const FIELDS = { facts: [{ id: "K7", text: "Dana lives in the house.", source: "the owner" }], chain: { above: "the Gardener", below: ["The Porter"] }, reader: "The Checker" };
const GRANTS = [{ id: "g1", action: "write", target: "Meeting notes live in docs/notes", source: "the owner" }];
export const WAYS = { alone: { perCall: 1 }, together: {}, small: { way: "small" } };

// ---------- what the stand-in says ----------
const entry = (ref, kind, words, more = {}) => ({ ref, kind, words, replaces: [], actor: [], trigger: [], effect: [], note: [], ...more });
const readBrief = ({ about, passages, inputDigest }) => ({
  inputDigest, beneficiary: [], goal: [],
  reading: passages.map(({ ref, under, text }) => {
    const words = text.replace(/\.$/, "");
    if (under.length || !words.startsWith(END)) return entry(ref, under.length ? "limit" : "context", words);
    return entry(ref, "duty", words, { actor: [{ text: about, ref: "about" }], trigger: [{ text: END, ref }], effect: [{ text: words.slice(END.length + 2), ref }] });
  }),
});
const actsOf = ({ duty }) => {
  const [does, thing, action] = DUTIES.find(([one, other]) => duty.effect[0] === `${one} ${other}`);
  return { acts: [{ actor: duty.actor, trigger: duty.trigger, effect: duty.effect, does: ["ends", does], things: ["a meeting", thing], action, replaces: "no", target: [thing] }], rest: [] };
};
const QUOTES = { write: ["Meeting notes live in docs/notes", "s1"], run: ["The list hangs in the hall", "s1"] };
const pointsOf = ({ step, points }) => ({ points: points.map(({ id, asks, words }) => {
  const [text, ref] = (asks === "the exact place or thing it takes hold of" && QUOTES[step.action]) || [words[0] ?? step.effect[0], "duty"];
  return words[0] === "a meeting" ? { id, by: "task", proofs: [], provider: "the notice that a meeting ends", readings: [] } : { id, by: ref === "duty" ? "duty" : "source", proofs: [{ text, ref }], provider: "", readings: [] };
}) });
const compatible = ({ rules: [one, other] }) => ({
  result: "compatible", lines: [{ ref: other.ref, words: other.text }], asks: [], note: `${one.ref} and ${other.ref} go together.`,
  cases: [{ kind: "shared", situation: `Both hold for ${one.ref} and ${other.ref}.`, follows: [one.ref, other.ref], breaks: [] }, { kind: "forbidden", situation: `One breaks for ${one.ref} and ${other.ref}.`, follows: [one.ref], breaks: [other.ref] }],
});
const GOOD = { intent: readBrief, acts: actsOf, evidence: pointsOf, conflict: compatible };

// The parts of a call, wherever they stand: the step, the frame, and the questions with everything the model knows about each.
export function partsOf(given) {
  const { system, prompt } = inFirstOrder(given);
  const said = JSON.parse(prompt);
  if (system === LOOK) return { step: "look", isList: false, questions: [said] };
  const { ask, pairs, faults, ...question } = said;
  const step = Object.keys(NODES).find((name) => NODES[name].text === ask);
  if (!step) throw new Error("the stand-in does not know this call");
  return { step, isList: pairs !== undefined, faults, questions: pairs ? pairs.map(({ pair: _pair, ...one }) => one) : [question] };
}

export const ID = "job-1";
const USAGE = { input_tokens: 10, cache_creation_input_tokens: 700, cache_read_input_tokens: 900, output_tokens: 30 };
export class Project {
  root = mkdtempSync(join(tmpdir(), "botanist-words-"));
  calls = [];
  refuse = []; // the first answer to a question of these steps is one that the check refuses, once for each step

  end() { rmSync(this.root, { recursive: true, force: true, maxRetries: 5 }); }
  write(name, text) { const path = join(this.root, name); mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text); return { path: name, sha256: sum(text) }; }
  files() {
    const folder = join(this.root, ".local/botanist");
    if (!existsSync(folder)) return {};
    const list = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((one) => one.isFile() && one.name.endsWith(".json")).map((one) => join(one.parentPath, one.name));
    return Object.fromEntries(list.map((path) => [path.slice(this.root.length + 1).replaceAll("\\", "/"), readFileSync(path, "utf8")]).sort(([one], [other]) => (one < other ? -1 : 1)));
  }
  value(unit, name) { return JSON.parse(this.files()[`.local/botanist/${unit}/${ID}/${name}.json`] ?? "{}").value; }

  order(way) {
    const sources = SOURCES.map(({ text, ...one }) => ({ ...one, sha256: this.write(one.place, text).sha256 }));
    const attachments = [this.write("docs/brief.json", JSON.stringify(BRIEF))];
    const workOrder = { revision: "1", route: "create", baseline: null, attachments, fields: { ...FIELDS, sources, ...WAYS[way] }, grants: GRANTS, denies: [] };
    const ticket = { requestId: ID, authority: "Read only", intent: { nonGoals: ["Changing other assistants"] }, workOrder };
    this.write("docs/packet.json", JSON.stringify({ requestId: ID, revision: "1", ticket }));
    return { handoff: "docs/packet.json", about: ABOUT, brief: "docs/brief.json", base: null, previous: null };
  }

  call = async (given) => {
    const { step, isList, faults, questions } = partsOf(given);
    const one = { step, isList, faults, questions, given: structuredClone(given), saved: Object.keys(this.files()) };
    this.calls.push(one);
    const answer = this.answer(one);
    one.said = answer.text;
    return answer;
  };
  answer({ step, isList, questions }) {
    if (step === "look") return { text: JSON.stringify({ rows: questions[0].pairs.map(({ pair }) => ({ pair, result: "look", why: "It is not clear." })) }), usage: USAGE };
    const answers = questions.map((question) => GOOD[step](question));
    // A field that does not belong there. Which question it was, "faults" says at the second attempt.
    if (this.refuse.includes(step)) { this.refuse = this.refuse.filter((one) => one !== step); answers[0] = { ...answers[0], stranger: true }; }
    return { text: JSON.stringify(isList ? { answers: answers.map((answer, index) => ({ pair: index + 1, answer })) } : answers[0]), usage: USAGE };
  }
  run(op, input, now = "2026-12-30T08:00:00.000Z") { return program.chain({ root: this.root, op, input, now, call: this.call }); }
  of(step) { return this.calls.filter((one) => one.step === step); }
}

// One whole request for each way, run once: in every step the first answer is refused, so each has a second attempt.
const ran = new Map();
export async function whole(way) {
  if (!ran.has(way)) {
    const project = new Project();
    try {
      project.refuse = ["intent", "acts", "evidence", "conflict"];
      const answer = await project.run("start", project.order(way));
      ran.set(way, { answer, calls: project.calls, files: project.files(), of: (step) => project.of(step), value: ((files) => (unit, name) => JSON.parse(files[`.local/botanist/${unit}/${ID}/${name}.json`]).value)(project.files()) });
    } finally { project.end(); }
  }
  return ran.get(way);
}
