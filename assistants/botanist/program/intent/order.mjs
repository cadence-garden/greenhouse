// Reads what lies outside the unit: the packet of the Gardener, the brief and the base. Everything is compared with its sum.
// No error quotes a file, because the brief is private; JSON.parse would do so.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { check as checkFiles, seal } from "../../assistant-blocks/attachments/index.mjs";
import { isRecord, isText, onlyFields, refuse } from "./common.mjs";
import { digestOfRecord } from "./record.mjs";

const sum = (bytes) => createHash("sha256").update(bytes).digest("hex");
const isSum = (value) => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);

function jsonOf(root, { path, sha256 }, what) {
  checkFiles(root, [{ path, sha256 }]);
  const bytes = readFileSync(join(root, path));
  if (sum(bytes) !== sha256) refuse(`${what}: changed while it was read`);
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); } catch { return refuse(`${what}: no JSON`); }
}

// The order as the packet and the input give it. Brief and base are not opened here.
export function readOrder(root, input) {
  if (!isRecord(input)) refuse("start needs an input");
  onlyFields(input, ["handoff", "about", "brief", "base", "reading"], "input");
  if (!isText(input.about)) refuse("about: no text");
  const { reading } = input;
  if (reading !== null && (!isRecord(reading) || Object.hasOwn(reading, "inputDigest"))) refuse("reading: null or a finished answer without inputDigest");
  const [handoff] = seal(root, [input.handoff]);
  const packet = jsonOf(root, handoff, "packet");
  const ticket = packet?.ticket;
  const work = ticket?.workOrder;
  if (!isRecord(work) || !isRecord(ticket.intent)) refuse("packet: no work order");
  if (!isText(packet.requestId) || packet.requestId !== ticket.requestId) refuse("packet: no request ID, or two");
  if (!isText(packet.revision) || packet.revision !== work.revision) refuse("packet: no revision, or two");
  if (!isText(ticket.authority)) refuse("packet: no authority");
  const { nonGoals } = ticket.intent;
  if (!Array.isArray(nonGoals) || !nonGoals.every(isText)) refuse("packet: nonGoals is no list of texts");
  if (!Array.isArray(work.attachments)) refuse("packet: no attachments");
  const attached = (path, what) => {
    const found = work.attachments.find((one) => one?.path === path);
    if (!isText(path) || !found) refuse(`${what}: does not stand in the attachments`);
    return { path, sha256: found.sha256 };
  };
  if (work.route === "update") {
    if (input.base === null || !isSum(work.baseline)) refuse("previous record missing");
  } else if (work.route !== "create") refuse("packet: neither create nor update");
  else if (input.base !== null || (work.baseline ?? null) !== null) refuse("new work has no base");
  const order = {
    requestId: packet.requestId,
    revision: packet.revision,
    operation: work.route,
    baseline: work.baseline ?? null,
    about: input.about,
    authority: ticket.authority,
    exclusions: nonGoals,
    handoff,
    brief: attached(input.brief, "brief"),
    base: input.base === null ? null : attached(input.base, "base"),
    reading,
  };
  return { order, attachments: work.attachments };
}

function messagesOf(brief) {
  // The name of an unknown field may hold words of the brief too, so it is not named.
  if (!isRecord(brief) || Object.keys(brief).join() !== "messages" || !Array.isArray(brief.messages)) refuse("brief: exactly the list \"messages\" is expected");
  brief.messages.forEach((message, index) => {
    if (!isRecord(message) || Object.keys(message).sort().join() !== "by,text") refuse(`brief, message ${index + 1}: exactly "by" and "text" are expected`);
  });
  return brief.messages;
}

function baseOf(saved, order) {
  if (!isRecord(saved) || Object.keys(saved).sort().join() !== "digest,value" || !isRecord(saved.value)) refuse("base: no record of this unit");
  const { unit, ...record } = saved.value;
  const { digest, highest, duties, limits, open, replaced, beneficiary, goal } = record;
  if (sum(JSON.stringify(saved.value)) !== saved.digest || digestOfRecord(record) !== digest) refuse("base: its digest does not fit its content");
  // Schema 1 kept of a replaced limit only its words. Whoever goes on from there would lose it without a word.
  if (record.schema === 1) refuse("base: a record in the old form, which does not hold replaced limits as a whole; order it as new work");
  if (!isText(unit) || record.schema !== 2 || ![duties, limits, open, replaced, beneficiary, goal].every(Array.isArray)) refuse("base: no record of this unit");
  if (!["D", "L", "O"].every((letter) => Number.isInteger(highest?.[letter]) && highest[letter] >= 0)) refuse("base: no record of this unit");
  const held = new Set([...limits.map(({ id }) => id), ...replaced.map((row) => row.limit?.id)]);
  for (let number = 1; number <= highest.L; number += 1) if (!held.has(`L${number}`)) refuse(`base: the limit L${number} is missing`);
  if (digest !== order.baseline) refuse("base: another record than the baseline");
  if (record.about !== order.about) refuse("base: belongs to another assistant");
  return { digest, highest, beneficiary, goal, duties, limits, replaced, undecided: open.filter((point) => point.type === "undecided").map((point) => point.id) };
}

export function readSource(root, order) {
  return {
    messages: messagesOf(jsonOf(root, order.brief, "brief")),
    base: order.base && baseOf(jsonOf(root, order.base, "base"), order),
  };
}