// The table of botanist.evidence: what "run" needs to know about it. Two stages: each duty is taken apart into acts, then the
// proofs for each act are looked for in the sources.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";
import * as acts from "../acts/index.mjs";
import * as evidenceOf from "../evidence/index.mjs";
import { ACTS_IN_A_CALL, isWanted, PROOFS_IN_A_CALL, wayOf } from "../small-way.mjs";
import { isRecord, isSum, isText, onlyFields, refuse } from "./common.mjs";
import { nodeOf } from "./node.mjs";

const sumOf = (value) => createHash("sha256").update(value).digest("hex");
const KINDS = ["decision", "ticket", "host", "domain"];
const MARKED = ["delete", "send", "publish", "pay"];
const UNREADABLE = "The sentence could not be read in two attempts. Can it be said more simply?";

function listOf(value, place, checkEntry) {
  if (!Array.isArray(value)) refuse(`packet: ${place} is no list`);
  const ids = new Set();
  Array.from(value).forEach((entry, index) => {
    const at = `packet: ${place}[${index}]`;
    if (!isRecord(entry) || !isText(entry.id)) refuse(`${at}: no id`);
    if (ids.has(entry.id)) refuse(`${at}: the id "${entry.id}" stands twice`);
    ids.add(entry.id);
    checkEntry(entry, at);
  });
  return value;
}
const checkRight = (entry, at) => { for (const field of ["action", "target"]) if (!isText(entry[field])) refuse(`${at}: ${field} is missing`); };

// A place inside the project, written with "/": no drive, no root, no step upwards.
const isInside = (place) => isText(place) && !/^[\\/]|[:\\\0]/.test(place) && place.split("/").every((part) => part.trim() !== "" && part !== "." && part !== "..");
function checkSource(source, at) {
  onlyFields(source, ["id", "kind", "place", "revision", "sha256"], at);
  if (source.id === "duty") refuse(`${at}: no source may be called "duty"`);
  if (!KINDS.includes(source.kind)) refuse(`${at}: unknown kind`);
  if (!isInside(source.place)) refuse(`${at}: the place is not inside the project`);
  if (!isText(source.revision) || !isSum(source.sha256)) refuse(`${at}: revision or sha256 is missing`);
}

// The text of a source, only if it is the one that was named. Nothing outside the project is read, also not through a link.
function lookAt(root, { id, place, revision, sha256 }) {
  const found = (state, text = null) => ({ id, revision, sha256, state, text });
  let bytes;
  try {
    const path = realpathSync(join(root, place));
    const way = relative(realpathSync(root), path);
    if (way === ".." || way.startsWith(`..${sep}`) || isAbsolute(way) || !lstatSync(path).isFile()) return found("missing");
    bytes = readFileSync(path);
  } catch (error) {
    if (typeof error?.code !== "string") throw error;
    return found("missing");
  }
  if (sumOf(bytes) !== sha256) return found("stale");
  try {
    const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    return isText(text) ? found("verified", text) : found("missing");
  } catch { return found("missing"); }
}

const verified = (known) => known.source.filter(({ state }) => state === "verified");
const isAsked = (act) => evidenceOf.points(act).length > 0;
const keyOf = (duty, act) => `${duty.id}.${act.id}`;
const askActs = ({ basis }) => basis.duties.map((duty) => ({ key: duty.id, question: acts.ask({ about: basis.about, duty }) }));

// What the node could not read twice is held up, and the others go on.
function unread(duty, act) {
  const inDuty = (text) => ({ text, ref: duty.id });
  const texts = (list) => list.map(inDuty);
  return {
    serves: duty.id, kind: "duty", under: duty.under,
    actor: texts(act?.actor ?? []), trigger: texts(act?.trigger ?? []), effect: texts(act?.effect ?? [duty.words]),
    action: act?.action ?? "other", target: texts(act?.target ?? []), place: null, needs: [], grant: [], scope: "none",
    marked: MARKED.includes(act?.action), atRunTime: [], state: "blocked", waitsFor: [{ name: "node", question: UNREADABLE }], owner: "gardener", resumeAt: "intent",
  };
}

function rowsOf(known) {
  const { basis, fields, stages } = known;
  const grants = fields.grants ?? [];
  const answers = new Map(stages.evidence.map(({ key, result }) => [key, result]));
  return basis.duties.flatMap((duty, index) => {
    const { result } = stages.acts[index];
    if (!result.ok) return [unread(duty)];
    return result.acts.map((act) => {
      const answer = isAsked(act) ? answers.get(keyOf(duty, act)) : { ok: true, points: [] };
      if (!answer.ok) return unread(duty, act);
      const { id: _id, ...row } = evidenceOf.row({ duty, act, points: evidenceOf.points(act), answer: answer.points, grants });
      return row;
    });
  });
}

// A row of the same content keeps the id it had in the previous record. A new one gets the next number that was never given.
function numbered(rows, previous) {
  const contentOf = ({ id: _id, ...row }) => JSON.stringify(row);
  const free = new Map();
  for (const row of previous?.rows ?? []) free.set(contentOf(row), [...(free.get(contentOf(row)) ?? []), row.id]);
  let highest = previous?.highest ?? 0;
  const list = rows.map((row) => ({ id: free.get(contentOf(row))?.shift() ?? `R${(highest += 1)}`, ...row }));
  return { rows: list, highest };
}

