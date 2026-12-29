// Makes the record from an accepted answer: what is in force, what is open, what was replaced, and where everything went.
import { createHash } from "node:crypto";

export function digestOfRecord({ digest: _digest, ...rest }) {
  return createHash("sha256").update(JSON.stringify(rest)).digest("hex");
}

// Gives numbers after the highest ever given.
function numbers(highest) {
  const last = { ...highest };
  return { last, next: (letter) => `${letter}${(last[letter] += 1)}` };
}

const EMPTY = { digest: null, beneficiary: [], goal: [], duties: [], limits: [], replaced: [], undecided: [], highest: { D: 0, L: 0, O: 0 } };
const numberOf = ({ id }) => Number(id.slice(1));
const isStatement = ({ kind }) => kind === "duty" || kind === "limit";

// Who replaced whom: in this brief, and in the requests before it as far as that can still change something.
function historyOf(base, reading) {
  const byTarget = new Map(); // target -> [{ by, row, at }], the oldest first; "by" is what replaced it, "at" the place of the row
  let at = 0;
  const add = (target, by, row) => byTarget.set(target, [...(byTarget.get(target) ?? []), { by, row, at: (at += 1) }]);
  const resting = [...new Map(base.replaced.filter((row) => row.limit).map(({ limit }) => [limit.id, limit])).values()];
  const statements = new Map([...base.duties, ...base.limits, ...resting].map((one) => [one.id, one]));
  const told = []; // duties that were replaced earlier; they stand nowhere else any more
  // A withdrawal of an earlier brief has no number. Nobody can take it back by name, so it stays in force.
  const forGood = { kind: "withdrawal" };
  for (const row of base.replaced) {
    const by = row.by === null ? forGood : statements.get(row.by);
    if (row.limit) add(statements.get(row.limit.id), by, row);
    else if (base.duties.includes(by) || base.limits.includes(by)) {
      const isNamed = /^D\d+$/.test(row.ref);
      let duty = told.find((one) => one.row.ref === row.ref && one.row.words === row.words);
      if (!duty) told.push(duty = { kind: "duty", name: isNamed ? row.ref : `${row.ref} (earlier brief)`, row });
      add(duty, by, row);
    }
  }
  // What a limit replaced before it was replaced itself. It counts again as soon as the limit does.
  for (const { limit } of base.replaced) for (const id of limit?.over ?? []) {
    const by = statements.get(limit.id);
    if (!byTarget.get(statements.get(id))?.some((one) => one.by === by)) add(statements.get(id), by, { ref: id, words: statements.get(id).words, byRef: by.ref, byWords: by.words, from: "base" });
  }
  reading.forEach((entry, index) => {
    for (const { ref, words } of entry.replaces) {
      const targets = words.length ? reading.slice(0, index).filter((one) => one.ref === ref && one.words === words[0]) : [statements.get(ref)];
      for (const target of targets) add(target, entry, { ref, words: target.words, byRef: entry.ref, byWords: entry.words });
    }
  });

  const replacers = (one) => (byTarget.get(one) ?? []).map(({ by }) => by);
  const known = new Map();
  // A duty is gone once it was replaced. Everything else is out only while something in force replaces it.
  const isInForce = (one) => {
    if (!known.has(one)) known.set(one, one.kind === "duty" ? replacers(one).length === 0 : !replacers(one).some(isInForce));
    return known.get(one);
  };
  // Does something stand in its place, itself or again replaced by a duty or limit?
  const hasFollower = (one) => isInForce(one) || (isStatement(one) && replacers(one).some((by) => isStatement(by) && hasFollower(by)));
  return { byTarget, resting, told, isInForce, isLeftAlone: (one) => one.kind === "duty" && replacers(one).length > 0 && !replacers(one).some(hasFollower) };
}

