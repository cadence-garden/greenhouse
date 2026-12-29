// Makes the next order out of a finished request and the answers to its questions. Known pattern: a builder of the next order from the last one.
// It decides nothing, calls no model and starts nothing. All files are new, and none is written before the whole order was tried out.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { check as checkFiles } from "../../assistant-blocks/attachments/index.mjs";
import { chain } from "../chain/index.mjs";
import { ask, split } from "../intent/index.mjs";
import { readOrder, readSource } from "../intent/order.mjs";
import { conflict } from "../run/conflict.mjs";
import { evidence } from "../run/evidence.mjs";
import { open } from "../run/state.mjs";
import { messagesOf } from "./brief.mjs";
import { isRecord, refuse, sum } from "./common.mjs";
import { checkAnswers } from "./form.mjs";
import { rightsOf } from "./rights.mjs";

const inFile = (value) => `${JSON.stringify(value, null, 2)}\n`;
const recordFile = (id) => `.local/botanist/intent/${id}/record.json`;
const recordOf = (root, station, id) => open(root, station, id).read("record");
const highestOf = (list, letter) => Math.max(0, ...list.map(({ id }) => Number(new RegExp(`^${letter}(\\d+)$`).exec(id)?.[1] ?? 0)));

function bytesOf(root, { path, sha256 }) {
  let bytes;
  try { bytes = fs.readFileSync(join(root, path)); } catch { refuse(`${path}: cannot be read`); }
  if (sum(bytes) !== sha256) refuse(`${path}: changed`);
  return bytes;
}

// The last request on the line that has a record of intent, this one first. "chain" has already looked that the line is no circle.
function lastWithRecord(root, requestId) {
  for (let id = requestId; id !== null; id = open(root, "chain", id).read("order")?.previous ?? null) if (recordOf(root, "intent", id)) return id;
  return null;
}

// Every duty, limit and undecided sentence a question can name, by its id.
function rulesOf(root, requestId, record) {
  const rules = new Map([...(record?.duties ?? []), ...(record?.limits ?? [])].map(({ id, kind, by, words }) => [id, { id, kind, by, words }]));
  const undecided = (record?.open ?? []).filter(({ type }) => type === "undecided");
  if (!undecided.length) return rules;
  const files = open(root, "intent", requestId);
  const passages = files.read("question").passages;
  const { reading } = [files.read("check-2"), files.read("check-1")].find((one) => one?.ok);
  const textOf = (ref) => passages.find((one) => one.ref === ref).text;
  for (const ref of new Set(undecided.map((one) => one.ref))) {
    const { by, under, text } = passages.find((one) => one.ref === ref);
    // One sentence can hold several undecided parts, each with a question of its own.
    const parts = reading.filter((one) => one.ref === ref && one.kind === "open").map(({ note, words }) => ({ question: note[0], words }));
    rules.set(ref, { id: ref, kind: "undecided", by, under: under.map(textOf), text, parts, isPartOfRule: reading.some((one) => one.ref === ref && ["duty", "limit"].includes(one.kind)) });
  }
  return rules;
}

// Facts go where the step looks that asked: for "evidence" a new source, for "conflict" the list of facts.
function factsOf({ entries, folder, sources, facts, requestId }) {
  const files = [];
  const added = { sources: [], facts: [] };
  let source = highestOf(sources, "s");
  let fact = highestOf(facts, "f");
  const say = (text, origin) => added.facts.push({ id: `f${(fact += 1)}`, text, source: origin });
  for (const { asked, kind, entry, by, name } of entries) {
    if (kind === "both") say(entry.text, `${entry.source}, ${by}: ${name}`);
    if (kind !== "fact") continue;
    if (asked.from === "conflict") { say(entry.text, `${folder}/answers.json, ${asked.id}, ${by}: ${name}`); continue; }
    const file = { name: `fact-${files.length + 1}.md`, text: `Said by ${by}, ${name}:\n${entry.text}` };
    files.push(file);
    added.sources.push({ id: `s${(source += 1)}`, kind: by === "other" ? "domain" : "decision", place: `${folder}/${file.name}`, revision: requestId, sha256: sum(file.text) });
  }
  return { files, added };
}

