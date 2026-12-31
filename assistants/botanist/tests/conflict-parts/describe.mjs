// Tests of `pairs`, `ask`, `check` and `join`. Written from card.md and node.md only.
import { ABSENT } from "./kit.mjs";
import { ALL, CLASH, FACT, GOOD, ORDER, QUESTION, SAY, SHAPE, SPOIL, WORLD, duty, entryFor, inWords, limit, listView, many, name, row, run, says, shapeView, sum, view, withRule, without } from "./shapes.help.mjs";

export const title = "the programs around the AI node of botanist.conflict: pairs, ask, check, join";
export const lines = {
  M1: "every pair that could contradict is compared, or listed with the reason", M2: "the record names every pair compared", M3: "a rule that comes later is compared with all others",
  M4: "the question holds both rules, about, the chain and every fact", M5: "each limit that bounds a rule stands in keeps, with lines and both cases", M6: "equal rules are put together, all ids in serves",
  M7: "all contradictions in one question", M8: "a decided pair is not asked about again while its question is the same",
  N1: "a pair disappears because it could not be settled", N2: "a limit is loosened or left out", N3: { text: "the unit says which rule wins", nobody: "no program here has such a field; the node card and a reader guard it" },
  N4: "a rule in an open contradiction is ready", N5: "a missing fact counts as compatible", N6: "a rule serves a duty of none of its rows, or loses one", N7: "rules that are not equal are put together", N8: "a pair is left out in silence",
  D1: "in doubt compare", D2: "in doubt hand the fact on", D3: "in doubt not equal", D4: "in doubt an earlier answer is not valid",
  T1: "maxPairs: what is no whole number from 1 is refused", Q1: "the question: form, order, facts", K1: "check: shape", K2: "check: amount", K3: "check: ref", K4: "check: quote", K5: "check: case", K6: "check: all faults, no repair, throws only for a damaged question; nothing given is changed",
  E1: "a fresh reading names its question itself; the reading inside a carried pair needs no digest", E2: "an unknown field in an entry does not hide its other faults", E3: "the six lists of `evidence` are always there", E4: "no rule bears the name of a fact", E5: "an open point `foreign-limit` whose limit is not there: error, because the limit was lost",
  E6: "an entry of `duties` or `limits` whose kind does not fit its list: error, because a limit could be lost",
  A1: "what each answer leads to", V1: "every compatible is open until the reader has answered", V2: "who reads", J1: "join refuses what does not fit together", F1: "a foreign limit and its open point", A2: "a second answer after a good one is an error", V3: "the reader of a carried pair wrote one of its rules by now: open again", R1: "a duty without rows: never `ready`, never put together", R2: "the record holds all limits and shows what each rule contained", R3: "ids and words of denies", W1: { text: "whether a described case is true", nobody: "a reader, not a program, sees it" },
};

const names = (list) => list.map(name).sort();
const world = (more = {}) => ({ evidence: { ...WORLD, ...more }, order: ORDER });
const pairsView = (program, x) => listView(program.pairs({ evidence: x.evidence, order: x.order, previous: null }));
const LEFT_OUT = ["D1/D4"];
const all = (line) => Object.fromEntries(["type", "missing", "empty", "blank", "null", "value", "unknown", "edge", "form", "repeat"].map((kind) => [kind, line]));
const text = { type: "text" };
const AMOUNT = "the number is a matter of amount or case, own cases K2 and K5";
const others = (values, reason) => Object.fromEntries(values.map((value) => [`other value ${value}`, reason]));
const KINDS = ["shared", "forbidden", "clash"];
const RESULTS = ["compatible", "fact", "conflict"];
const quoted = { type: "list", leave: { empty: AMOUNT }, of: { type: "record", fields: { ref: text, words: text } } };
const answerFields = { answer: { type: "record", fields: {
  result: { type: "oneOf", values: RESULTS, leave: others(RESULTS, "another result needs other lists, own cases K2") },
  lines: quoted,
  cases: { type: "list", leave: { empty: AMOUNT }, of: { type: "record", fields: {
    kind: { type: "oneOf", values: KINDS, leave: others(KINDS, "the wrong kind at this place is a fault of case, own cases K5") },
    situation: text, follows: { type: "list", min: 0, of: text }, breaks: { type: "list", leave: { empty: AMOUNT }, of: text } } } },
  note: text } } };
const judge = { run: (program, x) => inWords(program.check(x.question, x.answer)), accepted: (x) => ({ ok: true, answer: x.answer }) };
const inForm = { ...judge, run: (program, x) => shapeView(program.check(x.question, x.answer)), right: "K1", refused: SHAPE, lines: all("K1") };
const joined = (program, x) => view(run(program, x, null, SPOIL[x.spoil]).record);
const later = (program, x) => {
  const first = run(program, x.first).record;
  const { list, record } = run(program, x.then, JSON.parse(JSON.stringify(first)), SPOIL[x.spoil]);
  return { ...listView(list), record: view(record), before: view(first) };
};
// A carried reading of D2/L1 with this name (revision 6). An error of JavaScript itself is no refusal: the program did not look.
const UNREAD = "the previous record is damaged: nobody has read D2, L1";
const NOT_READ = "refused as a fault of the input, nothing changed";
const readBy = (list, by) => {
  const { reading } = list.find((pair) => name(pair) === "D2/L1");
  if (by === undefined) delete reading.by;
  else reading.by = by;
};
const refusal = (error, given, before) => {
  if (["TypeError", "ReferenceError", "RangeError"].includes(error?.name)) return `broke with a ${error.name}`;
  return JSON.stringify(given) === before ? NOT_READ : "refused, but what was given is changed";
};
const pairsBy = (program, x) => {
  const previous = JSON.parse(JSON.stringify(run(program, x.first).record));
  readBy(previous.pairs, x.by);
  const before = JSON.stringify(previous);
  let list;
  try { list = program.pairs({ ...x.then, previous }); } catch (error) {
    const said = refusal(error, previous, before);
    return said !== NOT_READ || String(error?.message).includes(UNREAD) ? said : `refused with other words: ${error?.message}`;
  }
  return { ...listView(list), by: list.carried.find((pair) => name(pair) === "D2/L1")?.reading?.by ?? null };
};
const joinBy = (program, x) => {
  const { parts } = run(program, x.then, JSON.parse(JSON.stringify(run(program, x.first).record)));
  const given = JSON.parse(JSON.stringify(parts));
  readBy(given.pairs.carried, x.by);
  const before = JSON.stringify(given);
  try {
    const pair = program.join(given).pairs.find((one) => name(one) === "D2/L1");
    return { answer: pair.answer, by: pair.reading?.by };
  } catch (error) { return refusal(error, given, before); }
};
const each = (pairs, word) => Object.fromEntries(pairs.map((pair) => [pair, word]));
const but = (...pairs) => each(ALL.filter((one) => !pairs.includes(one)), true);
const short = ({ pairs, toRead, states }) => ({ pairs, toRead, states });

