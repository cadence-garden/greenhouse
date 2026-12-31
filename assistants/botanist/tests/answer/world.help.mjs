// A small project for each test: its own folder, a packet, a brief, the record of the real unit `intent`, and a stand-in for the model
// that knows the four nodes by their texts and counts what it is asked. No test calls a model.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { execute } from "./units.help.mjs";
import { stopAt } from "./disk.help.mjs";
import { inFirstOrder } from "../first-order.help.mjs";
import { ABOUT, BRIEF, EXCLUSIONS, GOOD, NODES, READER, S1, S2, briefOf, digestOf, sum } from "./shapes.help.mjs";

export const READ_FROM = (more) => ("sources" in more ? more.sources ?? [] : [S1, S2]).filter(({ text }) => text !== undefined);
export const REFUSED = "refused, nothing written, nobody asked";
export const ID = "job-1";
export const NOW = "2026-12-27T08:00:00.000Z";
export const LATER = "2026-12-28T09:30:00.125Z";
export const USAGE = { input_tokens: 2000, output_tokens: 700 };
export const fails = (error = new Error("usage limit reached")) => () => { throw error; };
export const gives = (result) => () => result;
const KEYS = { intent: () => "", acts: (q) => q.duty.words, evidence: (q) => q.step.effect[0], conflict: (q) => q.rules.map(({ ref }) => ref).join("/") };
const sourceOf = ({ text, ...one }) => ({ ...one, sha256: sum(text) });
const intents = globalThis.botanistIntents ??= new Map();
const without = (record) => Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined));

export class World {
  constructor() {
    this.root = mkdtempSync(join(tmpdir(), "botanist-run-"));
    this.calls = [];
    this.say = {}; // "conflict D1/L2": [first answer, second answer], each a function of the question
    this.at = {}; // the number of the call: what happens instead of an answer
    this.done = new Map();
  }

  end() { rmSync(this.root, { recursive: true, force: true, maxRetries: 5 }); }
  path(name) { return join(this.root, name); }
  write(name, text) { if (!existsSync(dirname(this.path(name)))) mkdirSync(dirname(this.path(name)), { recursive: true }); writeFileSync(this.path(name), text); }
  remove(name) { rmSync(this.path(name), { force: true }); }
  files(under = ".local/botanist") {
    if (!existsSync(this.path(under))) return new Map();
    return new Map(readdirSync(this.path(under), { recursive: true, withFileTypes: true }).filter((one) => one.isFile()).map((one) => join(one.parentPath, one.name)).map((path) => [path.slice(this.root.length + 1).replaceAll("\\", "/"), readFileSync(path, "utf8")]));
  }

  // The packet as `request` 3 makes it; a field that is undefined is missing.
  packet(id, order = {}) {
    // A field that is there and undefined is missing in the packet.
    const { sources, fields, grants, denies, exclusions } = { sources: [S1, S2], fields: {}, grants: [], denies: [], exclusions: EXCLUSIONS, ...order };
    const attachments = [{ path: `docs/${id}-brief.json`, sha256: sum(readFileSync(this.path(`docs/${id}-brief.json`))) }];
    const all = without({ sources: sources?.map((one) => ("text" in one ? sourceOf(one) : one)), facts: [{ id: "K7", text: "Dana lives in the house.", source: "decision of 2026-12-20" }], chain: { above: "the Gardener", below: [] }, reader: READER, perCall: 1, ...fields });
    const workOrder = without({ unit: "project-gardener.request", revision: "1", sourceDigest: "3".repeat(64), maxHandoffs: 1, route: "create", kind: "assistant", recipient: "cadence-botanist", assignment: "botanist/intent", baseline: null, delivery: "local-files", attachments, about: ABOUT, fields: all, grants, denies });
    const ticket = { templateVersion: "v2", requestId: id, correlationId: "archivist", caller: "project-gardener", recipient: "cadence-botanist", scope: "botanist.intent", outcome: "A record of what is wanted", criteria: ["Nothing of the brief is lost"], authority: "Change the description of The Archivist", returnRoute: "gardener/parent", intent: { objective: "A record of what is wanted", nonGoals: exclusions, notGranted: exclusions, ambiguities: [] }, workOrder };
    return { requestId: id, correlationId: "archivist", recipient: "cadence-botanist", revision: "1", assignment: "botanist/intent", returnRoute: "gardener/parent", ticketDigest: "4".repeat(64), ticket, receiptFile: `.local/gardener/h2/${id}/box/${id}.json` };
  }
  packetOf(id = ID) { return JSON.parse(readFileSync(this.path(this.handoff(id)), "utf8")); }
  handoff(id = ID) { return `.local/gardener/h2/${id}/handoff.json`; }

