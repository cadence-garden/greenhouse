// Where does every duty and limit of the brief stand, and was one lost? Computed from the records of the units, never saved.
// No file, no clock, no model.
import { createHash } from "node:crypto";

const STATIONS = ["intent", "evidence", "conflict"];
// Without one of these lists nobody can tell whether something was lost.
const LISTS = { intent: ["duties", "limits", "open"], evidence: ["duties", "limits", "rows", "exclusions"], conflict: ["rules", "limits", "pairs", "notCompared"] };
export const STILL = "Does this limit still hold beside the other?";
export const FOREIGN = "This limit does not come from you. Does it hold?";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value.trim() !== "";
const refuse = (reason) => { throw new Error(`botanist.view: ${reason}`); };
const isSame = (one, other) => JSON.stringify(one) === JSON.stringify(other);
const digestOf = ({ digest: _digest, ...record }) => createHash("sha256").update(JSON.stringify(record)).digest("hex");
const stationOf = (record) => record.station ?? "intent"; // the record of intent does not name its station
const earlierOf = (record) => (stationOf(record) === "intent" ? record.parent : record.previous) ?? null;

// The records in force. What does not fit is named; a damaged record counts as not there, except that of intent, which gives the lines.
function current(records) {
  const faults = [];
  const found = {};
  STATIONS.forEach((station, index) => {
    const fault = (what) => faults.push({ station, what });
    const mine = records.filter((record) => stationOf(record) === station);
    const digests = new Set(mine.map(({ digest }) => digest));
    const isSound = (record) => {
      if (record.digest !== digestOf(record)) { fault(`the digest of the record of ${record.requestId} does not fit its content`); return false; }
      const missing = LISTS[station].filter((field) => !Array.isArray(record[field]));
      if (missing.length) fault(`the record of ${record.requestId} has no list "${missing.join("\", \"")}"`);
      return missing.length === 0;
    };
    const sound = new Set(mine.filter(isSound));

    const below = STATIONS[index - 1];
    const belowDigests = new Set(records.filter((record) => stationOf(record) === below).map(({ digest }) => digest));
    for (const record of mine) {
      const earlier = earlierOf(record);
      if (earlier !== null && !digests.has(earlier)) fault(`the record of ${record.requestId} follows one that is not there`);
      if (below && (record.basis?.station !== below || !belowDigests.has(record.basis.digest))) fault(`the record of ${record.requestId} rests on a record of ${below} that is not there`);
    }

    const followed = new Set(mine.map(earlierOf));
    const inForce = mine.filter(({ digest }) => !followed.has(digest));
    if (inForce.length > 1) fault(`${inForce.length} records are in force: ${inForce.map(({ requestId }) => requestId).join(", ")}`);
    if (inForce.length === 0 && mine.length) fault("no record is in force: each is followed by another");
    if (station === "intent" && !mine.length) fault("there is no record");

    const [record = null] = inForce.length === 1 ? inForce : [];
    const hasLists = record && LISTS[station].every((field) => Array.isArray(record[field]));
    if (station === "intent") found.intent = hasLists ? record : null;
    else if (!record) found[station] = null;
    // Whoever rests on a record that is stale or missing is stale too.
    else if (!isRecord(found[below]) || record.basis?.digest !== found[below].digest) found[station] = "stale";
    else found[station] = sound.has(record) ? record : null;
  });
  return { ...found, faults };
}

const unique = (list) => [...new Set(list)];
const NOTHING = { waitsFor: "", owner: "" };

// What a rule waits for, from its rows and from its pairs. Null if nobody can answer it, because a question or its owner is missing.
function waiting(rule, evidence, conflict) {
  const asked = evidence.rows.filter(({ id, state }) => rule.rows.includes(id) && state !== "ready").flatMap(({ waitsFor, owner }) =>
    (waitsFor?.length ? waitsFor : [null]).map((point) => ({ question: point?.question, owner })));
  const notes = new Map(conflict.asks?.filter(({ to }) => to === "evidence").flatMap(({ pairs }) => pairs).map(({ a, b, note }) => [`${a} ${b}`, note]) ?? []);
  for (const { a, b, answer } of conflict.pairs) {
    if (a !== rule.id && b !== rule.id || ["compatible", "examined", "clear"].includes(answer)) continue;
    if (answer === "held") asked.push({ question: STILL, owner: "gardener" });
    else if (answer === "open") asked.push({ question: `Not read yet: ${a}, ${b}`, owner: conflict.reader });
    else asked.push({ question: answer === "fact" ? notes.get(`${a} ${b}`) : `Which of these two holds: ${a} or ${b}?`, owner: "gardener" });
  }
  if (!asked.length || !asked.every(({ question, owner }) => isText(question) && isText(owner))) return null;
  return { waitsFor: unique(asked.map(({ question }) => question)).join("; "), owner: unique(asked.map(({ owner }) => owner)).join("; ") };
}

