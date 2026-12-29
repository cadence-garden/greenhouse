#!/usr/bin/env node
// The commands of the Botanist. A thin adapter: it reads the call, gives it to "chain", "answer" or "review", and prints what comes back. It knows
// no rule of the Botanist and writes no file.
import { readFileSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { answer as realAnswer } from "./answer/index.mjs";
import { chain as realChain } from "./chain/index.mjs";
import { lock } from "./lock.mjs";
import { review as realReview } from "./review/ask.mjs";
import { group, NOTICE, show } from "./review/index.mjs";

const CALLS = {
  start: "node botanist.mjs start <order.json>",
  continue: "node botanist.mjs continue <request ID>",
  read: "node botanist.mjs read <request ID> [<readings.json>]",
  status: "node botanist.mjs status <request ID>",
  answer: "node botanist.mjs answer <request ID> <answers.json>",
  review: "node botanist.mjs review <question.json>",
};
const EXIT = { ready: 0, questions: 1, hold: 1, "to-read": 3, waiting: 4, fault: 5, "looked-through": 6 };

class CallError extends Error {}
const refuse = (reason) => { throw new CallError(reason); };
const isText = (value) => typeof value === "string" && value.trim() !== "";

function jsonIn(root, path) {
  let bytes;
  try { bytes = readFileSync(resolve(root, path)); } catch { refuse(`${path}: cannot be read`); }
  // The decoder takes a byte order mark away.
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); } catch { return refuse(`${path}: no JSON`); }
}

// What the call means for "chain". "needsLock" if it can write or pay.
function callOf(argv, root) {
  const isJson = argv.includes("--json");
  const [command, ...rest] = argv.toSpliced(isJson ? argv.indexOf("--json") : argv.length, 1);
  if (!isText(command) || !Object.hasOwn(CALLS, command)) refuse(`commands: ${Object.keys(CALLS).join(", ")} (review: not accepted)`);
  const isRight = rest.every((one) => isText(one) && one !== "--json") && (command === "answer" ? rest.length === 2 : rest.length === 1 || (command === "read" && rest.length === 2));
  if (!isRight) refuse(`${command}: ${CALLS[command]}`);
  const [first, second] = rest;
  if (command === "start") {
    const input = jsonIn(root, first);
    return { isJson, op: "start", input, requestId: requestIn(root, input), needsLock: true };
  }
  if (command === "review") {
    const input = jsonIn(root, first);
    const isPassages = (list) => isList(list, (one) => isRecord(one) && isText(one.ref) && isList(one.under, isString) && isString(one.text));
    if (!isRecord(input) || !isText(input.about) || !isPassages(input.duties) || !isPassages(input.built)) refuse(`${first}: about, duties or built is missing or damaged`);
    return { isJson, op: "review", input };
  }
  if (command === "answer") return { isJson, op: "answer", input: { requestId: first, answers: jsonIn(root, second) }, requestId: first, needsLock: true };
  if (command === "read" && second === undefined) return { isJson, op: "status", input: { requestId: first }, isForReader: true };
  if (command === "read") return { isJson, op: "read", input: { requestId: first, readings: jsonIn(root, second) }, requestId: first, needsLock: true };
  return { isJson, op: command, input: { requestId: first }, requestId: first, needsLock: command === "continue" };
}

// Only for the lock. If the order names no packet with an ID, "chain" refuses it.
function requestIn(root, input) {
  try { return JSON.parse(readFileSync(resolve(root, input.handoff), "utf8")).requestId; } catch { return null; }
}

// The first field of the answer that is missing or has another form than agreed, or undefined.
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isList = (value, isRight) => Array.isArray(value) && Array.from(value).every(isRight);
const isString = (value) => typeof value === "string";
const isAmount = (value) => Number.isFinite(value);
const isNear = (list) => list === null || isList(list, (one) => isRecord(one) && isText(one.source) && isAmount(one.line) && isText(one.text) && isText(one.by));
const FORM = {
  next: isString,
  questions: (list) => isList(list, (one) => isRecord(one) && isText(one.id) && isList(one.for, isString) && isText(one.question) && isList(one.texts, isString) && (one.case === null || isRecord(one.case)) && isList(one.places, (place) => isRecord(place) && isText(place.action) && isText(place.text)) && isNear(one.near) && isAmount(one.nearMore)),
  toRead: (list) => isList(list, isRecord),
  notes: (list) => isList(list, (one) => isRecord(one) && isText(one.type) && isList(one.for, isString) && isString(one.text)),
  counts: (counts) => isRecord(counts) && ["duties", "limits", "ready", "waiting", "blocked"].every((name) => isAmount(counts[name])),
  looked: (one) => one === null || one === undefined || (isRecord(one) && ["all", "closely", "notClosely"].every((name) => isAmount(one[name]))),
  forecast: (one) => one === null || (isRecord(one) && ["certain", "atMost", "tokens"].every((name) => isAmount(one[name])) && isList(one.signals, isString)),
  cost: (cost) => isRecord(cost) && ["calls", "repeated", "carried"].every((name) => isAmount(cost[name])) && ["input", "output"].every((name) => cost[name] === null || isAmount(cost[name])),
};
const damagedField = (answer) => Object.keys(FORM).find((name) => !FORM[name](answer[name]));

