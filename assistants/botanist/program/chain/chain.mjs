// The entry: one order in, one answer out. Runs intent, evidence and conflict in this order, each as far as it can, and saves only
// which earlier request this one follows. Everything else is computed from the files of the units each time.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { check as checkFiles } from "../../assistant-blocks/attachments/index.mjs";
import { pairs } from "../conflict/index.mjs";
import { estimateOf } from "../forecast/index.mjs";
import { call as callModel } from "../intent/call.mjs";
import { ask, execute, split } from "../intent/index.mjs";
import { readOrder, readSource } from "../intent/order.mjs";
import { run } from "../run/index.mjs";
import { workOrderOf } from "../run/run.mjs";
import { conflict as conflictUnit } from "../run/conflict.mjs";
import { evidence as evidenceUnit } from "../run/evidence.mjs";
import { open } from "../run/state.mjs";
import { answerOf } from "./answer.mjs";
import { isRecord, isText, onlyFields, refuse } from "./common.mjs";
import { near } from "./near.mjs";
import { signalsOf } from "./signals.mjs";
import { view } from "./view.mjs";

const UNIT = "1";
const STATIONS = ["intent", "evidence", "conflict"];
const INPUT = { start: ["handoff", "about", "brief", "base", "previous"], continue: ["requestId"], read: ["requestId", "readings"], status: ["requestId"] };
const fileOf = (station, requestId) => `.local/botanist/${station}/${requestId}/record.json`;
const withoutUnit = ({ unit: _unit, ...rest }) => rest;

function recordOf(root, station, requestId) {
  const saved = open(root, station, requestId).read("record");
  return saved === null ? null : withoutUnit(saved);
}

function ownOrder(root, requestId) {
  const saved = open(root, "chain", requestId).read("order");
  if (saved !== null && (saved.requestId !== requestId || (saved.previous !== null && !isText(saved.previous)))) refuse("order.json: belongs to another request");
  return saved;
}

// The requests before this one, the nearest first.
function lineBefore(root, previous) {
  const line = [];
  for (let id = previous; id !== null; id = ownOrder(root, id)?.previous ?? null) {
    if (line.includes(id)) refuse("previous: the requests follow each other in a circle");
    if (!ownOrder(root, id)) refuse("previous: an unknown request");
    line.push(id);
  }
  return line;
}
const nearest = (root, station, line) => line.find((id) => recordOf(root, station, id) !== null) ?? null;

// A wrong order must neither use up the request nor cost anything. So all that the units can refuse is tried before the first file.
function tryOut(root, input, order, attachments, line) {
  checkFiles(root, attachments);
  const { messages, base } = readSource(root, order);
  const statements = [...(base?.duties ?? []), ...(base?.limits ?? [])].map(({ id, by, kind, under, words }) => ({ ref: id, by, kind, under, text: words }));
  // Without a message the base goes over as it is; without a base too there would be nothing at all, and "split" refuses that.
  if (messages.length || !base) ask({ about: order.about, passages: split(messages), base: statements });
  for (const id of line) for (const station of STATIONS) {
    const record = recordOf(root, station, id);
    if (record && record.about !== order.about) refuse("previous: belongs to another assistant");
  }
  const bytes = readFileSync(join(root, order.handoff.path));
  if (createHash("sha256").update(bytes).digest("hex") !== order.handoff.sha256) refuse("packet: changed while it was read");
  const { workOrder } = JSON.parse(bytes.toString("utf8")).ticket;
  const { denies } = evidenceUnit.fields(workOrder);
  estimateOf(workOrder.fields);
  const nothingYet = { about: order.about, duties: [], limits: [], rows: [], exclusions: order.exclusions, open: [], sources: [], ...(denies !== undefined && { denies }) };
  conflictUnit.tryOut({ basis: nothingYet, fields: conflictUnit.fields(workOrder), previous: null });
}

