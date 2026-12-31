// The cases of card.md: a request without a duty (R1 to R5) and the notes `not-ordered` and `context` (N1 to N6). Written from the card only.
// Each case is [name, run(program)], so that many programs can be tried in one process. No model is called. All sentences are made up.
import { deepStrictEqual } from "node:assert";
import { HALL, ID, NEXT, NO_NOTE, NOTHING_NEW, PRINT, holds, inChain, notes, sentences, stopped } from "./chain.help.mjs";
import { SAVE, box, digestOf, entry } from "./shapes.help.mjs";
import { fails } from "./world.help.mjs";

// ---------- the words of the card ----------
const NO_DUTY = { from: "intent", for: [], question: "The brief holds no duty. What is the assistant to do, and who orders it?", texts: [], case: null, places: [] };
const EMPTY = "The brief holds no duty and no limit. What is the assistant to do?";
const noted = (ref, words) => ({ type: "not-ordered", for: [ref], text: `Said by somebody else and only noted, not ordered: ${words}` });
const explained = (ref, words) => ({ type: "context", for: [ref], text: `Taken for explanation, no rule was made of it: ${words}` });

// ---------- made-up sentences ----------
const FRIDAY = "Send Dana the minutes every Friday";
const PAPER = "Order new paper for the printer";
const WHOLE = "A complete order holds a name, a date and a place";
const HOUSE = "Nothing leaves the house";
// Only reads, so the gardener needs no right of the owner for it.
const COUNT = box(3);
const by = (who) => (...texts) => texts.map((text) => ({ by: who, text }));
const [other, gardener, owner] = ["other", "gardener", "owner"].map(by);
const brief = (...lists) => ({ messages: lists.flat() });

// ---------- what the node `intent` answers: the kind and the words of each passage ----------
const context = (ref, words, more) => entry(ref, "context", words, more);
const limit = (ref, words) => entry(ref, "limit", words);
const undecided = (ref, words, note) => entry(ref, "open", words, { note: [note] });
const duty = (ref, words) => {
  const [occasion, effect] = words.split(/, (.*)/);
  return entry(ref, "duty", words, { actor: [{ text: "The Archivist", ref: "about" }], trigger: [{ text: occasion, ref }], effect: [{ text: effect, ref }] });
};
const reads = (w, ...reading) => { const answer = ({ inputDigest }) => ({ inputDigest, reading, beneficiary: [], goal: [] }); w.say["intent "] = [answer, answer]; };

// ---------- what is looked at ----------
// Other cards give a question further fields; only those of this card are compared.
const asked = (answer) => { const { id, from, for: about, question, texts, case: itsCase, places } = answer?.questions?.[0] ?? {}; return { id, from, for: about, question, texts, case: itsCase, places }; };
const FIRST = { id: "Q1", ...NO_DUTY };
const texts = (answer) => answer?.questions?.map(({ question }) => question);
const isAsked = (answer) => texts(answer)?.includes(NO_DUTY.question);
const told = (answer) => notes(answer, "not-ordered");
const named = (answer) => notes(answer, "not-ordered", "context");
const limitsOf = (answer) => answer?.limits?.map(({ id }) => id);
const isRefused = (answer) => typeof answer === "string" && answer.startsWith("refused");

// A brief only by somebody else: two demands and a limit.
const STRANGER = brief(other(`${FRIDAY}. ${PAPER}.`, `${HOUSE}.`));
const readStranger = (w) => reads(w, context("p1", FRIDAY), context("p2", PAPER), limit("p3", HOUSE));
const BOTH = [noted("p1", FRIDAY), noted("p2", PAPER)];
// Limits by the owner alone.
const LIMITS = brief(owner(`${NO_NOTE}.`, "Buy nothing."));
const readLimits = (w) => reads(w, limit("p1", NO_NOTE), limit("p2", "Buy nothing"));
// Two duties, a limit and a demand by somebody else.
const MIXED = brief(owner(`${SAVE}.`), gardener(`${COUNT}.`), owner(`${NO_NOTE}.`), other(`${FRIDAY}.`));
const readMixed = (w) => reads(w, duty("p1", SAVE), duty("p2", COUNT), limit("p3", NO_NOTE), context("p4", FRIDAY));
const NAMED = [noted("p4", FRIDAY)];
const SECOND = { id: "job-2", previous: ID, base: ID };
const removeLater = (w) => { for (const unit of ["evidence", "conflict"]) for (const [name] of w.files(`.local/botanist/${unit}`)) w.remove(name); };

