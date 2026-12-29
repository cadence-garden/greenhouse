// Goes from the brief to the record in steps, each saved in a file of its own before the next begins.
// What is saved says how far the work is: every run walks the steps from the first one, takes what is there,
// compares it with what it calculates itself, and makes only what is missing.
// A brief without a message changes no sentence of the base. Then nobody is asked, and the base goes over as it is.
import { createHash } from "node:crypto";
import { check as checkFiles } from "../../assistant-blocks/attachments/index.mjs";
import { ask } from "./ask.mjs";
import { call as callModel } from "./call.mjs";
import { check } from "./check.mjs";
import { isRecord, isText, onlyFields, refuse } from "./common.mjs";
import { NODE, answerIn, wordsFor } from "./node.mjs";
import { readOrder, readSource } from "./order.mjs";
import { digestOfRecord, recordOf } from "./record.mjs";
import { split } from "./split.mjs";
import { open } from "./state.mjs";

// The version of this unit. A new one is needed whenever a step would give another value than before.
const UNIT = "3";
const FILES = ["order", "source", "question", "answer-1", "check-1", "answer-2", "check-2", "record"];

// As a file gives it back, so that a value just made and a saved one are the same.
const asSaved = (value) => JSON.parse(JSON.stringify(value));
const same = (one, other) => JSON.stringify(one) === JSON.stringify(other);
const withoutUnit = ({ unit: _unit, ...rest }) => rest;

// The saved files of one request. "take" goes through them in the order of the steps.
function filesOf(state) {
  const saved = new Map();
  // From the last to the first: another run may add files meanwhile, and then no earlier one seems to be missing.
  for (const name of FILES.toReversed()) {
    const value = state.read(name);
    if (value === null) continue;
    if (!isRecord(value) || !isText(value.unit)) refuse(`${name}.json: not written by this unit`);
    saved.set(name, value);
  }
  const taken = new Set();
  const left = () => [...saved.keys()].filter((name) => !taken.has(name)).at(-1);
  return {
    isEmpty: saved.size === 0,
    // The saved value, or null if the run has come only this far.
    take(name) {
      const value = saved.get(name) ?? state.read(name);
      if (value === null && left()) refuse(`${name}.json is missing, but ${left()}.json is there`);
      taken.add(name);
      return value;
    },
    keep: (name, value) => state.keep(name, { unit: UNIT, ...asSaved(value) }),
    nothingLeft() { if (left()) refuse(`${left()}.json does not belong to this run`); },
  };
}

const NOTHING_SAID = { reading: [], beneficiary: [], goal: [] };
const isSilent = ({ messages, base }) => messages.length === 0 && Boolean(base);

function questionOf(order, source) {
  const passages = isSilent(source) ? [] : split(source.messages);
  const base = [...(source.base?.duties ?? []), ...(source.base?.limits ?? [])].map(({ id, by, kind, under, words }) => ({ ref: id, by, kind, under, text: words }));
  if (!passages.length) {
    const content = { about: order.about, passages, base };
    return { passages, question: { ...content, inputDigest: createHash("sha256").update(JSON.stringify(content)).digest("hex") } };
  }
  return { passages, question: ask({ about: order.about, passages, base }) };
}

// The reason goes to the caller, and the error of a call can hold the whole question. So only a plain code is passed on.
const reasonOf = (error) => (typeof error?.code === "string" && /^[A-Z][A-Z0-9_]{1,40}$/.test(error.code) ? `the call failed: ${error.code}` : "the call brought no answer");

async function answerOf(call, question, faults, now) {
  const words = wordsFor(question, faults);
  let result;
  try { result = await call(words); } catch (error) { return { reason: reasonOf(error) }; }
  if (!isText(result?.text)) return { reason: "the call brought no text" };
  let usage = null;
  // An answer that is paid for is not lost because its use cannot be saved.
  try { usage = asSaved(result.usage ?? null); } catch { /* stays null */ }
  return { answer: { text: result.text, usage, ...NODE, at: now } };
}