function linesOf(answer, isForReader) {
  const { state, next, questions, toRead, notes, counts, cost, forecast, looked } = answer;
  const about = (list) => (list.length ? ` (${list.join(", ")})` : "");
  const lines = [`${state}: ${next}`];
  if (questions.length) lines.push(`Questions: ${questions.length}`);
  for (const one of questions) lines.push(`${one.id}${about(one.for)}: ${one.question}`, ...(one.places.length ? one.places.map(({ action, text }) => `  - ${action}: ${text}`) : one.texts.map((text) => `  - ${text}`)), ...(one.case === null ? [] : [`  case: ${one.case.situation}`]), ...linesOfNear(one));
  if (toRead.length) lines.push(`To read: ${toRead.length}`, ...(isForReader ? [JSON.stringify(toRead)] : []));
  if (notes.length) lines.push(`Notes: ${notes.length}`, ...notes.map((note) => `${note.type}${about(note.for)}: ${note.text}`));
  lines.push(`Duties ${counts.duties}: ${counts.ready} ready, ${counts.lookedThrough ? `${counts.lookedThrough} looked through, ` : ""}${counts.waiting} waiting, ${counts.blocked} blocked. Limits ${counts.limits}.`);
  if (looked) lines.push(`Looked through: ${looked.all} pairs, ${looked.closely} closely, ${looked.notClosely} by nobody`);
  if (forecast) lines.push(`Forecast: at least ${forecast.certain} pairs, at most ${forecast.atMost}, about ${forecast.tokens} tokens${forecast.signals.length ? " (signal written)" : ""}`);
  const tokens = cost.input === null || cost.output === null ? "unknown" : cost.input + cost.output;
  lines.push(`Paid answers ${cost.calls}, second attempts ${cost.repeated}, taken over ${cost.carried}, tokens ${tokens}`);
  return lines;
}
const inQuotes = (path) => (/^[\w.:/\\-]+$/.test(path) ? path : `"${path}"`);
function linesOfOrder({ order, open, covers }) {
  return [
    `written: ${order}`,
    ...covers.map((one) => `${one.grant} allows ${one.action}: ${one.text} (${one.for.join(", ")})`),
    `open: ${open.length ? `${open.join(", ")}, asked again` : "none"}`,
    `Start it: node ${inQuotes(fileURLToPath(import.meta.url))} start ${order}`,
  ];
}
// "null" means that nothing was looked for; then nothing is said.
function linesOfNear({ near, nearMore }) {
  if (near === null) return [];
  if (!near.length) return ["  near: no passage with these words"];
  return [...near.map(({ source, line, text }) => `  near, ${source} line ${line}: ${text}`), ...(nearMore ? [`  near: ${nearMore} more`] : [])];
}
const inOneLine = (text) => text.replace(/\s*[\r\n\u2028\u2029]+\s*/g, " ");

// The text of an unknown error can quote the brief. So only its name and its code go out.
function reasonOf(error) {
  if (error instanceof CallError) return error.message;
  if (error instanceof Error && error.message.startsWith("botanist.")) return error.message;
  return [error?.name ?? "Error", error?.code].filter(isText).join(" ");
}

// All or nothing: the text is whole before the first line goes out.
async function reviewed({ root, question, isJson, out, err, review }) {
  try {
    const answer = await review({ root, question });
    out(isJson ? JSON.stringify({ notice: NOTICE, groups: group(question, answer), answer }) : show(question, answer));
    return 0;
  } catch (error) {
    err(`botanist: ${inOneLine(reasonOf(error))}`);
    return 4;
  }
}

export async function main({ argv, root, now, out, err, chain = realChain, answer: makeOrder = realAnswer, review = realReview }) {
  let held = null;
  try {
    const { isJson, isForReader, op, input, requestId, needsLock } = callOf(argv, root);
    const time = now ?? new Date().toISOString();
    if (needsLock && isText(requestId)) {
      held = await lock(root, requestId, time);
      const { holder } = held;
      if (holder) refuse(`${requestId}: already running${holder.isSilent ? ", but the process does not answer" : ` since ${holder.since}, process ${holder.pid}`}`);
    }
    if (op === "review") return await reviewed({ root, question: input, isJson, out, err, review });
    if (op === "answer") {
      const made = await makeOrder({ root, input, now: time });
      if (isJson) out(JSON.stringify(made));
      else for (const line of linesOfOrder(made)) out(inOneLine(line));
      return 0;
    }
    const answer = await chain({ root, op, input, now: time });
    if (isJson) out(JSON.stringify(answer));
    if (!isRecord(answer)) refuse("chain gave no answer");
    // A list with one text in it would pass as that text.
    if (!isText(answer.state) || !Object.hasOwn(EXIT, answer.state)) refuse(`unknown state "${answer.state}"`);
    const damaged = damagedField(answer);
    if (damaged) refuse(`the answer of chain is damaged: ${damaged}`);
    if (!isJson) for (const line of linesOf(answer, isForReader)) out(inOneLine(line));
    return EXIT[answer.state];
  } catch (error) {
    err(`botanist: ${inOneLine(reasonOf(error))}`);
    return 2;
  } finally {
    await held?.release?.();
  }
}

const isStarted = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (isStarted) process.exitCode = await main({ argv: process.argv.slice(2), root: process.cwd(), out: (text) => console.log(text), err: (text) => console.error(text) });
