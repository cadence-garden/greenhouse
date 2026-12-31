// Real requests of the released Botanist 1.0, copied into a folder of their own. real.json holds every file and the answer of "status" as
// version 1 wrote them; only the model was a stand-in, and the story is made up.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Chain, holds } from "./chain.help.mjs";
import { digestOf, sum } from "./shapes.help.mjs";
import { prepare } from "./story.help.mjs";
import { newChain, split } from "./units.help.mjs";

const REAL = JSON.parse(readFileSync(join(import.meta.dirname, "real.json"), "utf8"));
export const NOW = "2026-12-29T07:00:00.000Z";
export const NEW = "job-3";
export const FOLDER = `.local/botanist/orders/${NEW}`;
export const REFUSED = "refused, nothing written";
prepare();

export class Request extends Chain {
  constructor(name) {
    super();
    this.id = name.startsWith("second") ? "job-2" : "job-1";
    this.questions = REAL[name].answer.questions;
    for (const [path, text] of Object.entries(REAL[name].files)) this.write(path, text);
  }

  // The ID of the question whose words begin so.
  q(words) {
    const found = this.questions.filter(({ question }) => question.includes(words));
    if (found.length !== 1) throw new Error(`the test is wrong: ${found.length} questions with "${words}"`);
    return found[0].id;
  }
  // One entry for each question: those given, and "open" for the others.
  all(...entries) {
    const rest = this.questions.filter(({ id }) => !entries.some(({ question }) => question === id)).map(({ id }) => ({ question: id, kind: "open" }));
    return { requestId: NEW, by: "gardener", name: "The Gardener", answers: [...entries, ...rest] };
  }
  async give(program, answers, { id = this.id, now = NOW } = {}) {
    const before = this.all_files();
    try { return await program.answer({ root: this.root, input: { requestId: id, answers }, now }); } catch (error) {
      this.error = String(error?.message ?? error);
      return JSON.stringify(this.all_files()) === JSON.stringify(before) ? REFUSED : "refused, but something was written or changed";
    }
  }
  // The same, and the whole error for a test to look at.
  async refusal(program, answers, more) { const said = await this.give(program, answers, more); return [said, this.error ?? ""]; }
  all_files() { return [...this.files(".")].sort(([one], [other]) => (one < other ? -1 : 1)); }
  // The passages of the new brief, each with the texts it stands under, as the unit intent reads them.
  read_as() { const list = split(this.brief); return list.map(({ by, text, under }) => ({ by, text, under: under.map((ref) => list.find((one) => one.ref === ref).text) })); }
  text(name) { return readFileSync(this.path(`${FOLDER}/${name}`), "utf8"); }
  json(name) { return JSON.parse(this.text(name)); }
  get brief() { return this.json("brief.json").messages; }
  get packetNow() { return this.json("handoff.json"); }
  get work() { return this.packetNow.ticket.workOrder; }

  // The chain of 1.1 takes the new order. "none" ends each call of the model without an answer, otherwise the stand-in answers.
  async begin(none) {
    const seen = { asked: 0 };
    const call = none ? async () => { seen.asked += 1; throw new Error("usage limit reached"); } : this.call;
    try { seen.answer = await newChain({ root: this.root, op: "start", input: this.json("order.json"), now: NOW, call }); } catch (error) { seen.answer = `refused: ${error.message}`; }
    // The reader confirms every pair, so that the questions of conflict are there too.
    if (seen.answer?.state === "to-read") seen.answer = await this.read({ chain: newChain }, holds(seen.answer.toRead), NEW);
    return none ? [seen.answer?.state ?? seen.answer, seen.asked] : seen.answer;
  }
}

export const paragraphs = (message) => message?.text.split("\n\n");
export const gone = (kind, words) => `The ${kind} "${words}" is withdrawn.`;
export const inRequest = (name, run) => async () => { const w = new Request(name); try { return await run(w); } finally { w.end(); } };
export { digestOf, sum };