// A question about a right names what the grant has to name, letter for letter.
const RIGHT = /^May it (\w+) (.*)\?$/s;
const OVERWRITING = /^Shall it keep the earlier version of (.*), or may it overwrite it\?$/s;
const REPLACING = /^May it replace (.*)\? The earlier version is lost, and the new one is public at once\.$/s;
function rightIn(row, { name, question }) {
  if (name !== "grant") return null;
  const placesOf = (text, actions) => actions.map((action) => ({ row: row.id, action, text }));
  const [, replaced] = REPLACING.exec(question) ?? [];
  if (replaced) return { isOverwriting: true, places: placesOf(replaced, ["delete", "publish"]) };
  const [, text] = OVERWRITING.exec(question) ?? [];
  if (text) return { isOverwriting: true, places: placesOf(text, ["delete"]) };
  const [, action, where] = RIGHT.exec(question) ?? [];
  return action ? { isOverwriting: false, places: placesOf(where, [action]) } : null;
}

function asksOf(rows, known) {
  const checked = verified(known).map(({ id }) => id);
  const single = new Map();
  const places = [];
  for (const row of rows) {
    for (const point of row.waitsFor) {
      const right = rightIn(row, point);
      if (right && !right.isOverwriting) { places.push(...right.places); continue; }
      const entry = single.get(point.question) ?? { question: point.question, rows: [], checked };
      if (!entry.rows.includes(row.id)) entry.rows.push(row.id);
      if (right) entry.places = [...(entry.places ?? []), ...right.places];
      single.set(point.question, entry);
    }
  }
  const asks = [...single.values()];
  if (places.length) asks.push({ question: "Which of these may it do?", places });
  const { exclusions } = known.basis;
  if (exclusions.length && known.fields.denies === undefined) asks.push({ question: "Do these limits hold for the job only, or for the assistant too?", exclusions });
  return asks;
}

export const evidence = {
  name: "evidence",
  version: "2",
  basis: "intent",

  // A field that is missing stays missing: "not decided" is not the same as "none".
  fields(workOrder) {
    const { grants, denies, fields = {} } = workOrder;
    if (!isRecord(fields)) refuse("packet: fields is no record");
    const { sources } = fields;
    const way = wayOf(fields, refuse);
    if (grants !== undefined) listOf(grants, "grants", checkRight);
    if (denies !== undefined) listOf(denies, "denies", checkRight);
    if (sources !== undefined) listOf(sources, "sources", checkSource);
    return Object.fromEntries(Object.entries({ grants, denies, sources, way }).filter(([, value]) => value !== undefined));
  },
  fieldsOfVersion: (fields, version) => { if (version !== "1") return fields; const { way: _way, ...rest } = fields; return rest; },
  tryOut(known) {
    const { duties, limits, exclusions, open } = known.basis;
    if (![duties, limits, exclusions, open].every(Array.isArray)) refuse("the record of intent: a list is missing");
    askActs(known);
    // In a row a quote names its duty or its source by the id alone.
    const ids = new Set(duties.map(({ id }) => id));
    const twice = (known.fields.sources ?? []).find(({ id }) => ids.has(id));
    if (twice) refuse(`packet: the source "${twice.id}" has the id of a duty`);
  },
  source: (root, { sources = [] }) => sources.map((source) => lookAt(root, source)),
  // The saved texts are those the order names, each with its sum. The files outside are not opened again.
  isSource: (saved, { sources = [] }) => Array.isArray(saved) && saved.length === sources.length && saved.every((one, index) => ["id", "revision", "sha256"].every((field) => one[field] === sources[index][field])
    && (one.state === "verified" ? isText(one.text) && sumOf(one.text) === one.sha256 : one.text === null)),

  stages: [{
    name: "acts",
    node: nodeOf("acts"),
    perCall: (known) => (isWanted(known) ? ACTS_IN_A_CALL : 1),
    questions: askActs,
    check: acts.check,
  }, {
    name: "evidence",
    node: nodeOf("evidence"),
    perCall: (known) => (isWanted(known) ? PROOFS_IN_A_CALL : 1),
    questions(known) {
      const { about, duties } = known.basis;
      const sources = verified(known);
      return duties.flatMap((duty, index) => {
        const { result } = known.stages.acts[index];
        const found = result.ok ? result.acts.filter(isAsked) : [];
        return found.map((act) => ({ key: keyOf(duty, act), question: evidenceOf.ask({ about, duty, act, sources }) }));
      });
    },
    check: evidenceOf.check,
  }],

  record(known) {
    const { basis, fields, previous, stages } = known;
    const { rows, highest } = numbered(rowsOf(known), previous);
    return {
      about: basis.about,
      duties: basis.duties.map(({ id, kind, by, under, words }) => ({ id, kind, by, under, words })),
      rows,
      limits: basis.limits,
      ...(fields.denies !== undefined && { denies: fields.denies }),
      exclusions: basis.exclusions,
      open: basis.open.filter(({ type }) => type === "foreign-limit"),
      sources: known.source.map(({ text: _text, ...source }) => source),
      rest: stages.acts.flatMap(({ key, result }) => (result.ok ? result.rest.map((text) => ({ duty: key, text })) : [])),
      asks: asksOf(rows, known),
      highest,
    };
  },
};
