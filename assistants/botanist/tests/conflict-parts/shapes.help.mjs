// The rules, the answers and the short form of the results. Written by hand from the card.
// Shapes that the card leaves open stand only here.
import { createHash } from "node:crypto";

export const sum = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const name = ({ a, b }) => `${a}/${b}`;
const names = (list) => list.map(name).sort();

// ---------- the record of evidence ----------
export const duty = (id, by, under, words) => ({ id, kind: "duty", by, under, words });
export const limit = (id, by, under, words) => ({ id, kind: "limit", by, under, words });
export const says = (text, ref) => [{ text, ref }];
export const row = (id, serves, action, effect, more = {}) => ({
  id, kind: "duty", serves, under: [], actor: says("The Archivist", "about"), trigger: [], effect: says(effect, serves), action, target: [], grant: [], needs: [],
  test: "One sees it.", note: [], place: null, scope: "granted", state: "ready", waitsFor: null, owner: null, resumeAt: null, ...more,
});
const place = (text, ref) => ({ name: "target", when: "design", type: "path", provider: "", from: says(text, ref) });
export const WORLD = {
  duties: [
    duty("D1", "owner", [], "Answer questions about the notes"),
    duty("D2", "owner", ["When a meeting ends"], "Save the notes in the project folder"),
    duty("D3", "gardener", [], "Send Dana a summary"),
    duty("D4", "owner", [], "Read the calendar"),
  ],
  rows: [
    row("R1", "D1", "answer", "Answer questions about the notes"),
    row("R2", "D2", "write", "Save the notes", { trigger: says("When a meeting ends", "D2"), target: says("the project folder", "D2"), needs: [place("docs/notes", "s1")] }),
    row("R3", "D3", "send", "Send Dana a summary"),
    row("R4", "D4", "read", "Read the calendar", { trigger: says("every morning", "s2") }),
  ],
  limits: [limit("L1", "owner", ["Never"], "Delete a note"), limit("L2", "other", [], "Nothing leaves the house")],
  exclusions: ["Changing other assistants"],
  open: [{ id: "O1", type: "missing-field", concerns: "goal", goesTo: "evidence" }, { id: "O3", type: "foreign-limit", concerns: "L2", goesTo: "evidence" }],
  sources: [{ id: "s1", revision: "1", sha256: "1".repeat(64), state: "verified" }, { id: "s2", revision: "1", sha256: "2".repeat(64), state: "verified" }],
};
export const ORDER = {
  about: "The Archivist",
  facts: [{ id: "K7", text: "Dana lives in the house.", source: "decision of 2026-12-20" }],
  chain: { above: "the Gardener", below: ["the Printer"] },
  grants: [{ id: "G1", action: "write", target: "docs/notes", source: "order" }],
  reader: "The Checker",
};
export const ALL = ["D1/D2", "D1/D3", "D1/L1", "D1/L2", "D1/X1", "D2/D3", "D2/D4", "D2/L1", "D2/L2", "D2/X1", "D3/D4", "D3/L1", "D3/L2", "D3/X1", "D4/L1", "D4/L2", "D4/X1"];
export const without = (id) => ALL.filter((one) => !one.split("/").includes(id));
export const withRule = (id) => ALL.filter((one) => one.split("/").includes(id));
// One duty and so many limits: that many pairs.
export const many = (limits) => ({ ...WORLD, duties: [WORLD.duties[1]], rows: [WORLD.rows[1]], open: [], denies: [], limits: Array.from({ length: limits }, (_, at) => limit(`L${at + 1}`, "owner", [], `Limit number ${at + 1}`)) });

// ---------- answers of the node ----------
const refs = (question) => question.rules.map((rule) => rule.ref);
export const SAY = {
  compatible: (q) => ({
    result: "compatible", lines: [{ ref: refs(q)[1], words: q.rules[1].text }], asks: [], note: `They go together: ${refs(q).join(" and ")}.`,
    cases: [
      { kind: "shared", situation: `Both hold for ${refs(q).join(" and ")}.`, follows: refs(q), breaks: [] },
      { kind: "forbidden", situation: `One breaks for ${refs(q).join(" and ")}.`, follows: [refs(q)[0]], breaks: [refs(q)[1]] },
    ],
  }),
  conflict: (q) => ({ result: "conflict", lines: [], cases: [{ kind: "clash", situation: `They clash: ${refs(q).join(" and ")}.`, follows: [refs(q)[0]], breaks: [refs(q)[1]] }], asks: [], note: "One of the two breaks." }),
  fact: (q) => ({ result: "fact", lines: [], cases: [], asks: [{ ref: refs(q)[0], words: q.rules[0].text }], note: "Nobody says when." }),
  // Both of these are refused by `check`.
  bad: (q) => ({ ...SAY.compatible(q), lines: [] }),
  worse: (q) => ({ ...SAY.compatible(q), note: "" }),
};
const tries = (word) => (word === "undecided" ? ["bad", "worse"] : word.split(" then "));

