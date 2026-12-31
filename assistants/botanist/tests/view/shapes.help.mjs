// Records in the forms the three units save, small enough to read. The record of `conflict` is made by the accepted program `join`,
// so its rules, pairs and questions are real ones; only the answers to the questions are prepared.
import { createHash } from "node:crypto";
import { ask, joinPairs as join, pairs } from "./units.help.mjs";

export const digestOf = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const seal = ({ digest: _digest, ...record }) => ({ ...record, digest: digestOf(record) });
export const STATIONS = ["intent", "evidence", "conflict"];
export const ABOUT = "The Archivist";
export const READER = "The Checker";
export const WHERE = "Where do the boxes stand?";
export const NOTE = "Nobody says who Dana is.";
export const FOREIGN = "This limit does not come from you. Does it hold?";

// The case of the card: D1 goes through, D2 has two acts, D3 and D4 are equal, D5 has a place nobody names, D6 contradicts L2.
export const WORDS = { D1: "Save the notes in docs/notes", D2: "Read the mail and print the list", D3: "Water the plants in the hall", D4: "Water the plants in the hall", D5: "Count the boxes", D6: "Send Dana the notes" };
const duty = (id) => ({ id, kind: "duty", from: "brief", ref: `p${id.slice(1)}`, by: "owner", under: [], words: WORDS[id], actor: [{ text: ABOUT, ref: "about" }], trigger: [], effect: [{ text: WORDS[id], ref: `p${id.slice(1)}` }], scope: "not-checked" });
export const L1 = { id: "L1", kind: "limit", from: "brief", ref: "p8", by: "owner", under: [], words: "Delete no note", actor: [], trigger: [] };
export const L2 = { id: "L2", kind: "limit", from: "brief", ref: "p10", by: "owner", under: ["Never"], words: "Send something out of the house", actor: [], trigger: [] };
export const row = (id, serves, more = {}) => ({
  id, serves, kind: "duty", under: [], actor: [{ text: ABOUT, ref: serves }], trigger: [], effect: [{ text: more.effect ?? WORDS[serves], ref: serves }], action: "write", target: [], place: null, needs: [], grant: [], scope: "not-needed", marked: false,
  state: "ready", waitsFor: [], owner: null, resumeAt: null, ...(more.asks && { state: "waiting", waitsFor: [{ name: "place", question: more.asks }], owner: more.owner ?? "gardener", resumeAt: "evidence" }),
});
const ROWS = () => [row("R1", "D1"), row("R2", "D2", { effect: "Read the mail" }), row("R3", "D2", { effect: "print the list" }), row("R4", "D3"), row("R5", "D4"), row("R6", "D5", { asks: WHERE }), row("R7", "D6")];

// The prepared answers of the node: everything goes together except the pairs named in `says`.
const quote = ({ ref, text }) => ({ ref, words: text });
const together = ({ rules: [a, b] }) => ({ result: "compatible", lines: [quote(b)], asks: [], note: `${a.ref} and ${b.ref} go together.`, cases: [{ kind: "shared", situation: "Both hold.", follows: [a.ref, b.ref], breaks: [] }, { kind: "forbidden", situation: "One breaks.", follows: [a.ref], breaks: [b.ref] }] });
export const clash = ({ rules: [a, b] }) => ({ result: "conflict", lines: [], cases: [{ kind: "clash", situation: `${a.ref} breaks ${b.ref}.`, follows: [a.ref], breaks: [b.ref] }], asks: [], note: "One of the two breaks." });
export const lacks = ({ rules: [a] }) => ({ result: "fact", lines: [], cases: [], asks: [quote(a)], note: NOTE });

// One request: the three records, each made from the one before. `change.<station>` spoils a finished record, and the sums are made afterwards,
// so nothing but the loss itself is wrong. `conflict` is always made from the unspoiled record of `evidence`.
export function chain({ id = "job-1", duties = Object.keys(WORDS), limits = [L1, L2], rows = ROWS(), open = [], exclusions = [], denies = [], says = { "D6/L2": clash }, unread = [], before = {}, change = {} } = {}) {
  const same = (record) => record;
  const all = duties.map((one) => (typeof one === "string" ? duty(one) : one));
  const intent = seal((change.intent ?? same)({ schema: 2, requestId: id, revision: "1", about: ABOUT, source: { path: `docs/${id}.json`, sha256: "e".repeat(64) }, parent: before.intent?.digest ?? null, authority: "Change it", exclusions, beneficiary: [], goal: [], duties: all, limits, open, replaced: [], trace: [], repairs: [], attempts: 1, questionDigest: "1".repeat(64), nodeDigest: "2".repeat(64), highest: { D: 9, L: 9, O: 9 } }));
  const right = {
    schema: 1, station: "evidence", requestId: id, about: ABOUT, basis: { station: "intent", digest: intent.digest }, previous: before.evidence?.digest ?? null, duties: all.map(({ id: name, kind, by, under, words }) => ({ id: name, kind, by, under, words })), rows, limits,
    ...(denies && { denies }), exclusions, open, sources: [], rest: [], asks: [], highest: 9, nodeDigests: { acts: "3".repeat(64), evidence: "4".repeat(64) },
  };
  const evidence = seal((change.evidence ?? same)(structuredClone(right)));
  const order = { about: ABOUT, reader: READER, maxPairs: 200, facts: [], grants: [] };
  const list = pairs({ evidence: right, order, previous: null });
  const answers = list.ask.map((pair) => ({ ...pair, tries: [(says[`${pair.a}/${pair.b}`] ?? together)(ask({ evidence: right, order, a: pair.a, b: pair.b }))] }));
  const readings = answers.filter((one) => one.tries[0].result === "compatible" && !unread.includes(`${one.a}/${one.b}`)).map(({ a, b, questionDigest }) => ({ a, b, questionDigest, by: READER, holds: true, reason: "Read." }));
  const joined = join({ evidence: right, order, pairs: list, answers, readings });
  const conflict = seal((change.conflict ?? same)(structuredClone({ schema: 1, station: "conflict", requestId: id, basis: { station: "evidence", digest: evidence.digest }, previous: before.conflict?.digest ?? null, ...joined, nodeDigests: { conflict: "5".repeat(64) } })));
  return { intent, evidence, conflict };
}
export const listOf = (...requests) => requests.flatMap((one) => Object.values(one));

export const line = (id, state, station = "conflict", waitsFor = "", owner = "") => ({ id, kind: id.startsWith("L") ? "limit" : "duty", station, state, waitsFor, owner });
export const arrived = (...ids) => ids.map((id) => line(id, "arrived"));
export const IDS = [...Object.keys(WORDS), "L1", "L2"];
// The part of the answer whose words the card leaves free is looked at by itself.
export const states = (answer) => Object.fromEntries((answer?.lines ?? []).map((one) => [one?.id, `${one?.state} ${one?.station}`]));
export const CLEAN = { invented: [], uncompared: [], faults: [] };
export const rest = ({ lines: _lines, ...more } = {}) => more;
export const freeze = (value) => { if (value && typeof value === "object") { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