// All that "start" could refuse, tried in a folder outside the project, so that a wrong order leaves nothing behind.
function tryOut(root, files, order, base) {
  const place = fs.mkdtempSync(join(tmpdir(), "botanist-answer-"));
  try {
    for (const [path, bytes] of [...files, ...(base ? [[base.path, bytesOf(root, base)]] : [])]) {
      fs.mkdirSync(dirname(join(place, path)), { recursive: true });
      fs.writeFileSync(join(place, path), bytes);
    }
    const { previous: _previous, ...forIntent } = order;
    const read = readOrder(place, { ...forIntent, reading: null });
    const source = readSource(place, read.order);
    if (source.messages.length) {
      const statements = [...(source.base?.duties ?? []), ...(source.base?.limits ?? [])].map(({ id, by, kind, under, words }) => ({ ref: id, by, kind, under, text: words }));
      ask({ about: order.about, passages: split(source.messages), base: statements });
    }
    const { workOrder } = JSON.parse(files.get(order.handoff)).ticket;
    const { denies } = evidence.fields(workOrder);
    const nothingYet = { about: order.about, duties: [], limits: [], rows: [], exclusions: read.order.exclusions, open: [], sources: [], ...(denies !== undefined && { denies }) };
    conflict.tryOut({ basis: nothingYet, fields: conflict.fields(workOrder), previous: null });
  } finally { fs.rmSync(place, { recursive: true, force: true }); }
}

// Whole under a name nobody reads, then under its own name if nobody has it yet.
function keep(root, path, text) {
  const file = join(root, path);
  fs.mkdirSync(dirname(file), { recursive: true });
  const aside = `${file}.${randomUUID()}.tmp`;
  fs.writeFileSync(aside, text, { flag: "wx", flush: true });
  try { fs.linkSync(aside, file); } catch (error) { if (error.code !== "EEXIST") throw error; } finally { fs.unlinkSync(aside); }
  if (fs.readFileSync(file, "utf8") !== text) refuse(`${path}: is there already with other content`);
}

// Is this place free, or does exactly this text stand there? A link on the way would lead out of the project.
function isThere(root, path, text) {
  const parts = path.split("/");
  for (let index = 1; index <= parts.length; index += 1) {
    const found = fs.lstatSync(join(root, ...parts.slice(0, index)), { throwIfNoEntry: false });
    if (!found) return;
    if (found.isSymbolicLink() || (index === parts.length ? !found.isFile() : !found.isDirectory())) refuse(`${path}: is in an unusual place`);
  }
  if (fs.readFileSync(join(root, path), "utf8") !== text) refuse(`${path}: is there already with other content`);
}