// ---------- one whole run ----------
// say: { "D2/L1": "conflict" }; "bad then compatible" gives two answers; everything else is compatible.
// read: true, or { "D2/L1": true | false }: what the reader answers.
export function answersFor(program, { evidence, order, say = {} }, list) {
  return list.ask.map(({ a, b, questionDigest }) => {
    const question = program.ask({ evidence, order, a, b });
    return { a, b, questionDigest, tries: tries(say[`${a}/${b}`] ?? "compatible").map((word) => SAY[word](question)) };
  });
}
export function readingsFor(_program, { order, read = {} }, list) {
  const wanted = (pair) => (typeof read === "boolean" ? read : read[name(pair)]);
  return [...list.ask, ...list.carried].filter((pair) => wanted(pair) !== undefined).map((pair) => ({ a: pair.a, b: pair.b, questionDigest: pair.questionDigest, by: order.reader ?? "gardener", holds: wanted(pair), reason: `Read ${pair.a} and ${pair.b}.` }));
}
const nothing = (parts) => parts;
export function run(program, x, previous = null, spoil = nothing) {
  const { evidence, order } = x;
  const list = program.pairs({ evidence, order, previous });
  const parts = spoil({ evidence, order, pairs: list, answers: answersFor(program, x, list), readings: readingsFor(program, x, list) }, program);
  return { list, record: program.join(parts), parts };
}

const at = (list, key, view) => Object.fromEntries(list.map((one) => [one[key], view(one)]));
const effectView = (key) => ({ lines, shared, forbidden, ...rest }) => `${rest[key]}: ${lines.map((line) => `${line.ref} "${line.words}"`).join(", ")} | ${shared.situation} | ${forbidden.situation}`;
// What stands in keeps or joins for a pair with the answer SAY.compatible.
export const entryFor = (other, words, a, b) => `${other}: ${b} "${words}" | Both hold for ${a} and ${b}. | One breaks for ${a} and ${b}.`;
// The fields the card names and the record does not have. More fields do no harm.
const FIELDS = {
  "": "station about chain reader rules limits pairs notCompared toRead asks links", rules: "id kind under text serves rows keeps joins state content", limits: "id kind under text serves content",
  pairs: "a b answer questionDigest tries reading", toRead: "a b questionDigest rules lines cases", links: "open findings", notCompared: "a b reason",
};
const missingFields = (record) => Object.entries(FIELDS).flatMap(([list, fields]) => (list ? record[list] : [record]).flatMap((one) => fields.split(" ").filter((field) => !Object.hasOwn(one, field)).map((field) => `${list} ${field}`)));
// The record in a short form. Every list is sorted, because the card names no order.
export function view(record) {
  const gardener = record.asks.filter((one) => one.to === "gardener");
  const findings = new Map(gardener.flatMap((one) => one.pairs).map((pair) => [pair.id, pair.rules.join("/")]));
  return {
    pairs: Object.fromEntries(record.pairs.map((pair) => [name(pair), pair.answer]).sort()),
    count: record.pairs.length,
    toRead: names(record.toRead),
    reads: Object.fromEntries(record.toRead.map((one) => [name(one), { rules: one.rules.map((rule) => rule.text), lines: one.lines.length, cases: one.cases.map((each) => each.kind) }])),
    notCompared: record.notCompared.filter((one) => one.reason === "no-effect").map(name),
    chain: record.chain,
    ready: record.rules.filter((rule) => rule.state === "ready").map((rule) => rule.id).sort(),
    limits: at(record.limits, "id", ({ kind, under, text, serves }) => ({ kind, under, text, serves: [...serves].sort() })),
    content: at([...record.rules, ...record.limits], "id", (one) => one.content),
    equal: record.notCompared.filter((one) => one.reason === "equal").map(name),
    missing: missingFields(record),
    rules: at(record.rules, "id", (rule) => ({ serves: [...rule.serves].sort(), rows: [...rule.rows].sort(), keeps: rule.keeps.map(effectView("limit")).sort(), joins: rule.joins.map(effectView("duty")).sort(), state: rule.state, several: rule.several === true })),
    states: at(record.rules, "id", (rule) => rule.state),
    questions: gardener.length,
    gardener: Object.fromEntries(gardener.flatMap((one) => one.pairs).map((pair) => [pair.rules.join("/"), { texts: pair.texts, case: pair.case?.situation ?? null, open: pair.open, reason: pair.reason }])),
    alone: gardener.flatMap((one) => one.alone),
    evidence: Object.fromEntries(record.asks.filter((one) => one.to === "evidence").flatMap((one) => one.pairs).map((pair) => [name(pair), pair.asks])),
    notes: Object.fromEntries(record.asks.filter((one) => one.to === "evidence").flatMap((one) => one.pairs).map((pair) => [name(pair), pair.note])),
    toEvidence: record.asks.filter((one) => one.to === "evidence").length,
    links: Object.fromEntries(record.links.map((link) => [link.open, link.findings.map((id) => findings.get(id) ?? `unknown ${id}`).sort()])),
  };
}
export const listView = (list) => ({
  ask: names(list.ask), carried: names(list.carried), notCompared: list.notCompared.filter((one) => one.reason === "no-effect").map(name).sort(),
  tooMany: list.tooMany && { pairs: list.tooMany.pairs, tokens: list.tooMany.tokens, changeOnly: list.tooMany.changeOnly && names(list.tooMany.changeOnly) },
});