// For each station after intent: is the line still there? In the last one also: does it wait?
const DUTY = {
  evidence: (duty, { evidence }) => evidence.rows.some(({ serves }) => serves === duty.id)
    && evidence.duties.some(({ id, words, by, under }) => id === duty.id && isSame([words, by, under], [duty.words, duty.by, duty.under])),
  conflict: (duty, { conflict }) => conflict.rules.some(({ serves }) => serves.includes(duty.id)),
  end(duty, { evidence, conflict }) {
    const rule = conflict.rules.find(({ serves }) => serves.includes(duty.id));
    if (rule.state === "ready" || rule.state === "looked-through") return { state: "arrived", ...NOTHING };
    const open = waiting(rule, evidence, conflict);
    return open ? { state: "waiting", ...open } : { state: "lost", ...NOTHING };
  },
};
const LIMIT = {
  evidence: (limit, { evidence }) => evidence.limits.some(({ id, words, by, under }) => id === limit.id && isSame([words, by, under], [limit.words, limit.by, limit.under])),
  conflict: (limit, { conflict }) => conflict.limits.some(({ serves, text, under }) => serves.includes(limit.id) && isSame([text, under], [limit.words, limit.under])),
  // Somebody else's limit: a pair that contradicts it asks already. Otherwise it is asked about by itself.
  end(limit, { intent, conflict }) {
    const isSettled = ({ id }) => conflict.links?.some((link) => link.open === id && link.findings.length > 0);
    const isOpen = intent.open.some((point) => point.type === "foreign-limit" && point.concerns === limit.id && !isSettled(point));
    if (conflict.nested?.some(({ inner, outer }) => inner === limit.id || outer === limit.id)) return { state: "waiting", waitsFor: isOpen ? `${FOREIGN}; ${STILL}` : STILL, owner: "gardener" };
    return isOpen ? { state: "waiting", waitsFor: FOREIGN, owner: "gardener" } : { state: "arrived", ...NOTHING };
  },
};

function lineOf(entry, kind, checks, found) {
  const line = (station, state, more = NOTHING) => ({ id: entry.id, kind, station, state, ...more });
  let reached = "intent";
  for (const station of STATIONS.slice(1)) {
    if (found[station] === null) return line(reached, "next");
    if (found[station] === "stale") return line(reached, "stale");
    if (!checks[station](entry, found)) return line(reached, "lost");
    reached = station;
  }
  const { state, ...more } = checks.end(entry, found);
  return line(reached, state, more);
}

// What serves nothing that was asked for.
function inventedIn({ intent, evidence, conflict }) {
  if (!isRecord(evidence)) return [];
  const duties = new Set(intent.duties.map(({ id }) => id));
  const limits = new Set(intent.limits.map(({ id }) => id));
  const list = [
    ...evidence.rows.filter(({ id, serves }) => !duties.has(serves) || (isRecord(conflict) && !conflict.rules.some(({ rows }) => rows.includes(id)))),
    ...evidence.limits.filter(({ id }) => !limits.has(id)),
  ];
  if (isRecord(conflict)) {
    // Limits of the order itself: its denies, or, as long as nobody has decided about them, its exclusions.
    const given = new Set([...limits, ...(evidence.denies?.map(({ id }) => id) ?? evidence.exclusions.map((_, index) => `X${index + 1}`))]);
    list.push(...conflict.rules.filter(({ serves }) => serves.some((id) => !duties.has(id))), ...conflict.limits.filter(({ serves }) => serves.some((id) => !given.has(id))));
  }
  return unique(list.map(({ id }) => id));
}

function uncomparedIn({ conflict }) {
  if (!isRecord(conflict)) return [];
  const nameOf = ({ a, b }) => JSON.stringify([a, b].sort());
  const named = new Set([...conflict.pairs, ...conflict.notCompared].map(nameOf));
  const all = conflict.rules.flatMap(({ id }, index) => [...conflict.rules.slice(index + 1), ...conflict.limits].map((other) => ({ a: id, b: other.id })));
  return all.filter((pair) => !named.has(nameOf(pair)));
}

export function view({ records, stations } = {}) {
  if (!Array.isArray(records) || !records.every(isRecord)) refuse("records: a list of records");
  if (!isSame(stations, STATIONS)) refuse(`stations: version 1 knows ${STATIONS.join(", ")}`);
  const unknown = records.find((record) => !STATIONS.includes(stationOf(record)));
  if (unknown) refuse(`records: unknown station "${unknown.station}"`);
  const { faults, ...found } = current(records);
  if (!found.intent) return { lines: [], invented: [], uncompared: [], faults };
  const lines = [...found.intent.duties.map((duty) => lineOf(duty, "duty", DUTY, found)), ...found.intent.limits.map((limit) => lineOf(limit, "limit", LIMIT, found))];
  return { lines, invented: inventedIn(found), uncompared: uncomparedIn(found), faults };
}
