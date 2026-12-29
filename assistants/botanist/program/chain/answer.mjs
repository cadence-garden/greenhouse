// Makes the one answer of the chain out of what the units gave: the state, the next step, all questions, and the notes.
import { MOST_PAIRS } from "../small-way.mjs";
import { leftOut } from "./left-out.mjs";
import { noRule } from "./no-rule.mjs";
import { FOREIGN, STILL } from "./view.mjs";

const EMPTY_BRIEF = "The brief holds no duty and no limit. What is the assistant to do?";
const NO_DUTY = "The brief holds no duty. What is the assistant to do, and who orders it?";
const unique = (list) => [...new Set(list)];

// A rule that says "ready" or "looked-through" while something of it is open contradicts its own record.
const HOLDS = { ready: ["compatible"], "looked-through": ["compatible", "examined", "clear"] };
function contradictions({ evidence, conflict }) {
  if (!evidence || !conflict) return [];
  return conflict.rules.filter(({ state }) => Object.hasOwn(HOLDS, state)).flatMap((rule) => {
    const row = evidence.rows.find(({ id, state }) => rule.rows.includes(id) && state !== "ready");
    const pair = conflict.pairs.find(({ a, b, answer }) => (a === rule.id || b === rule.id) && !HOLDS[rule.state].includes(answer));
    const open = row?.id ?? (pair && `${pair.a}, ${pair.b}`);
    return open ? [{ type: "fault", for: [rule.id], text: `The record of conflict contradicts itself: ${rule.id} is ${rule.state}, but ${open} is not.` }] : [];
  });
}

// What a yes is for, each action with its text once.
const placesOf = (places = []) => places.map(({ action, text }) => ({ action, text })).filter((one, index, all) => all.findIndex((other) => other.action === one.action && other.text === one.text) === index);

function questionsOf({ intent, evidence, conflict }, result) {
  const list = [];
  // The same question stands there once, with everything it holds up.
  const add = (from, concerns, question, texts = [], place = null, places = []) => {
    const before = list.find((one) => JSON.stringify([one.question, one.texts, one.case]) === JSON.stringify([question, texts, place]));
    if (before) before.for = unique([...before.for, ...concerns]);
    else list.push({ from, for: unique(concerns), question, texts, case: place, places });
  };
  if (result.state === "empty") add("intent", [], EMPTY_BRIEF);
  else if (intent && !intent.duties.length) add("intent", [], NO_DUTY);
  for (const { type, concerns, note } of intent?.open ?? []) if (type === "undecided") add("intent", [concerns], note);

  const dutyOf = new Map(evidence?.rows.map(({ id, serves }) => [id, serves]) ?? []);
  for (const { question, rows, places, exclusions } of evidence?.asks ?? []) {
    add("evidence", (rows ?? places?.map(({ row }) => row) ?? []).map((id) => dutyOf.get(id)), question, places?.map(({ text }) => text) ?? exclusions ?? [], null, placesOf(places));
  }
  const limitOf = new Map(intent?.open.filter(({ type }) => type === "foreign-limit").map(({ id, concerns }) => [id, concerns]) ?? []);
  const asks = (to) => conflict?.asks.filter((one) => one.to === to) ?? [];
  for (const { pairs } of asks("gardener")) for (const pair of pairs) add("conflict", pair.rules, "Which of these two holds?", pair.texts, pair.case);
  for (const { alone } of asks("gardener")) for (const id of alone) add("conflict", [limitOf.get(id)], FOREIGN);
  const wordsOf = new Map(intent?.limits.map(({ id, words }) => [id, words]) ?? []);
  for (const { inner, outer } of conflict?.nested ?? []) add("conflict", [inner, outer], STILL, [wordsOf.get(inner), wordsOf.get(outer)]);
  for (const { pairs } of asks("evidence")) for (const { a, b, note } of pairs) add("conflict", [a, b], note);

  if (result.state === "hold") {
    add("hold", [], `The brief could not be read in two attempts: ${result.faults.map(({ code, place }) => `${code} at ${place}`).join("; ")}.`);
  }
  return list.map((one, index) => ({ id: `Q${index + 1}`, ...one }));
}

// When all units have finished, no "continue" can move a line that has still not arrived. Only a new order can.
const NOT_THERE = ["next", "stale"];
function stuck(result, seen) {
  if (result.state !== "accepted") return [];
  return seen.lines.filter(({ state }) => NOT_THERE.includes(state)).map(({ id, state, station }) => ({ type: "fault", for: [id], text: `${id} is still "${state}" after ${station}, though every unit has finished. The way out is a new order.` }));
}

