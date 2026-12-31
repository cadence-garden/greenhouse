// What the tests of `chain` need beside the world of `run`: the brief of the card, orders that change an earlier one, and the parts of an answer.
import { writeFileSync } from "node:fs";
import { ACTS, GOOD, SAVE, act, box, clash, entry, extra, readBrief, say } from "./shapes.help.mjs";
import { ID, READ_FROM, World } from "./world.help.mjs";

const END = "When a meeting ends";
const ASKED = "When a member asks";
// ---------- the case of the card ----------
export const TWO = `${END}, read the agenda and count box 2`;
export const PRINT = `${END}, print the list in the usual place`;
export const HALL = `${END}, print the list in the hall`;
export const CARRY = `${END}, carry box 9 to the neighbour`;
export const NO_NOTE = "Delete no note";
export const NO_BOX = "Carry a box out of the house";
export const PLACE = "the usual place: One means the hall, or The other means the office?";
// ---------- targets known only at run time ----------
export const TO_WHOEVER = `${ASKED}, send the list to whoever asked`;
export const DELETE = `${ASKED}, delete the draft of the order`;
Object.assign(ACTS, {
  [TWO]: [act([END], "read the agenda", "read", ["a meeting", "the agenda"], ["the agenda"], ["ends", "read"]), act([END], "count box 2", "read", ["a meeting"], ["box 2"], ["ends", "count"])],
  [PRINT]: [act([END], "print the list in the usual place", "run", ["a meeting", "the list", "the usual place"], ["the usual place"], ["ends", "print"])],
  [HALL]: [act([END], "print the list in the hall", "run", ["a meeting", "the list", "the hall"], ["the hall"], ["ends", "print"])],
  [CARRY]: [act([END], "carry box 9 to the neighbour", "run", ["a meeting", "box 9", "the neighbour"], ["the neighbour"], ["ends", "carry"])],
  [TO_WHOEVER]: [act([ASKED], "send the list to whoever asked", "send", ["a member", "the list"], ["whoever asked"], ["asks", "send"])],
  [DELETE]: [act([ASKED], "delete the draft of the order", "delete", ["a member", "the draft of the order"], ["the draft of the order"], ["asks", "delete"])],
});
const isPlace = ({ asks }) => asks === "the exact place or thing it takes hold of";
extra.push((point, step) => {
  if (isPlace(point) && step.target[0] === "the usual place") return say.nobody("One means the hall.", "The other means the office.");
  if ((isPlace(point) || point.asks.startsWith("who gets it")) && ["whoever asked", "the draft of the order"].includes(step.target[0])) return say.task("the request");
  return undefined;
});

const owner = (text) => ({ by: "owner", text });
export const sentences = (...texts) => ({ messages: texts.map((text) => owner(`${text}.`)) });
export const CASE = { messages: [...sentences(SAVE, TWO, box(3), box(3), PRINT, CARRY, NO_NOTE).messages, owner(`# Never\n\n- ${NO_BOX}.`)] };
// The second order of the card: it names the place and takes D6 back.
export const CHANGE = sentences(`Instead of D5: ${HALL}`, "Drop D6");
export const NOTHING_NEW = sentences("Nothing else changes");
const own = GOOD.intent;
GOOD.intent = (question) => {
  const answer = own(question);
  const byRef = Object.fromEntries(question.passages.map((one) => [one.ref, one.text.replace(/\.$/, "")]));
  const reading = answer.reading.flatMap((one) => {
    const words = byRef[one.ref];
    const instead = /^Instead of ([DL]\d+): (.*)$/.exec(words);
    if (instead) return [{ ...readBrief({ about: question.about, passages: [{ ref: one.ref, by: "owner", under: [], text: instead[2] }] }).reading[0], replaces: [{ ref: instead[1], words: [] }] }, entry(one.ref, "context", `Instead of ${instead[1]}`)];
    if (words.startsWith("Drop ")) return [entry(one.ref, "withdrawal", words, { replaces: [{ ref: words.slice(5), words: [] }] })];
    if (words.startsWith("Perhaps ")) return [entry(one.ref, "open", words, { note: [UNDECIDED] })];
    if (words.startsWith("Delete no ")) return [entry(one.ref, "limit", words)];
    if (words === "Nothing else changes") return [entry(one.ref, "context", words)];
    return [one];
  });
  return { ...answer, reading };
};
export const UNDECIDED = "Shall it tag the notes or not?";
// Another answer of the node `intent`: the kinds and quotes of each passage as they stand here.
export const readAs = (...entries) => ({ inputDigest }) => ({ inputDigest, reading: entries.map(([ref, kind, words, more = {}]) => entry(ref, kind, words, { ...(kind === "duty" && { actor: [{ text: "The Archivist", ref: "about" }] }), ...Object.fromEntries(Object.entries(more).map(([field, text]) => [field, [{ text, ref }]])) })), beneficiary: [], goal: [] });
const TEXT = Object.fromEntries([["D1", SAVE], ["D2", TWO], ["D3", box(3)], ["D6", CARRY], ["L2", NO_BOX]]);
export const CLASH = { from: "conflict", for: ["D6", "L2"], question: "Which of these two holds?", texts: [TEXT.D6, TEXT.L2], case: clash({ rules: [{ ref: "D6" }, { ref: "L2" }] }).cases[0] };
export const ASK_PLACE = { from: "evidence", for: ["D5"], question: PLACE, texts: [], case: null };