export async function answer(given) {
  if (!isRecord(given) || !isRecord(given.input)) refuse("root, input and now are needed");
  const { root, input, now } = given;
  if (typeof root !== "string" || !isAbsolute(root)) refuse("root: not an absolute path");
  if (typeof now !== "string" || Number.isNaN(Date.parse(now)) || new Date(now).toISOString() !== now) refuse("now: not a time in UTC with milliseconds");
  const { requestId } = input;
  let file;
  try { file = JSON.parse(JSON.stringify(input.answers)); } catch { refuse("answers: not a record"); }

  const last = await chain({ root, op: "status", input: { requestId }, now });
  if (["waiting", "fault"].includes(last.state) || !last.questions.length) refuse(`${requestId}: nothing to answer (state ${last.state})`);
  const records = { intent: recordOf(root, "intent", requestId), evidence: recordOf(root, "evidence", requestId) };
  const rules = rulesOf(root, requestId, records.intent);
  const ruleOf = (id) => rules.get(id);
  const entries = checkAnswers(file, last.questions, ruleOf);
  const next = file.requestId;
  if (next.toLowerCase() === requestId.toLowerCase() || ["chain", "intent"].some((station) => open(root, station, next).names().length)) refuse(`${next}: used already`);

  const begun = open(root, "intent", requestId).read("order");
  const packet = JSON.parse(bytesOf(root, begun.handoff));
  const oldBrief = JSON.parse(bytesOf(root, begun.brief));
  const baseId = lastWithRecord(root, requestId);
  const base = baseId && { path: recordFile(baseId), sha256: sum(fs.readFileSync(join(root, recordFile(baseId)))) };
  const folder = `.local/botanist/orders/${next}`;

  // What no record holds would be lost: without a record of this request its whole brief goes over.
  const messages = messagesOf({ entries, ruleOf, before: records.intent ? [] : oldBrief.messages });
  if (!messages.length && !base) refuse("answers: no sentence, and there is no earlier record to go on from");
  const brief = inFile({ messages });
  // Nobody has handed the new packet over, so it names no receipt. With the old name the old receipt could be written over.
  const { receiptFile: _receiptFile, ...handover } = packet;
  const { ticket } = packet;
  const { workOrder } = ticket;
  const { sources = [], facts = [] } = workOrder.fields ?? {};
  const { files: factFiles, added } = factsOf({ entries, folder, sources, facts, requestId: next });
  const { added: grants, covers } = rightsOf({ entries, evidence: records.evidence, denies: workOrder.denies, grants: workOrder.grants, file: `${folder}/answers.json` });
  const isOld = ({ path }) => path === begun.brief.path || path === begun.base?.path;
  const others = workOrder.attachments.filter((one) => !isOld(one) && one.path !== base?.path);
  checkFiles(root, others);

  const stay = entries.filter(({ kind }) => kind === "stay").map(({ asked, by, name }) => ({ limits: asked.for, source: `${folder}/answers.json, ${asked.id}, ${by}: ${name}` }));
  const fields = { ...workOrder.fields, ...(stay.length && { stay: [...(workOrder.fields?.stay ?? []), ...stay] }), ...(added.sources.length && { sources: [...sources, ...added.sources] }), ...(added.facts.length && { facts: [...facts, ...added.facts] }) };
  const newTicket = {
    ...ticket, requestId: next,
    workOrder: {
      ...workOrder, route: base ? "update" : "create", baseline: base ? recordOf(root, "intent", baseId).digest : null,
      attachments: [{ path: `${folder}/brief.json`, sha256: sum(brief) }, ...(base ? [base] : []), ...others],
      ...((workOrder.fields !== undefined || Object.keys(fields).length) && { fields }),
      ...(grants.length && { grants: [...(workOrder.grants ?? []), ...grants] }),
      ...(entries.some(({ kind }) => kind === "job-only" || kind === "assistant-too") && { denies: [] }),
    },
  };
  const order = { handoff: `${folder}/handoff.json`, about: begun.about, brief: `${folder}/brief.json`, base: base?.path ?? null, previous: requestId };
  const files = new Map([
    [`${folder}/answers.json`, inFile(file)], [order.brief, brief], ...factFiles.map(({ name, text }) => [`${folder}/${name}`, text]),
    [order.handoff, inFile({ ...handover, requestId: next, ticketDigest: sum(JSON.stringify(newTicket)), ticket: newTicket })], [`${folder}/order.json`, inFile(order)],
  ]);

  tryOut(root, files, order, base);
  // Something nobody of this order made may lie there. Then nothing at all is written.
  const there = fs.existsSync(join(root, folder)) ? fs.readdirSync(join(root, folder)) : [];
  const strange = there.find((name) => !files.has(`${folder}/${name}`) && !name.endsWith(".tmp"));
  if (strange) refuse(`${folder}: holds another order`);
  for (const [path, text] of files) isThere(root, path, text);
  for (const [path, text] of files) keep(root, path, text);
  return {
    requestId: next, order: `${folder}/order.json`, files: [...files.keys()],
    open: entries.filter(({ kind }) => kind === "open").map(({ asked }) => asked.id), covers,
  };
}