// ---------- what goes wrong between the programs ----------
const change = (list, wanted, how) => list.map((one) => (name(one) === wanted ? how(one) : one));
const of = (list, wanted) => list.find((one) => name(one) === wanted);
const drop = (list, wanted) => list.filter((one) => name(one) !== wanted);
export const SPOIL = {
  "nothing": nothing,
  "an answer is missing": (p) => ({ ...p, answers: drop(p.answers, "D2/L1") }),
  "an answer stands twice": (p) => ({ ...p, answers: [...p.answers, p.answers[0]] }),
  "an answer nobody asked for": (p) => ({ ...p, answers: [...p.answers, { ...p.answers[0], a: "D9" }] }),
  "the answer has the digest of another pair": (p) => ({ ...p, answers: change(p.answers, "D2/L1", (one) => ({ ...one, questionDigest: of(p.answers, "D3/L1").questionDigest })) }),
  "the whole answer of another pair under this name": (p) => ({ ...p, answers: change(p.answers, "D2/L1", (one) => ({ ...of(p.answers, "D3/L1"), a: one.a, b: one.b })) }),
  "the words of another pair under this digest": (p) => ({ ...p, answers: change(p.answers, "D2/L1", (one) => ({ ...one, tries: of(p.answers, "D3/L1").tries })) }),
  "a pair is missing with its answer": (p) => ({ ...p, pairs: { ...p.pairs, ask: drop(p.pairs.ask, "D2/L1") }, answers: drop(p.answers, "D2/L1") }),
  "a pair stands twice": (p) => ({ ...p, pairs: { ...p.pairs, ask: [...p.pairs.ask, p.pairs.ask[0]] } }),
  "a pair and its answer stand twice": (p) => ({ ...p, pairs: { ...p.pairs, ask: [...p.pairs.ask, p.pairs.ask[0]] }, answers: [...p.answers, p.answers[0]] }),
  "a pair that is not there, with its answer": (p) => ({ ...p, pairs: { ...p.pairs, ask: [...p.pairs.ask, { ...p.pairs.ask[0], a: "D9" }] }, answers: [...p.answers, { ...p.answers[0], a: "D9" }] }),
  "the pairs say that there are too many": (p) => ({ ...p, pairs: { ...p.pairs, tooMany: { pairs: 17, tokens: 51000, changeOnly: null } } }),
  "a carried pair stands twice": (p) => ({ ...p, pairs: { ...p.pairs, carried: [...p.pairs.carried, p.pairs.carried[0]] } }),
  "a pair left out is not named": (p) => ({ ...p, pairs: { ...p.pairs, notCompared: [] } }),
  "a pair is called left out instead of asked": (p) => ({ ...p, pairs: { ...p.pairs, ask: drop(p.pairs.ask, "D2/D3"), notCompared: [...p.pairs.notCompared, { a: "D2", b: "D3", reason: "no-effect" }] }, answers: drop(p.answers, "D2/D3") }),
  "a fact came after the questions": (p) => ({ ...p, order: { ...p.order, facts: [...p.order.facts, { id: "K8", text: "Notes are paper.", source: "s9" }] } }),
  "a rule was changed after the questions": (p) => ({ ...p, evidence: { ...p.evidence, limits: [{ ...p.evidence.limits[0], words: "Delete a note or a file" }, p.evidence.limits[1]] } }),
  "a rule came after the questions": (p) => ({ ...p, evidence: { ...p.evidence, limits: [...p.evidence.limits, limit("L3", "owner", [], "Print anything")] } }),
  "a row serves a duty that is not there": (p) => ({ ...p, evidence: { ...p.evidence, rows: [...p.evidence.rows, row("R9", "D9", "write", "Write a letter")] } }),
  "somebody else reads": (p) => ({ ...p, readings: change(p.readings, "D2/L1", (one) => ({ ...one, by: "The Writer" })) }),
  "the reading has the digest of another pair": (p) => ({ ...p, readings: change(p.readings, "D2/L1", (one) => ({ ...one, questionDigest: of(p.answers, "D3/L1").questionDigest })) }),
  "a reading of a pair that is not there": (p) => ({ ...p, readings: [...p.readings, { ...p.readings[0], b: "L9" }] }),
  "a pair is read twice": (p) => ({ ...p, readings: [...p.readings, { ...p.readings[0], holds: false }] }),
  "the reading says neither yes nor no": (p) => ({ ...p, readings: change(p.readings, "D2/L1", (one) => ({ ...one, holds: "yes" })) }),
  "the reading has no reason": (p) => ({ ...p, readings: change(p.readings, "D2/L1", (one) => ({ ...one, reason: "  " })) }),
  "a clash is read as compatible": (p, program) => ({ ...p, answers: change(p.answers, "D2/L1", (one) => ({ ...one, tries: [SAY.conflict(program.ask({ evidence: p.evidence, order: p.order, a: "D2", b: "L1" }))] })) }),
  "the reading names no question": (p) => ({ ...p, readings: change(p.readings, "D2/L1", ({ questionDigest: _digest, ...one }) => one) }),
  "the reading names an empty question": (p) => ({ ...p, readings: change(p.readings, "D2/L1", (one) => ({ ...one, questionDigest: "" })) }),
  "the readings of the carried pairs name no question": (p) => ({ ...p, pairs: { ...p.pairs, carried: p.pairs.carried.map((pair) => { const { questionDigest: _digest, ...reading } = pair.reading; return { ...pair, reading }; }) } }),
  "a reading inside a carried pair has the digest of another pair": (p) => ({ ...p, pairs: { ...p.pairs, carried: change(p.pairs.carried, "D2/L1", (pair) => ({ ...pair, reading: { ...pair.reading, questionDigest: of(p.pairs.carried, "D3/L1").questionDigest } })) } }),
  "a carried pair is missing": (p) => ({ ...p, pairs: { ...p.pairs, carried: p.pairs.carried.slice(1) } }),
};

// ---------- one question for `check` ----------
export const QUESTION = {
  about: "The Archivist",
  rules: [{ ref: "D2", kind: "duty", under: ["When a meeting ends", "In the big house"], text: "Save the notes in the project folder" }, { ref: "L1", kind: "limit", under: ["Never"], text: "Delete a note" }],
  facts: [{ ref: "F1", under: [], text: "Dana lives in the house." }, { ref: "C1", under: [], text: "The Archivist works for the Gardener." }],
};
export const GOOD = SAY.compatible(QUESTION);
export const FACT = SAY.fact(QUESTION);
export const CLASH = SAY.conflict(QUESTION);
export function inWords(answer) {
  if (answer?.ok !== false || !Array.isArray(answer.faults)) return answer;
  return { ok: false, faults: answer.faults.map((fault) => `${fault?.code} ${fault?.place}`) };
}
export const SHAPE = "refused, with a fault of shape";
export const shapeView = (answer) => (answer?.ok === false && answer.faults?.some((fault) => fault?.code === "shape" && typeof fault.place === "string" && fault.place !== "") ? SHAPE : answer);