export class Chain extends World {
  // The packet, the brief and the sources. Gives the input of `start`.
  give({ id = ID, brief = CASE, base = null, previous = null, about = "The Archivist", exclusions = [], ...more } = {}) {
    // The stand-in answers one pair a call, so every packet says `perCall: 1`.
    more.fields = { perCall: 1, ...more.fields };
    for (const { place, text } of READ_FROM(more)) this.write(place, text);
    this.write(`docs/${id}-brief.json`, JSON.stringify(brief));
    const packet = this.packet(id, { exclusions, ...more });
    if (base) {
      const { workOrder } = packet.ticket;
      Object.assign(workOrder, { route: "update", baseline: this.value("record", "intent", base)?.digest });
      workOrder.attachments.push({ path: this.place("record", "intent", base), sha256: this.sumOf(this.place("record", "intent", base)) });
    }
    this.write(this.handoff(id), JSON.stringify(packet));
    return { handoff: this.handoff(id), about, brief: `docs/${id}-brief.json`, base: base && this.place("record", "intent", base), previous };
  }
  async run(program, op, input, now, call = this.call) { return program.chain({ root: this.root, op, input, now, call }); }
  begin(program, order) { return this.try(program, "start", this.give(order), "2026-12-27T08:00:00.000Z"); }
  go(program, id = ID) { return this.try(program, "continue", { requestId: id }, "2026-12-28T09:30:00.125Z"); }
  status(program, id = ID) { return this.try(program, "status", { requestId: id }, "2026-12-28T09:30:00.125Z"); }
  read(program, readings, id = ID) { return this.try(program, "read", { requestId: id, readings }, "2026-12-28T09:30:00.125Z"); }
  // Up to the reader and past him.
  async whole(program, order) {
    const answer = await this.begin(program, order);
    return answer?.state === "to-read" ? this.read(program, holds(answer.toRead), order?.id) : answer;
  }
  // The order of the card and the one after it.
  async both(program) {
    this.say["conflict D6/L2"] = [clash];
    const first = await this.whole(program); this.forget();
    return [first, await this.begin(program, { id: "job-2", previous: ID, base: ID, brief: CHANGE })];
  }
  goodOf(node) { return GOOD[node]; }
  // Another version of the unit wrote this record, so it stays as it is, and its sums fit.
  exchange(unit, change, digestOf, id = ID) {
    const { unit: _version, digest: _digest, ...record } = this.value("record", unit, id);
    const other = change(structuredClone(record));
    const value = { unit: "another version", ...other, digest: digestOf(other) };
    writeFileSync(this.path(this.place("record", unit, id)), JSON.stringify({ digest: digestOf(value), value }));
  }
}
export const holds = (list, more) => list.map(({ a, b, questionDigest }) => ({ a, b, questionDigest, by: "The Checker", holds: true, reason: `Read ${a} and ${b}.`, ...more }));
export const inChain = (run) => async () => { const world = new Chain(); try { return await run(world); } finally { world.end(); } };
// Small orders: one duty and one limit cost four questions.
export const SMALL = sentences(SAVE, NO_NOTE);
export const SMALL_KEYS = ["intent ", `acts ${SAVE}`, "evidence save the notes in the project folder", "conflict D1/L1"];
export const FIELDS = ["about", "cost", "counts", "files", "forecast", "limits", "lines", "looked", "next", "notes", "questions", "requestId", "rules", "state", "station", "toRead"];
export const NEXT = { fault: "Stop: the records do not fit. Give them to whoever looks after the Botanist.", questions: "Answer the questions, then give a new order.", ready: "Build from rules and limits.", reader: "Give toRead to The Checker, then call read.", stopped: "Call continue later: stopped" };
export const stopped = (answer) => [answer?.state, answer?.next];
// 1.1 gives each question three fields more. The passages of `near` are looked at in botanist-near-2, so they are left out here; `places`
// is left out where it is empty, so a question about a right has to name its places in what is expected. M3-27 looks whether the fields are there.
export const plainOf = (one) => { const { near: _near, nearMore: _more, places, ...rest } = one; return Array.isArray(places) && places.length === 0 ? rest : { ...rest, ...(places !== undefined && { places }) }; };
export const noIds = (answer) => answer?.questions?.map(({ id: _id, ...one }) => plainOf(one));
export const lines = (answer) => Object.fromEntries((answer?.lines ?? []).map((one) => [one?.id, one?.state]));
export const notes = (answer, ...types) => answer?.notes?.filter((one) => types.includes(one?.type));
export { ID };
