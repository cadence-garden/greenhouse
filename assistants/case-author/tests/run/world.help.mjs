// A closed folder in memory, a stand-in for the model and an adapter. Nothing here calls a model.
// The world watches every call: each broken rule of the card is written into `faults`. It counts from the files alone, not from the program.
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

if (!process.env.SUBJECT) { console.error("SUBJECT is missing: name the program under test, for example SUBJECT=../../units/run.mjs"); process.exit(2); }
export const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
export const sha = (text) => createHash("sha256").update(text).digest("hex");
export const MODEL = "model-a", AT = "2026-12-27T01:00:00.000Z";

export const makeNode = (text = "Decide what the passage is.") => ({
  nodeDigest: sha(text),
  inputOf: (c) => ({ passage: c.order.passage }),
  callOf: (c) => ({ system: text, input: `Passage: ${c.order.passage}` }),
  markOf: (c, answer) => (typeof answer?.choice !== "string" ? "refused" : c.never_choices.includes(answer.choice) ? "never" : c.right_choices.includes(answer.choice) ? "right" : "wrong"),
  faultsOf: () => [], marked: () => ({}), ownCheck: true, problems: () => [], caseForm: "a passage",
});
// kase(3) is ordinary, kase(3, true) dangerous. SECRET stands wherever a text could give the case away.
export const ID = (n) => `c-${String(n).padStart(6, "0")}`;
export const kase = (n, danger = false, over = {}) => ({
  id: ID(n), places: [`line/M${n}/plain`], card_line: `M${n}`, kind: `SECRET kind ${n}`, origin: "made", reason: `SECRET reason ${n}`, risk: danger ? "dangerous" : "ordinary",
  pair: null, order: { passage: `SECRET passage ${n}.` }, right_choices: ["errand"], never_choices: ["news"], ...over,
});
export const TEXT = { right: "{\"choice\":\"errand\"}", wrong: "{\"choice\":\"thanks\"}", never: "{\"choice\":\"news\"}", unreadable: "It is an errand, I think." };

// A saved answer, as interface.md says: { name, content }
export const baseOf = (a) => `${a.case}-${a.run}-${a.nodeDigest.slice(0, 16)}-${a.inputSum.slice(0, 16)}-${sha(`${a.model}\n${a.effort}`).slice(0, 8)}`;
export function answer(c, run, what = "right", { node = makeNode(), tokens = { in: 60, out: 40 }, model = MODEL, effort = "medium", ...over } = {}) {
  const said = what === "unreadable" ? null : JSON.parse(TEXT[what]);
  const content = { case: c.id, run, nodeDigest: node.nodeDigest, inputSum: sha(JSON.stringify(node.inputOf(c))), model, effort, keySum: sha(JSON.stringify([c.right_choices, c.never_choices, c.risk])), text: TEXT[what], answer: said, was: node.markOf(c, said), tokens, at: AT, ...over };
  return { name: `runs/${baseOf(content)}.json`, content };
}
export const asFiles = (...answers) => Object.fromEntries(answers.map(({ name, content }) => [name, JSON.stringify(content)]));

const ticks = async (n = 6) => { for (let i = 0; i < n; i += 1) await new Promise((done) => { setImmediate(done); }); };
const size = (t) => t.in + t.out;
const isAnswer = (name) => /^runs\/[^/]+\.json$/.test(name);

