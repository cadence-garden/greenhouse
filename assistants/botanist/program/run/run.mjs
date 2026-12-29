// Runs a unit from the record it rests on to its own record. What differs between the units stands in their tables; here is only
// what is the same for all: each step is saved before the next begins, every run walks the steps from the first one, takes what
// is there, compares it with what it calculates itself, and makes only what is missing.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { check as checkFiles } from "../../assistant-blocks/attachments/index.mjs";
import { call as callModel } from "../intent/call.mjs";
import { digest, digestOfRecord, isRecord, isSum, isText, onlyFields, refuse } from "./common.mjs";
import { conflict } from "./conflict.mjs";
import { evidence } from "./evidence.mjs";
import { answerIn, answersIn } from "./node.mjs";
import { open } from "./state.mjs";

const asSaved = (value) => JSON.parse(JSON.stringify(value));
const same = (one, other) => JSON.stringify(one) === JSON.stringify(other);
const withoutUnit = ({ unit: _unit, ...rest }) => rest;

// The saved files of one request. "take" goes through them in the order of the steps.
function filesOf(state, version) {
  const untaken = new Set(state.names());
  const read = (name) => {
    const value = state.read(name);
    if (value !== null && (!isRecord(value) || !isText(value.unit))) refuse(`${name}.json: not written by this unit`);
    return value;
  };
  return {
    isEmpty: untaken.size === 0,
    isFinished: untaken.has("record"),
    // The saved value, or null if the run has come only this far. A gap before a later file is an error.
    take(name) {
      const value = read(name);
      untaken.delete(name);
      const [later] = untaken;
      if (value === null && later) refuse(`${name}.json is missing, but ${later}.json is there`);
      return value;
    },
    // The names of all files that begin so.
    named: (start) => [...untaken].filter((name) => name.startsWith(start)),
    // A file that may be missing while later ones are there.
    look(name) { untaken.delete(name); return read(name); },
    keep: (name, value) => state.keep(name, { unit: version, ...asSaved(value) }),
    nothingLeft() { const [left] = untaken; if (left) refuse(`${left}.json does not belong to this run`); },
  };
}

function recordAt(root, unit, requestId) {
  const saved = open(root, unit, requestId).read("record");
  if (saved === null) return null;
  const record = withoutUnit(saved);
  if (!isSum(record.digest) || digestOfRecord(record) !== record.digest) refuse(`the record of ${unit}: its digest does not fit its content`);
  if (record.requestId !== requestId) refuse(`the record of ${unit} belongs to another request`);
  return record;
}

// Botanist 1.0 had these versions of its units. What it began goes on as the chain: the small way did not exist for it.
const BEFORE_THE_SMALL_WAY = { intent: ["1", "2"], evidence: ["1"] };
const isBegunBefore = (root, requestId) => Object.entries(BEFORE_THE_SMALL_WAY).some(([unit, versions]) => versions.includes(open(root, unit, requestId).read("order")?.unit));

// What the Gardener set in the order. The packet is found through the order that botanist.intent saved.
export function workOrderOf(root, requestId) {
  const handoff = open(root, "intent", requestId).read("order")?.handoff;
  if (!isRecord(handoff) || !isText(handoff.path) || !isSum(handoff.sha256)) refuse("botanist.intent has no order for this request");
  checkFiles(root, [{ path: handoff.path, sha256: handoff.sha256 }]);
  const bytes = readFileSync(join(root, handoff.path));
  if (createHash("sha256").update(bytes).digest("hex") !== handoff.sha256) refuse("packet: changed while it was read");
  let packet;
  try { packet = JSON.parse(bytes.toString("utf8")); } catch { refuse("packet: no JSON"); }
  const workOrder = packet?.ticket?.workOrder ?? refuse("packet: no work order");
  if (!isRecord(workOrder.fields) || workOrder.fields.way === undefined || !isBegunBefore(root, requestId)) return workOrder;
  const { way: _way, ...fields } = workOrder.fields;
  return { ...workOrder, fields };
}

// The reason goes to the caller, and the error of a call can hold the whole question. So only a plain code is passed on.
const reasonOf = (error) => (typeof error?.code === "string" && /^[A-Z][A-Z0-9_]{1,40}$/.test(error.code) ? error.code : "the call brought no answer");

async function answerOf(call, node, now, ...asked) {
  let result;
  const words = node.wordsFor(...asked);
  try { result = await call(words); } catch (error) { return { reason: reasonOf(error) }; }
  if (!isText(result?.text)) return { reason: "the call brought no text" };
  let usage = null;
  // An answer that is paid for is not lost because its use cannot be saved.
  try { usage = asSaved(result.usage ?? null); } catch { /* stays null */ }
  return { answer: { text: result.text, usage, ...node.id, at: now } };
}

