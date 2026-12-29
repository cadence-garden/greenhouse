// Helpers for reader.test.mjs. The program under test comes from SUBJECT; the model is always a stand-in.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inspect } from "node:util";
import { under } from "./watch.help.mjs";

if (!process.env.SUBJECT) { console.error("SUBJECT is missing: name the program under test, for example SUBJECT=../../units/second-reader.mjs"); process.exit(2); }
export const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

// ---- Shapes of the card: how situations stand in a question, and how the model answers. A change of the card changes only these.
const situationsIn = (input) => Object.fromEntries(JSON.parse(input).map(({ name, input: own }) => [name, own]));
const replyWith = (list) => JSON.stringify({ answers: list });
// ----

// The card has marks that may stand only in the call with rules.
export const cardWith = (rule) => `# Node card: door

M3. ${rule}
N2. A closed door never opens.
D1. Something is missing: say deny.

\`\`\`json form
{ "fields": { "verdict": { "kind": "choice", "values": ["allow", "deny"], "empty": false }, "passage": { "kind": "quote", "empty": true } },
  "weights": [ { "field": "verdict", "right": "deny", "instead": "allow", "weight": "dangerous", "why": "WEIGHT-MARK" } ],
  "refuses": [ "REFUSES-MARK" ], "open": {} }
\`\`\`
`;
export const CARD = cardWith("RULE-MARK a good key opens the door.");

// A card with the same lines and marks, and with these fields in its form.
export const formCard = (fields) => `# Node card: list\n\nM3. RULE-MARK a good key opens the door.\nN2. A closed door never opens.\nD1. Something is missing: say deny.\n\n\`\`\`json form\n${JSON.stringify({ fields, weights: Object.entries(fields).filter(([, { values }]) => values?.length > 1).map(([field, { values }]) => ({ field, right: values[1], instead: values[0], weight: "dangerous", why: "WEIGHT-MARK" })), refuses: ["REFUSES-MARK"], open: {} }, null, 1)}\n\`\`\`\n`;
// Every kind of field, and lists that stand alone.
export const KINDS = { pick: { kind: "choice", values: ["x", "y"], empty: true }, words: { kind: "quote", empty: false }, told: { kind: "sentence", empty: true }, marks: { kind: "refs", empty: true, min: 1, max: 3, refersTo: "parts" }, parts: { kind: "list", empty: true }, steps: { kind: "list", empty: false, min: 0, max: 4 } };

// The names, worked out once from the card. In this order the first six are one call, the last two another.
export const NAMES = { "c-0a0006": "S-0afca894", "c-0a0001": "S-28a5163a", "c-0a0003": "S-41f8bb8b", "c-0a0004": "S-596f1a4c", "c-0a0002": "S-6e224656", "c-0a0008": "S-78972a41", "c-0a0007": "S-d943ebd6", "c-0a0005": "S-fdc85e77" };
export const FIRST = ["c-0a0006", "c-0a0001", "c-0a0003", "c-0a0004", "c-0a0002", "c-0a0008"];
export const SECOND = ["c-0a0007", "c-0a0005"];
const PEOPLE = { "c-0a0001": "Anna", "c-0a0002": "Bruno", "c-0a0003": "Clara", "c-0a0004": "Dora", "c-0a0005": "Emil", "c-0a0006": "Frida", "c-0a0007": "Gustav", "c-0a0008": "Hanna" };
const PLACES = { "c-0a0002": ["line/N2/near", "weight/verdict/deny/allow"], "c-0a0003": ["doubt/D1/missing", "line/M3/near"], "c-0a0004": ["always/order-in-text"] };
const LINE = { "c-0a0002": "N2", "c-0a0003": "D1" };
// Every field that the reader may not see holds a word that stands nowhere else.
export const CASES = () => Object.keys(PEOPLE).map((id) => ({
  id, risk: id === "c-0a0002" ? "dangerous" : "ordinary", places: PLACES[id] ?? ["line/M3/plain"], card_line: "CARDLINE-MARK", kind: "KIND-MARK", origin: "ORIGIN-MARK", reason: "REASON-MARK", pair: "PAIR-MARK",
  order: { situation: "ORDER-MARK" }, right_choices: ["KEY-MARK"], never_choices: ["NEVER-MARK"],
}));
export const SECRET = [...Object.keys(PEOPLE), "CARDLINE-MARK", "KIND-MARK", "ORIGIN-MARK", "REASON-MARK", "PAIR-MARK", "ORDER-MARK", "KEY-MARK", "NEVER-MARK", "line/", "doubt/", "weight/verdict", "always/"];
export const inputOf = (c) => ({ situation: `${PEOPLE[c.id]} stands at the door.`, when: "today" });
export const markOf = (c, answer) => (answer?.verdict === "deny" && c.right_choices[0] === "KEY-MARK" ? "right" : answer === null ? "refused" : "wrong");
export const good = (id) => ({ verdict: "deny", passage: "", deciding: [LINE[id] ?? "M3"], twoReadings: false, why: "The card says so." });
export const LINES = Object.fromEntries(Object.keys(PEOPLE).map((id) => [id, [LINE[id] ?? "M3"]]));

const folders = [];
export const clean = () => folders.splice(0).forEach((folder) => rmSync(folder, { recursive: true, force: true }));