function begin(root, input) {
  const { previous, ...forIntent } = input;
  if (previous !== null && !isText(previous)) refuse("previous: an earlier request ID or null");
  const { order, attachments } = readOrder(root, { ...forIntent, reading: null });
  const { requestId } = order;
  if (previous === requestId) refuse("previous: is this request itself");
  const files = open(root, "chain", requestId);
  const saved = ownOrder(root, requestId);
  if (saved && saved.previous !== previous) refuse("this request has begun with another previous request (order.json)");
  const line = lineBefore(root, previous);
  if (line.includes(requestId)) refuse("previous: the requests follow each other in a circle");
  const last = nearest(root, "intent", line);
  if (input.base !== (last === null ? null : fileOf("intent", last))) refuse(last === null ? "base: no earlier request of this line has a record, so there is none" : "base: is not the last record of intent on the line of previous");
  if (!saved) {
    if (open(root, "intent", requestId).names().length) refuse("this request ID was used without the chain");
    tryOut(root, input, order, attachments, line);
    files.keep("order", { unit: UNIT, requestId, previous });
  }
  return { requestId, line };
}

function goOn(root, { requestId }) {
  const saved = ownOrder(root, requestId) ?? refuse("unknown request");
  return { requestId, line: lineBefore(root, saved.previous) };
}

const isBegun = (root, station, requestId) => open(root, station, requestId).names().length > 0;

// Runs the units until one does not come to its record. Gives the last result with the name of its unit.
async function walk({ root, op, input, now, call = callModel, requestId, line, signals }) {
  // Before each new answer: has the work become larger than estimated? The call is made all the same.
  const given = { root, now, call: (words) => { signals.look(costNow(root, requestId), now); return call(words); } };
  const onlyLook = op === "status";
  const stopped = (station) => ({ station, state: "started" });
  let result;
  if (op === "start") {
    const { previous: _previous, ...forIntent } = input;
    result = await execute({ ...given, op: "start", input: { ...forIntent, reading: null } });
  } else if (!isBegun(root, "intent", requestId)) {
    // Brief and packet are saved nowhere yet, so only "start" can go on.
    if (onlyLook) return { ...stopped("intent"), needsStart: true };
    refuse("stopped before intent had begun: call start again with the same order");
  } else {
    // Readings are only taken when all is asked. So nothing is paid for on the way there.
    result = await execute({ ...given, op: op === "continue" ? "continue" : "status", input: { requestId } });
  }
  if (result.state !== "accepted") return op === "read" ? refuse("nothing is to be read yet") : { station: "intent", ...result };
  if (result.goesTo === "gardener") return op === "read" ? refuse("nothing is to be read yet") : { station: "intent", ...result, state: "empty" };

  if (op === "start" || op === "continue") {
    const { fields, denies } = workOrderOf(root, requestId);
    signals.begin({ record: result.record, fields, denies, now });
  }
  for (const unit of ["evidence", "conflict"]) {
    const isReading = op === "read" && unit === "conflict";
    if ((onlyLook || op === "read") && !isBegun(root, unit, requestId)) return op === "read" ? refuse("nothing is to be read yet") : stopped(unit);
    if (isReading) result = await run({ ...given, op: "read", input: { unit, requestId, readings: input.readings } });
    else if (onlyLook || op === "read") result = await run({ ...given, op: "status", input: { unit, requestId } });
    else result = await run({ ...given, op: "start", input: { unit, requestId, previous: nearest(root, unit, line) } });
    if (result.state !== "accepted") return op === "read" && !isReading ? refuse("nothing is to be read yet") : { station: unit, ...result };
  }
  return { station: "conflict", ...result };
}