// Calls with several questions. Each is saved whole before an answer is taken out of it, so that a stop loses nothing.
function callsOf(files, stage, questions, perCall, isCarried) {
  const start = `${stage.name}-together-`;
  const { together } = stage.node;
  const answers = new Map(); // the digest of a question -> its answer in a call, or null if the list was refused
  function add(name, saved) {
    const { asked } = saved;
    if (!isText(saved.text) || !isSum(saved.nodeDigest) || !Array.isArray(asked) || asked.length < 2) refuse(`${name}.json: no answer of the AI node`);
    if (asked.some((one) => !questions.some(({ questionDigest }) => questionDigest === one))) refuse(`${name}.json does not belong to this run`);
    const list = answersIn(saved.text, asked.length);
    asked.forEach((one, index) => {
      if (answers.has(one)) refuse(`${name}.json: a question that another call holds too`);
      answers.set(one, list && { text: JSON.stringify(list[index]), usage: null, model: saved.model, effort: saved.effort, nodeDigest: saved.nodeDigest, at: saved.at, joined: name });
    });
  }
  for (const name of files.named(start)) add(name, files.look(name));
  return {
    has: (questionDigest) => answers.has(questionDigest),
    answerTo: (questionDigest) => answers.get(questionDigest) ?? null,
    // Asks this question together with the next ones that nobody has asked yet. Gives the reason if no answer came.
    async ask(call, index, now) {
      // The same question twice is asked once, and what an earlier request has answered is not asked at all.
      const isNew = ({ questionDigest }, at, all) => !answers.has(questionDigest) && !isCarried(questionDigest) && all.findIndex((one) => one.questionDigest === questionDigest) === at;
      const group = questions.slice(index).filter(isNew).slice(0, perCall);
      if (group.length < 2) return null;
      const { answer, reason } = await answerOf(call, together, now, group.map(({ question }) => question));
      if (!answer) return reason;
      const name = `${start}${group[0].key}-1`;
      add(name, files.keep(name, { ...answer, asked: group.map(({ questionDigest }) => questionDigest) }));
      return null;
    },
  };
}

const isFromList = ({ joined, fromList }) => joined !== undefined || fromList === true;

// The answers of an earlier request, found by the digest of their question: the same question to the same node is paid for once.
function earlierAnswers(root, unit, previous, stage) {
  if (previous === null || unit.isOwnCarry) return () => null;
  const state = open(root, unit.name, previous);
  const keys = new Map((state.read(stage.name)?.questions ?? []).map(({ key, questionDigest }) => [questionDigest, key]));
  return (questionDigest) => {
    const key = keys.get(questionDigest);
    if (key === undefined) return null;
    const tries = [1, 2].map((number) => state.read(`${stage.name}-${key}-${number}`)).filter(Boolean).map(withoutUnit);
    if (!tries.length || tries.some((one) => one.nodeDigest !== (isFromList(one) ? stage.node.together?.id : stage.node.id)?.nodeDigest)) return null;
    // The call it came out of belongs to the earlier request; here only stands that it was one with several questions.
    return tries.map(({ joined, ...one }) => ({ ...one, ...(joined !== undefined && { fromList: true }), carried: one.carried ?? previous }));
  };
}

function earlierRecord(root, unit, previous, basis) {
  if (previous === null) return null;
  const record = recordAt(root, unit.name, previous) ?? refuse("the previous request has no record");
  if (record.about !== basis.about) refuse("the previous request belongs to another assistant");
  return record;
}