export function recordOf({ order, source, passages, question, checked, attempts, nodeDigest }) {
  const base = source.base ?? EMPTY;
  const { reading, repairs } = checked;
  // Whom it is for and what for stay as they were if the answer names nothing else.
  const [beneficiary, goal] = ["beneficiary", "goal"].map((field) => (checked[field].length ? checked[field] : base[field].map((one) => ({ ...one, from: "base" }))));
  const statements = [...base.duties, ...base.limits];
  const history = historyOf(base, reading);
  const { isInForce } = history;
  const { last, next } = numbers(base.highest);
  const places = new Map(passages.map((passage) => [passage.ref, passage]));

  const fromBase = (one) => ({ ...one, from: "base" });
  const withoutOver = ({ over: _over, ...limit }) => limit;
  const duties = base.duties.filter(isInForce).map(fromBase);
  const limits = [...base.limits, ...history.resting].filter(isInForce).sort((one, other) => numberOf(one) - numberOf(other)).map((one) => fromBase(withoutOver(one)));
  const whole = new Map([...base.limits, ...history.resting].map((one) => [one, fromBase(withoutOver(one))])); // limit as it came in -> as the record holds it
  const idOf = new Map(statements.map((one) => [one, one.id])); // entry or statement -> its number, if it has one
  for (const one of history.resting) idOf.set(one, one.id);
  const became = new Map(); // entry -> its id, or what else became of it
  const number = (entry) => {
    const { by, under } = places.get(entry.ref);
    const isDuty = entry.kind === "duty";
    const statement = {
      id: next(isDuty ? "D" : "L"), kind: entry.kind, from: "brief", ref: entry.ref, by,
      under: under.map((ref) => places.get(ref).text), words: entry.words, actor: entry.actor, trigger: entry.trigger,
      ...(isDuty && { effect: entry.effect, scope: "not-checked" }),
    };
    idOf.set(entry, statement.id);
    if (!isDuty) whole.set(entry, statement);
    return statement;
  };
  for (const entry of reading) {
    if (!isInForce(entry)) { became.set(entry, "replaced"); continue; }
    if (!isStatement(entry)) { became.set(entry, entry.kind); continue; }
    (entry.kind === "duty" ? duties : limits).push(number(entry));
    became.set(entry, idOf.get(entry));
  }
  // A limit that is replaced at once gets its number after those in force: it may hold again in a later request.
  for (const entry of reading) if (entry.kind === "limit" && !isInForce(entry)) number(entry);

  // Of a limit only what is in force replaces it. It stays whole, with the limits it had replaced itself.
  const targetsOf = (one) => [...history.byTarget].filter(([target, list]) => target.kind === "limit" && list.some(({ by }) => by === one)).map(([target]) => idOf.get(target));
  const rowsOf = [...history.byTarget].flatMap(([target, list]) => {
    if (target.kind !== "limit") return list.filter(({ by, row }) => !base.replaced.includes(row) || isInForce(by));
    const limit = { ...whole.get(target), over: targetsOf(target) };
    return list.filter(({ by }) => isInForce(by)).map((one) => ({ ...one, limit }));
  });
  const replaced = rowsOf.sort((one, other) => one.at - other.at).map(({ by, row, limit }) => {
    const { ref, words, byRef, byWords, from } = row;
    return { ref, words, byRef, byWords, by: idOf.get(by) ?? null, ...(limit && { limit }), ...((from || base.replaced.includes(row)) && { from: "base" }) };
  });
  const open = [];
  const point = (type, concerns, ref, note, goesTo) => { const id = next("O"); open.push({ id, type, concerns, ref, note, goesTo }); return id; };
  for (const duty of duties) for (const field of ["actor", "trigger", "effect"]) if (duty[field].length === 0) point("missing-field", `${duty.id}.${field}`, duty.ref, null, "evidence");
  if (beneficiary.length === 0) point("missing-field", "beneficiary", null, null, "evidence");
  if (goal.length === 0) point("missing-field", "goal", null, null, "evidence");
  for (const limit of limits) if (limit.from === "base" && limit.by === "other") point("foreign-limit", limit.id, limit.ref, null, "conflict");
  for (const entry of reading) {
    if (!isInForce(entry)) continue;
    if (entry.kind === "open") became.set(entry, point("undecided", entry.ref, entry.ref, entry.note[0], "gardener"));
    if (entry.kind === "limit" && places.get(entry.ref).by === "other") point("foreign-limit", became.get(entry), entry.ref, entry.note[0] ?? null, "conflict");
  }

  const nameOf = (one) => one.name ?? one.id ?? one.ref;
  const leftAlone = (one) => (history.isLeftAlone(one) ? [`${nameOf(one)}: its replacement ${nameOf(history.byTarget.get(one).at(-1).by)} is withdrawn`] : []);
  const changed = [["beneficiary", base.beneficiary, checked.beneficiary], ["goal", base.goal, checked.goal]]
    .map(([ref, old, now]) => ({ ref, became: ["replaced"], old: old.map(({ text }) => text), new: now.map(({ text }) => text) }))
    .filter((row) => row.old.length && row.new.length && JSON.stringify(row.old) !== JSON.stringify(row.new));
  const trace = [
    ...statements.map((one) => ({ ref: one.id, became: isInForce(one) ? [one.id] : ["replaced", ...leftAlone(one)] })),
    ...history.resting.map((one) => ({ ref: one.id, became: isInForce(one) ? [one.id, `${one.id}: holds again, nothing in force replaces it`] : ["replaced"] })),
    ...history.told.filter((one) => history.isLeftAlone(one)).map((one) => ({ ref: one.name, became: ["replaced", ...leftAlone(one)] })),
    ...base.undecided.map((ref) => ({ ref, became: ["asked-before"] })),
    ...changed,
    ...passages.map(({ ref }) => ({ ref, became: [...new Set(reading.filter((entry) => entry.ref === ref).flatMap((entry) => [became.get(entry), ...leftAlone(entry)]))] })),
  ];

  const record = {
    schema: 2, requestId: order.requestId, revision: order.revision, about: order.about, source: order.brief, parent: base.digest,
    authority: order.authority, exclusions: order.exclusions, beneficiary, goal, duties, limits, open, replaced, trace,
    repairs, attempts, questionDigest: question.inputDigest, nodeDigest, highest: last,
  };
  return { ...record, digest: digestOfRecord(record) };
}