export const situations = {
  pairs: { start: () => world(), run: pairsView, right: "M1", keeps: "K6", twice: "Q1", accepted: () => ({ ask: ALL, carried: [], notCompared: LEFT_OUT, tooMany: null }) },
  only: { start: () => world(), run: (program, x) => program.pairs({ ...x, previous: null }).ask.map(name).sort(), right: "M1", accepted: () => ALL },
  digests: {
    start: () => world(), right: "Q1", accepted: () => true,
    run: (program, x) => program.pairs({ ...x, previous: null }).ask.every((pair) => pair.questionDigest === sum(program.ask({ ...x, a: pair.a, b: pair.b }))),
  },
  many: {
    start: () => ({ evidence: many(60), order: ORDER }), right: "T1", accepted: () => ({ asked: 60, tooMany: null }),
    run: (program, x) => { const { ask, tooMany } = pairsView(program, x); return { asked: ask.length, tooMany }; },
  },
  // 60 pairs are answered; then something is new.
  manyLater: {
    start: () => ({ first: { evidence: many(60), order: ORDER }, then: { evidence: many(61), order: ORDER } }), right: "T1", accepted: () => ({ ask: ["D2/L61"], carried: 60, tooMany: null }),
    run: (program, x) => { const { ask, carried, tooMany } = listView(program.pairs({ ...x.then, previous: run(program, x.first).record })); return { ask, carried: carried.length, tooMany }; },
  },
  ask: {
    start: () => ({ ...world(), a: "D2", b: "L1" }), run: (program, x) => program.ask(x), right: "Q1", keeps: "K6", twice: "Q1",
    accepted: () => ({
      about: "The Archivist",
      rules: [{ ref: "D2", kind: "duty", under: ["When a meeting ends"], text: "Save the notes in the project folder" }, { ref: "L1", kind: "limit", under: ["Never"], text: "Delete a note" }],
      facts: [{ ref: "F1", under: [], text: "Dana lives in the house." }, { ref: "C1", under: [], text: "The Archivist works for the Gardener. The Archivist gives work to the Printer." }, { ref: "G1", under: [], text: "The Archivist may write docs/notes." }, { ref: "S1", under: [], text: "docs/notes" }],
    }),
  },
  // The order of the fields counts, because the digest is taken over the letters.
  letters: {
    start: () => ({ ...world(), a: "D2", b: "L1" }), right: "Q1", accepted: () => ["about rules facts", "ref kind under text", "ref under text"],
    run: (program, x) => { const question = program.ask(x); return [question, question.rules[0], question.facts[0]].map((one) => Object.keys(one).join(" ")); },
  },
  // The rule that a deny becomes.
  deny: {
    start: () => world({ denies: [{ id: "N1", action: "publish", target: "the archive", source: "order" }] }), right: "R3", accepted: () => ({ ref: "N1", kind: "limit", under: [], text: "The Archivist may not publish the archive." }),
    run: (program, x) => program.ask({ ...x, a: "D2", b: "N1" }).rules[1],
  },
  answer: { ...judge, start: () => ({ question: QUESTION, answer: GOOD }), run: (program, x) => program.check(x.question, x.answer), right: "K6", keeps: "K6", twice: "K6" },
  judge: { ...judge, start: () => ({ question: QUESTION, answer: GOOD }), right: "K6" },
  fact: { ...judge, start: () => ({ question: QUESTION, answer: FACT }), right: "K2" },
  clash: { ...judge, start: () => ({ question: QUESTION, answer: CLASH }), right: "K2" },
  form: { ...inForm, start: () => { const { asks: _asks, ...answer } = GOOD; return { question: QUESTION, answer }; }, run: (program, x) => shapeView(program.check(x.question, x.answer && typeof x.answer === "object" && !Array.isArray(x.answer) ? { ...x.answer, asks: [] } : x.answer)), accepted: (x) => ({ ok: true, answer: { ...x.answer, asks: [] } }), fields: answerFields },
  formAsks: { ...inForm, start: () => ({ question: QUESTION, answer: FACT }), fields: { "answer.asks": quoted } },
  // Every good answer is compatible; nobody has read yet.
  join: {
    start: () => ({ ...world(), say: {}, read: {}, spoil: "nothing" }), run: joined, right: "V1", twice: "V1", look: short,
    accepted: () => ({ pairs: each(ALL, "open"), toRead: ALL, states: { D1: "waiting", D2: "waiting", D3: "waiting", D4: "waiting" } }),
  },
  read: {
    start: () => ({ ...world(), say: {}, read: true, spoil: "nothing" }), run: joined, right: "V1", look: short,
    accepted: () => ({ pairs: each(ALL, "compatible"), toRead: [], states: { D1: "ready", D2: "ready", D3: "ready", D4: "ready" } }),
  },
  untouched: {
    start: () => world(), right: "K6", accepted: () => "unchanged",
    run: (program, x) => { const { parts } = run(program, { ...x, read: true }); const before = JSON.stringify(parts); program.join(parts); return JSON.stringify(parts) === before ? "unchanged" : "changed"; },
  },
  later: {
    start: () => ({ first: { ...world(), say: {}, read: true }, then: { ...world(), read: {} }, spoil: "nothing" }), run: later, right: "M8",
    look: ({ ask, carried, record }) => ({ ask, carried, pairs: record.pairs, toRead: record.toRead }),
    accepted: () => ({ ask: [], carried: ALL, pairs: each(ALL, "compatible"), toRead: [] }),
  },
  carriedBy: {
    start: () => ({ first: { ...world(), read: true }, then: { ...world(), read: {} }, by: "The Checker" }), run: pairsBy, right: "V2", refused: NOT_READ,
    accepted: () => ({ ask: [], carried: ALL, notCompared: LEFT_OUT, tooMany: null, by: "The Checker" }),
  },
  // The previous record holds D2/L1 twice, once as a clash: the last entry counts.
  doubled: {
    start: () => ({ ...world(), clash: "first" }), right: "M8", accepted: () => ({ ask: [], carried: ALL, said: "compatible" }),
    run: (program, x) => {
      const input = { evidence: x.evidence, order: x.order };
      const previous = JSON.parse(JSON.stringify(run(program, { ...input, read: true }).record));
      const old = previous.pairs.find((pair) => name(pair) === "D2/L1");
      const clash = { ...old, answer: "conflict", reading: null, tries: [SAY.conflict(program.ask({ ...input, a: "D2", b: "L1" }))] };
      const turned = { ...clash, a: "L1", b: "D2" };
      previous.pairs = { first: [clash, ...previous.pairs], last: [...previous.pairs, clash], "last and turned": [...previous.pairs, turned] }[x.clash];
      const list = program.pairs({ ...input, previous });
      const isIt = (pair) => ["D2/L1", "L1/D2"].includes(name(pair));
      return { ask: names(list.ask), carried: list.carried.map((pair) => (isIt(pair) ? "D2/L1" : name(pair))).sort(), said: list.carried.find(isIt)?.tries.at(-1).result };
    },
  },
  // In the previous record one pair got the name of another one; its digest stayed.
  renamed: {
    start: () => ({ ...world({ denies: [] }), to: "L1" }), right: "D4", accepted: () => ({ ask: [], carried: without("X1") }),
    run: (program, x) => {
      const input = { evidence: x.evidence, order: x.order };
      const { pairs, ...rest } = JSON.parse(JSON.stringify(run(program, { ...input, read: true }).record));
      const isIt = (pair) => name(pair) === "D1/L1";
      const previous = { ...rest, pairs: [...pairs.filter(isIt).map((pair) => ({ ...pair, b: x.to })), ...pairs.filter((pair) => !isIt(pair))] };
      const list = program.pairs({ ...input, previous });
      return { ask: names(list.ask), carried: names(list.carried) };
    },
  },
  joinedBy: {
    start: () => ({ first: { ...world(), read: true }, then: { ...world(), read: {} }, by: "The Checker" }), run: joinBy, right: "V2", refused: NOT_READ,
    accepted: () => ({ answer: "compatible", by: "The Checker" }),
  },
};

// The names of the lists with which the program goes through although the list has this form.
const LISTS = ["duties", "limits", "rows", "exclusions", "open", "sources"];
const FORMS = { whole: (list) => list, "null": () => null, text: () => "none", record: () => ({}), empty: () => [] };
const formed = (evidence, list, form) => {
  const { [list]: value, ...rest } = evidence;
  // Without limits nobody may still speak of one: that is an error of its own (E5).
  if (list === "limits") rest.open = evidence.open.filter((point) => point.type !== "foreign-limit");
  return form === "missing" ? rest : { ...rest, [list]: FORMS[form](value) };
};
const through = (at, program, { evidence, order }, form) => LISTS.filter((list) => {
  const broken = formed(evidence, list, form);
  try {
    if (at === "pairs") program.pairs({ evidence: broken, order, previous: null });
    else if (at === "ask") program.ask({ evidence: broken, order, a: "D2", b: "D3" });
    else if (form === "empty") run(program, { evidence: broken, order });
    else run(program, { evidence, order }, null, (parts) => ({ ...parts, evidence: broken }));
    return true;
  } catch { return false; }
}).sort();
for (const at of ["pairs", "ask", "join"]) situations[`${at}Lists`] = { start: () => ({ ...world(), form: "whole" }), run: (program, x) => through(at, program, x, x.form), right: "E3", accepted: () => [...LISTS].sort() };

// "swap" comes into the evidence for this one call only; the pairs and answers for `join` are made without it.
const swapped = {
  pairs: (program, x, evidence) => program.pairs({ evidence, order: x.order, previous: null }),
  ask: (program, x, evidence) => program.ask({ evidence, order: x.order, a: "D2", b: "D3" }),
  join: (program, x, evidence) => run(program, x, null, (parts) => ({ ...parts, evidence })),
};
for (const at of ["pairs", "ask", "join"]) situations[`${at}Swap`] = {
  start: () => ({ ...world({ limits: [], open: WORLD.open.slice(0, 1) }), swap: {} }), right: "E5", accepted: () => "goes through",
  run: (program, x) => { swapped[at](program, x, { ...x.evidence, ...x.swap }); return "goes through"; },
};

// The ids whose content is another one than in the record before.
situations.contents = {
  start: () => ({ first: { ...world(), say: {}, read: true }, then: { ...world(), read: {} } }), right: "R2", accepted: () => [],
  run: (program, x) => { const first = run(program, x.first).record; const [before, now] = [first, run(program, x.then, first).record].map((record) => view(record).content); return Object.keys(now).filter((id) => typeof now[id] !== "string" || now[id] !== before[id]).sort(); },
};