// "call" is null if only looking is allowed.
async function walk({ unit, order, began, basis, files, root, now, call, readings }) {
  const { requestId } = order;

  // A step that can be calculated again: the saved value must be the calculated one, unless another version saved it.
  function step(name, make) {
    let value = files.take(name);
    if (value === null && !call) return null;
    const made = value === null || value.unit === unit.version ? asSaved(make()) : null;
    if (value === null) value = files.keep(name, made);
    if (value.unit === unit.version && !same(withoutUnit(value), made)) refuse(`${name}.json: is not what the steps before it give`);
    return withoutUnit(value);
  }

  const previous = earlierRecord(root, unit, order.previous, basis);
  const known = { requestId, began, fields: order.fields, basis, previous, source: null, stages: {} };
  if (unit.source) {
    // Read once: afterwards the files outside do no harm any more. So its texts cannot be compared again, only where they belong.
    let source = files.take("source");
    if (source === null && !call) return { requestId, state: "started", done: 0, of: 0 };
    source ??= files.keep("source", { requestId, basis: order.basis, sources: unit.source(root, order.fields) });
    if (source.requestId !== requestId || !same(source.basis, order.basis)) refuse("source.json: belongs to another request");
    if (unit.isSource && !unit.isSource(source.sources, order.fields)) refuse("source.json: holds other sources than the order names");
    known.source = source.sources;
  }

  const nodeDigests = {};
  // Every answer of this run says how far the pairs were examined, if the unit has something to say about it.
  const shown = () => unit.shown?.(known) ?? {};
  if (unit.look) {
    if (readings && unit.look.isSmall(known)) refuse("the small way has no reader: nothing is to be read");
    const { node, table, check, marks } = unit.look;
    const asked = asSaved(table(known));
    if (asked) {
      const saved = step("look", () => ({ table: asked, tableDigest: digest(asked) }));
      if (!saved) return { requestId, state: "started", done: 0, of: 0 };
      let result = null;
      for (let number = 1; number <= 2 && !result?.ok; number += 1) {
        const name = `look-${number}`;
        let answer = files.take(name);
        if (answer === null) {
          if (!call) return { requestId, state: "started", done: 0, of: 0 };
          const got = await answerOf(call, node, now, asked);
          if (!got.answer) return { requestId, state: "waiting", reason: got.reason, done: 0, of: 0 };
          answer = files.keep(name, got.answer);
        }
        if (!isText(answer.text) || !isSum(answer.nodeDigest)) refuse(`${name}.json: no answer of the AI node`);
        if (answer.unit === unit.version && Object.keys(node.id).some((field) => answer[field] !== node.id[field])) refuse(`${name}.json: the answer to another AI node`);
        const { text } = answer;
        result = step(`${name}-check`, () => check(asked, answerIn(text)));
        if (!result) return { requestId, state: "started", done: 0, of: 0 };
      }
      known.marks = marks(asked, result);
      nodeDigests[`${unit.name}-look`] = node.id.nodeDigest;
    }
  }
  for (const stage of unit.stages) {
    known.stages[stage.name] = [];
    const list = step(stage.name, () => ({ questions: stage.questions(known).map(({ key, question }) => ({ key, question, questionDigest: digest(question) })) }));
    if (!list) return { requestId, state: "started", done: 0, of: 0, ...shown() };
    const { questions } = list;
    const carried = earlierAnswers(root, unit, order.previous, stage);
    const perCall = stage.perCall?.(known) ?? 1;
    const calls = callsOf(files, stage, questions, perCall, (questionDigest) => carried(questionDigest) !== null);
    const results = [];
    const stopped = (state, more) => { known.stages[stage.name] = results; return { requestId, state, ...more, done: results.length, of: questions.length, ...shown() }; };
    for (const [index, { key, question, questionDigest }] of questions.entries()) {
      const tries = [];
      let result = null;
      const before = carried(questionDigest);
      while (tries.length < 2 && !result?.ok) {
        const name = `${stage.name}-${key}-${tries.length + 1}`;
        let saved = files.take(name);
        if (saved === null) {
          // Whoever hands in readings has seen all pairs. Then nothing is asked any more.
          if (readings) refuse("nothing is to be read yet");
          if (!call) return stopped("started");
          let answer = before?.[tries.length];
          // The first attempt may be asked together with others. The second one, and what no list has answered, is asked alone.
          if (!answer && tries.length === 0) {
            const reason = perCall > 1 && !calls.has(questionDigest) ? await calls.ask(call, index, now) : null;
            if (reason) return stopped("waiting", { reason });
            answer = calls.answerTo(questionDigest);
          }
          if (!answer) {
            const got = await answerOf(call, stage.node, now, question, result?.faults);
            if (!got.answer) return stopped("waiting", { reason: got.reason });
            answer = got.answer;
          }
          // Another run may have been faster. Then its answer counts, also if it is a worse one.
          saved = files.keep(name, answer);
        }
        if (!isText(saved.text) || !isSum(saved.nodeDigest)) refuse(`${name}.json: no answer of the AI node`);
        const { id } = !isFromList(saved) ? stage.node : stage.node.together ?? refuse(`${name}.json: this unit asks one question at a time`);
        if (saved.joined !== undefined && calls.answerTo(questionDigest)?.text !== saved.text) refuse(`${name}.json: is not what ${saved.joined}.json holds`);
        if (saved.unit === unit.version && Object.keys(id).some((field) => saved[field] !== id[field])) refuse(`${name}.json: the answer to another AI node`);
        const answer = answerIn(saved.text);
        result = step(`${name}-check`, () => stage.check(question, answer));
        if (!result) return stopped("started");
        if (result.ok !== true && !(result.ok === false && Array.isArray(result.faults))) refuse(`${name}-check.json: no result of a check`);
        tries.push(answer);
      }
      results.push({ key, question, questionDigest, tries, result });
    }
    known.stages[stage.name] = results;
    nodeDigests[stage.name] = stage.node.id.nodeDigest;
    if (perCall > 1) nodeDigests[`${stage.name}-together`] = stage.node.together.id.nodeDigest;
  }

  if (unit.reader) {
    const { keys, open: openPairs, accept } = unit.reader;
    const read = keys(known).map((key) => files.look(`reading-${key}`)).filter(Boolean).map((one) => withoutUnit(one));
    if (readings) {
      // All are tried before the first one is saved: a refused list leaves nothing behind.
      const fresh = accept(known, read, readings);
      for (const { key, reading } of fresh) {
        const kept = withoutUnit(files.keep(`reading-${key}`, reading));
        if (!same(kept, asSaved(reading))) refuse(`reading-${key}.json: read already`);
        read.push(kept);
      }
    }
    known.readings = read;
    const toRead = openPairs(known);
    if (toRead.length) { files.nothingLeft(); return { requestId, state: "to-read", toRead, ...shown() }; }
  }

  const record = step("record", () => {
    const made = { schema: 1, station: unit.name, requestId, basis: order.basis, previous: previous?.digest ?? null, ...unit.record(known), nodeDigests };
    return { ...made, digest: digestOfRecord(made) };
  });
  if (!record) return { requestId, state: "started", done: 0, of: 0, ...shown() };
  files.nothingLeft();
  if (record.requestId !== requestId || digestOfRecord(record) !== record.digest) refuse("record.json: its digest does not fit its content");
  return { requestId, state: "accepted", record, recordFile: `.local/botanist/${unit.name}/${requestId}/record.json`, ...shown() };
}