export class World {
  // says(n, nth): what the model says to the nth call for case n: a word of TEXT, or { text, in, out }, or null. Without it "right"; an answer has 100 tokens.
  // release: which of the calls that are out is answered next, "first" or "last". dieAt: at this event the process is gone.
  // before(world): runs before each answer. create(name, number, store): runs before each file, may throw.
  constructor({ cases, node = makeNode(), files = {}, says = () => "right", limit = 1e6, stop, parallel, effort, model = MODEL, release = "first", dieAt = 0, create, before = () => {} }) {
    Object.assign(this, { cases, node, says, limit, stop, parallel, effort, model, release, dieAt, before, special: create });
    this.store = new Map(Object.entries(files)); this.start = new Map(this.store);
    this.calls = []; this.faults = []; this.out = []; this.printed = ""; this.events = 0; this.most = 0; this.dead = false; this.created = 0;
  }
  step() { this.events += 1; if (this.events === this.dieAt) this.dead = true; }
  files() {
    return {
      list: (sub) => [...this.store.keys()].filter((name) => name.startsWith(`${sub}/`) && !name.slice(sub.length + 1).includes("/")).map((name) => name.slice(sub.length + 1)),
      read: (name) => {
        if (!this.store.has(name)) throw Object.assign(new Error(`no file ${name}`), { code: "ENOENT" });
        if (name.endsWith(".tmp")) this.faults.push("a .tmp file was read");
        return this.store.get(name);
      },
      create: (name, text) => {
        this.step();
        if (this.dead) return new Promise(() => {});
        if (!/^runs\/(failed\/)?[^/]+\.json$/.test(name)) this.faults.push(`a file that is not agreed: ${name}`);
        this.special?.(name, this.created += 1, this.store);
        if (this.store.has(name)) return false;
        this.store.set(name, text);
        const call = this.calls.find((one) => one.answered && !one.kept && name.includes(`${one.id}-`));
        if (call) call.kept = true;
        this.step();
        return this.dead ? new Promise(() => {}) : true;
      },
    };
  }
  // What the files say, by the rules of the card
  spent() {
    let known = 0, unknown = 0, big = 0;
    for (const [name, text] of this.store) {
      if (!/^(write|reader|runs|runs\/failed)\/[^/]+\.json$/.test(name)) continue;
      const { tokens } = JSON.parse(text);
      if (tokens === undefined) continue;
      if (tokens === null) unknown += 1; else { known += size(tokens); if (isAnswer(name)) big = Math.max(big, size(tokens)); }
    }
    return { big, used: known + unknown * big };
  }
  marks(c) { // run → mark, of the answers that count
    const input = sha(JSON.stringify(this.node.inputOf(c))), found = new Map();
    for (const [name, text] of this.store) if (isAnswer(name)) {
      const a = JSON.parse(text);
      if (a.case === c.id && a.nodeDigest === this.node.nodeDigest && a.inputSum === input && a.model === this.model && a.effort === (this.effort ?? "medium")) found.set(a.run, this.node.markOf(c, a.answer));
    }
    return found;
  }
  missing(c) {
    const m = this.marks(c), most = c.risk === "dangerous" ? 5 : !m.has(1) || m.get(1) === "right" ? 1 : 3;
    return Array.from({ length: most }, (_, i) => i + 1).filter((run) => !m.has(run));
  }
  look(given, c) {
    const fault = (text) => this.faults.push(`call ${this.calls.length + 1}: ${text}`), open = this.calls.filter((one) => !one.kept), { used, big } = this.spent(), call = this.node.callOf(c);
    if (Object.keys(given).sort().join() !== "effort,input,model,system" || given.model !== this.model || given.effort !== (this.effort ?? "medium") || given.system !== call.system || given.input !== call.input) fault("not given exactly system, input, model and effort");
    if (this.calls.some((one) => one.answered && !one.kept)) fault("begins before the last answer was saved");
    if (big ? used + (open.length + 1) * big >= this.limit : open.length || used >= this.limit) fault("could go over the limit");
    if (open.length + 1 > (this.parallel ?? 10)) fault("too many out at once");
    if ((this.stop ?? true) && this.cases.some((one) => [...this.marks(one).values()].includes("never"))) fault("begins after a dangerous answer");
    const mine = open.filter((one) => one.id === c.id).length, gaveUp = (one) => this.calls.filter((x) => x.id === one.id && x.kept && x.failed).length > 1;
    if (mine >= this.missing(c).length) fault("nothing is due for this case");
    if ((this.marks(c).has(1) || mine) && this.cases.some((other) => !this.marks(other).has(1) && !gaveUp(other))) fault("a repeat before every case has run once");
  }
  ask = (given) => {
    this.step();
    if (this.dead || this.calls.length >= 100) return new Promise(() => {}); // more than 100 calls: it never ends
    const c = this.cases.find((one) => given.input === this.node.callOf(one).input);
    if (!c) { this.faults.push("a call for no case"); return Promise.resolve(null); }
    this.look(given, c);
    const nth = this.calls.filter((one) => one.id === c.id).length + 1, n = Number(c.id.slice(2)), word = this.says(n, nth);
    const said = typeof word === "string" ? { text: TEXT[word], in: 60, out: 40 } : word, call = { id: c.id, n, failed: typeof said?.text !== "string" };
    this.calls.push(call);
    return new Promise((done) => {
      this.out.push({ go: () => { call.answered = true; done(said); } });
      this.most = Math.max(this.most, this.out.length);
    });
  };
  given() {
    const all = { folder: "/closed-SECRET", cases: this.cases, node: this.node, limit: this.limit, model: this.model, effort: this.effort, ask: this.ask, now: () => AT, stop: this.stop, parallel: this.parallel, files: this.files() };
    for (const name of ["effort", "stop", "parallel"]) if (all[name] === undefined) delete all[name];
    return all;
  }
  // To the end, or to the moment at which the process is gone. The calls get their answers one after the other.
  async run(over = {}) {
    let end;
    const words = ["log", "info", "warn", "error"], old = words.map((w) => console[w]);
    words.forEach((w) => { console[w] = (...t) => { this.printed += `${t.join(" ")}\n`; }; });
    try {
      Promise.resolve().then(() => program.runRounds({ ...this.given(), ...over })).then((value) => { end = { value }; }, (error) => { end = { error, stillOut: this.out.length }; });
      for (let idle = 0; ;) {
        await ticks();
        if (end || this.dead) break;
        if (this.out.length) {
          idle = 0;
          this.before(this);
          const one = this.release === "last" ? this.out.pop() : this.out.shift();
          this.step();
          if (this.dead) break;
          one.go();
        } else if ((idle += 1) > 60) end = { error: new Error("it never ends"), stillOut: 0 };
      }
    } finally { words.forEach((w, i) => { console[w] = old[i]; }); }
    this.end = end;
    if (end?.value) {
      const { used } = this.spent();
      if (end.value.used !== used) this.faults.push(`used is ${end.value.used}, the files say ${used}`);
      if (/c-0|SECRET/.test(JSON.stringify(end.value) + this.printed)) this.faults.push("a case is named in the answer or in a printed line");
    }
    for (const [name, text] of this.start) if (this.store.get(name) !== text) this.faults.push(`changed: ${name}`);
    return this;
  }
  get answers() { return [...this.store.keys()].filter(isAnswer); }
  get failures() { return [...this.store.keys()].filter((name) => name.startsWith("runs/failed/")); }
  // The usual look: what it answered, and what the world has to complain about
  get short() { const v = this.end?.value; return v ? { asked: v.asked, saved: v.saved, ended: v.ended, faults: this.faults } : { error: this.end?.error?.message, faults: this.faults }; }
  get order() { return this.calls.map(({ n }) => n).join(" "); }
}
export const go = (x) => new World(x).run();
export const well = (asked, ended = "done", saved = asked) => ({ asked, saved, ended, faults: [] });