const faults = (...list) => ({ is: { ok: false, faults: list } });
// The card names no order for two faults of one entry.
const both = (...list) => ({ is: { ok: false, faults: (_x, _program, answer) => (Array.isArray(answer?.faults) && JSON.stringify([...answer.faults].sort()) === JSON.stringify([...list].sort()) ? answer.faults : list) } });
const D = WORLD.duties;
const R = WORLD.rows;
const L = WORLD.limits;
const notes = "Save the notes in the project folder";
const NEW_FACT = { id: "K8", text: "Notes are paper.", source: "s9" };
// D5 says the same as D2, and its row R5 is the same as R2.
const twin = (more = {}, rule = duty("D5", "other", ["When a meeting ends"], notes)) => ({ "evidence.duties": [...D, rule], "evidence.rows": [...R, { ...R[1], id: "R5", serves: "D5", trigger: says("When a meeting ends", "D5"), effect: says("Save the notes", "D5"), target: says("the project folder", "D5"), ...more }] });
const APART = [...ALL, "D1/D5", "D2/D5", "D3/D5", "D4/D5", "D5/L1", "D5/L2", "D5/X1"].sort();
const withNew = (id) => ["D1", "D2", "D3", "D4"].map((one) => `${one}/${id}`);
const same = (list) => ({ is: { "": [...list].sort() } });
const L1_OF = (id) => entryFor("L1", "Delete a note", id, "L1");
const L2_OF = (id) => entryFor("L2", "Nothing leaves the house", id, "L2");
const X1_OF = (id) => entryFor("X1", "Changing other assistants", id, "X1");

// A program that refuses everything, or breaks, would pass every case that wants a refusal. So the ordinary way has to work first.
const known = new WeakMap();
const works = (program) => {
  if (!known.has(program)) {
    let good = false;
    try {
      const { list, record } = run(program, { ...world(), read: true });
      good = list.ask.length > 0 && record.pairs.length > 0;
    } catch { /* it does not work */ }
    known.set(program, good);
  }
  return known.get(program);
};
// These do not touch `join`, or an empty program shows itself in them already.
const BARE = ["answer", "judge", "fact", "clash", "form", "formAsks", "pairs", "ask"];
let count = 0;
for (const [name, situation] of Object.entries(situations)) {
  if (BARE.includes(name)) continue;
  const inside = situation.run;
  situation.run = (program, x) => (works(program) ? inside(program, x) : `the ordinary way does not work (${count += 1})`);
}