function notesOf({ intent, evidence, conflict }, reading, faults, tooMany) {
  const notes = [];
  const add = (type, concerns, text) => notes.push({ type, for: concerns, text });
  if (intent && !intent.beneficiary.length) add("beneficiary", [], "Nobody says for whom the assistant works.");
  if (intent && !intent.goal.length) add("goal", [], "Nobody says what the assistant is for.");
  for (const { duty, text } of evidence?.rest ?? []) add("rest", [duty], text);
  for (const { serves, marked, action, effect, atRunTime } of evidence?.rows ?? []) {
    if (marked) add("marked", [serves], `${action}: ${effect.map(({ text }) => text).join(" ")}`);
    for (const text of atRunTime) add("at-run-time", [serves], text);
  }
  const isOwners = (id) => intent.limits.some((limit) => limit.id === id && limit.by === "owner");
  for (const { inner, outer } of conflict?.nested ?? []) if ([inner, outer].some(isOwners)) add("owner", [inner, outer], `By the owner: ${[inner, outer].filter(isOwners).join(", ")}. That falls only by the owner's word.`);
  for (const { id, state } of evidence?.sources ?? []) if (state !== "verified") add("source", [id], state === "stale" ? "The file is another one than the order names; it was not read." : "The file is not there or cannot be read.");
  if (tooMany) add("way", [], `${tooMany} pairs are more than the small way was tried with (${MOST_PAIRS}), so each pair is examined and read.`);
  notes.push(...faults);
  return reading ? [...notes, ...noRule(reading), ...leftOut(reading)] : notes;
}

function countsOf({ intent, conflict }) {
  const { duties = [], limits = [] } = intent ?? {};
  // As long as nothing was compared, every duty waits.
  const states = duties.map(({ id }) => conflict?.rules.find(({ serves }) => serves.includes(id))?.state ?? "waiting");
  const count = (state) => states.filter((one) => one === state).length;
  return { duties: duties.length, limits: limits.length, ready: count("ready"), lookedThrough: count("looked-through"), waiting: count("waiting"), blocked: count("blocked") };
}

// The first state that fits.
function stateOf({ result, records, seen, counts, faults, reader, looked }) {
  const isBroken = seen.faults.length || seen.invented.length || seen.uncompared.length || seen.lines.some(({ state }) => state === "lost") || faults.length;
  const stop = { state: "fault", next: "Stop: the records do not fit. Give them to whoever looks after the Botanist." };
  if (isBroken) return stop;
  if (result.needsStart) return { state: "waiting", next: "Call start again with the same order: stopped before intent had begun." };
  if (result.state === "waiting" || result.state === "started") return { state: "waiting", next: `Call continue later: ${result.reason ?? "stopped"}` };
  if (result.state === "hold") return { state: "hold", next: "Give a new order: the brief could not be read in two attempts" };
  if (result.state === "to-read") return { state: "to-read", next: `Give toRead to ${reader}, then call read.` };
  // Without a duty there is nothing to build, however well the rest fits.
  const isUndecided = records.intent.open.some(({ type }) => type === "undecided");
  if (result.state === "empty" || !records.intent.duties.length || isUndecided || records.conflict?.nested || counts.ready + counts.lookedThrough < counts.duties) return { state: "questions", next: "Answer the questions, then give a new order." };
  // Everything is asked and read. Whatever has still not arrived now does not fit; only a limit of somebody else may wait.
  if (seen.lines.some(({ kind, state }) => state !== "arrived" && !(kind === "limit" && state === "waiting"))) return stop;
  if (counts.lookedThrough) {
    const unread = records.conflict.pairs.filter(({ answer }) => answer === "examined").length;
    const how = looked?.notClosely ? `${looked.notClosely} of ${looked.all} pairs were examined closely by nobody.` : `All ${looked?.all} pairs were examined closely, ${unread} of them read by nobody.`;
    return { state: "looked-through", next: `Build from rules and limits. ${how}` };
  }
  return { state: "ready", next: "Build from rules and limits." };
}

export function answerOf({ requestId, about, result, records, seen, reader, cost, reading, files }) {
  const counts = countsOf(records);
  const { looked = null } = result;
  const faults = [...contradictions(records), ...stuck(result, seen)];
  return {
    requestId, about, ...stateOf({ result, records, seen, counts, faults, reader, looked }),
    station: files.at(-1)?.station ?? null,
    counts, looked,
    questions: questionsOf(records, result),
    toRead: result.toRead ?? [],
    rules: records.conflict?.rules ?? [],
    limits: records.conflict?.limits ?? [],
    notes: notesOf(records, reading, faults, result.tooMany),
    lines: seen.lines, cost, files,
  };
}