// What was paid for in this request. Pairs that "pairs" took over stand in no file, so they are counted there.
function costOf(root, requestId, records) {
  const cost = { calls: 0, repeated: 0, carried: 0, input: 0, output: 0 };
  let isKnown = true;
  for (const station of STATIONS) {
    const files = open(root, station, requestId);
    for (const name of files.names()) {
      const number = /^(?:answer|look|(?:acts|evidence|conflict)-.+)-([12])$/.exec(name)?.[1];
      if (!number) continue;
      const { carried, usage, joined } = files.read(name);
      if (joined !== undefined) continue; // taken out of a call with several questions, which is counted itself
      if (carried !== undefined) { cost.carried += 1; continue; }
      cost.calls += 1;
      if (number === "2") cost.repeated += 1;
      if (!isRecord(usage)) { isKnown = false; continue; }
      cost.input += (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
      cost.output += usage.output_tokens ?? 0;
    }
  }
  const order = open(root, "conflict", requestId).read("order");
  if (order && records.evidence) {
    const previous = order.previous === null ? null : recordOf(root, "conflict", order.previous);
    cost.carried += pairs({ evidence: records.evidence, order: { about: records.evidence.about, ...order.fields, ...(order.unit === "1" && { isNested: false }) }, previous }).carried.length;
  }
  return isKnown ? cost : { ...cost, input: null, output: null };
}

const recordsOf = (root, requestId) => Object.fromEntries(STATIONS.map((station) => [station, recordOf(root, station, requestId)]));
const costNow = (root, requestId) => costOf(root, requestId, recordsOf(root, requestId));

// The passages of the brief and the last checked answer of intent, for the words that nobody took over.
function readingOf(root, requestId) {
  const files = open(root, "intent", requestId);
  const checked = files.read("check-2") ?? files.read("check-1");
  return checked?.ok ? { passages: files.read("question").passages, checked, messages: files.read("source").messages } : null;
}

// The sources as the run read them, never the files as they are now.
const sourcesOf = (root, requestId) => (open(root, "evidence", requestId).read("source")?.sources ?? []).filter(({ state }) => state === "verified").map(({ id, text }) => ({ id, text }));

export async function chain(given) {
  if (!isRecord(given)) refuse("root, op, input and now are needed");
  onlyFields(given, ["root", "op", "input", "now"], "chain", ["call"]);
  const { root, op, input, now, call } = given;
  if (typeof op !== "string" || !Object.hasOwn(INPUT, op)) refuse("op: start, continue, read or status");
  if (typeof now !== "string" || Number.isNaN(Date.parse(now)) || new Date(now).toISOString() !== now) refuse("now: not a time in UTC with milliseconds");
  if (call !== undefined && typeof call !== "function") refuse("call: not a function");
  if (!isRecord(input)) refuse("input: not a record");
  onlyFields(input, INPUT[op], "input");
  if (op === "read" && (!Array.isArray(input.readings) || !input.readings.length)) refuse("readings: a list with at least one entry");

  const { requestId, line } = op === "start" ? begin(root, input) : goOn(root, input);
  const signals = signalsOf(root, requestId);
  const result = await walk({ root, op, input, now, call, requestId, line, signals });
  const records = recordsOf(root, requestId);
  const cost = costOf(root, requestId, records);
  if (op !== "status") signals.look(cost, now);
  const { forecast, notes } = signals.shown();
  // Without a record of intent for this request the lines would be those of the request before.
  const all = [...line, requestId].flatMap((id) => STATIONS.map((station) => recordOf(root, station, id))).filter(Boolean);
  const seen = records.intent ? view({ records: all, stations: STATIONS }) : { lines: [], invented: [], uncompared: [], faults: [] };
  const answer = answerOf({
    requestId, result, records, seen,
    about: open(root, "intent", requestId).read("order")?.about ?? null,
    reader: open(root, "conflict", requestId).read("order")?.fields.reader ?? "gardener",
    cost,
    reading: readingOf(root, requestId),
    files: STATIONS.filter((station) => records[station]).map((station) => ({ station, path: fileOf(station, requestId), digest: records[station].digest })),
  });
  return { ...answer, notes: [...answer.notes, ...notes], forecast, questions: near({ questions: answer.questions, rows: records.evidence?.rows ?? [], sources: sourcesOf(root, requestId) }) };
}