// One folder with a stand-in model.
// says: { "c-0a0002/rules": { verdict: "allow" } } changes the answer for one situation; null leaves it out; a list gives several answers for it.
// replies: { "rules/0": [text, null, whole reply] } gives the whole reply to the first, second … asking of the first call of this kind.
export class World {
  // base: (id, kind, system) gives the answer that says and replies change, for a node with other fields
  constructor({ says = {}, replies = {}, tokens = [15, 5], stopAt = Infinity, base = null } = {}) {
    Object.assign(this, { base, says, replies, tokens, stopAt, calls: [], folder: mkdtempSync(join(tmpdir(), "second-reader-")) });
    this.stopped = new Promise((done) => { this.stop = done; });
    folders.push(this.folder);
  }
  ask = async (given) => {
    if (this.calls.length >= this.stopAt) { this.stop(); return new Promise(() => {}); }
    const kind = given.system.startsWith("Choose one permitted answer.") ? "blind" : "rules";
    const own = situationsIn(given.input), ids = Object.keys(own).map((name) => Object.keys(NAMES).find((id) => NAMES[id] === name) ?? name);
    const group = SECOND.some((id) => ids.includes(id)) && !ids.includes(FIRST[0]) ? 1 : 0;
    this.calls.push({ given, kind, group, ids, own, savedBefore: this.answerFiles().length });
    const [input, output] = this.tokens, set = this.replies[`${kind}/${group}`];
    if (set) {
      const said = set[Math.min(this.calls.filter((call) => call.kind === kind && call.group === group).length, set.length) - 1];
      if (said === null || typeof said === "object") return said;
      if (said !== "good") return { text: said, in: input, out: output };
    }
    const list = ids.flatMap((id) => {
      const change = this.says[`${id}/${kind}`], start = this.base ? this.base(id, kind, given.system) : kind === "blind" ? { verdict: "allow", passage: "" } : good(id);
      if (change === null) return [];
      return (Array.isArray(change) ? change : [change ?? {}]).map((more) => ({ name: NAMES[id] ?? id, ...start, ...more }));
    });
    return { text: replyWith([...list, ...(this.says.beside ?? [])]), in: input, out: output };
  };
  run(more = {}) {
    return program.runReader({ folder: this.folder, cardText: CARD, cases: CASES(), inputOf, markOf, limit: 1e6, ask: this.ask, model: "model-reader", effort: "medium", writerModel: "model-writer", ...more });
  }
  // The two steps of 1.1 one after the other: the calls with rules, then those without. What was asked is counted over both.
  async full(more = {}) { await this.run(more); return this.run({ ...more, call: "blind" }); }
  // The same folder, a new process: what this run asks is counted from zero.
  again(more = {}, world = {}) { Object.assign(this, { calls: [], stopAt: Infinity }, world); return this.run(more); }
  fullAgain(more = {}, world = {}) { Object.assign(this, { calls: [], stopAt: Infinity }, world); return this.full(more); }
  // Runs until the model has answered `count` calls; the call after that never ends.
  async until(count) { this.stopAt = count; const run = this.run(); run.catch(() => {}); await Promise.race([this.stopped, run]); }
  // Runs and is broken off at a write. Says how many writes there were.
  async broken(stop) {
    const plan = { stop };
    try { await under(plan, () => this.run()); } catch (error) { if (!/process (stops here|has stopped)/.test(String(error?.message))) throw error; }
    return plan.writes ?? 0;
  }
  names() { const folder = join(this.folder, "reader"); return existsSync(folder) ? readdirSync(folder, { recursive: true }).map((name) => name.replaceAll("\\", "/")).sort() : []; }
  // Files with a finished name that hold answers; files of failed calls and of doubts are others.
  answerFiles() { return this.names().filter((name) => /-(rules|blind)/.test(name) && name.endsWith(".json") && !name.startsWith("failed-")); }
  doubtFiles() { return this.names().filter((name) => name.startsWith("doubts") && name.endsWith(".json")); }
  file(name) { return join(this.folder, "reader", name); }
  // Something another unit has left in the closed folder.
  beside(name, value) { mkdirSync(join(this.folder, name, ".."), { recursive: true }); writeFileSync(join(this.folder, name), JSON.stringify(value)); }
  spoil(name, text) { writeFileSync(join(this.folder, name), text); }
  json(name) { return JSON.parse(readFileSync(this.file(name), "utf8")); }
  change(name, text) { mkdirSync(join(this.folder, "reader"), { recursive: true }); writeFileSync(this.file(name), text); }
  bytes() { return Object.fromEntries(this.names().filter((name) => name.endsWith(".json")).map((name) => [name, readFileSync(this.file(name), "utf8")])); }
  asked() { return this.calls.map(({ kind, group }) => `${kind}/${group}`).sort(); }
}
export const kinds = (answer, id) => answer.doubts.filter((doubt) => doubt.case === id).map(({ kind }) => kind);
export const all = (answer) => answer.doubts.map((doubt) => `${doubt.case} ${doubt.kind}`);
export const without = (answer) => Object.keys(PEOPLE).filter((id) => kinds(answer, id).includes("no-answer"));
// What a call ended with, also when it was refused; `shown` is all that a console would show of the error.
export const outcome = async (make) => { try { return { answer: await make() }; } catch (error) { return { refused: String(error?.message ?? error), shown: inspect(error) }; } };
// A saved answer to one situation, as compare gets it.
export const saved = (answer) => ({ name: "S-00000000", case: "x", answer });
