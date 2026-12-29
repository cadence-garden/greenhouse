// Makes the record out of the pairs, the answers of the node and the answers of the reader. Everything is compared with the
// rules once more; if anything is missing, stands twice or does not belong together, there is no record.
import { digest, isRecord, isText, letters, nameOf, refuse } from "./common.mjs";
import { check } from "./check.mjs";
import { allPairs, isAuthor, questionOf, readRules } from "./rules.mjs";

// A list as a map by pair; a pair that stands twice is refused.
function byPair(list, what) {
  if (!Array.isArray(list)) refuse(`${what}: not a list`);
  const found = new Map();
  for (const one of list) {
    if (!isRecord(one)) refuse(`${what}: not a record`);
    if (found.has(nameOf(one))) refuse(`${what}: ${one.a} and ${one.b} stand twice`);
    found.set(nameOf(one), one);
  }
  return found;
}

// The one or two answers of the node: which one counts?
function resultOf(question, tries, name) {
  if (!Array.isArray(tries) || tries.length < 1 || tries.length > 2) refuse(`${name}: one or two answers are needed`);
  const first = check(question, tries[0]);
  if (first.ok) return tries.length === 1 ? first.answer : refuse(`${name}: a good answer was asked for again`);
  if (tries.length === 1) refuse(`${name}: the answer is faulty and has to be asked for once more`);
  const second = check(question, tries[1]);
  return second.ok ? second.answer : null;
}

function readingOf(reading, questionDigest, name) {
  if (reading.questionDigest !== questionDigest) refuse(`${name}: the reading belongs to another question`);
  if (typeof reading.holds !== "boolean") refuse(`${name}: the reading says neither yes nor no`);
  if (!isText(reading.reason)) refuse(`${name}: the reading has no reason`);
  if (!isText(reading.by)) refuse(`${name}: nobody has read`);
  return { by: reading.by, holds: reading.holds, reason: reading.reason };
}