export const cases = [
  // ---------- the four cases of the Gardener ----------
  ["R1-1 all by somebody else, demands and a limit: `questions`, the new question first, each demand named, the limit kept", async (w, program) => {
    readStranger(w); const answer = await w.whole(program, { brief: STRANGER });
    deepStrictEqual([stopped(answer), asked(answer), told(answer), limitsOf(answer), answer?.counts?.duties], [["questions", NEXT.questions], FIRST, BOTH, ["L1"], 0]);
  }],
  ["R1-2 the same request later: `status`, `continue`, the same `start` again, and after its later records are gone: never `ready`", async (w, program) => {
    readStranger(w); const order = { brief: STRANGER }; await w.whole(program, order);
    const seen = [await w.status(program), await w.go(program), await w.whole(program, order)];
    removeLater(w); seen.push(await w.go(program));
    deepStrictEqual(seen.map((one) => [one?.state, asked(one), told(one)]), seen.map(() => ["questions", FIRST, BOTH]));
  }],
  ["R1-3 the next order adds nothing: still not `ready`; when the gardener then orders something, it goes its way", async (w, program) => {
    readStranger(w); await w.whole(program, { brief: STRANGER });
    reads(w, context("p1", "Nothing else changes")); const second = await w.whole(program, { ...SECOND, brief: NOTHING_NEW });
    reads(w, duty("p1", COUNT)); const third = await w.whole(program, { id: "job-3", previous: "job-2", base: "job-2", brief: brief(gardener(`${COUNT}.`)) });
    deepStrictEqual([second?.state, asked(second), told(second), third?.state, isAsked(third)], ["questions", FIRST, [], "ready", false]);
  }],
  ["R1-4 mixed: the duty by the gardener is ready, and the demand by somebody else is named", async (w, program) => {
    reads(w, duty("p1", COUNT), context("p2", FRIDAY)); const answer = await w.whole(program, { brief: brief(gardener(`${COUNT}.`), other(`${FRIDAY}.`)) });
    deepStrictEqual([stopped(answer), answer?.questions, answer?.counts?.ready, answer?.rules?.map(({ serves }) => serves), told(answer)], [["ready", NEXT.ready], [], 1, [["D1"]], [noted("p2", FRIDAY)]]);
  }],
  ["R1-5 mixed: the duty by the gardener waits, so its own question is asked and not the new one; the demand is named", async (w, program) => {
    reads(w, context("p1", FRIDAY), duty("p2", PRINT)); const answer = await w.whole(program, { brief: brief(other(`${FRIDAY}.`), gardener(`${PRINT}.`)) });
    deepStrictEqual([stopped(answer), answer?.questions?.map(({ from, for: about }) => [from, about]), told(answer)], [["questions", NEXT.questions], [["evidence", ["D1"]]], [noted("p1", FRIDAY)]]);
  }],
  ["R1-6 limits by the owner alone: `questions`, the new question alone, no such note", async (w, program) => {
    readLimits(w); const answer = await w.whole(program, { brief: LIMITS });
    deepStrictEqual([stopped(answer), asked(answer), answer?.questions?.length, told(answer), limitsOf(answer)], [["questions", NEXT.questions], FIRST, 1, [], ["L1", "L2"]]);
  }],
  ["R1-7 the owner takes the only duty back, a limit stays: not `ready`", async (w, program) => {
    reads(w, duty("p1", SAVE), limit("p2", NO_NOTE)); await w.whole(program, { brief: sentences(SAVE, NO_NOTE) });
    reads(w, entry("p1", "withdrawal", "Drop D1", { replaces: [{ ref: "D1", words: [] }] })); const answer = await w.whole(program, { ...SECOND, brief: sentences("Drop D1") });
    deepStrictEqual([stopped(answer), asked(answer), answer?.counts?.duties], [["questions", NEXT.questions], FIRST, 0]);
  }],
  ["R4-1 a duty from the base, the new message only by somebody else: `ready`, no question, with the note", async (w, program) => {
    reads(w, duty("p1", SAVE)); await w.whole(program, { brief: sentences(SAVE) });
    reads(w, context("p1", FRIDAY)); const answer = await w.whole(program, { ...SECOND, brief: brief(other(`${FRIDAY}.`)) });
    deepStrictEqual([stopped(answer), answer?.questions, told(answer)], [["ready", NEXT.ready], [], [noted("p1", FRIDAY)]]);
  }],
  ["R4-2 only limits from the base, the new message only by somebody else: a limit is no duty", async (w, program) => {
    readLimits(w); await w.whole(program, { brief: LIMITS });
    reads(w, context("p1", FRIDAY)); const answer = await w.whole(program, { ...SECOND, brief: brief(other(`${FRIDAY}.`)) });
    deepStrictEqual([stopped(answer), asked(answer), told(answer)], [["questions", NEXT.questions], FIRST, [noted("p1", FRIDAY)]]);
  }],

  // ---------- the question ----------
  ["R2-1 it stands before an undecided sentence", async (w, program) => {
    reads(w, undecided("p1", "Perhaps it tags the notes", "Shall it tag the notes?"), limit("p2", NO_NOTE)); const answer = await w.whole(program, { brief: sentences("Perhaps it tags the notes", NO_NOTE) });
    deepStrictEqual([answer?.state, asked(answer), texts(answer)], ["questions", FIRST, [NO_DUTY.question, "Shall it tag the notes?"]]);
  }],
  ["R3-1 no duty and no limit: the old question alone; the demand of somebody else is named here too", async (w, program) => {
    reads(w, context("p1", FRIDAY)); const answer = await w.whole(program, { brief: brief(other(`${FRIDAY}.`)) });
    const [{ id, from, for: about, texts: shown, case: itsCase } = {}] = answer?.questions ?? [];
    deepStrictEqual([stopped(answer), texts(answer), [id, from, about, shown, itsCase], told(answer)], [["questions", NEXT.questions], [EMPTY], ["Q1", "intent", [], [], null], [noted("p1", FRIDAY)]]);
  }],
  ["R5-1 the run was stopped after `intent`: `waiting`, and the question and the notes stand there already", async (w, program) => {
    readStranger(w); await w.whole(program, { brief: STRANGER }); removeLater(w); const answer = await w.status(program);
    deepStrictEqual([stopped(answer), asked(answer), told(answer)], [["waiting", NEXT.stopped], FIRST, BOTH]);
  }],
  ["R5-2 a limit was lost in the record of `conflict`: `fault` comes first, the question and the notes stay", async (w, program) => {
    readStranger(w); await w.whole(program, { brief: STRANGER });
    w.exchange("conflict", (record) => ({ ...record, limits: [] }), digestOf); const answer = await w.status(program);
    // An error of a unit is as good as `fault`, as in the set before.
    if (!isRefused(answer)) deepStrictEqual([stopped(answer), asked(answer), told(answer)], [["fault", NEXT.fault], FIRST, BOTH]);
  }],

  // ---------- the notes ----------
  ["N1-1 quotation marks inside: the words unchanged", async (w, program) => {
    const words = "Write \"closed\" and 'back at 5' on the «blue» door"; reads(w, context("p1", words)); const answer = await w.whole(program, { brief: brief(other(`${words}.`)) });
    deepStrictEqual(told(answer), [noted("p1", words)]);
  }],
  ["N1-2 line breaks and blanks inside: the words unchanged", async (w, program) => {
    const words = "Send Dana:\n  the \"minutes\"\n\n    and  the list"; reads(w, context("p1", words)); const answer = await w.whole(program, { brief: brief(other(`~~~\n${words}\n~~~`)) });
    deepStrictEqual(told(answer), [noted("p1", words)]);
  }],
  ["N1-3 a long sentence is not shortened", async (w, program) => {
    const words = `Send Dana the list of ${Array.from({ length: 60 }, (_, index) => `box ${index + 1}`).join(", ")} and the key`; reads(w, context("p1", words)); const answer = await w.whole(program, { brief: brief(other(`${words}.`)) });
    deepStrictEqual(told(answer), [noted("p1", words)]);
  }],
  ["N2-1 a heading with sentences under it gets no note, the sentences do", async (w, program) => {
    reads(w, context("p1", "Wishes"), context("p2", FRIDAY), context("p3", PAPER)); const answer = await w.whole(program, { brief: brief(other(`# Wishes\n\n- ${FRIDAY}.\n- ${PAPER}.`)) });
    deepStrictEqual(told(answer), [noted("p2", FRIDAY), noted("p3", PAPER)]);
  }],
  ["N3-1 the same words in two messages, and twice in one passage: one note for each entry", async (w, program) => {
    reads(w, context("p1", FRIDAY), context("p2", FRIDAY), context("p2", FRIDAY, { note: ["said once more"] })); const answer = await w.whole(program, { brief: brief(other(`${FRIDAY}.`, `${FRIDAY}.`)) });
    deepStrictEqual(told(answer), [noted("p1", FRIDAY), noted("p2", FRIDAY), noted("p2", FRIDAY)]);
  }],
  ["N3-2 in the order of the reading, and all before the notes `left-out`", async (w, program) => {
    reads(w, context("p1", "water the plants"), context("p1", "Lock the door"), duty("p2", SAVE), context("p3", PAPER)); const answer = await w.whole(program, { brief: brief(other("Lock the door, then water the plants."), gardener(`${SAVE} neatly.`), other(`${PAPER}.`)) });
    deepStrictEqual([told(answer), notes(answer, "not-ordered", "left-out")?.map((one) => [one.type, one.for])], [[noted("p1", "water the plants"), noted("p1", "Lock the door"), noted("p3", PAPER)], [["not-ordered", ["p1"]], ["not-ordered", ["p1"]], ["not-ordered", ["p3"]], ["left-out", ["p1"]], ["left-out", ["p2"]]]]);
  }],
  ["N4-1 the note stands there while a call failed, before the reader and at the end; before `intent` is read nothing is known", async (w, program) => {
    readMixed(w); const seen = [];
    w.at = { 1: fails() }; seen.push(await w.begin(program, { brief: MIXED, fields: { perCall: 1 } })); w.forget(); w.at = { 2: fails() }; seen.push(await w.go(program)); w.forget(); seen.push(await w.go(program)); seen.push(await w.read(program, holds(seen[2]?.toRead ?? [])));
    deepStrictEqual(seen.map((one) => [one?.state, told(one), isAsked(one)]), [["waiting", [], false], ["waiting", NAMED, false], ["to-read", NAMED, false], ["ready", NAMED, false]]);
  }],
  ["N4-2 more pairs than `maxPairs`: the note is there, whether the run stops with `hold` (1.0) or goes on to the reader (1.1)", async (w, program) => {
    reads(w, duty("p1", SAVE), duty("p2", HALL), limit("p3", NO_NOTE), context("p4", FRIDAY)); const answer = await w.begin(program, { brief: brief(owner(`${SAVE}.`, `${HALL}.`, `${NO_NOTE}.`), other(`${FRIDAY}.`)), fields: { maxPairs: 2, perCall: 1 } });
    deepStrictEqual([["hold", "to-read"].includes(answer?.state), told(answer)], [true, NAMED]);
  }],
  ["N4-3 a limit was lost in the record of `conflict`: `fault`, with the note", async (w, program) => {
    readMixed(w); await w.whole(program, { brief: MIXED, fields: { perCall: 1 } }); w.exchange("conflict", (record) => ({ ...record, limits: [] }), digestOf); const answer = await w.status(program);
    if (!isRefused(answer)) deepStrictEqual([stopped(answer), told(answer)], [["fault", NEXT.fault], NAMED]);
  }],
  ["N5-1 what the owner and the gardener said beside it gets no note", async (w, program) => {
    reads(w, context("p1", "The house is old"), context("p2", "The door is blue"), context("p3", FRIDAY)); const answer = await w.whole(program, { brief: brief(owner("The house is old."), gardener("The door is blue."), other(`${FRIDAY}.`)) });
    deepStrictEqual(told(answer), [noted("p3", FRIDAY)]);
  }],
  ["N5-2 a limit by somebody else gets no note, also beside a demand in the same sentence; it stands among the limits", async (w, program) => {
    reads(w, context("p1", PAPER), limit("p1", "never on Sunday"), limit("p2", HOUSE)); const answer = await w.whole(program, { brief: brief(other(`${PAPER}, but never on Sunday.`, `${HOUSE}.`)) });
    deepStrictEqual([told(answer), limitsOf(answer)], [[noted("p1", PAPER)], ["L1", "L2"]]);
  }],
  ["N5-3 an undecided sentence by somebody else gets no note; its question stands", async (w, program) => {
    reads(w, context("p1", FRIDAY), undecided("p2", "Perhaps it tags the notes", "Shall it tag the notes?"), duty("p3", COUNT)); const answer = await w.whole(program, { brief: brief(other(`${FRIDAY}.`, "Perhaps it tags the notes."), gardener(`${COUNT}.`)) });
    deepStrictEqual([answer?.state, told(answer), texts(answer)], ["questions", [noted("p1", FRIDAY)], ["Shall it tag the notes?"]]);
  }],
  ["N5-4 somebody else takes a duty back: `intent` refuses it twice, so `hold` as before, and no such note", async (w, program) => {
    reads(w, duty("p1", SAVE), entry("p2", "withdrawal", "Do not save them", { replaces: [{ ref: "p1", words: [SAVE] }] })); const answer = await w.whole(program, { brief: brief(owner(`${SAVE}.`), other("Do not save them.")) });
    deepStrictEqual([answer?.state, told(answer), texts(answer)?.length, isAsked(answer)], ["hold", [], 1, false]);
  }],

  // ---------- what the owner and the gardener said, and no rule was made of it ----------
  ["N6-1 case 5: a duty and an explanation by the gardener: `ready` as before, no question, the explanation named", async (w, program) => {
    reads(w, context("p1", WHOLE), duty("p2", COUNT)); const answer = await w.whole(program, { brief: brief(gardener(`${WHOLE}. ${COUNT}.`)) });
    deepStrictEqual([stopped(answer), answer?.questions, named(answer)], [["ready", NEXT.ready], [], [explained("p1", WHOLE)]]);
  }],
  ["N6-2 owner, somebody else and gardener: each note of its own kind, together in the order of the reading, before `left-out`", async (w, program) => {
    reads(w, context("p1", "The house is old"), context("p2", FRIDAY), context("p3", WHOLE), context("p4", PAPER), duty("p5", COUNT)); const answer = await w.whole(program, { brief: brief(owner("The house is old, sadly."), other(`${FRIDAY}.`), gardener(`${WHOLE}.`), other(`${PAPER}.`), owner(`${COUNT}.`)) });
    deepStrictEqual([named(answer), notes(answer, "not-ordered", "context", "left-out")?.map(({ type }) => type)], [[explained("p1", "The house is old"), noted("p2", FRIDAY), explained("p3", WHOLE), noted("p4", PAPER)], ["context", "not-ordered", "context", "not-ordered", "left-out"]]);
  }],
  ["N6-3 a heading of the owner gets no note, the sentences under it do, also with the same words twice", async (w, program) => {
    reads(w, context("p1", "Orders"), context("p2", WHOLE), context("p3", WHOLE)); const answer = await w.whole(program, { brief: brief(owner(`# Orders\n\n- ${WHOLE}.\n- ${WHOLE}.`)) });
    deepStrictEqual([named(answer), texts(answer)], [[explained("p2", WHOLE), explained("p3", WHOLE)], [EMPTY]]);
  }],
  ["N6-4 quotation marks and line breaks inside, and a long sentence: the words unchanged", async (w, program) => {
    const block = "An order says:\n  \"who\"\n\n    and  «when»"; const long = `The shelf holds ${Array.from({ length: 60 }, (_, index) => `box ${index + 1}`).join(", ")} and the key`;
    reads(w, context("p1", block), context("p2", long)); const answer = await w.whole(program, { brief: brief(gardener(`~~~\n${block}\n~~~`, `${long}.`)) });
    deepStrictEqual(named(answer), [explained("p1", block), explained("p2", long)]);
  }],
  ["N6-5 limits and an explanation by the owner, no duty: `questions`; in `waiting` and `fault` the explanation is named too", async (w, program) => {
    reads(w, limit("p1", NO_NOTE), context("p2", WHOLE)); const seen = [await w.whole(program, { brief: brief(owner(`${NO_NOTE}.`, `${WHOLE}.`)) })];
    w.exchange("conflict", (record) => ({ ...record, limits: [] }), digestOf); const broken = await w.status(program); removeLater(w); seen.push(await w.status(program));
    deepStrictEqual(seen.map((one) => [one?.state, asked(one), named(one)]), ["questions", "waiting"].map((state) => [state, FIRST, [explained("p2", WHOLE)]]));
    if (!isRefused(broken)) deepStrictEqual([broken?.state, named(broken)], ["fault", [explained("p2", WHOLE)]]);
  }],
  ["N6-6 it is named while a call failed, before the reader and at the end", async (w, program) => {
    reads(w, duty("p1", SAVE), limit("p2", NO_NOTE), context("p3", WHOLE)); const seen = [];
    w.at = { 2: fails() }; seen.push(await w.begin(program, { brief: brief(owner(`${SAVE}.`, `${NO_NOTE}.`), gardener(`${WHOLE}.`)) })); w.forget(); seen.push(await w.go(program)); seen.push(await w.read(program, holds(seen[1]?.toRead ?? [])));
    deepStrictEqual(seen.map((one) => [one?.state, named(one)]), ["waiting", "to-read", "ready"].map((state) => [state, [explained("p3", WHOLE)]]));
  }],
  ["N6-7 a withdrawal, a limit and an undecided sentence of the owner get no such note", async (w, program) => {
    reads(w, duty("p1", SAVE), limit("p2", NO_NOTE)); await w.whole(program, { brief: sentences(SAVE, NO_NOTE) });
    reads(w, entry("p1", "withdrawal", "Drop D1", { replaces: [{ ref: "D1", words: [] }] }), limit("p2", "Buy nothing"), undecided("p3", "Perhaps it tags the notes", "Shall it tag the notes?"), context("p4", WHOLE));
    const answer = await w.whole(program, { ...SECOND, brief: sentences("Drop D1", "Buy nothing", "Perhaps it tags the notes", WHOLE) });
    deepStrictEqual([answer?.state, named(answer)], ["questions", [explained("p4", WHOLE)]]);
  }],

  // ---------- only a title is left out, and an example by somebody else is named ----------
  ["N2-2 two sentences by somebody else before a list, under a heading: only the heading gets no note", async (w, program) => {
    reads(w, context("p1", "Wishes"), context("p2", FRIDAY), context("p3", "Order new paper"), context("p4", "white"), context("p5", "blue")); const answer = await w.whole(program, { brief: brief(other(`# Wishes\n\n${FRIDAY}. Order new paper:\n\n- white\n- blue`)) });
    deepStrictEqual(told(answer), [noted("p2", FRIDAY), noted("p3", "Order new paper"), noted("p4", "white"), noted("p5", "blue")]);
  }],
  ["N2-3 an item by somebody else with an item below it: both get a note", async (w, program) => {
    reads(w, context("p1", FRIDAY), context("p2", "as a letter"), duty("p3", COUNT)); const answer = await w.whole(program, { brief: brief(other(`- ${FRIDAY}\n  - as a letter`), gardener(`${COUNT}.`)) });
    deepStrictEqual([answer?.state, told(answer)], ["ready", [noted("p1", FRIDAY), noted("p2", "as a letter")]]);
  }],
  ["N6-8 the same for the owner and the gardener: a sentence before a list, and an item with an item below it", async (w, program) => {
    reads(w, context("p1", WHOLE), context("p2", "in ink"), context("p3", "The shelf holds the orders"), context("p4", "the old ones too")); const answer = await w.whole(program, { brief: brief(owner(`${WHOLE}:\n\n- in ink`), gardener("- The shelf holds the orders\n  - the old ones too")) });
    deepStrictEqual(named(answer), [explained("p1", WHOLE), explained("p2", "in ink"), explained("p3", "The shelf holds the orders"), explained("p4", "the old ones too")]);
  }],
  ["N1-4 a demand by somebody else that was read as an example is named like the others", async (w, program) => {
    reads(w, context("p1", PAPER), entry("p2", "example", FRIDAY), duty("p3", COUNT)); const answer = await w.whole(program, { brief: brief(other(`${PAPER}.`, `${FRIDAY}.`), gardener(`${COUNT}.`)) });
    deepStrictEqual([answer?.state, told(answer)], ["ready", [noted("p1", PAPER), noted("p2", FRIDAY)]]);
  }],
  ["N2-4 a single word with a colon and something below it is a title; a sentence with a colon is none, nor is `Always:` with nothing below it", async (w, program) => {
    reads(w, context("p1", "Never"), context("p2", "red ink"), context("p3", "What it must never do"), context("p4", "sing"), context("p5", "Always")); const answer = await w.whole(program, { brief: brief(other("Never:\n\n- red ink", "What it must never do:\n\n- sing", "Always:")) });
    deepStrictEqual(told(answer), [noted("p2", "red ink"), noted("p3", "What it must never do"), noted("p4", "sing"), noted("p5", "Always")]);
  }],
  ["N2-5 a single word without a colon that has something below it is no title", async (w, program) => {
    reads(w, context("p1", "Paint"), context("p2", "the door")); const answer = await w.whole(program, { brief: brief(other("- Paint\n  - the door")) });
    deepStrictEqual(told(answer), [noted("p1", "Paint"), noted("p2", "the door")]);
  }],
  ["N6-9 the same titles by the owner and the gardener", async (w, program) => {
    reads(w, context("p1", "Never:"), context("p2", "red ink"), context("p3", "What it must never do:"), context("p4", "sing"), context("p5", "Always:")); const answer = await w.whole(program, { brief: brief(owner("Never:\n\n- red ink"), gardener("What it must never do:\n\n- sing"), owner("Always:")) });
    deepStrictEqual(named(answer), [explained("p2", "red ink"), explained("p3", "What it must never do:"), explained("p4", "sing"), explained("p5", "Always:")]);
  }],
].map(([name, run]) => [name, (program) => inChain((w) => run(w, program))()]);