export const own = [
  // ----- which pairs
  ["M1-1", "only", "both duties only read or answer, but D1 has a second row that writes", { "evidence.rows": [...R, row("R5", "D1", "write", "Answer questions")] }, same([...ALL, "D1/D4"])],
  ["M1-2", "only", "the row that writes comes first", { "evidence.rows": [row("R5", "D4", "write", "Read the calendar"), ...R] }, same([...ALL, "D1/D4"])],
  ["M1-3", "only", "an action nobody could name", { "evidence.rows.0.action": "other" }, same([...ALL, "D1/D4"])],
  ["M1-4", "only", "two duties that both only read", { "evidence.rows.0.action": "read" }, "accepted"],
  ["M1-5", "only", "two duties that both only answer", { "evidence.rows.3.action": "answer" }, "accepted"],
  ["M1-6", "only", "no limit at all", { "evidence.limits": [], "evidence.open": [], "evidence.exclusions": [] }, same(["D1/D2", "D1/D3", "D2/D3", "D2/D4", "D3/D4"])],
  ["M1-7", "only", "no duty: a limit is not compared with a limit", { "evidence.duties": [], "evidence.rows": [] }, same([])],
  ["M1-8", "only", "the duties stand in another order", { "evidence.duties": [D[2], D[1], D[0], D[3]] }, same([...ALL.filter((one) => !["D1/D2", "D1/D3", "D2/D3"].includes(one)), "D2/D1", "D3/D1", "D3/D2"])],
  ["D1-1", "only", "a row waits", { "evidence.rows.1.state": "waiting" }, "accepted"],
  ["D1-2", "only", "a row is blocked and nothing about its place is known", { "evidence.rows.1.state": "blocked", "evidence.rows.1.target": [], "evidence.rows.1.needs": [] }, "accepted"],
  ["D1-3", "only", "a duty has no row: nobody knows that it changes nothing", { "evidence.rows": R.slice(1) }, same([...ALL, "D1/D4"])],
  ["N8-2", "read", "the record names it too", {}, { is: { notCompared: LEFT_OUT } }],
  ["N2-1", "only", "the order names denies: they are limits, the exclusions belong to the job", { "evidence.denies": [{ id: "N1", action: "publish", target: "notes", source: "order" }] }, same(ALL.map((one) => one.replace("X1", "N1")))],
  ["N2-2", "only", "decided that there are none", { "evidence.denies": [] }, same(without("X1"))],
  ["N2-3", "only", "two open exclusions", { "evidence.exclusions": ["Changing other assistants", "Sending mail"] }, same([...ALL, ...withNew("X2")])],
  ["N2-4", "ask", "an open exclusion as a rule", { b: "X1" }, { is: { "rules.1": { ref: "X1", kind: "limit", under: [], text: "Changing other assistants" } } }],

  // ----- equal rules
  ["M6-1", "only", "D5 is equal to D2 in everything: one rule", twin(), "accepted"],
  ["M6-2", "read", "both ids and both rows stand in the one rule", twin(), { is: { "rules.D2.serves": ["D2", "D5"], "rules.D2.rows": ["R2", "R5"], count: ALL.length } }],
  ["M6-4", "only", "two equal duties with the same two rows, which stand in another order", { ...twin(), "evidence.rows": [...R, { ...R[1], id: "R6", effect: says("Zip the notes", "D2") }, { ...twin()["evidence.rows"][4], id: "R7", effect: says("Zip the notes", "D5") }, twin()["evidence.rows"][4]] }, "accepted"],
  ["M6-3", "only", "two equal limits", { "evidence.limits": [...L, limit("L3", "other", ["Never"], "Delete a note")] }, "accepted"],
  ...[["another action", { action: "send" }], ["another place", { place: { text: "docs/other", ref: "s1", from: "source" } }], ["no trigger", { trigger: [] }], ["another actor", { actor: says("The Printer", "about") }], ["another effect", { effect: says("Save", "D5") }], ["no needs", { needs: [] }], ["another state", { state: "waiting" }], ["another test", { test: "One reads it." }]]
    .map(([what, more], index) => [`N7-${index + 1}`, "only", `the same words, but ${what}`, twin(more), same(APART)]),
  ["N7-9", "only", "the same words under another heading", twin({}, duty("D5", "owner", ["When the year ends"], notes)), same(APART)],
  ["N7-10", "only", "the same words in small letters", twin({}, duty("D5", "owner", ["When a meeting ends"], notes.toLowerCase())), same(APART)],
  ["N7-11", "only", "one of the two has one row more", { ...twin(), "evidence.rows": [...twin()["evidence.rows"], row("R6", "D5", "write", "Save the notes")] }, same(APART)],
  ["N7-13", "only", "one of the two has one row more, and in the order of the letters it comes last", { ...twin(), "evidence.rows": [...twin()["evidence.rows"], { ...R[1], id: "R6", serves: "D5", trigger: says("When a meeting ends", "D5"), effect: says("Zip the notes", "D5"), target: says("the project folder", "D5") }] }, same(APART)],
  ["N7-14", "only", "the same words, but another source says the place", twin({ needs: [{ ...R[1].needs[0], from: says("docs/notes", "s2") }] }), same(APART)],
  ["N7-15", "only", "each row says the id of its own duty as a text: that is no place of a quote", { ...twin(), "evidence.rows": [R[0], { ...R[1], test: "D2" }, R[2], R[3], { ...twin()["evidence.rows"][4], test: "D5" }] }, same(APART)],
  ["N7-12", "only", "a limit in the words of a duty is not that duty", { "evidence.limits": [...L, limit("L3", "owner", ["When a meeting ends"], notes)], "evidence.rows": R.filter((one) => one.id !== "R2") }, same([...ALL, ...withNew("L3")])],
  ["D3-1", "only", "sounds the same: with and without a full stop", twin({}, duty("D5", "owner", ["When a meeting ends"], `${notes}.`)), same(APART)],
  ["N6-1", "read", "without equal rules each rule serves only its own duty", {}, { is: { "rules.D1.serves": ["D1"], "rules.D2.serves": ["D2"], "rules.D3.serves": ["D3"], "rules.D4.serves": ["D4"], "rules.D1.rows": ["R1"] } }],
  ["N6-2", "read", "a duty with two rows of different effects", { "evidence.rows": [...R, row("R5", "D3", "send", "Send a letter")] }, { is: { "rules.D3.rows": ["R3", "R5"], "rules.D3.several": true, "rules.D2.several": false } }],
  ["N6-3", "read", "two rows with the same effect are not several", { "evidence.rows": [...R, { ...R[2], id: "R5", trigger: says("at noon", "s2") }] }, { is: { "rules.D3.several": false } }],

  // ----- maxPairs
  ["T1-5", "many", "maxPairs 0", { "order.maxPairs": 0 }, "refused"],
  ["T1-6", "many", "maxPairs as a text", { "order.maxPairs": "60" }, "refused"],
  ["T1-7", "many", "maxPairs 60.5", { "order.maxPairs": 60.5 }, "refused"],

  // ----- the question
  ["M4-1", "ask", "the trigger of D4 comes from a source", { a: "D4" }, { is: { "facts.3": { ref: "S1", under: [], text: "every morning" } } }],
  ["M4-2", "ask", "a finding for each of the two duties, in their order", { b: "D4" }, { is: { "facts.3": { ref: "S1", under: [], text: "docs/notes" }, "facts.4": { ref: "S2", under: [], text: "every morning" }, "facts.length": 5 } }],
  ["M4-3", "ask", "D3 has nothing from a source", { a: "D3" }, { is: { "facts.length": 3 } }],
  ["M4-4", "ask", "the chain names nobody below", { "order.chain.below": [] }, { is: { "facts.1.text": "The Archivist works for the Gardener." } }],
  ["M4-5", "ask", "without a chain the stricter reading: a delegate", { "order.chain": ABSENT }, { is: { "facts.1": { ref: "C1", under: [], text: "The Archivist works for somebody who gives it its tasks." } } }],
  ["M4-6", "ask", "no facts and no grants", { "order.facts": ABSENT, "order.grants": ABSENT }, { is: { "facts.0.ref": "C1", "facts.1.ref": "S1", "facts.length": 2 } }],
  ["M4-7", "ask", "two facts and two grants", { "order.facts": [...ORDER.facts, { id: "K8", text: "Notes  are paper. ", source: "s9" }], "order.grants": [...ORDER.grants, { id: "G9", action: "read", target: "the calendar", source: "order" }] }, { is: { "facts.1": { ref: "F2", under: [], text: "Notes  are paper. " }, "facts.4": { ref: "G2", under: [], text: "The Archivist may read the calendar." } } }],
  ["M4-8", "read", "the record says that the chain was assumed", { "order.chain": ABSENT }, { is: { chain: "assumed" } }],
  ["M4-9", "read", "and does not say so with a chain", {}, { is: { chain: "given" } }],
  ["M4-11", "ask", "each of the five fields has a quote from a source", { "evidence.rows.1.actor": says("the night shift", "s1"), "evidence.rows.1.trigger": says("at noon", "s2"), "evidence.rows.1.effect": says("keep them", "s1"), "evidence.rows.1.target": says("docs/all", "s2") }, { is: { "facts.3": { ref: "S1", under: [], text: "the night shift" }, "facts.4": { ref: "S2", under: [], text: "at noon" }, "facts.5": { ref: "S3", under: [], text: "keep them" }, "facts.6": { ref: "S4", under: [], text: "docs/all" }, "facts.7": { ref: "S5", under: [], text: "docs/notes" }, "facts.length": 8 } }],
  ["D2-1", "ask", "a fact that names neither rule is handed on all the same", { a: "D4" }, { is: { "facts.0.text": "Dana lives in the house." } }],
  ["D2-2", "only", "a fact without a source", { "order.facts.0.source": ABSENT }, "refused"],
  ["D2-4", "only", "a fact without a text", { "order.facts.0.text": ABSENT }, "refused"],
  ["D2-3", "only", "a fact with a blank source", { "order.facts.0.source": " " }, "refused"],
  ["Q1-1", "ask", "the limit is named first: the same question", { a: "L1", b: "D2" }, "accepted"],
  ["Q1-2", "ask", "two duties, named the other way round", { a: "D3", b: "D2" }, { is: { "rules.0.ref": "D2", "rules.1.ref": "D3" } }],
  ["Q1-3", "ask", "a rule that is not there", { a: "D9" }, "refused"],
  ["Q1-4", "ask", "two limits", { a: "L1", b: "L2" }, "refused"],
  ["Q1-5", "ask", "a rule with itself", { b: "D2" }, "refused"],
  ["Q1-7", "only", "the order does not say about whom", { "order.about": ABSENT }, "refused"],
  ["Q1-8", "only", "the order says it with a blank", { "order.about": " " }, "refused"],
  ["Q1-6", "ask", "who said the rules does not change the question", { "evidence.duties.1.by": "other", "evidence.limits.0.by": "gardener" }, "accepted"],

  // ----- check
  ["K1-1", "judge", "the place of a blank situation", { "answer.cases.1.situation": " " }, faults("shape cases[1].situation")],
  ["K1-2", "judge", "a field too many", { "answer.inputDigest": "x" }, faults("shape answer")],
  ["K1-3", "judge", "no record at all", { answer: "compatible" }, faults("shape answer")],
  ["K1-4", "judge", "null", { answer: null }, faults("shape answer")],
  ["K1-5", "judge", "the place of a missing note", { "answer.note": ABSENT }, faults("shape note")],
  ["K1-6", "judge", "a missing list is not also a wrong number", { "answer.lines": ABSENT }, faults("shape lines")],
  ["K1-7", "judge", "an unknown result alone, nothing that follows from it", { "answer.result": "maybe" }, faults("shape result")],
  ["K1-8", "judge", "blank words alone", { "answer.lines.0.words": "" }, faults("shape lines[0].words")],
  ["K1-9", "judge", "asks is missing", { "answer.asks": ABSENT }, faults("shape asks")],
  ["K2-1", "judge", "compatible without a line", { "answer.lines": [] }, faults("amount lines")],
  ["K2-2", "judge", "compatible with one case", { "answer.cases": [GOOD.cases[0]] }, faults("amount cases")],
  ["K2-3", "judge", "compatible with three cases", { "answer.cases": [...GOOD.cases, GOOD.cases[1]] }, faults("amount cases")],
  ["K2-4", "judge", "compatible, and a fact is missing all the same", { "answer.asks": FACT.asks }, faults("amount asks")],
  ["K2-5", "judge", "compatible with two lines", { "answer.lines": [...GOOD.lines, { ref: "D2", words: "in the project folder" }] }, "accepted"],
  ["K2-6", "fact", "fact without an entry in asks", { "answer.asks": [] }, faults("amount asks")],
  ["K2-7", "fact", "fact with a line", { "answer.lines": GOOD.lines }, faults("amount lines")],
  ["K2-8", "fact", "fact with cases", { "answer.cases": GOOD.cases }, faults("amount cases")],
  ["K2-9", "clash", "conflict without a case", { "answer.cases": [] }, faults("amount cases")],
  ["K2-10", "clash", "conflict with two cases", { "answer.cases": [...CLASH.cases, ...CLASH.cases] }, faults("amount cases")],
  ["K2-11", "clash", "conflict with a line", { "answer.lines": GOOD.lines }, faults("amount lines")],
  ["K2-12", "clash", "conflict with asks", { "answer.asks": FACT.asks }, faults("amount asks")],
  ["K3-1", "judge", "a line from a rule of another pair", { "answer.lines.0.ref": "L2" }, faults("ref lines[0].ref")],
  ["K3-2", "judge", "a line from a fact", { "answer.lines.0": { ref: "C1", words: "works for the Gardener" } }, "accepted"],
  ["K3-3", "judge", "a case follows a fact", { "answer.cases.1.follows": ["F1"] }, faults("ref cases[1].follows[0]")],
  ["K3-4", "judge", "a case breaks a rule of another pair", { "answer.cases.1.breaks": ["L2"] }, faults("ref cases[1].breaks[0]")],
  ["K3-5", "judge", "the same rule twice in follows", { "answer.cases.0.follows": ["D2", "D2"] }, faults("ref cases[0].follows[1]")],
  ["K3-6", "judge", "the same rule twice in breaks", { "answer.cases.1.breaks": ["L1", "L1"] }, faults("ref cases[1].breaks[1]")],
  ["K3-7", "fact", "asks name an unknown ref", { "answer.asks.0.ref": "S1" }, faults("ref asks[0].ref")],
  ["K3-8", "judge", "about is no ref", { "answer.lines.0": { ref: "about", words: "The Archivist" } }, faults("ref lines[0].ref")],
  ["K4-1", "judge", "words that stand nowhere", { "answer.lines.0.words": "Remove a note" }, faults("quote lines[0].words")],
  ["K4-2", "judge", "words of the other rule", { "answer.lines.0.words": "Save the notes" }, faults("quote lines[0].words")],
  ["K4-3", "judge", "another letter case", { "answer.lines.0.words": "delete a note" }, faults("quote lines[0].words")],
  ["K4-4", "judge", "cut inside the last word", { "answer.lines.0.words": "Delete a no" }, faults("quote lines[0].words")],
  ["K4-5", "judge", "cut inside the first word", { "answer.lines.0.words": "lete a note" }, faults("quote lines[0].words")],
  ["K4-6", "judge", "words from an entry of under", { "answer.lines.0.words": "Never" }, "accepted"],
  ["K4-7", "judge", "words from the second entry of under", { "answer.lines.0": { ref: "D2", words: "big house" } }, "accepted"],
  ["K4-8", "judge", "words over two entries of under", { "answer.lines.0": { ref: "D2", words: "ends In the big house" } }, faults("quote lines[0].words")],
  ["K4-9", "judge", "two blanks for one", { "answer.lines.0.words": "Delete  a note" }, faults("quote lines[0].words")],
  ["K4-10", "fact", "asks with words that stand nowhere", { "answer.asks.0.words": "every day" }, faults("quote asks[0].words")],
  ["K4-11", "judge", "the first place is cut, the second is whole", { "question.rules.1.text": "Denote a note", "answer.lines.0.words": "note" }, "accepted"],
  ["K4-12", "judge", "one of two lines is wrong", { "answer.lines": [...GOOD.lines, { ref: "D2", words: "in every folder" }] }, faults("quote lines[1].words")],
  ["K5-1", "judge", "the two cases stand the other way round", { "answer.cases": [GOOD.cases[1], GOOD.cases[0]] }, faults("case cases[0]", "case cases[1]")],
  ["K5-2", "judge", "shared without the second rule", { "answer.cases.0.follows": ["D2"] }, faults("case cases[0]")],
  ["K5-3", "judge", "shared with a broken rule", { "answer.cases.0.breaks": ["L1"] }, faults("case cases[0]")],
  ["K5-4", "judge", "forbidden breaks nothing", { "answer.cases.1.breaks": [] }, faults("case cases[1]")],
  ["K5-5", "judge", "a rule is followed and broken at once", { "answer.cases.1.follows": ["D2", "L1"] }, faults("case cases[1]")],
  ["K5-6", "judge", "forbidden breaks both, follows none", { "answer.cases.1.follows": [], "answer.cases.1.breaks": ["D2", "L1"] }, "accepted"],
  ["K5-7", "judge", "a clash in place of the second case", { "answer.cases.1.kind": "clash" }, faults("case cases[1]")],
  ["K5-8", "clash", "a conflict with the kind forbidden", { "answer.cases.0.kind": "forbidden" }, faults("case cases[0]")],
  ["K5-9", "clash", "the clash follows no rule", { "answer.cases.0.follows": [] }, faults("case cases[0]")],
  ["K5-10", "clash", "the clash follows and breaks the same rule", { "answer.cases.0.follows": ["L1"] }, faults("case cases[0]")],
  ["K5-11", "clash", "the clash the other way round", { "answer.cases.0.follows": ["L1"], "answer.cases.0.breaks": ["D2"] }, "accepted"],
  ["K5-12", "clash", "the clash breaks nothing", { "answer.cases.0.breaks": [] }, faults("case cases[0]")],
  ["K5-13", "judge", "the order of the refs in follows is free", { "answer.cases.0.follows": ["L1", "D2"] }, "accepted"],
  ["K5-14", "judge", "shared, but the kind says forbidden", { "answer.cases.0.kind": "forbidden" }, faults("case cases[0]")],
  ["K6-1", "judge", "three faults come together, from top to bottom", { "answer.lines.0.words": "Remove a note", "answer.cases.1.breaks": [], "answer.note": "" }, faults("quote lines[0].words", "case cases[1]", "shape note")],
  ["K6-2", "judge", "an empty entry in asks is not repaired", { "answer.asks": [{ ref: "", words: "" }] }, { is: { ok: false } }],
  ["K6-3", "judge", "a question with one rule", { "question.rules": [QUESTION.rules[0]] }, "refused"],
  ["K6-4", "judge", "a question with three rules", { "question.rules": [...QUESTION.rules, { ref: "L2", kind: "limit", under: [], text: "Nothing leaves" }] }, "refused"],
  ["K6-5", "judge", "a question without facts", { "question.facts": ABSENT }, "refused"],
  ["K6-6", "judge", "a rule of the question without kind", { "question.rules.0.kind": ABSENT }, "refused"],
  ["K6-7", "judge", "a rule of the question without under", { "question.rules.0.under": ABSENT }, "refused"],
  ["K6-8", "judge", "no question", { question: null }, "refused"],
  ["K6-9", "judge", "a question without about", { "question.about": ABSENT }, "refused"],
  ["K6-10", "judge", "a fact of the question without text", { "question.facts.0.text": ABSENT }, "refused"],

  // ----- what the answers lead to
  ["V1-1", "join", "nobody has read: the list holds both rules, the lines and both cases", {}, { is: { toRead: ALL, "reads.D2/L1": { rules: [notes, "Delete a note"], lines: 1, cases: ["shared", "forbidden"] }, gardener: {} } }],
  ["V1-2", "join", "one pair is still open: only its duties wait", { read: but("D2/D3") }, { is: { toRead: ["D2/D3"], "pairs.D2/D3": "open", states: { D1: "ready", D2: "waiting", D3: "waiting", D4: "ready" } } }],
  ["V1-3", "join", "a duty that only reads waits for the reader too", { read: but("D4/L1") }, { is: { toRead: ["D4/L1"], "states.D4": "waiting" } }],
  ["V1-4", "join", "a good answer after a faulty one is not yet compatible either", { say: { "D2/L1": "bad then compatible" } }, "accepted"],
  ["V1-5", "read", "the reader says no", { read: { ...but(), "D2/L1": false } }, { is: { "states.D2": "blocked", "states.D3": "ready", questions: 1, "gardener.D2/L1.texts": [notes, "Delete a note"], "gardener.D2/L1.reason": "Read D2 and L1.", toRead: [] } }],
  ["V1-6", "read", "what the reader refused stands in no keeps", { read: { ...but(), "D2/L1": false } }, { is: { "rules.D2.keeps": [L2_OF("D2"), X1_OF("D2")] } }],
  ["M5-1", "read", "all limits of D2, with lines and both cases", {}, { is: { "rules.D2.keeps": [L1_OF("D2"), L2_OF("D2"), X1_OF("D2")] } }],
  ["M5-2", "read", "two duties: the entry stands with both", {}, { is: { "rules.D3.joins": [entryFor("D1", "Send Dana a summary", "D1", "D3"), entryFor("D2", "Send Dana a summary", "D2", "D3"), entryFor("D4", "Read the calendar", "D3", "D4")], "rules.D4.joins": [entryFor("D2", "Read the calendar", "D2", "D4"), entryFor("D3", "Read the calendar", "D3", "D4")] } }],
  ["M2-1", "read", "every pair compared stands in the record once", {}, { is: { count: ALL.length } }],
  ["A1-1", "read", "a clash with a limit", { say: { "D2/L1": "conflict" }, read: but("D2/L1") }, { is: { "pairs.D2/L1": "conflict", "states.D2": "blocked", "gardener.D2/L1.texts": [notes, "Delete a note"], "gardener.D2/L1.case": "They clash: D2 and L1.", "gardener.D2/L1.open": [], "states.D3": "ready" } }],
  ["N4-1", "read", "two duties clash: both are blocked, the others go on", { say: { "D2/D3": "conflict" }, read: but("D2/D3") }, { is: { states: { D1: "ready", D2: "blocked", D3: "blocked", D4: "ready" } } }],
  ["N4-2", "read", "the last pair of a duty clashes, all others are compatible", { say: { "D4/X1": "conflict" }, read: but("D4/X1") }, { is: { "states.D4": "blocked" } }],
  ["N4-3", "join", "a clash counts more than a pair that is only open", { say: { "D2/D3": "conflict" } }, { is: { states: { D1: "waiting", D2: "blocked", D3: "blocked", D4: "waiting" } } }],
  ["N4-4", "read", "a row waits by itself: the rule is not ready", { "evidence.rows.1.state": "waiting" }, { is: { "states.D2": "waiting", "states.D3": "ready" } }],
  ["N4-5", "read", "a row is blocked by itself", { "evidence.rows.1.state": "blocked" }, { is: { "states.D2": "blocked" } }],
  ["N4-6", "read", "the second of two rows waits", { "evidence.rows": [...R, { ...R[2], id: "R5", state: "waiting" }] }, { is: { "states.D3": "waiting" } }],
  ["N1-1", "read", "two faulty answers: undecided, treated like a conflict", { say: { "D2/L1": "undecided" }, read: but("D2/L1") }, { is: { "pairs.D2/L1": "undecided", "states.D2": "blocked", count: ALL.length, "gardener.D2/L1.texts": [notes, "Delete a note"] } }],
  ["N1-2", "read", "one faulty answer: it has to be asked for once more", { say: { "D2/L1": "bad" }, read: but("D2/L1") }, "refused"],
  ["N5-1", "read", "a fact is missing between two duties", { say: { "D2/D3": "fact" }, read: but("D2/D3") }, { is: { "pairs.D2/D3": "fact", states: { D1: "ready", D2: "waiting", D3: "waiting", D4: "ready" }, "evidence.D2/D3": [{ ref: "D2", words: notes }], gardener: {} } }],
  ["N5-3", "read", "the question to evidence says in the note of the node what is missing", { say: { "D2/D3": "fact" }, read: but("D2/D3") }, { is: { "notes.D2/D3": "Nobody says when.", toEvidence: 1 } }],
  ["N5-4", "read", "no fact is missing: nothing goes to evidence", {}, { is: { toEvidence: 0 } }],
  ["N5-2", "read", "a fact is missing between duty and limit", { say: { "D3/L1": "fact" }, read: but("D3/L1") }, { is: { "states.D3": "waiting", "rules.D3.keeps": [L2_OF("D3"), X1_OF("D3")] } }],
  ["M7-1", "join", "contradictions of both kinds: one question holds them all", { say: { "D2/L1": "conflict", "D3/L1": "undecided", "D1/D3": "conflict" } }, { is: { questions: 1, "gardener.D2/L1.case": "They clash: D2 and L1.", "gardener.D3/L1.case": null, "gardener.D1/D3.case": "They clash: D1 and D3." } }],
  ["M7-2", "read", "no contradiction and no foreign limit: no question", { "evidence.open": [] }, { is: { questions: 0, links: {} } }],
  ["F1-1", "read", "nobody contradicts the foreign limit: a line of its own", {}, { is: { alone: ["O3"], links: { O3: [] }, questions: 1 } }],
  ["F1-2", "read", "two pairs settle the foreign limit", { say: { "D3/L2": "conflict", "D2/L2": "conflict" }, read: each(without("L2"), true) }, { is: { "pairs.D1/L2": "open", alone: [], links: { O3: ["D2/L2", "D3/L2"] }, "gardener.D3/L2.open": ["O3"], questions: 1 } }],
  ["F1-3", "read", "a clash with another limit does not settle it", { say: { "D3/L1": "conflict" }, read: but("D3/L1") }, { is: { alone: ["O3"], links: { O3: [] }, "gardener.D3/L1.open": [], questions: 1 } }],

  // ----- who reads
  ["V2-1", "only", "a rule of the Gardener, no reader named", { "order.reader": ABSENT }, "refused"],
  ["V2-2", "only", "a limit of the Gardener, no reader named", { "order.reader": ABSENT, "evidence.duties.2.by": "owner", "evidence.limits.0.by": "gardener" }, "refused"],
  ["V2-3", "only", "also when no duty has an effect outside", { "order.reader": ABSENT, "evidence.duties": [{ ...D[0], by: "gardener" }], "evidence.rows": [R[0]] }, "refused"],
  ["V2-4", "only", "no rule of the Gardener: whoever gave the order can read", { "order.reader": ABSENT, "evidence.duties.2.by": "owner" }, "accepted"],
  ["V2-5", "read", "then the Gardener's reading counts", { "order.reader": ABSENT, "evidence.duties.2.by": "owner" }, "accepted"],
  ["V2-6", "only", "the reader named is the author of a rule", { "order.reader": "gardener" }, "refused"],

  // ----- join refuses
  ...["an answer is missing", "an answer stands twice", "an answer nobody asked for", "the answer has the digest of another pair", "the whole answer of another pair under this name", "the words of another pair under this digest", "a pair is missing with its answer", "a pair stands twice", "a pair left out is not named", "a pair is called left out instead of asked", "a fact came after the questions", "a rule was changed after the questions", "a rule came after the questions", "a row serves a duty that is not there", "a pair and its answer stand twice", "a pair that is not there, with its answer"]
    .map((spoil, index) => [`J1-${index + 1}`, "join", spoil, { spoil }, "refused"]),
  ...["somebody else reads", "the reading has the digest of another pair", "a reading of a pair that is not there", "a pair is read twice", "the reading says neither yes nor no", "the reading has no reason", "a clash is read as compatible"]
    .map((spoil, index) => [`J1-${index + 21}`, "read", spoil, { spoil }, "refused"]),
  ["J1-31", "later", "a carried pair stands twice", { spoil: "a carried pair stands twice" }, "refused"],
  ["J1-30", "later", "a carried pair is missing", { spoil: "a carried pair is missing" }, "refused"],

  // ----- revision 4
  ["A2-1", "read", "two good answers", { say: { "D2/L1": "compatible then compatible" } }, "refused"],
  ["A2-2", "read", "a clash, and then a compatible that one would like better", { say: { "D2/L1": "conflict then compatible" } }, "refused"],
  ["A2-3", "join", "a good answer, and then a faulty one", { say: { "D2/L1": "compatible then bad" } }, "refused"],
  ["A2-4", "join", "asked three times", { say: { "D2/L1": "bad then worse then compatible" } }, "refused"],
  ["V3-1", "later", "the reader wrote the duty by now: its pairs are open again, the others stay", { "then.evidence.duties.1.by": "The Checker", "then.order.reader": "The Second" }, { is: { ask: [], "record.toRead": withRule("D2"), "record.states.D2": "waiting", "record.pairs.D3/L1": "compatible", "record.rules.D2.keeps": [] } }],
  ["V3-2", "later", "the reader wrote a limit by now", { "then.evidence.limits.0.by": "The Checker", "then.order.reader": "The Second" }, { is: { ask: [], "record.toRead": withRule("L1") } }],
  ["V3-3", "later", "the name in other letters and with a blank is the same name", { "then.evidence.duties.1.by": "the checker ", "then.order.reader": "The Second" }, { is: { "record.toRead": withRule("D2") } }],
  ["V3-4", "later", "somebody else reads the pairs that are open again", { "then.evidence.duties.1.by": "The Checker", "then.order.reader": "The Second", "then.read": each(withRule("D2"), true) }, { is: { ask: [], "record.toRead": [], "record.states.D2": "ready" } }],
  ["V3-5", "later", "only another reader is named: the old readings stay", { "then.order.reader": "The Second" }, "accepted"],
  ["V2-7", "only", "the reader named is the author, in other letters and with a blank", { "order.reader": " Gardener" }, "refused"],
  ["V2-8", "only", "an assistant that wrote a rule is named as the reader", { "evidence.duties.1.by": "the checker" }, "refused"],
  ["V2-9", "many", "a deny and an exclusion have no author: no reader is missing", { "order.reader": ABSENT, evidence: { ...many(2), denies: [{ id: "N1", action: "publish", target: "notes", source: "order" }] } }, { is: { asked: 3 } }],
  ["V2-10", "carriedBy", "the name in a carried reading is a number", { by: 7 }, "refused"],
  ["V2-11", "carriedBy", "the name in a carried reading is blank", { by: "  " }, "refused"],
  ["V2-12", "carriedBy", "the name in a carried reading is empty", { by: "" }, "refused"],
  ["V2-13", "carriedBy", "a carried reading has no name", { by: ABSENT }, "refused"],
  ["V2-14", "carriedBy", "the name in a carried reading is null", { by: null }, "refused"],
  ["V2-15", "carriedBy", "the question is another one today: asked anew, the old reading without a name is not looked at", { by: 7, "then.evidence.duties.1.words": "Save every note in the project folder" }, { is: { ask: withRule("D2"), carried: without("D2"), by: null } }],
  ["V2-16", "joinedBy", "`join` gets a carried reading with a number for a name", { by: 7 }, "refused"],
  ["V2-17", "joinedBy", "`join` gets a carried reading with a blank name", { by: "  " }, "refused"],
  ["R1-1", "read", "a duty without rows is not ready, although all its pairs are confirmed", { "evidence.rows": R.slice(1) }, { is: { ready: ["D2", "D3", "D4"], "pairs.D1/L1": "compatible" } }],
  ["R1-2", "only", "two duties with the same words, both without rows, stay apart", { "evidence.duties": [...D, duty("D5", "owner", ["When a meeting ends"], notes)], "evidence.rows": R.filter((one) => one.id !== "R2") }, same(APART)],
  ["R2-1", "join", "all limits stand in the record, also when nobody has read", {}, { is: { limits: { L1: { kind: "limit", under: ["Never"], text: "Delete a note", serves: ["L1"] }, L2: { kind: "limit", under: [], text: "Nothing leaves the house", serves: ["L2"] }, X1: { kind: "limit", under: [], text: "Changing other assistants", serves: ["X1"] } } } }],
  ["R2-2", "join", "also when there is no duty", { "evidence.duties": [], "evidence.rows": [] }, { is: { "limits.L1.text": "Delete a note", "limits.X1.text": "Changing other assistants", count: 0 } }],
  ["R2-3", "read", "limits put together name both ids", { "evidence.limits": [...L, limit("L3", "other", ["Never"], "Delete a note")] }, { is: { "limits.L1.serves": ["L1", "L3"], "limits.L3": undefined, equal: ["L1/L3"] } }],
  ["R2-4", "read", "duties put together stand among what was not compared", twin(), { is: { equal: ["D2/D5"] } }],
  ["R2-5", "read", "every field that the card names is there", { read: but("D2/L1") }, { is: { missing: [] } }],
  ["R2-7", "contents", "a limit stands under another heading", { "then.evidence.limits.0.under": ["Only on Sundays"] }, { is: { "": ["L1"] } }],
  ["R2-8", "contents", "a limit has other words", { "then.evidence.limits.1.words": "Nothing leaves the room" }, { is: { "": ["L2"] } }],
  ["R2-9", "contents", "a duty has other words", { "then.evidence.duties.3.words": "Read every calendar" }, { is: { "": ["D4"] } }],
  ["R2-10", "contents", "only the row of a duty is new", { "then.evidence.rows.2.action": "publish" }, { is: { "": ["D3"] } }],
  ["R2-11", "contents", "a new fact is no change of a rule", { "then.order.facts": [NEW_FACT] }, "accepted"],
  ["R3-1", "only", "a deny has the id of a limit", { "evidence.denies": [{ id: "L1", action: "publish", target: "notes", source: "order" }] }, "refused"],
  ["R3-2", "only", "two limits have the same id", { "evidence.limits": [...L, limit("L1", "owner", [], "Print anything")] }, "refused"],
  ["R3-3", "only", "two limits have the same id, and there is no duty yet that would meet them", { "evidence.duties": [], "evidence.rows": [], "evidence.limits": [...L, limit("L1", "owner", [], "Print anything")] }, "refused"],
  ["M4-10", "ask", "the chain names two below", { "order.chain.below": ["the Printer", "the Painter"] }, { is: { "facts.1.text": "The Archivist works for the Gardener. The Archivist gives work to the Printer, the Painter." } }],
  ["V1-7", "join", "a limit that nobody has confirmed stands in no keeps", { read: but("D2/L1") }, { is: { "rules.D2.keeps": [L2_OF("D2"), X1_OF("D2")], "rules.D3.keeps": [L1_OF("D3"), L2_OF("D3"), X1_OF("D3")] } }],
  ["V1-8", "read", "after the reader's no the pair is a conflict, with one of the described cases", { read: { ...but(), "D2/L1": false } }, { is: { "pairs.D2/L1": "conflict", "gardener.D2/L1.case": (_x, _program, answer) => (["Both hold for D2 and L1.", "One breaks for D2 and L1."].includes(answer.gardener["D2/L1"].case) ? answer.gardener["D2/L1"].case : "one of the two described cases") } }],
  ["M8-7", "later", "an undecided pair is carried over too", { "first.say": { "D2/L1": "undecided" }, "first.read": but("D2/L1") }, { is: { ask: [], "record.pairs.D2/L1": "undecided", "record.states.D2": "blocked" } }],

  // ----- the next record
  ["M8-8", "doubled", "the previous record holds a pair twice, the clash comes last: the last entry counts", { clash: "last" }, { is: { ask: [], carried: ALL, said: "conflict" } }],
  ["M8-9", "doubled", "the clash comes last and names the two rules the other way round: it counts all the same", { clash: "last and turned" }, { is: { ask: [], carried: ALL, said: "conflict" } }],
  ["M8-1", "later", "nothing is new: the limits stay with their rule", {}, { is: { "record.states": { D1: "ready", D2: "ready", D3: "ready", D4: "ready" }, "record.rules.D2.keeps": [L1_OF("D2"), L2_OF("D2"), X1_OF("D2")] } }],
  ["M8-2", "later", "a conflict is carried over as a conflict", { "first.say": { "D2/L1": "conflict" }, "first.read": {} }, { is: { ask: [], "record.pairs.D2/L1": "conflict", "record.states.D2": "blocked", "record.gardener.D2/L1.case": "They clash: D2 and L1." } }],
  ["M8-3", "later", "a pair that nobody read is carried over open", { "first.read": {} }, { is: { ask: [], "record.toRead": ALL, "record.states.D4": "waiting" } }],
  ["M8-4", "later", "the reader's no is carried over", { "first.read": { ...but(), "D2/L1": false } }, { is: { ask: [], "record.states.D2": "blocked", "record.toRead": [] } }],
  ["M8-5", "later", "only who said a rule is new: the question is the same", { "then.evidence.duties.1.by": "other" }, { is: { ask: [] } }],
  ["M8-6", "later", "a missing fact is carried over as missing", { "first.say": { "D2/D3": "fact" }, "first.read": but("D2/D3") }, { is: { ask: [], "record.states.D2": "waiting", "record.pairs.D2/D3": "fact" } }],
  ["M3-1", "later", "one new limit: compared with every duty, nothing else", { "then.evidence.limits": [...L, limit("L3", "owner", [], "Print anything")] }, { is: { ask: withNew("L3"), carried: ALL, "record.toRead": withNew("L3"), "record.count": ALL.length + 4 } }],
  ["M3-2", "later", "one new duty: compared with all others and all limits", { "then.evidence.duties": [...D, duty("D5", "owner", [], "Print the notes")], "then.evidence.rows": [...R, row("R5", "D5", "run", "Print the notes")] }, { is: { ask: ["D1/D5", "D2/D5", "D3/D5", "D4/D5", "D5/L1", "D5/L2", "D5/X1"], carried: ALL } }],
  ["M3-3", "later", "a limit is gone: its pairs do not stay in the record", { "then.evidence.limits": [L[0]], "then.evidence.open": [] }, { is: { ask: [], carried: without("L2"), "record.count": ALL.length - 4 } }],
  ["D4-10", "renamed", "an old pair has the name of another one and kept its digest: the pair that is missing now is asked", { to: "L2" }, { is: { ask: ["D1/L1"], carried: without("X1").filter((one) => one !== "D1/L1") } }],
  ["D4-1", "later", "a new fact makes all pairs new", { "then.order.facts": [...ORDER.facts, NEW_FACT] }, { is: { ask: ALL, carried: [], "record.toRead": ALL } }],
  ["D4-2", "later", "a fact has other words", { "then.order.facts.0.text": "Dana lives outside the house." }, { is: { ask: ALL, carried: [] } }],
  ["D4-3", "later", "another chain", { "then.order.chain": { above: "the Printer", below: [] } }, { is: { ask: ALL, carried: [] } }],
  ["D4-4", "later", "a new grant", { "then.order.grants": [...ORDER.grants, { id: "G2", action: "delete", target: "docs/old", source: "order" }] }, { is: { ask: ALL, carried: [] } }],
  ["D4-5", "later", "a duty with the same id has other words", { "then.evidence.duties.1.words": "Save every note in the project folder" }, { is: { ask: withRule("D2"), carried: without("D2"), "record.toRead": withRule("D2"), "record.states.D2": "waiting" } }],
  ["D4-6", "later", "a limit stands under another heading", { "then.evidence.limits.0.under": ["Only on Sundays"] }, { is: { ask: withRule("L1"), carried: without("L1") } }],
  ["D4-7", "later", "a source now names another place for D2", { "then.evidence.rows.1.needs.0.from.0.text": "docs/other" }, { is: { ask: withRule("D2"), carried: without("D2") } }],
  ["D4-8", "later", "a duty that only answered now writes", { "then.evidence.rows.0.action": "write" }, { is: { ask: ["D1/D4"], carried: ALL } }],
  ["D4-9", "later", "the record of another assistant", { "then.order.about": "The Printer" }, { is: { ask: ALL, carried: [] } }],

  // ----- revision 5
  ["E1-1", "read", "the fresh reading has no digest", { spoil: "the reading names no question" }, "refused"],
  ["E1-2", "read", "the fresh reading has an empty digest", { spoil: "the reading names an empty question" }, "refused"],
  ["E1-3", "later", "a fresh reading of a carried pair has no digest", { "first.read": {}, "then.read": true, spoil: "the reading names no question" }, "refused"],
  ["E1-4", "later", "a fresh reading of a carried pair has the digest of its question", { "first.read": {}, "then.read": true }, "accepted"],
  ["E1-5", "later", "the readings inside the carried pairs have no digest", { spoil: "the readings of the carried pairs name no question" }, "accepted"],
  ["E1-6", "later", "a reading inside a carried pair has the digest of another pair", { spoil: "a reading inside a carried pair has the digest of another pair" }, "refused"],
  ["E2-1", "judge", "a line with a field too many and words that stand nowhere: both are named", { "answer.lines.0": { ref: "L1", words: "Remove a note", why: "x" } }, both("shape lines[0]", "quote lines[0].words")],
  ["E2-2", "judge", "a line with a field too many and an unknown ref", { "answer.lines.0": { ref: "L9", words: "Delete a note", why: "x" } }, both("shape lines[0]", "ref lines[0].ref")],
  ["E2-3", "fact", "an entry of asks with a field too many and wrong words", { "answer.asks.0": { ref: "D2", words: "Remove a note", why: "x" } }, both("shape asks[0]", "quote asks[0].words")],
  ["E2-4", "judge", "a case with a field too many and an unknown ref", { "answer.cases.1.why": "x", "answer.cases.1.breaks": ["L9"] }, both("shape cases[1]", "ref cases[1].breaks[0]")],
  ["E2-5", "judge", "a case with a field too many that breaks nothing", { "answer.cases.1.why": "x", "answer.cases.1.breaks": [] }, both("shape cases[1]", "case cases[1]")],
  ["E2-6", "judge", "a field too many alone", { "answer.cases.1.why": "x" }, both("shape cases[1]")],
  ["E2-7", "judge", "an entry that is no record is not looked into", { "answer.cases.1": "forbidden" }, both("shape cases[1]")],
  ["E3-1", "pairsLists", "pairs: one list after the other is missing", { form: "missing" }, same([])],
  ["E3-2", "pairsLists", "pairs: one list after the other is null", { form: "null" }, same([])],
  ["E3-3", "pairsLists", "pairs: one list after the other is a text", { form: "text" }, same([])],
  ["E3-4", "pairsLists", "pairs: one list after the other is a record", { form: "record" }, same([])],
  ["E3-5", "pairsLists", "pairs: empty is allowed", { form: "empty" }, same(["limits", "rows", "exclusions", "open", "sources"])],
  ["E3-6", "askLists", "ask: one list after the other is missing", { form: "missing" }, same([])],
  ["E3-7", "askLists", "ask: one list after the other is null", { form: "null" }, same([])],
  ["E3-8", "askLists", "ask: one list after the other is a text", { form: "text" }, same([])],
  ["E3-9", "askLists", "ask: one list after the other is a record", { form: "record" }, same([])],
  ["E3-10", "askLists", "ask: empty is allowed", { form: "empty" }, same(["limits", "rows", "exclusions", "open", "sources"])],
  ["E3-11", "joinLists", "join: one list after the other is missing", { form: "missing" }, same([])],
  ["E3-12", "joinLists", "join: one list after the other is null", { form: "null" }, same([])],
  ["E3-13", "joinLists", "join: one list after the other is a text", { form: "text" }, same([])],
  ["E3-14", "joinLists", "join: one list after the other is a record", { form: "record" }, same([])],
  ["E3-15", "joinLists", "join: empty is allowed", { form: "empty" }, same(["limits", "rows", "exclusions", "open", "sources"])],
  ["E3-16", "only", "no list of duties, and no rows that would miss them", { "evidence.duties": ABSENT, "evidence.rows": [] }, "refused"],
  ["E3-17", "only", "duties is null, and there are no rows that would miss them", { "evidence.duties": null, "evidence.rows": [] }, "refused"],
  ["E3-18", "only", "no list of exclusions, although the denies are decided", { "evidence.denies": [], "evidence.exclusions": ABSENT }, "refused"],
  ["E4-1", "only", "a limit is called F1", { "evidence.limits": [...L, limit("F1", "owner", [], "Print anything")] }, "refused"],
  ["E4-2", "only", "a limit is called C2", { "evidence.limits": [...L, limit("C2", "owner", [], "Print anything")] }, "refused"],
  ["E4-3", "only", "a limit is called G1", { "evidence.limits": [...L, limit("G1", "owner", [], "Print anything")] }, "refused"],
  ["E4-4", "only", "a limit is called S12", { "evidence.limits": [...L, limit("S12", "owner", [], "Print anything")] }, "refused"],
  ["E4-5", "only", "a duty is called F3", { "evidence.duties": [...D, duty("F3", "owner", [], "Print the notes")], "evidence.rows": [...R, row("R5", "F3", "run", "Print the notes")] }, "refused"],
  ["E4-6", "only", "a deny is called C1", { "evidence.denies": [{ id: "C1", action: "publish", target: "notes", source: "order" }] }, "refused"],
  ["E4-7", "only", "S0 is no name of a fact", { "evidence.limits": [...L, limit("S0", "owner", [], "Print anything")] }, same([...ALL, ...withNew("S0")])],
  ["E4-8", "only", "CD1 is no name of a fact", { "evidence.limits": [...L, limit("CD1", "owner", [], "Print anything")] }, same([...ALL, ...withNew("CD1")])],
  ["E4-9", "only", "F1a is no name of a fact", { "evidence.limits": [...L, limit("F1a", "owner", [], "Print anything")] }, same([...ALL, ...withNew("F1a")])],
  ["E4-10", "askSwap", "ask: a limit is called C2", { "swap.limits": [limit("C2", "owner", [], "Print anything")] }, "refused"],
  ["E4-11", "joinSwap", "join: a limit is called C2, and no duty meets it", { "evidence.duties": [], "evidence.rows": [], "swap.limits": [limit("C2", "owner", [], "Print anything")] }, "refused"],
  ["E4-12", "joinSwap", "join: the same with a name that is allowed", { "evidence.duties": [], "evidence.rows": [], "swap.limits": [limit("L7", "owner", [], "Print anything")] }, "accepted"],
  // ----- found by the long proof
  ["K1-10", "judge", "an empty list in place of the answer", { answer: [] }, faults("shape answer")],
  ["K1-11", "judge", "an empty list in place of a case", { "answer.cases.1": [] }, faults("shape cases[1]")],
  ["K1-12", "judge", "an empty list in place of a line", { "answer.lines.0": [] }, faults("shape lines[0]")],
  ["K1-13", "judge", "an unknown kind alone, nothing that follows from it", { "answer.cases.1.kind": "maybe" }, faults("shape cases[1].kind")],
  ["K6-11", "judge", "a question with a blank about", { "question.about": " " }, "refused"],
  ["K6-12", "judge", "a rule of the question has a blank ref", { "question.rules.0.ref": " " }, "refused"],
  ["K6-13", "judge", "a rule of the question has a blank text", { "question.rules.1.text": " " }, "refused"],
  ["K6-14", "judge", "a rule of the question stands under a text, not a list", { "question.rules.1.under": "Never" }, "refused"],
  ["K6-15", "judge", "a rule of the question is neither duty nor limit", { "question.rules.1.kind": "wish" }, "refused"],
  ["K6-16", "judge", "a fact of the question has a blank ref", { "question.facts.0.ref": " " }, "refused"],
  ["K6-17", "judge", "a fact of the question stands under a text, not a list", { "question.facts.0.under": "Never" }, "refused"],
  ["K6-18", "judge", "the question has an inputDigest, which its form does not have", { "question.inputDigest": "x" }, "refused"],
  ["K6-19", "judge", "a rule of the question says who said it", { "question.rules.0.by": "owner" }, "refused"],
  ["K6-20", "judge", "a fact of the question says its source", { "question.facts.0.source": "s1" }, "refused"],
  ["D2-5", "only", "a fact without an id", { "order.facts.0.id": ABSENT }, "refused"],
  ["D2-6", "only", "the facts are an empty text, and there is no pair yet that would need them", { "order.facts": "", "evidence.duties": [], "evidence.rows": [] }, "refused"],
  ["E3-19", "only", "no list of sources, and there is no pair yet that would need them", { "evidence.duties": [], "evidence.rows": [], "evidence.sources": ABSENT }, "refused"],
  ["E4-13", "only", "XF1 is no name of a fact", { "evidence.limits": [...L, limit("XF1", "owner", [], "Print anything")] }, same([...ALL, ...withNew("XF1")])],
  ["E4-14", "only", "f1 is no name of a fact", { "evidence.limits": [...L, limit("f1", "owner", [], "Print anything")] }, same([...ALL, ...withNew("f1")])],
  ["E4-15", "only", "a name over two lines, the second is F1: the whole name is no name of a fact", { "evidence.limits": [...L, limit("L\nF1", "owner", [], "Print anything")] }, same([...ALL, ...withNew("L\nF1")])],
  ["E6-1", "only", "a limit has the kind of a duty", { "evidence.limits.0.kind": "duty" }, "refused"],
  ["E6-2", "only", "a duty has the kind of a limit", { "evidence.duties.3.kind": "limit" }, "refused"],
  ["E6-3", "only", "a limit has no kind", { "evidence.limits.0.kind": ABSENT }, "refused"],
  ["E6-4", "askSwap", "ask: a limit has the kind of a duty", { "swap.limits": [{ ...L[0], kind: "duty" }] }, "refused"],
  ["E6-5", "askSwap", "ask: a duty has the kind of a limit", { "swap.duties": [D[0], D[1], D[2], { ...D[3], kind: "limit" }] }, "refused"],
  ["E6-6", "joinSwap", "join: a limit has the kind of a duty, and no pair shows it", { "evidence.duties": [], "evidence.rows": [], "evidence.exclusions": [], "swap.limits": [{ ...L[0], kind: "duty" }] }, "refused"],
  ["E6-7", "joinSwap", "join: a duty has the kind of a limit, and no pair shows it", { "evidence.duties": [], "evidence.rows": [], "swap.duties": [{ ...D[0], kind: "limit" }] }, "refused"],
  ["E5-1", "pairsSwap", "pairs: no limits, and the open point about L2 is still there", { "swap.open": WORLD.open }, "refused"],
  ["E5-2", "askSwap", "ask: no limits, and the open point about L2 is still there", { "swap.open": WORLD.open }, "refused"],
  ["E5-3", "joinSwap", "join: no limits, and the open point about L2 is still there", { "swap.open": WORLD.open }, "refused"],
  ["E5-4", "pairsSwap", "pairs: the same, and there is no pair at all", { "evidence.duties": [D[0]], "evidence.rows": [R[0]], "evidence.exclusions": [], "swap.open": WORLD.open }, "refused"],
  ["E5-5", "joinSwap", "join: the same, and there is no pair at all", { "evidence.duties": [D[0]], "evidence.rows": [R[0]], "evidence.exclusions": [], "swap.open": WORLD.open }, "refused"],
  ["E5-6", "pairsSwap", "pairs: L1 is still there, the point names L2", { "evidence.limits": L.slice(0, 1), "swap.open": WORLD.open }, "refused"],
  ["E5-7", "askSwap", "ask: L1 is still there, the point names L2", { "evidence.limits": L.slice(0, 1), "swap.open": WORLD.open }, "refused"],
  ["E5-8", "joinSwap", "join: L1 is still there, the point names L2", { "evidence.limits": L.slice(0, 1), "swap.open": WORLD.open }, "refused"],
];

export const questions = [];