// "call" is null if only looking is allowed.
async function walk({ order, files, root, now, call, source: known }) {
  const { requestId } = order;
  const started = { requestId, state: "started" };

  // A step that can be calculated again: the saved value must be the calculated one, unless another version saved it.
  function step(name, make) {
    let value = files.take(name);
    if (value === null && !call) return null;
    const made = make && (value === null || value.unit === UNIT) ? asSaved(make()) : null;
    if (value === null) value = files.keep(name, made);
    if (value.unit === UNIT && !same(withoutUnit(value), made)) refuse(`${name}.json: is not what the steps before it give`);
    return withoutUnit(value);
  }
  async function answered(number, question, faults) {
    const name = `answer-${number}`;
    let value = files.take(name);
    if (value === null && !call) return started;
    if (value === null) {
      const { answer, reason } = await answerOf(call, question, faults, now);
      if (!answer) return { requestId, state: "waiting", reason };
      // Another run may have been faster. Then its answer counts, also if it is a worse one.
      value = files.keep(name, answer);
    }
    const isMine = value.unit === UNIT;
    if (!isText(value.text) || !/^[0-9a-f]{64}$/.test(value.nodeDigest)) refuse(`${name}.json: no answer of the AI node`);
    if (isMine && Object.keys(NODE).some((field) => value[field] !== NODE[field])) refuse(`${name}.json: the answer to another AI node`);
    return value;
  }
  function checked(number, question, answer) {
    const result = step(`check-${number}`, () => check(question, answer));
    if (result && !(result.ok === true && Array.isArray(result.reading)) && !(result.ok === false && Array.isArray(result.faults))) refuse(`check-${number}.json: no result of a check`);
    return result;
  }

  // The files outside are read only until this step is saved. So its texts cannot be compared again. It says for which request
  // and from which brief it was made, and that has to be this order.
  const origin = { requestId, brief: order.brief };
  let source = files.take("source");
  if (source === null && !call) return started;
  source ??= files.keep("source", { ...origin, ...(known ?? readSource(root, order)) });
  if (Object.keys(origin).some((field) => !same(source[field], asSaved(origin[field])))) refuse("source.json: belongs to another request or another brief");
  if ((source.base?.digest ?? null) !== order.baseline) refuse("source.json: holds another base than the order");
  const asked = step("question", () => questionOf(order, source));
  if (!asked) return started;
  const { passages, question } = asked;

  const answers = [];
  let attempts = 0;
  let nodeDigest = null;
  let result = null;
  if (isSilent(source)) {
    result = step("check-1", () => ({ ok: true, ...NOTHING_SAID, repairs: [] }));
    if (!result) return started;
  } else if (order.reading) {
    result = checked(1, question, { inputDigest: question.inputDigest, ...order.reading });
    if (!result) return started;
  } else {
    while (attempts < 2 && !result?.ok) {
      const answer = await answered(attempts + 1, question, result?.faults);
      if (answer.state) return answer;
      attempts += 1;
      answers.push(answer.text);
      nodeDigest = answer.nodeDigest;
      result = checked(attempts, question, answerIn(answer.text));
      if (!result) return started;
    }
  }
  if (!result.ok) {
    files.nothingLeft();
    return { requestId, state: "hold", faults: result.faults, answers };
  }

  const record = step("record", () => recordOf({ order, source, passages, question, checked: result, attempts, nodeDigest }));
  if (!record) return started;
  files.nothingLeft();
  if (record.requestId !== requestId || digestOfRecord(record) !== record.digest) refuse("record.json: its digest does not fit its content");
  const isEmpty = record.duties.length + record.limits.length === 0;
  return { requestId, state: "accepted", record, recordFile: `.local/botanist/intent/${requestId}/record.json`, goesTo: isEmpty ? "gardener" : "botanist.evidence" };
}

function begin(root, input) {
  const { order, attachments } = readOrder(root, input);
  const files = filesOf(open(root, order.requestId));
  let source;
  let saved = files.take("order");
  if (saved === null) {
    // Everything is tried once before the first file is written: a wrong brief must not use up the request ID.
    checkFiles(root, attachments);
    source = readSource(root, order);
    questionOf(order, source);
    saved = files.keep("order", order);
  }
  if (!same(withoutUnit(saved), asSaved(order))) refuse("this request ID already has another order (order.json)");
  return { order, files, source };
}

function goOn(root, input) {
  if (!isRecord(input)) refuse("a request ID is needed");
  onlyFields(input, ["requestId"], "input");
  const files = filesOf(open(root, input.requestId));
  if (files.isEmpty) refuse("unknown request");
  const order = withoutUnit(files.take("order") ?? refuse("order.json is missing"));
  if (order.requestId !== input.requestId) refuse("order.json: belongs to another request");
  return { order, files };
}

export async function execute(given) {
  if (!isRecord(given)) refuse("root, op, input and now are needed");
  onlyFields(given, ["root", "op", "input", "now"], "execute", ["call"]);
  const { root, op, input, now, call = callModel } = given;
  if (!["start", "continue", "status"].includes(op)) refuse("op: start, continue or status");
  if (typeof now !== "string" || Number.isNaN(Date.parse(now)) || new Date(now).toISOString() !== now) refuse("now: not a time in UTC with milliseconds");
  if (typeof call !== "function") refuse("call: not a function");
  const run = op === "start" ? begin(root, input) : goOn(root, input);
  return walk({ ...run, root, now, call: op === "status" ? null : call });
}