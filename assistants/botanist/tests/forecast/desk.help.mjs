// What the tests of `forecast` need beside the world of `chain`: limits that stand in one another, the answers that come back
// (card-answer.md, draft 3), a signals file of its own in each temporary project, and what an answer costs.
import "./watch.help.mjs"; // first: the proof runs with limits, and there Node refuses the flush that every save of the units makes
import { existsSync, readFileSync } from "node:fs";
import { Chain, ID, holds, sentences } from "./chain.help.mjs";
import { watched } from "./disk.help.mjs";
import { GOOD, SAVE, box, digestOf, entry } from "./shapes.help.mjs";

export const SIGNALS = ".local/loop-alarm/signals.md";
export const BEFORE = "# Token signals\n\n- 2026-12-26 21:10 UTC: SIGNAL other job-0: 9 of 4 tokens, 1 of 2 parts\n";
export const NOW = "2026-12-24T08:07:00.000Z";
const LATER = "2026-12-25T09:30:00.125Z";
// ---------- the briefs ----------
export const WORK = "Accept the work on a hold";
export const CLOSE = "Accept or close the work on a hold";
export const DOOR = "Open the back door";
export const KEY = "Lend a spare key";
export const FAR = "Leave the garden";
const never = (by, limits) => ({ by, text: `# Never\n\n${limits.map((words) => `- ${words}.`).join("\n")}` });
export const briefWith = (duties, limits, by = "owner") => ({ messages: [...sentences(...duties).messages, ...(limits.length ? [never(by, limits)] : [])] });
export const messageOf = never;
// E1 of the card: six duties, four limits. The duties only read, so of the 39 pairs only the 24 certain ones are asked.
export const SIX = briefWith([1, 2, 3, 4, 5, 6].map((number) => box(number)), [WORK, DOOR, KEY, FAR]);
export const ONE = briefWith([SAVE], [DOOR]);
export const HOLD = briefWith([SAVE], [WORK, CLOSE]);
// ---------- the answers that come back, in the form of card-answer.md ----------
const SOURCE = ".local/botanist/orders/job-2/answers.json, Q1, owner: Eva";
export const both = (...limits) => ({ stay: [{ limits, source: SOURCE }] });
export const withdraw = (words) => sentences(`The limit "${words}" is withdrawn`);
const own = GOOD.intent;
GOOD.intent = (question) => {
  const answer = own(question);
  const said = Object.fromEntries(question.passages.map(({ ref, text }) => [ref, text.replace(/\.$/, "")]));
  return { ...answer, reading: answer.reading.map((one) => {
    const words = /^The (?:duty|limit) "(.*)" is withdrawn$/.exec(said[one.ref])?.[1];
    if (words === undefined) return one;
    return entry(one.ref, "withdrawal", said[one.ref], { replaces: [{ ref: question.base.find(({ text }) => text === words).ref, words: [] }] });
  }) };
};

export class Desk extends Chain {
  constructor({ signals = BEFORE } = {}) { super(); if (signals !== null) this.write(SIGNALS, signals); }
  // `isUnknown`: the answers come without usage.
  // `each`: the tokens of one answer, all of them, instead of 2,700.
  get call() { const answer = super.call; return async (given) => { const said = await answer(given); if (this.isUnknown) { const { usage: _usage, ...rest } = said; return rest; } return this.each ? { ...said, usage: { input_tokens: this.each - 1000, output_tokens: 1000 } } : said; }; }
  // The stand-in answers one pair a call, so every order says `perCall: 1`.
  begin(program, order) { return this.try(program, "start", this.give({ ...order, fields: { perCall: 1, ...order?.fields } }), NOW); }
  go(program, id = ID) { return this.try(program, "continue", { requestId: id }, LATER); }
  next(program, order) { if (!this.names("intent", ID).includes("record")) return "the first order left no record of intent"; return this.begin(program, { id: "job-2", previous: ID, base: ID, brief: sentences("Nothing else changes"), ...order }); }
  async nextWhole(program, order) { const answer = await this.next(program, order); return answer?.state === "to-read" ? this.read(program, holds(answer.toRead), "job-2") : answer; }
  signals() { return existsSync(this.path(SIGNALS)) ? readFileSync(this.path(SIGNALS), "utf8") : null; }
  // The lines that came after what stood there before.
  added() { const text = this.signals(); return text?.startsWith(BEFORE) ? text.slice(BEFORE.length).split("\n").filter((line) => line !== "") : ["what stood there before has changed"]; }
  pairs() { return this.asked().filter((key) => key.startsWith("conflict ")).map((key) => key.slice("conflict ".length)); }
  // Notes that hold a signal line, only the line itself.
  notedLines(answer) { return answer?.notes?.map(({ text }) => /- [\d-]+ [\d:]+ UTC: SIGNAL.*parts/.exec(text)?.[0]).filter(Boolean) ?? []; }
  // The process ends as soon as the signals file has changed. Says whether it came to that.
  async endWithTheLine(program, order) {
    const input = this.give({ ...order, fields: { perCall: 1, ...order?.fields } });
    let isDead = false;
    const stop = () => { throw new Error("the process has stopped"); };
    const hook = { before: () => { if (isDead) stop(); }, after: () => { if (!isDead && this.signals() !== BEFORE) { isDead = true; stop(); } } };
    try { await watched(() => this.run(program, "start", input, NOW, (given) => (isDead ? stop() : this.call(given))), hook); } catch { /* the process is gone */ }
    return isDead;
  }
  // The files of a finished run of version 1, exactly as it left them.
  put1(files) { for (const [name, text] of Object.entries(files)) this.write(name, text); }
}
export const atDesk = (run, given) => async () => { const desk = new Desk(given); try { return await run(desk); } finally { desk.end(); } };

export const STILL = "Does this limit still hold beside the other?";
export const still = (answer) => answer?.questions?.filter(({ question }) => question === STILL).map((one) => [[...one.for].sort(), [...one.texts].sort()]);
// Where the note `owner` stands, the card leaves open: a value in the entry of the question, or a note for the same limits.
export const ownerNoted = (answer) => {
  const { id: _id, from: _from, for: concerns = [], question: _question, texts: _texts, case: _case, ...rest } = answer?.questions?.find(({ question }) => question === STILL) ?? {};
  return Object.entries(rest).some(([name, value]) => [value].flat().includes("owner") || (name === "owner" && value === true)) || Boolean(answer?.notes?.some((note) => note.type === "owner" && concerns.some((one) => note.for.includes(one))));
};
// The form of the rule: a time in UTC to the minute, the step, the request, four numbers. Nothing else fits, so no word of a brief does.
const LINE = /^- (\d{4}-\d\d-\d\d \d\d:\d\d) UTC: SIGNAL botanist ([\w.-]+): (\d+) of (\d+) tokens, (\d+) of (\d+) parts$/;
export const lineOf = (text) => {
  const [, time, id, used, estimate, done, all] = LINE.exec(text) ?? [];
  return time === undefined ? `no signal line: ${text}` : { time, id, used: Number(used), estimate: Number(estimate), done: Number(done), isPart: Number(done) <= Number(all) };
};
export { ID, digestOf, holds };