function basisOf(root, unit, requestId) {
  const record = recordAt(root, unit.basis, requestId) ?? refuse(`${unit.basis} has no record for this request`);
  return { record, basis: { station: unit.basis, digest: record.digest } };
}

const INPUT = { start: ["unit", "requestId", "previous"], continue: ["unit", "requestId"], read: ["unit", "requestId", "readings"], status: ["unit", "requestId"] };

export async function run(given) {
  if (!isRecord(given)) refuse("root, op, input and now are needed");
  onlyFields(given, ["root", "op", "input", "now"], "run", ["call", "units"]);
  const { root, op, input, now, call = callModel, units = [evidence, conflict] } = given;
  if (typeof op !== "string" || !Object.hasOwn(INPUT, op)) refuse("op: start, continue, read or status");
  if (typeof now !== "string" || Number.isNaN(Date.parse(now)) || new Date(now).toISOString() !== now) refuse("now: not a time in UTC with milliseconds");
  if (typeof call !== "function") refuse("call: not a function");
  if (!isRecord(input)) refuse("input: not a record");
  onlyFields(input, INPUT[op], "input");
  const unit = units.find(({ name }) => name === input.unit) ?? refuse("unknown unit");
  if (op === "read" && !unit.reader) refuse("this unit has no reader");
  if (op === "read" && (!Array.isArray(input.readings) || !input.readings.length)) refuse("readings: a list with at least one entry");

  const { requestId } = input;
  const files = filesOf(open(root, unit.name, requestId), unit.version);
  if (op !== "start" && files.isEmpty) refuse("unknown request");
  const { record, basis } = basisOf(root, unit, requestId);
  let saved = files.take("order");
  if (op === "start") {
    const { previous } = input;
    if (previous !== null && (!isText(previous) || previous === requestId)) refuse("previous: an earlier request ID or null");
    if (saved === null) {
      const earlier = earlierRecord(root, unit, previous, record);
      const order = { requestId, basis, previous, fields: unit.fields(workOrderOf(root, requestId)) };
      // Everything is tried once before the first file is written: a wrong order must not use up the request.
      unit.tryOut?.({ requestId, fields: order.fields, basis: record, previous: earlier });
      saved = files.keep("order", order);
    }
    if (saved.previous !== previous) refuse("this request has begun with another previous request (order.json)");
  }
  if (saved === null) refuse("order.json is missing");
  const order = withoutUnit(saved);
  if (order.requestId !== requestId) refuse("order.json: belongs to another request");
  if (!same(order.basis, basis)) refuse(`the record of ${unit.basis} is another one than at the start`);
  // As long as something is still to be made, the packet has to be the one it began with. Afterwards it may be put away.
  const fieldsNow = () => { const fields = asSaved(unit.fields(workOrderOf(root, requestId))); return unit.fieldsOfVersion?.(fields, saved.unit) ?? fields; };
  if (!files.isFinished && !same(order.fields, fieldsNow())) refuse("order.json: the packet says something else");
  return walk({ unit, order, began: saved.unit, basis: record, files, root, now, call: op === "status" ? null : call, readings: op === "read" ? input.readings : null });
}