  // Order, sources and the finished record of `intent`. The same order is made once and copied afterwards.
  async order({ id = ID, brief = BRIEF, about = ABOUT, ...more } = {}) {
    for (const { place, text } of "sources" in more ? more.sources ?? [] : [S1, S2]) if (text !== undefined && !existsSync(this.path(place))) this.write(place, text);
    this.write(`docs/${id}-brief.json`, JSON.stringify(brief));
    this.write(this.handoff(id), JSON.stringify(this.packet(id, more)));
    const key = JSON.stringify([id, brief, about, readFileSync(this.path(this.handoff(id)), "utf8")]);
    if (!intents.has(key)) {
      const call = async (given) => ({ text: JSON.stringify(GOOD.intent(JSON.parse(inFirstOrder(given).prompt))), usage: USAGE });
      const answer = await execute({ root: this.root, op: "start", now: NOW, call, input: { handoff: this.handoff(id), about, brief: `docs/${id}-brief.json`, base: null, reading: null } });
      if (answer.state !== "accepted") throw new Error(`the test world is wrong: intent says ${JSON.stringify(answer)}`);
      intents.set(key, this.files(`.local/botanist/intent/${id}`));
    }
    for (const [name, text] of intents.get(key)) this.write(name, text);
    return this;
  }

  // The stand-in: notes which node was asked what, and which files were saved at this moment.
  get call() {
    return async (asked) => {
      const given = inFirstOrder(asked);
      const { ask, ...question } = JSON.parse(given.prompt);
      const node = Object.keys(NODES).find((name) => NODES[name].text === ask);
      if (!node) throw new Error("the stand-in does not know this node");
      const key = `${node} ${KEYS[node](question)}`;
      this.calls.push({ node, key, given: structuredClone(given), saved: this.names() });
      const instead = this.at[this.calls.length];
      if (instead) return instead(question, this);
      const say = (this.say[key] ?? [GOOD[node], GOOD[node]])[question.faults ? 1 : 0];
      const said = say(question);
      return typeof said?.text === "string" ? said : { text: JSON.stringify(said), usage: USAGE };
    };
  }
  asked() { return this.calls.map(({ key }) => key); }

  sumOf(name) { return sum(readFileSync(this.path(name))); }
  place(name, unit = "evidence", id = ID) { return `.local/botanist/${unit}/${id}/${name}.json`; }
  // The saved files of a run, without left-over ones under other names.
  names(unit = this.unit ?? "evidence", id = this.id ?? ID) {
    const folder = this.path(`.local/botanist/${unit}/${id}`);
    return existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith(".json")).map((name) => name.slice(0, -5)).sort() : [];
  }
  bytes(name, unit, id) { const path = this.path(this.place(name, unit, id)); return existsSync(path) ? readFileSync(path, "utf8") : null; }
  value(name, unit, id) { return JSON.parse(this.bytes(name, unit, id) ?? "{}").value; }
  put(name, value, unit, id) { this.write(this.place(name, unit, id), JSON.stringify({ digest: digestOf(value), value })); }
  all() { return JSON.stringify([...this.files(".")].sort()); }
  forget() { this.calls = []; this.at = {}; return this; }

  async run(program, op, input, now = NOW, call = this.call) { [this.unit, this.id] = [input?.unit, input?.requestId]; return program.run({ root: this.root, op, input, now, call }); }
  // The answer, or a word about the refusal and what it left behind.
  async try(program, op, input, now) {
    const before = this.all();
    const asked = this.calls.length;
    try { return await this.run(program, op, input, now); } catch (error) {
      this.error = String(error?.message ?? error);
      return [this.all() === before ? "" : "something was written", this.calls.length === asked ? "" : "the model was asked"].filter(Boolean).join(", ").replace(/^(?=.)/, "refused, but ") || REFUSED;
    }
  }
  start(program, { unit = "evidence", id = ID, previous = null, now } = {}) { return this.try(program, "start", { unit, requestId: id, previous }, now); }
  go(program, { unit = "evidence", id = ID } = {}) { return this.try(program, "continue", { unit, requestId: id }, LATER); }
  status(program, { unit = "evidence", id = ID } = {}) { return this.try(program, "status", { unit, requestId: id }, LATER); }
  read(program, readings, { unit = "conflict", id = ID } = {}) { return this.try(program, "read", { unit, requestId: id, readings }, LATER); }
  readAndStop(program, readings, stop) { return stopAt(() => this.run(program, "read", { unit: "conflict", requestId: ID, readings }, LATER), stop); }
  startAndStop(program, { unit = "evidence", id = ID, previous = null } = {}, stop) {
    return stopAt((process) => this.run(program, "start", { unit, requestId: id, previous }, NOW, async (asked) => {
      if (!process.alive) throw new Error("the process has stopped");
      return this.call(asked);
    }), stop);
  }
}

export const inWorld = (run, order) => async () => {
  const world = new World();
  try { await world.order(order); return await run(world); } finally { world.end(); }
};
// The same, with the record of `evidence` already made by the program.
// It is made once for each order and copied afterwards.
const made = new Map();
export const inConflict = (program, run, order) => inWorld(async (w) => {
  const key = JSON.stringify([w.packetOf(), readFileSync(w.path(w.place("record", "intent")), "utf8")]);
  if (!made.has(key)) { await w.start(program); made.set(key, w.files(`.local/botanist/evidence/${ID}`)); w.forget(); }
  for (const [name, text] of made.get(key)) w.write(name, text);
  [w.unit, w.id] = ["conflict", ID]; return run(w);
}, order);
export const brief = (answer) => (answer && typeof answer === "object" ? answer.state : answer);
export const readAll = (toRead, more = {}) => toRead.map(({ a, b, questionDigest }) => ({ a, b, questionDigest, by: READER, holds: true, reason: `Read ${a} and ${b}.`, ...more[`${a}/${b}`] }));
export { briefOf };