// "cleared": in the small way the pairs that the look found clear, with its reason. Then nobody reads, and nothing is called ready
// that was not read. Null in the chain.
export function join({ evidence, order, pairs, answers, readings, cleared = null }) {
  const read = readRules(evidence, order);
  const { compared, notCompared } = allPairs(read);
  if (!isRecord(pairs)) refuse("no list of pairs");
  const asked = byPair(pairs.ask, "pairs.ask");
  const carried = byPair(pairs.carried, "pairs.carried");
  const held = byPair(pairs.held ?? [], "pairs.held");
  const answered = byPair(answers, "answers");
  const readNow = byPair(readings, "readings");
  const clear = byPair(cleared ?? [], "cleared");
  // The sum: exactly the pairs of these rules, each in one list.
  const isSame = (one, other) => letters([...one].sort()) === letters([...other].sort());
  if (!isSame([...asked.keys(), ...carried.keys(), ...held.keys()], compared.map(nameOf))) refuse("the pairs are not those of these rules");
  if (!isSame([...held.keys()], compared.filter(({ b }) => read.uncertain.has(b)).map(nameOf))) refuse("the held pairs are not those of these rules");
  if (!isSame([...answered.keys(), ...clear.keys()], [...asked.keys()])) refuse("the answers are not those that were asked for");
  if (!Array.isArray(pairs.notCompared) || !isSame(pairs.notCompared.map(letters), notCompared.map(letters))) refuse("the pairs left out are not those of these rules");
  for (const [name, one] of readNow) if (!asked.has(name) && !carried.has(name)) refuse(`a reading of a pair that is not there: ${one.a}, ${one.b}`);

  const done = compared.map(({ a, b }) => {
    const name = `${a}, ${b}`;
    const question = questionOf(read, a, b);
    const questionDigest = digest(question);
    // Never compared under an uncertain limit, whatever an earlier record says.
    if (held.has(nameOf({ a, b }))) return { a, b, answer: "held", questionDigest, tries: [], reading: null, question, result: null };
    const before = carried.get(nameOf({ a, b }));
    const now = answered.get(nameOf({ a, b }));
    for (const one of [before ?? asked.get(nameOf({ a, b })), now]) if (one && one.questionDigest !== questionDigest) refuse(`${name}: the question is another one today`);
    const seen = clear.get(nameOf({ a, b }));
    if (seen) return { a, b, answer: "clear", questionDigest, tries: [], reading: null, why: seen.why, question, result: null };
    const { tries } = before ?? now;
    const result = resultOf(question, tries, name);
    const fresh = readNow.get(nameOf({ a, b }));
    if (fresh && before?.reading) refuse(`${name}: read already`);
    if (fresh && fresh.by !== read.reader) refuse(`${name}: ${fresh.by} is not the reader`);
    // A carried reading belongs to the digest of its pair, compared above. A fresh one has to name its question itself.
    const given = fresh ?? (before?.reading ? { questionDigest, ...before.reading } : null);
    const reading = given ? readingOf(given, questionDigest, name) : null;
    if (reading && result?.result !== "compatible") refuse(`${name}: only a compatible pair is read`);
    if (reading && [a, b].some((id) => isAuthor(reading.by, read.byId.get(id)))) refuse(`${name}: the reader has written one of the rules`);
    const isCompatible = result?.result === "compatible";
    const answer = !result ? "undecided" : !isCompatible ? result.result : !reading ? (cleared ? "examined" : "open") : reading.holds ? "compatible" : "conflict";
    return { a, b, answer, questionDigest, tries, reading, question, result };
  });

  const { foreign } = read;
  const texts = (pair) => pair.question.rules.map(({ text }) => text);
  // A refused reading shows the case that the reader did not believe.
  const findings = done.filter(({ answer }) => answer === "conflict" || answer === "undecided").map((pair, index) => ({
    id: `C${index + 1}`, rules: [pair.a, pair.b], texts: texts(pair), case: pair.result?.cases[0] ?? null,
    open: foreign.filter(({ limit }) => limit === pair.b).map(({ id }) => id), reason: pair.reading?.reason ?? null,
  }));
  const links = foreign.map(({ id }) => ({ open: id, findings: findings.filter((one) => one.open.includes(id)).map((one) => one.id) }));
  const alone = links.filter((link) => link.findings.length === 0).map(({ open }) => open);
  const missing = done.filter(({ answer }) => answer === "fact").map(({ a, b, result }) => ({ a, b, asks: result.asks, note: result.note }));

  const rules = read.duties.map((duty) => {
    const mine = done.filter(({ a, b }) => a === duty.id || b === duty.id);
    const good = mine.filter(({ answer }) => answer === "compatible" || answer === "examined").map(({ a, b, result: { lines, cases: [shared, forbidden] } }) => ({ other: a === duty.id ? b : a, lines, shared, forbidden }));
    const isLimit = ({ other }) => read.byId.get(other).kind === "limit";
    const isStopped = mine.some(({ answer }) => answer === "conflict" || answer === "undecided") || duty.rows.some(({ state }) => state === "blocked");
    const isUnread = mine.some(({ answer }) => answer === "clear" || answer === "examined");
    const isReady = mine.every(({ answer }) => ["compatible", "examined", "clear"].includes(answer)) && duty.rows.length > 0 && duty.rows.every(({ state }) => state === "ready");
    const effects = new Set(duty.rows.map(({ effect }) => letters((Array.isArray(effect) ? effect : []).map((quote) => quote?.text))));
    return {
      id: duty.id, kind: "duty", under: duty.under, text: duty.text, serves: duty.serves, rows: duty.rows.map(({ id }) => id),
      keeps: good.filter(isLimit).map(({ other, ...entry }) => ({ limit: other, ...entry })),
      joins: good.filter((entry) => !isLimit(entry)).map(({ other, ...entry }) => ({ duty: other, ...entry })),
      state: isStopped ? "blocked" : !isReady ? "waiting" : isUnread ? "looked-through" : "ready",
      ...(effects.size > 1 ? { several: true } : {}),
      content: duty.content,
    };
  });

  return {
    station: "conflict",
    about: read.about,
    chain: read.isChainGiven ? "given" : "assumed",
    reader: read.reader,
    rules,
    limits: read.limits.map(({ id, kind, under, text, serves, content }) => ({ id, kind, under, text, serves, content })),
    pairs: done.map(({ a, b, answer, questionDigest, tries, reading, why }) => ({ a, b, answer, questionDigest, tries, reading, ...(why !== undefined && { why }) })),
    notCompared,
    toRead: done.filter(({ answer }) => answer === "open").map(({ a, b, questionDigest, question, result }) => ({ a, b, questionDigest, rules: question.rules, lines: result.lines, cases: result.cases })),
    asks: [
      ...(findings.length || alone.length ? [{ to: "gardener", pairs: findings, alone }] : []),
      ...(missing.length ? [{ to: "evidence", pairs: missing }] : []),
    ],
    links,
    ...(read.nested.length && { nested: read.nested }),
  };
}
