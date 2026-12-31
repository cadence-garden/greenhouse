// A small project for each test: its own folder, a packet of the Gardener, a brief, and a stand-in for the model that counts what it is asked. No test calls a model.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { stopAt } from "./disk.help.mjs";
import { inFirstOrder } from "../first-order.help.mjs";
import { ABOUT, AUTHORITY, BRIEF, EXCLUSIONS, GOOD, sum } from "./shapes.help.mjs";

export const REFUSED = "refused, nothing written, nobody asked";
export const ID = "intent-1";
export const NAMES = ["order", "source", "question", "answer-1", "check-1", "answer-2", "check-2", "record"];
export const NOW = "2026-12-27T08:00:00.000Z";
export const LATER = "2026-12-28T09:30:00.125Z";
export const BRIEF_FILE = "docs/brief.json";
export const NOTE_FILE = "docs/note.md";
const USAGE = { input_tokens: 2000, output_tokens: 700 };

// What the model says: the answer as text, with the digest of the question it was asked.
export const says = (answer, change = (text) => text) => (question) => ({ text: change(JSON.stringify({ inputDigest: question.inputDigest, ...answer })), usage: USAGE });
export const fails = (reason = "usage limit reached") => () => { throw new Error(reason); };
export const gives = (result) => () => result;

export class World {
  constructor() {
    this.root = mkdtempSync(join(tmpdir(), "intent-unit-"));
    this.calls = [];
    this.model = [says(GOOD)];
    this.write(BRIEF_FILE, JSON.stringify(BRIEF));
    this.write(NOTE_FILE, "a note\n");
  }

  end() { rmSync(this.root, { recursive: true, force: true, maxRetries: 5 }); }
  path(name) { return join(this.root, name); }
  write(name, text) { mkdirSync(dirname(this.path(name)), { recursive: true }); writeFileSync(this.path(name), text); }
  remove(name) { rmSync(this.path(name), { force: true }); }

  // A packet with the fields a real one has. "change" may alter it before it is written.
  packet({ id = ID, route = "create", baseline = null, files = [BRIEF_FILE, NOTE_FILE], revision = "1", change = (packet) => packet } = {}) {
    const attachments = files.map((path) => ({ path, sha256: existsSync(this.path(path)) ? sum(readFileSync(this.path(path))) : "0".repeat(64) }));
    const ticket = {
      templateVersion: "v2", requestId: id, correlationId: "archivist", caller: "project-gardener", recipient: "cadence-botanist", scope: "botanist.intent",
      outcome: "A record of what is wanted", criteria: ["Nothing of the brief is lost"], authority: AUTHORITY, returnRoute: "gardener/parent",
      intent: { objective: "A record of what is wanted", nonGoals: [...EXCLUSIONS], notGranted: [...EXCLUSIONS], ambiguities: [] },
      workOrder: { unit: "project-gardener.request", revision, sourceDigest: "3".repeat(64), maxHandoffs: 1, route, kind: "assistant", recipient: "cadence-botanist", assignment: "botanist/intent", baseline, delivery: "local-files", attachments },
    };
    return change({ requestId: id, correlationId: "archivist", recipient: "cadence-botanist", revision, assignment: "botanist/intent", returnRoute: "gardener/parent", ticketDigest: "4".repeat(64), ticket, receiptFile: `.local/gardener/h2/${id}/box/${id}.json` });
  }
  handoff(id = ID) { return `.local/gardener/h2/${id}/handoff.json`; }
  // Writes the packet and gives the input of "start".
  order({ about = ABOUT, brief = BRIEF_FILE, base = null, reading = null, text, ...packet } = {}) {
    const id = packet.id ?? ID;
    const files = packet.files ?? [brief, ...(base ? [base] : []), NOTE_FILE];
    if (text) this.write(brief, JSON.stringify(text));
    this.write(this.handoff(id), JSON.stringify(this.packet({ ...packet, files })));
    return { handoff: this.handoff(id), about, brief, base, reading };
  }

  // The stand-in: notes the question and which files are saved at this moment, then says the next answer. One question too many gets no answer.
  get call() {
    return async (asked) => {
      const given = inFirstOrder(asked);
      const next = this.model[this.calls.length];
      this.calls.push({ given: structuredClone(given), saved: this.names() });
      if (!next) throw new Error("one question too many");
      return next(JSON.parse(given.prompt), this);
    };
  }

  place(name, id = ID) { return `.local/botanist/intent/${id}/${name}.json`; }
  names(id = ID) { return NAMES.filter((name) => existsSync(this.path(this.place(name, id)))); }
  bytes(name, id = ID) { return existsSync(this.path(this.place(name, id))) ? readFileSync(this.path(this.place(name, id)), "utf8") : null; }
  value(name, id = ID) { return JSON.parse(this.bytes(name, id) ?? "{}").value; }
  // Saves a value as the card says, with a digest that fits.
  put(name, value, id = ID) { this.write(this.place(name, id), JSON.stringify({ digest: sum(JSON.stringify(value)), value })); }
  // The run as it would be if it had stopped after this file. The stand-in begins again.
  cutAfter(name, id = ID) { this.calls = []; for (const later of NAMES.slice(NAMES.indexOf(name) + 1)) this.remove(this.place(later, id)); }
  // Every file of the project, so that nothing can be written unseen.
  all() {
    const files = readdirSync(this.root, { recursive: true, withFileTypes: true });
    return JSON.stringify(files.map((one) => { const path = join(one.parentPath, one.name); return [path.slice(this.root.length), one.isFile() ? readFileSync(path, "utf8") : "folder"]; }).sort());
  }

  async execute(program, op, input, now = NOW, call = this.call) { return program.execute({ root: this.root, op, input, now, call }); }
  // The answer, or a word about the refusal and what it left behind.
  async try(program, op, input, now) {
    const before = this.all();
    const asked = this.calls.length;
    try { return await this.execute(program, op, input, now); } catch (error) {
      this.error = String(error?.message ?? error);
      return [this.all() === before ? "" : "something was written", this.calls.length === asked ? "" : "the model was asked"].filter(Boolean).join(", ").replace(/^(?=.)/, "refused, but ") || REFUSED;
    }
  }
  start(program, given, now) { return this.try(program, "start", this.order(given), now); }
  go(program, now = LATER, id = ID) { return this.try(program, "continue", { requestId: id }, now); }
  status(program, id = ID, now = LATER) { return this.try(program, "status", { requestId: id }, now); }
  // Runs "start" and stops at one change on the disk.
  startAndStop(program, given, stop) {
    const input = this.order(given);
    return stopAt((process) => this.execute(program, "start", input, NOW, async (asked) => {
      if (!process.alive) throw new Error("the process has stopped");
      return this.call(asked);
    }), stop);
  }
}

export const inWorld = (run) => async () => {
  const world = new World();
  try { return await run(world); } finally { world.end(); }
};
// The record without what differs from request to request.
export const plain = (record) => {
  if (!record || typeof record !== "object") return record;
  const { requestId: _id, source: _source, questionDigest: _question, digest: _digest, parent: _parent, ...rest } = record;
  return rest;
};
export const brief = (answer) => (answer && typeof answer === "object" ? answer.state : answer);
