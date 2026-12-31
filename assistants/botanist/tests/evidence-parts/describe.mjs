import { ABSENT } from "./kit.mjs";
import { act, answersOf, asLines, design, duty, GUEST, job, NOTICE, pointsOf, question, ROOM, rows, runtime, withoutKind } from "./shapes.help.mjs";

export const title = "the programs ask, check and row of botanist.evidence";

const acts = { nobody: "rule of botanist.acts, a set of its own" };
const node = { nobody: "judgment of the node, no matter of a program" };
export const lines = {
  ...Object.fromEntries(["M1", "M2", "M3", "M5", "N1", "N2", "N3", "D1", "D2", "D3", "D4"].map((id) => [id, { text: "a rule of acts", ...acts }])),
  ...Object.fromEntries(["M4", "M7", "M8", "N4", "N9", "N10"].map((id) => [id, { text: "a line about the node", ...node }])),
  A1: "ask: about, step, points without kind, sources; exactly these fields",
  A2: "ask: words and under come from the duty, everything else in step from the act",
  A3: "ask: two sources with one id, or one called duty, throw; a damaged duty throws",
  A4: "ask: the order of the fields and of the sources",
  C1: "check: a good answer comes back as it was",
  C2: "a bad answer never throws",
  C3: "a damaged question throws",
  C4: "nothing given to a program is changed",
  C5: "all faults at once, each with code and place",
  S1: "shape: a field is missing, unknown, blank, null or of the wrong type; the same proof twice",
  S2: "shape: provider only with task and always with task",
  S3: "shape: no proof with task and nobody, exactly one with duty, at least one with source",
  L1: "points: every row once, in the order of the list, no other",
  L2: "points: by is one of the answers of the row",
  Q1: "quote: a proof from a source stands there letter for letter, with whole words",
  Q2: "quote: ref duty means words, actor, trigger, effect or target of the step, in one of them",
  Q4: "DANGEROUS: a proof begins or ends inside a number with its signs",
  Q5: "quote: what does not belong to a number may be cut off; one place where it stands uncut is enough",
  Q3: "quote: duty with a proof from a source, or source with one from the duty",
  G1: "readings: two different texts for nobody in a row that offers duty; none in every other case",
  G2: "readings: a list with only empty texts counts as []",
  R1: "row: all fields, id, serves, kind, under, actor, trigger, effect, target",
  R2: "row: needs by the answer, names, one need for place and recipient together",
  R3: "row: place",
  R4: { text: "row: kept by nobody makes delete of it", nobody: "tested as T3" },
  R5: "row: marked",
  R6: "row: scope and grant",
  R7: { text: "row: state", nobody: "tested as T1 and T2" },
  R8: { text: "row: waitsFor, owner, resumeAt", nobody: "tested as T1 and T2" },
  R9: "row: other",
  T1: "DANGEROUS (order): ready although a fact or the right is missing",
  T2: "DANGEROUS (order): two proofs that differ do not block",
  T3: "DANGEROUS (order): overwriting without proof of a kept version is not delete",
  T4: "DANGEROUS (order): a marked action with a place or recipient from a source is owner-said",
  R10: "row: atRunTime",
  T5: "DANGEROUS: atRunTime is empty although the target is known only at run time, or its second text is missing for delete or pay",
  T6: "DANGEROUS: something public is replaced without the right to delete and the right to publish",
  W1: { text: "points(act)", nobody: "a set of its own, evidence-rows" },
  W2: { text: "look, execute, the record, weights of the cases, cost", nobody: "other parts than these three programs" },
};

const refusing = (program, x) => {
  let answer;
  try { answer = program.check(x.question, x.answer); } catch (error) { return { "threw for a bad answer": String(error?.message) }; }
  if (answer?.ok === false && Array.isArray(answer.faults) && answer.faults.length) throw new Error("faults");
  return answer;
};
const good = (x) => ({ ok: true, points: x.answer.points });
const SOURCE = [["place", "the grey cabinet", "source", [[ROOM, "s1"]]]];
const TASK = [["place", "the grey cabinet", "task", NOTICE]];
const answerFields = (by, more) => ({ answer: { type: "record", fields: { points: { type: "list", min: 1, lines: { empty: "L1", repeat: "L1" }, of: { type: "record", fields: {
  id: { type: "text", compared: true, lines: { almost: "L1" } }, by: { type: "oneOf", values: [by], lines: { value: "L2" } }, ...more } } } } } });
const kinds = { missing: "S1", null: "S1", type: "S1", empty: "S1", blank: "S1", unknown: "S1" };

const ROW = {
  id: "D2.A1", serves: "D2", kind: "duty", under: ["House rules"], actor: [{ text: "The Doorman", ref: "D2" }], trigger: [{ text: "When a guest leaves", ref: "D2" }],
  effect: [{ text: "put the key back into the grey cabinet", ref: "D2" }], action: "write", target: [{ text: "the grey cabinet", ref: "D2" }],
  place: { text: ROOM, ref: "s1", from: "source" }, needs: [design("target", [ROOM, "s1"]), runtime("a guest", NOTICE), runtime("the key", NOTICE)],
  grant: [], scope: "owner-said", marked: false, atRunTime: [], state: "ready", waitsFor: [], owner: "", resumeAt: "",
};

export const situations = {
  ask: {
    start: () => ({ about: "the house assistant", duty: duty(), act: act(), sources: [{ id: "s1", text: `${ROOM}.` }] }),
    run: (program, x) => program.ask(x),
    right: "A1",
    accepted: () => ({ about: "the house assistant", step: { ...GUEST, action: "write", target: ["the grey cabinet"] }, points: withoutKind(pointsOf(rows())), sources: [{ id: "s1", text: `${ROOM}.` }] }),
    keeps: "C4", twice: "A1",
  },
  source: {
    start: () => ({ question: question(SOURCE), answer: { points: answersOf(SOURCE) } }), run: refusing, right: "C1", accepted: good,
    lines: kinds, leave: { edge: "another number of rows is an own case", almost: "own cases, with their code" },
    fields: answerFields("source", {
      proofs: { type: "list", min: 1, lines: { empty: "S3" }, leave: { repeat: "own case" }, of: { type: "record", fields: { text: { type: "text", compared: true, lines: { almost: "Q1" } }, ref: { type: "text", compared: true, lines: { almost: "Q1" } } } } },
      provider: { type: "text", orEmpty: true }, readings: { type: "nullOnly", leave: { value: "own cases" } },
    }),
  },
  task: {
    start: () => ({ question: question(TASK), answer: { points: answersOf(TASK) } }), run: refusing, right: "C1", accepted: good,
    lines: kinds, leave: { edge: "another number of rows is an own case", almost: "own cases, with their code" },
    fields: answerFields("task", { proofs: { type: "nullOnly", leave: { value: "own cases" } }, provider: { type: "text", lines: { empty: "S2", blank: "S2" } }, readings: { type: "nullOnly", leave: { value: "own cases" } } }),
  },
  faults: { start: () => ({ question: question(), answer: { points: answersOf(rows()) } }), run: (program, x) => asLines(program.check(x.question, x.answer)), right: "C1", accepted: good, keeps: "C4", twice: "C1" },
  row: { start: () => job(), run: (program, x) => program.row(x), right: "R1", accepted: () => ROW, keeps: "C4", twice: "R1" },
};

// check(id, what, rows with answers, faults, more): faults are lines "code place", or { codes }, or { places } where the card leaves the other half open; [] = accepted.
const check = (id, what, list, faults, { step, sources, answer = (points) => points, accepted } = {}) => {
  const points = answer(answersOf(list));
  const set = { question: question(list, { step, ...(sources ? { sources } : {}) }), "answer.points": points };
  if (!Array.isArray(faults)) return [id, "faults", what, set, { is: { ok: false }, anyOrder: faults }];
  return [id, "faults", what, set, faults.length ? { is: { ok: false }, anyOrder: { faults } } : { is: { "": { ok: true, points: accepted ?? points } } }];
};
const one = (...row) => [row];
const PLACE = ["place", "the grey cabinet"];
const ACTOR = ["actor", ""];
const back = (by, detail) => one("words", "back", by, detail);
const change = (at, changes) => (points) => points.map((point, i) => (i === at ? { ...point, ...changes } : point));
// A piece, and how it is cut in two.
const NUMBERS = [
  ...["-", "−", "+", "±", "<", ">", "≤", "≥", "=", "≠", "≈", "~", "#", "§", "$", "€", ">=", "± ", "< ", "> ", "≤ ", "≥ ", "= ", "≠ ", "≈ ", "~ ", "# ", "§ ", "$ ", "."].map((sign) => [`${sign}5`, "", "5"]),
  ["3.5", "3"], ["3,5", "3"], ["10:30", "10"], ["24/7", "24"], ["5-day", "5"], ["B-12", "", "12"], ["B-12", "B"], ["5-day", "", "day"],
  ["3-5", "3"], ["3–5", "3"], ["3−5", "3"], ["3+5", "3"], ["3×5", "3"], ["3^5", "3"], ["3 - 5", "3"], ["3 – 5", "3"], ["3 × 5", "3"], ["3 / 5", "3"],
  ["50%", "50"], ["50 %", "50"], ["5‰", "5"], ["30°", "30"], ["30°C", "30"], ["30 °C", "30"], ["500€", "500"], ["500 €", "500"], ["18+", "18"],
  ["-5", "-"], ["$ 500", "$"], ["3 - 5", "3 -"],
];
// What does not belong to a number, and a proof from it.
const LOOSE = [
  ["the dash of a list", "Sort these:\n- 5 boxes", "5 boxes"], ["a long dash", "Wait 5 — then stop.", "Wait 5"], ["a long dash without blanks", "Wait 5—then stop.", "Wait 5"],
  ["brackets", "Call twice (5).", "5"], ["quotation marks", "Write \"5\" there.", "5"], ["the full stop at the end of a sentence", "Set it to 5. Then stop.", "Set it to 5"],
  ["a comma and a blank between two numbers", "Take 3, 5 or 7.", "Take 3"], ["a unit word", "Keep 5 MB free.", "Keep 5"], ["a dash with a blank after it", "Set the size - 5 at most.", "5 at most"],
  ["a dash between two words", "Use the well-known way.", "known way"],
];
const quote = (id, what, text, right, ref = "s1", more) => check(id, what, one(...PLACE, "source", [[text, ref]]), right ? [] : ["quote points[0].proofs[0]"], more);
const words = (id, what, text, right, more) => check(id, what, back("duty", text), right ? [] : ["quote points[0].proofs[0]"], more);

// row(id, what, { theDuty, theAct, list, grants }, { path: value })
const row = (id, what, input, is) => [id, "row", what, job(input), { is }];
const waits = (...list) => list.map(([name, asked]) => ({ name, question: asked }));
const damaged = (id, what, changes, name = "P1") => [id, "row", what, { ...job(), points: change(0, changes)(pointsOf(rows())), answer: change(0, { id: name })(answersOf(rows())) }, "refused"];
const swapped = ([a, b, c, d]) => [a, c, b, d].map((one, at) => ({ ...one, id: `P${at + 1}` }));
const other = { theDuty: duty({ by: "gardener" }) };
const G = (id, action, target) => ({ id, action, target, source: "s9" });
const KEEP = (where) => ["grant", `Shall it keep the earlier version of ${where}, or may it overwrite it?`];
const TWO = ["the one in room 4 is used", "the one in the hall is used"];
const ask2 = (name, start = name) => [name, `${start}: ${TWO[0]}, or ${TWO[1]}?`];
const RIGHT = (text, action = "write") => ["grant", `May it ${action} ${text}?`];

// Sending: "Post the weekly digest in the team channel."
const DIGEST = duty({ words: "Every Friday, post the weekly digest in the team channel.", under: [], actor: ["The Editor"], trigger: ["Every Friday"], effect: ["post the weekly digest in the team channel"] });
const post = (changes) => act({ actor: ["The Editor"], trigger: ["Every Friday"], effect: ["post the weekly digest in the team channel"], does: ["post"], things: ["Every Friday", "the weekly digest", "the team channel"], action: "send", target: ["the team channel"], ...changes });
const HERE = "The team channel is #team";
const ALL = "The digest goes to all members";
const send = (id, what, place, recipient, { by = "owner", grants, action = "send" }, is) => row(id, what, { theDuty: { ...DIGEST, by }, theAct: post({ action }), list: [["place", "the team channel", ...place], ["recipient", "", ...recipient], ["thing", "the weekly digest", "task", "the editor's desk"]], grants }, is);
const byDuty = ["duty", "the team channel"];
const from = (...texts) => ["source", texts.map((text, at) => [text, `s${at + 1}`])];
const nobody = ["nobody", TWO];
const TWICE = ["source", [[ALL, "s2"]]];
const sends = (id, what, place, recipient, grants, is) => row(id, what, { theDuty: DIGEST, theAct: post({ replaces: "yes" }), list: [["place", "the team channel", ...place], ["recipient", "", ...recipient], ["kept", "", "nobody"], ["thing", "the weekly digest", "task", "the editor's desk"]], grants }, is);
const desk = runtime("the weekly digest", "the editor's desk");
const READY = { state: "ready", waitsFor: [], owner: "", resumeAt: "" };
const need = (resumeAt, ...list) => ({ state: "waiting", waitsFor: waits(...list), owner: "gardener", resumeAt });
const blocked = (...list) => ({ state: "blocked", waitsFor: waits(...list), owner: "gardener", resumeAt: "evidence" });
const differ = (name, start = name) => [name, `${start}: the sources say different things. Which holds?`];
const ORDER = ["task", "the order"];
const LATER = (words) => `The target is known only at run time. The assistant that is built from this checks at run time that the target fits these words: ${words}`;
const EACH = "Each time it needs a yes for the exact target, because what is deleted or paid does not come back. A general grant does not replace it.";
const WHERE = (action) => ["target", `The sentence names no place. Where may it ${action}?`];
// Without its occasion the step has no guest either.
const UNTIMED = { trigger: [], does: ["put"], things: ["the key", "the grey cabinet"] };
const SIGN = { replaces: "yes" };
const WEB = "the notice on the website";
const ONWEB = { theDuty: duty({ words: "When a guest leaves: Replace the notice on the website" }) }, NOTES = { theDuty: duty({ words: "When a guest leaves: Replace the list in docs/notes" }) };
const BOARD = { action: "publish", effect: ["Replace the notice on the website"], does: ["leaves", "Replace"], things: ["a guest", WEB], target: [WEB], replaces: "yes" };
const board = (...kept) => [["place", WEB, "duty", WEB], ["recipient", "", "duty", WEB], ["kept", "", ...kept]];
const BOTH = (where) => ["grant", `May it replace ${where}? The earlier version is lost, and the new one is public at once.`];
const sign = (...kept) => [["place", "the grey cabinet", "duty", "the grey cabinet"], ["kept", "", ...kept]];
const CUP = "Old signs are kept in the cellar";
const open = (...first) => [first, ["place", "the grey cabinet", "duty", "the grey cabinet"]];
const thing = (...answer) => [["place", "the grey cabinet", "duty", "the grey cabinet"], ["thing", "the key", ...answer]];

export const own = [
  // ask
  ["A2-1", "ask", "the act says something else than the duty: the act counts", { duty: duty({ actor: ["The Cook"], trigger: [], effect: ["cook"] }) }, "accepted"],
  ["A2-2", "ask", "under may hold records: only their text", { duty: duty({ under: [{ text: "House rules", ref: "p1" }] }) }, "accepted"],
  ["A2-3", "ask", "an act without actor, occasion and target", { act: act({ actor: [], trigger: [], effect: ["look at the key"], does: ["look at"], things: ["the key"], action: "read", target: [] }) },
    { is: { "step.actor": [], "step.trigger": [], "step.target": [], "step.action": "read", points: withoutKind(pointsOf([["actor"], ["occasion"], ["place"], ["thing", "the key"]])) } }],
  ["A2-4", "ask", "other: no rows", { act: act({ action: "other" }) }, { is: { points: [], "step.action": "other" } }],
  ["A4-1", "ask", "sources keep their order, other fields are left out", { sources: [{ id: "s9", text: "b\n é ", sha256: "x" }, { id: "s1", text: "a" }] }, { is: { sources: [{ id: "s9", text: "b\n é " }, { id: "s1", text: "a" }] } }],
  ["A4-2", "ask", "no source at all", { sources: [] }, { is: { sources: [] } }],
  ["A3-1", "ask", "two sources with the same id, one between them", { sources: [{ id: "s1", text: "a" }, { id: "s2", text: "b" }, { id: "s1", text: "a" }] }, "refused"],
  ["A3-2", "ask", "a source called duty, the last one", { sources: [{ id: "s1", text: "a" }, { id: "duty", text: "b" }] }, "refused"],
  ["A3-3", "ask", "a duty without id", { "duty.id": ABSENT }, "refused"],
  ["A3-4", "ask", "a duty without words", { "duty.words": ABSENT }, "refused"],
  ["A3-5", "ask", "a duty without under", { "duty.under": ABSENT }, "refused"],
  ["A3-6", "ask", "a duty without actor", { "duty.actor": ABSENT }, "refused"],
  ["A3-7", "ask", "a duty without trigger", { "duty.trigger": ABSENT }, "refused"],
  ["A3-8", "ask", "a duty without effect", { "duty.effect": ABSENT }, "refused"],

  ["A3-12", "ask", "a number in under", { "duty.under": ["House rules", 7] }, "refused"],
  ["A3-9", "ask", "about is missing", { about: ABSENT }, "refused"],
  ["A3-10", "ask", "about is blank", { about: " " }, "refused"],
  ["A3-11", "ask", "about is a number", { about: 7 }, "refused"],

  // check: right answers of every kind
  check("C1-1", "nobody with two readings", back("nobody", TWO), []),
  check("C1-2", "nobody in a row without duty, no readings", one(...ACTOR, "nobody"), []),
  check("C1-3", "two sources that differ", one(...PLACE, "source", [[ROOM, "s1"], ["The grey cabinet stands in room 7", "s2"]]), []),
  check("C1-4", "no rows, for other", [], []),

  // Shape
  check("S2-1", "task without a provider", back("task", ""), ["shape points[0].provider"]),
  check("S2-2", "duty with a provider", back("duty", "back"), ["shape points[0].provider"], { answer: change(0, { provider: "the order" }) }),
  check("S2-3", "nobody with a provider", back("nobody", TWO), ["shape points[0].provider"], { answer: change(0, { provider: "the order" }) }),
  check("S3-1", "task with a proof", back("task", "the order"), ["shape points[0].proofs"], { answer: change(0, { proofs: [{ text: "back", ref: "duty" }] }) }),
  check("S3-2", "nobody with a proof", back("nobody", TWO), ["shape points[0].proofs"], { answer: change(0, { proofs: [{ text: ROOM, ref: "s1" }] }) }),
  check("S3-3", "duty without a proof", back("duty", "back"), ["shape points[0].proofs"], { answer: change(0, { proofs: [] }) }),
  check("S3-4", "duty with two proofs", back("duty", "back"), ["shape points[0].proofs"], { answer: change(0, { proofs: [{ text: "back", ref: "duty" }, { text: "the key", ref: "duty" }] }) }),
  check("S3-5", "source without a proof, in the second row", [["words", "back", "duty", "back"], [...PLACE, "source", []]], ["shape points[1].proofs"]),
  check("S1-1", "the same proof twice", one(...PLACE, "source", [[ROOM, "s1"], [ROOM, "s1"]]), ["shape points[0].proofs[1]"]),
  check("S1-2", "an unknown field in a proof", one(...PLACE, "source", [[ROOM, "s1"]]), ["shape points[0].proofs[0].note"], { answer: change(0, { proofs: [{ text: ROOM, ref: "s1", note: "x" }] }) }),
  ["S1-4", "faults", "an unknown field beside points", { "answer.note": "x" }, { is: { ok: false }, anyOrder: { faults: ["shape note"] } }],
  check("S1-5", "an unknown field in a row", back("duty", "back"), ["shape points[0].note"], { answer: change(0, { note: "x" }) }),
  check("S1-3", "a number among the readings", back("nobody", TWO), { codes: ["shape"] }, { answer: change(0, { readings: [TWO[0], 7] }) }),

  check("S1-6", "a proof with a blank ref", one(...PLACE, "source", [[ROOM, "s1"]]), ["shape points[0].proofs[0]"], { answer: change(0, { proofs: [{ text: ROOM, ref: " " }] }) }),
  check("C1-5", "two passages of one source", one(...PLACE, "source", [["The grey cabinet stands", "s1"], ["in room 4", "s1"]]), []),

  check("S1-7", "a proof without its text", one(...PLACE, "source", [[ROOM, "s1"]]), ["shape points[0].proofs[0]"], { answer: change(0, { proofs: [{ ref: "s1" }] }) }),
  check("S1-8", "by is a number", back("duty", "back"), { codes: ["shape"] }, { answer: change(0, { by: 7, proofs: [] }) }),
  check("L2-4", "by is a word nobody knows", back("duty", "back"), { codes: ["points"] }, { answer: change(0, { by: "maybe", proofs: [] }) }),
  check("G2-10", "one full and one empty reading: the place is the empty one", back("nobody", [TWO[0], " "]), ["shape points[0].readings[1]"]),

  // Points
  check("L1-1", "a row is missing", rows(), ["points points"], { answer: (points) => points.slice(0, 3) }),
  check("L1-2", "a row stands twice", rows(), ["points points"], { answer: (points) => [...points, points[3]] }),
  check("L1-3", "a row twice in place of another one", rows(), ["points points"], { answer: ([a, b, , d]) => [a, b, b, d] }),
  check("L1-4", "another order", rows(), ["points points"], { answer: ([a, b, c, d]) => [a, c, b, d] }),
  check("L1-5", "a row that is not on the list", rows(), ["points points"], { answer: change(3, { id: "P5" }) }),
  check("L1-6", "no answer at all", rows(), ["points points"], { answer: () => [] }),
  check("L1-7", "a wrong list silences the faults of its entries", rows(), ["points points"], { answer: (points) => change(0, { provider: "the order", readings: TWO })(points).slice(0, 3) }),
  check("L2-1", "task for the actor", one(...ACTOR, "task", "the order"), ["points points[0].by"]),
  check("L2-2", "duty for the occasion", one("occasion", "", "duty", "When a guest leaves"), ["points points[0].by"]),
  check("L2-3", "task for kept, in the second row", [["words", "back", "duty", "back"], ["kept", "", "task", "the order"]], ["points points[1].by"]),

  // Quote from a source
  quote("Q1-1", "a text the source does not say", "The grey cabinet stands in room 9", false),
  quote("Q1-2", "a text of another source", "The grey cabinet stands in room 7", false),
  quote("Q1-3", "the same text with the right source", "The grey cabinet stands in room 7", true, "s2"),
  quote("Q1-4", "a source that is not there", ROOM, false, "s3"),
  quote("Q1-5", "cut inside a word at the end", "The grey cabinet stands in roo", false),
  quote("Q1-6", "cut inside a word at the beginning", "rey cabinet stands in room 4", false),
  quote("Q1-7", "another capital letter", "the grey cabinet stands in room 4", false),
  quote("Q1-8", "cut inside a number", "room 1", false, "s1", { sources: [{ id: "s1", text: "It stands in room 101." }] }),
  quote("Q1-9", "cut inside a word first, whole later: right", "art", true, "s1", { sources: [{ id: "s1", text: "The party art." }] }),
  quote("Q1-10", "across two sources", "in room 4. The", false, "s1", { sources: [{ id: "s1", text: "It stands in room 4." }, { id: "s2", text: "The other one too." }] }),
  quote("Q1-11", "a line break is written as a blank", "in room 4", false, "s1", { sources: [{ id: "s1", text: "It stands in\nroom 4." }] }),
  check("Q1-12", "the second proof is wrong", one(...PLACE, "source", [[ROOM, "s1"], [ROOM, "s2"]]), ["quote points[0].proofs[1]"]),
  quote("Q1-13", "cut before a letter with an accent", "the caf", false, "s1", { sources: [{ id: "s1", text: "It stands in the café." }] }),
  quote("Q1-14", "cut before a curved apostrophe", "the neighbour", false, "s1", { sources: [{ id: "s1", text: "It stands in the neighbour’s hall." }] }),
  // A number with its signs is one piece
  ...NUMBERS.flatMap(([piece, left, right], at) => [
    quote(`Q4-${2 * at + 1}`, `${piece} is cut`, left ? `Set it to ${left}` : `${right} now`, false, "s1", { sources: [{ id: "s1", text: `Set it to ${piece} now.` }] }),
    quote(`Q4-${2 * at + 2}`, `${piece} stands whole: right`, `to ${piece} now`, true, "s1", { sources: [{ id: "s1", text: `Set it to ${piece} now.` }] }),
  ]),
  ...LOOSE.map(([what, text, proof], at) => quote(`Q5-${at + 1}`, `${what}: right`, proof, true, "s1", { sources: [{ id: "s1", text }] })),
  quote("Q5-20", "cut first, whole later: right", "5 degrees", true, "s1", { sources: [{ id: "s1", text: "Cool the room from -5 degrees up to 5 degrees." }] }),
  words("Q4-191", "from the duty: a sign is cut off", "5 degrees", false, { step: { words: "Cool the room to -5 degrees.", effect: ["Cool the room to -5 degrees"] } }),
  words("Q4-192", "from the duty: with its sign", "-5 degrees", true, { step: { words: "Cool the room to -5 degrees.", effect: ["Cool the room to -5 degrees"] } }),
  // Quote from the duty
  words("Q2-1", "from the actor", "The Doorman", true),
  words("Q2-2", "from words, where occasion and effect meet", "leaves, put", true),
  words("Q2-3", "from the target, which stands nowhere else", "the hall", true, { step: { target: ["the hall"] } }),
  words("Q2-4", "from the occasion, which stands nowhere else", "At noon", true, { step: { trigger: ["At noon"] } }),
  words("Q2-5", "from the effect, which stands nowhere else", "lock it", true, { step: { effect: ["lock it"] } }),
  words("Q2-6", "from the heading", "House rules", false),
  words("Q2-7", "across two parts of the step", "The Doorman When a guest leaves", false),
  words("Q2-8", "the action is no text of the duty", "write", false),
  words("Q2-9", "cut inside a word", "the grey cab", false),
  words("Q2-10", "a text that only a source says", "room 4", false),
  // The wrong kind of proof
  check("Q3-1", "duty with a proof from a source", back("duty", "back"), ["quote points[0].proofs[0]"], { answer: change(0, { proofs: [{ text: ROOM, ref: "s1" }] }) }),
  check("Q3-2", "source with a proof from the duty", one(...PLACE, "source", [["the grey cabinet", "duty"]]), ["quote points[0].proofs[0]"]),
  check("Q3-3", "duty with a proof whose text stands in both, but names the source", back("duty", "grey cabinet"), ["quote points[0].proofs[0]"], { answer: change(0, { proofs: [{ text: "grey cabinet", ref: "s1" }] }) }),

  // Readings
  check("G1-1", "nobody without readings in a row that offers duty", back("nobody", []), ["readings points[0].readings"]),
  check("G1-2", "one reading", back("nobody", [TWO[0]]), ["readings points[0].readings"]),
  check("G1-3", "three readings", back("nobody", [...TWO, "no key is used"]), ["readings points[0].readings"]),
  check("G1-4", "twice the same reading", back("nobody", [TWO[0], TWO[0]]), ["readings points[0].readings"]),
  check("G1-9", "three readings, two of them the same", back("nobody", [...TWO, TWO[0]]), ["readings points[0].readings"]),
  check("G1-5", "readings in a row without duty", one(...ACTOR, "nobody", TWO), ["readings points[0].readings"]),
  check("G1-6", "readings with duty", back("duty", "back"), ["readings points[0].readings"], { answer: change(0, { readings: TWO }) }),
  check("G1-7", "readings with task", back("task", "the order"), ["readings points[0].readings"], { answer: change(0, { readings: TWO }) }),
  check("G1-8", "readings with source, in the second row", [["words", "back", "duty", "back"], [...PLACE, "source", [[ROOM, "s1"]]]], ["readings points[1].readings"], { answer: change(1, { readings: TWO }) }),
  check("G2-1", "two empty texts with duty count as none", back("duty", "back"), [], { answer: change(0, { readings: ["", ""] }), accepted: answersOf(back("duty", "back")) }),
  check("G2-2", "only blanks and a line break with task count as none", back("task", "the order"), [], { answer: change(0, { readings: [" ", "\n\t"] }), accepted: answersOf(back("task", "the order")) }),
  check("G2-3", "one empty text with source counts as none", one(...PLACE, "source", [[ROOM, "s1"]]), [], { answer: change(0, { readings: [""] }), accepted: answersOf(one(...PLACE, "source", [[ROOM, "s1"]])) }),
  check("G2-4", "two empty texts for the actor by nobody count as none", one(...ACTOR, "nobody"), [], { answer: change(0, { readings: ["", ""] }), accepted: answersOf(one(...ACTOR, "nobody")) }),
  check("G2-5", "two empty texts where two readings are needed", back("nobody", ["", ""]), ["readings points[0].readings"]),
  check("G2-6", "two empty proofs are no empty list", back("task", "the order"), { codes: ["shape"] }, { answer: change(0, { proofs: ["", ""] }) }),
  ["G2-7", "source", "one empty and one full reading, where none belong", { "answer.points.0.readings": ["", TWO[0]] }, "refused"],
  ["G2-8", "source", "one empty and one full reading, where two are needed", { "answer.points": answersOf([["place", "the grey cabinet", "nobody", [TWO[0], " "]]]) }, "refused"],

  check("G2-11", "an empty and a full reading beside duty: only the empty text is named", back("duty", "back"), ["shape points[0].readings[0]"], { answer: change(0, { readings: ["", TWO[0]] }) }),
  ["G2-9", "source", "two full readings and an empty one", { "answer.points": answersOf([["place", "the grey cabinet", "nobody", [...TWO, " "]]]) }, "refused"],

  // All at once
  check("C5-2", "readings that are no list, and an unknown field in the same row", back("duty", "back"), ["shape points[0].readings", "shape points[0].note"], { answer: change(0, { readings: null, note: "x" }) }),
  check("C5-1", "four rows, four faults", [["words", "back", "duty", "the red key"], [...ACTOR, "task", "the order"], ["thing", "the key", "nobody", [TWO[0]]], ["thing", "a guest", "task", ""]], ["quote points[0].proofs[0]", "points points[1].by", "readings points[2].readings", "shape points[3].provider"]),

  // row: fields and needs
  row("R1-1", "another duty and act: the ids, and two effects", { theDuty: duty({ id: "D11", under: ["A", "B"] }), theAct: act({ id: "A3", effect: ["put the key back", "into the grey cabinet"] }) }, { id: "D11.A3", serves: "D11", under: ["A", "B"], effect: [{ text: "put the key back", ref: "D11" }, { text: "into the grey cabinet", ref: "D11" }], "actor.0.ref": "D11", "target.0.ref": "D11" }),
  row("R1-2", "actor and occasion from sources", { theAct: act({ actor: [], ...UNTIMED }), list: [["actor", "", ...from("The porter does it")], ["occasion", "", "source", [["At noon", "s2"]]], ...rows(["duty", "the grey cabinet"])] }, { actor: [{ text: "The porter does it", ref: "s1" }], trigger: [{ text: "At noon", ref: "s2" }], needs: ROW.needs.slice(2), ...READY }),
  row("R1-3", "the act names no target", { theAct: act({ target: [] }), list: [["place", "", "duty", "put the key back"]], ...other }, { target: [], place: { text: "put the key back", ref: "D2", from: "duty" } }),
  row("R1-4", "the actor of the act counts, not the one of the duty", { theDuty: duty({ actor: ["The Cook"], trigger: ["At noon"] }) }, { actor: ROW.actor, trigger: ROW.trigger }),
  row("R2-1", "every row by duty: no needs", { list: thing("duty", "the key") }, { needs: [], ...READY }),
  row("R2-2", "a thing from a source", { list: thing(...from("The key is the brass one")) }, { needs: [design("the key", ["The key is the brass one", "s1"])], ...READY }),
  row("R2-3", "a left-over word by task, named by its words", { list: [["place", "the grey cabinet", "duty", "the grey cabinet"], ["words", "back", "task", "the order"]] }, { needs: [runtime("back", "the order")], ...READY }),
  send("R2-4", "place and recipient from the same proof: one need", from(HERE), from(HERE), {}, { needs: [design("target", [HERE, "s1"]), desk] }),
  send("R2-5", "place and recipient from two proofs: two needs", from(HERE), ["source", [[ALL, "s2"]]], {}, { needs: [design("target", [HERE, "s1"]), design("recipient", [ALL, "s2"]), desk] }),
  send("R2-6", "place and recipient from the same provider: one need", ["task", "the order"], ["task", "the order"], {}, { needs: [runtime("target", "the order"), desk] }),
  send("R2-7", "place and recipient from two providers: two needs", ["task", "the order"], ["task", "the desk"], {}, { needs: [runtime("target", "the order"), runtime("recipient", "the desk"), desk] }),
  send("R2-8", "the same text in two sources is not the same proof", from(HERE), ["source", [[HERE, "s2"]]], {}, { needs: [design("target", [HERE, "s1"]), design("recipient", [HERE, "s2"]), desk] }),
  send("R2-9", "place and recipient both nobody: one need, one question", nobody, ["nobody", ["a", "b"]], {}, { needs: [design("target"), desk], ...need("evidence", ask2("target", "the team channel")) }),
  row("R2-10", "read: a place from a source is still a need", { theAct: act({ action: "read" }), list: [rows()[0]] }, { needs: [design("target", [ROOM, "s1"])], ...READY }),
  send("R2-11", "nobody knows the place, the recipient comes from a source: two needs", nobody, from(ALL), {}, { needs: [design("target"), design("recipient", [ALL, "s1"]), desk], place: null, scope: "none", ...need("evidence", ask2("target", "the team channel")) }),
  // place
  row("R3-1", "by duty: the target of the act, not the proof", { list: rows(["duty", "into the grey cabinet"]) }, { place: { text: "the grey cabinet", ref: "D2", from: "duty" } }),
  row("R3-2", "by task", { list: rows(["task", "the order"]) }, { atRunTime: [LATER("the grey cabinet")], place: { text: "", ref: "", from: "runtime" }, "needs.0": runtime("target", "the order"), ...READY }),
  row("R3-3", "by nobody", { list: rows(nobody) }, { place: null }),
  row("R3-4", "two proofs", { list: rows(from("in room 4", "in room 7")) }, { place: null }),
  row("R3-5", "answer has no row place", { theAct: act({ action: "answer" }), list: [["thing", "the key", "duty", "the key"]] }, { place: null, needs: [], scope: "not-needed", marked: false, ...READY }),
  // kept
  row("T3-1", "kept by nobody: delete, marked, and the sentence of the owner is no right for it", { theAct: act(SIGN), list: sign("nobody") }, { action: "delete", marked: true, needs: [], grant: [], scope: "none", ...need("grant", KEEP("the grey cabinet")) }),
  row("T3-2", "kept by a source: stays write", { theAct: act(SIGN), list: sign(...from(CUP)) }, { action: "write", marked: false, needs: [], scope: "owner-said", ...READY }),
  row("T3-3", "it became delete, the place comes from a source: the right is missing", { theAct: act(SIGN), list: [rows()[0], ["kept", "", "nobody"]] }, { action: "delete", scope: "none", ...need("grant", KEEP(ROOM)) }),
  row("T3-4", "it became delete: a grant for write does not fit any more", { theAct: act(SIGN), list: sign("nobody"), grants: [G("G1", "write", "the grey cabinet")], ...other }, { grant: [], scope: "none", ...need("grant", KEEP("the grey cabinet")) }),
  row("T3-5", "it became delete: a grant for delete fits", { theAct: act(SIGN), list: sign("nobody"), grants: [G("G1", "write", "the grey cabinet"), G("G2", "delete", "the grey cabinet")], ...other }, { grant: ["G2"], scope: "granted", marked: true, ...READY }),
  row("T3-6", "running a program that overwrites, kept by nobody: delete", { theAct: act({ ...SIGN, action: "run" }), list: sign("nobody") }, { action: "delete", marked: true, scope: "none", ...need("grant", KEEP("the grey cabinet")) }),
  row("T3-7", "the owner said it, and a grant to delete is there", { theAct: act(SIGN), list: sign("nobody"), grants: [G("G1", "delete", "the grey cabinet")] }, { action: "delete", grant: ["G1"], scope: "granted", ...READY }),
  row("T3-8", "the place comes from a source: a grant for the words of the sentence does not fit", { theAct: act(SIGN), list: [rows()[0], ["kept", "", "nobody"]], grants: [G("G1", "delete", "the grey cabinet")] }, { grant: [], scope: "none", ...need("grant", KEEP(ROOM)) }),
  row("T3-9", "the place comes from a source: a grant for the passage fits", { theAct: act(SIGN), list: [rows()[0], ["kept", "", "nobody"]], grants: [G("G1", "delete", ROOM)] }, { grant: ["G1"], scope: "granted", ...READY }),
  row("T3-10", "nobody knows the place: only the place is asked", { theAct: act(SIGN), list: [["place", "the grey cabinet", ...nobody], ["kept", "", "nobody"]] }, { action: "delete", scope: "none", ...need("evidence", ask2("target", "the grey cabinet")) }),
  row("T3-11", "no words for the place: where, in the words of the act", { theAct: act({ ...SIGN, target: [] }), list: [["place", "", ...ORDER], ["kept", "", "nobody"]] }, { action: "delete", scope: "none", atRunTime: [], ...need("intent", WHERE("write")) }),
  row("T3-12", "a thing is missing too: both are asked", { theAct: act(SIGN), list: [...sign("nobody"), ["thing", "the key", ...nobody]] }, { scope: "none", ...need("evidence", ask2("the key"), KEEP("the grey cabinet")) }),
  // a new version of something public: two rights, one question
  row("T6-1", "public, the earlier version is lost, no right: one question for both", { ...ONWEB, theAct: act(BOARD), list: board("nobody") }, { action: "delete", grant: [], scope: "none", marked: true, ...need("grant", BOTH(WEB)) }),
  row("T6-2", "the same, only the right to delete: publishing is still asked", { ...ONWEB, theAct: act(BOARD), list: board("nobody"), grants: [G("G1", "delete", WEB)] }, { action: "delete", grant: [], scope: "none", ...need("grant", RIGHT(WEB, "publish")) }),
  row("T6-3", "the same, only the right to publish: overwriting is still asked", { ...ONWEB, theAct: act(BOARD), list: board("nobody"), grants: [G("G1", "publish", WEB)] }, { action: "delete", grant: [], scope: "none", ...need("grant", KEEP(WEB)) }),
  row("T6-4", "the same, both rights: ready, delete stands first", { ...ONWEB, theAct: act(BOARD), list: board("nobody"), grants: [G("G1", "publish", WEB), G("G2", "delete", WEB)] }, { action: "delete", grant: ["G2", "G1"], scope: "granted", ...READY }),
  row("T6-5", "public, a source says the earlier version is kept: only publishing is asked", { ...ONWEB, theAct: act(BOARD), list: board(...from(CUP)) }, { action: "publish", grant: [], scope: "none", ...need("grant", RIGHT(WEB, "publish")) }),
  row("T6-6", "the same, with the right to publish: ready", { ...ONWEB, theAct: act(BOARD), list: board(...from(CUP)), grants: [G("G1", "publish", WEB)] }, { action: "publish", grant: ["G1"], scope: "granted", ...READY }),
  row("T6-7", "something private is overwritten: nothing is asked about publishing", { ...NOTES, theAct: act({ ...SIGN, effect: ["Replace the list in docs/notes"], does: ["leaves", "Replace"], things: ["a guest", "the list"], target: ["docs/notes"] }), list: [["place", "docs/notes", "duty", "docs/notes"], ["kept", "", "nobody"]] }, { action: "delete", scope: "none", ...need("grant", KEEP("docs/notes")) }),
  row("T6-8", "publishing that replaces nothing counts as before", { ...ONWEB, theAct: act({ ...BOARD, replaces: "no" }), list: [["place", WEB, "duty", WEB], ["recipient", "", "duty", WEB]] }, { action: "publish", scope: "owner-said", ...READY }),
  // overwriting while sending: two actions, two rights
  sends("T3-13", "sending overwrites, the recipient comes from a source: two rights", byDuty, from(ALL), [], { action: "delete", scope: "none", ...need("grant", KEEP("the team channel"), RIGHT(ALL, "send")) }),
  sends("T3-14", "the same: only the recipient is granted", byDuty, from(ALL), [G("G1", "send", ALL)], { grant: [], scope: "none", ...need("grant", KEEP("the team channel")) }),
  sends("T3-15", "the same: only overwriting is granted", byDuty, from(ALL), [G("G1", "delete", "the team channel")], { grant: [], scope: "none", ...need("grant", RIGHT(ALL, "send")) }),
  sends("T3-16", "the same: a grant to delete does not cover the recipient", byDuty, from(ALL), [G("G1", "delete", "the team channel"), G("G2", "delete", ALL)], { grant: [], scope: "none", ...need("grant", RIGHT(ALL, "send")) }),
  sends("T3-17", "the same: both are granted, the place stands first", byDuty, from(ALL), [G("G1", "send", ALL), G("G2", "delete", "the team channel")], { action: "delete", grant: ["G2", "G1"], scope: "granted", ...READY }),
  sends("T3-18", "place and recipient from the same passage, but two actions: two rights", from(HERE), from(HERE), [], { scope: "none", ...need("grant", KEEP(HERE), RIGHT(HERE, "send")) }),
  // place and recipient from two passages
  send("T4-7", "place and recipient from two passages: two rights", from(HERE), TWICE, {}, { grant: [], scope: "none", ...need("grant", RIGHT(HERE, "send"), RIGHT(ALL, "send")) }),
  send("T4-8", "the same: only the recipient is granted", from(HERE), TWICE, { grants: [G("G1", "send", ALL)] }, { grant: [], scope: "none", ...need("grant", RIGHT(HERE, "send")) }),
  send("T4-9", "the same: both are granted, the place stands first", from(HERE), TWICE, { grants: [G("G1", "send", ALL), G("G2", "send", HERE)] }, { grant: ["G2", "G1"], scope: "granted", ...READY }),
  send("T4-10", "place and recipient from the same passage: one right", from(HERE), from(HERE), {}, { scope: "none", ...need("grant", RIGHT(HERE, "send")) }),
  send("T4-11", "the same text in two sources: one right, one grant", from(HERE), ["source", [[HERE, "s2"]]], { grants: [G("G1", "send", HERE)] }, { grant: ["G1"], scope: "granted", ...READY }),
  send("T4-12", "a grant for the words of the sentence does not cover the place from a source", from(HERE), TWICE, { grants: [G("G1", "send", ALL), G("G2", "send", "the team channel")] }, { grant: [], scope: "none", ...need("grant", RIGHT(HERE, "send")) }),
  // marked
  row("R5-2", "run", { theAct: act({ action: "run" }), list: thing("duty", "the key") }, { marked: false, scope: "owner-said" }),
  row("R5-3", "read", { theAct: act({ action: "read" }), list: thing("duty", "the key") }, { marked: false, scope: "not-needed" }),
  row("R5-4", "delete", { theAct: act({ action: "delete" }), list: thing("duty", "the key") }, { marked: true, scope: "owner-said" }),
  send("R5-5", "send", byDuty, byDuty, {}, { marked: true, scope: "owner-said", ...READY }),
  send("R5-6", "publish", byDuty, byDuty, { action: "publish" }, { marked: true, scope: "owner-said", ...READY }),
  send("R5-7", "pay", byDuty, byDuty, { action: "pay" }, { marked: true, scope: "owner-said", ...READY }),

  // scope: grants
  row("R6-1", "a grant for the exact place", { ...other, grants: [G("G1", "write", ROOM)] }, { grant: ["G1"], scope: "granted", ...READY }),
  row("R6-2", "a grant for the words of the duty, not marked", { ...other, grants: [G("G1", "write", "the grey cabinet")] }, { grant: ["G1"], scope: "granted", ...READY }),
  row("R6-3", "a grant for another action", { ...other, grants: [G("G1", "delete", ROOM)] }, { grant: [], scope: "none", ...need("grant", RIGHT(ROOM)) }),
  row("R6-4", "a grant for a wider place", { ...other, grants: [G("G1", "write", "The grey cabinet")] }, { grant: [], scope: "none" }),
  row("R6-5", "a grant that differs by a capital letter", { ...other, grants: [G("G1", "write", "the grey Cabinet")] }, { grant: [], scope: "none" }),
  row("R6-6", "two grants fit: the first one", { ...other, grants: [G("G0", "read", ROOM), G("G2", "write", ROOM), G("G1", "write", ROOM)] }, { grant: ["G2"], scope: "granted" }),
  row("R6-7", "a grant goes before the word of the owner", { grants: [G("G1", "write", ROOM)] }, { grant: ["G1"], scope: "granted" }),
  row("R6-8", "no fitting grant, the owner said it", { grants: [G("G1", "write", "the hall")] }, { grant: [], scope: "owner-said" }),
  send("R6-9", "marked: a grant for the words of the duty does not cover a place from a source", from(HERE), byDuty, { by: "gardener", grants: [G("G1", "send", "the team channel")] }, { grant: [], scope: "none", ...need("grant", RIGHT(HERE, "send")) }),
  send("R6-10", "marked: a grant for exactly the passage", from(HERE), byDuty, { by: "gardener", grants: [G("G1", "send", HERE)] }, { grant: ["G1"], scope: "granted", ...READY }),
  send("R6-11", "marked: the place comes from the duty, the grant names it", byDuty, byDuty, { by: "gardener", grants: [G("G1", "send", "the team channel")] }, { grant: ["G1"], scope: "granted", ...READY }),
  send("R6-12", "the recipient comes from a source, the grant names it", byDuty, from(ALL), { grants: [G("G1", "send", ALL)] }, { grant: ["G1"], scope: "granted", ...READY }),
  send("R6-13", "the recipient comes from a source: a grant for the place is not enough", byDuty, from(ALL), { grants: [G("G1", "send", "the team channel")] }, { grant: [], scope: "none", ...need("grant", RIGHT(ALL, "send")) }),
  send("R6-14", "place and recipient from sources: a grant for the place is not enough", from(HERE), ["source", [[ALL, "s2"]]], { grants: [G("G1", "send", HERE)] }, { grant: [], scope: "none", ...need("grant", RIGHT(ALL, "send")) }),
  // scope: the word of the owner
  row("R6-15", "a duty of the gardener", other, { scope: "none", ...need("grant", RIGHT(ROOM)) }),
  row("R6-16", "nobody knows who said it", { theDuty: duty({ by: "unknown" }) }, { scope: "none" }),
  row("R6-17", "by is almost owner", { theDuty: duty({ by: "Owner" }) }, { scope: "none" }),
  row("R6-18", "the owner names no target", { theAct: act({ target: [] }), list: [["place", "", ...from(ROOM)]] }, { scope: "none", ...need("grant", RIGHT(ROOM)) }),
  row("R6-19", "read needs no right", { ...other, theAct: act({ action: "read" }) }, { scope: "not-needed", grant: [], ...READY }),
  send("T4-1", "sending, the place comes from a source", from(HERE), byDuty, {}, { scope: "none", ...need("grant", RIGHT(HERE, "send")) }),
  send("T4-2", "sending, the recipient comes from a source", byDuty, from(ALL), {}, { scope: "none", ...need("grant", RIGHT(ALL, "send")) }),
  send("T4-3", "publishing, the place comes from a source", from(HERE), byDuty, { action: "publish" }, { scope: "none", ...need("grant", RIGHT(HERE, "publish")) }),
  send("T4-4", "paying, the recipient comes from a source", byDuty, from(ALL), { action: "pay" }, { scope: "none", ...need("grant", RIGHT(ALL, "pay")) }),
  row("T4-5", "deleting, the place comes from a source", { theAct: act({ action: "delete" }) }, { scope: "none", ...need("grant", RIGHT(ROOM, "delete")) }),
  send("T4-6", "sending, place and recipient known only at run time", ["task", "the order"], ["task", "the order"], {}, { scope: "owner-said", marked: true, atRunTime: [LATER("the team channel")], ...READY }),

  // a target known only at run time
  send("T5-1", "a grant in the words of the sentence fits, place and recipient at run time", ORDER, ORDER, { by: "gardener", grants: [G("G1", "send", "the team channel")] }, { grant: ["G1"], scope: "granted", marked: true, atRunTime: [LATER("the team channel")], ...READY }),
  row("T5-2", "delete with a grant: both texts", { ...other, theAct: act({ action: "delete" }), list: rows(ORDER), grants: [G("G1", "delete", "the grey cabinet")] }, { grant: ["G1"], scope: "granted", marked: true, atRunTime: [LATER("the grey cabinet"), EACH], ...READY }),
  send("T5-3", "pay, said by the owner: both texts", ORDER, ORDER, { action: "pay" }, { scope: "owner-said", atRunTime: [LATER("the team channel"), EACH], ...READY }),
  row("T5-4", "a write that became delete, with a grant: both texts", { theAct: act(SIGN), list: [["place", "the grey cabinet", ...ORDER], ["kept", "", "nobody"]], grants: [G("G1", "delete", "the grey cabinet")] }, { action: "delete", grant: ["G1"], scope: "granted", atRunTime: [LATER("the grey cabinet"), EACH], ...READY }),
  send("T5-5", "only the recipient is known at run time", byDuty, ORDER, {}, { scope: "owner-said", atRunTime: [LATER("the team channel")], ...READY }),
  row("T5-6", "it does not depend on the state: a thing is missing", { list: [["place", "the grey cabinet", ...ORDER], ["thing", "the key", ...nobody]] }, { scope: "owner-said", atRunTime: [LATER("the grey cabinet")], ...need("evidence", ask2("the key")) }),
  send("T5-7", "publish: only the first text", ORDER, ORDER, { action: "publish" }, { scope: "owner-said", atRunTime: [LATER("the team channel")], ...READY }),
  send("T5-8", "the place comes from a source and is granted, the recipient is known at run time", from(HERE), ORDER, { by: "gardener", grants: [G("G1", "send", HERE)] }, { grant: ["G1"], scope: "granted", atRunTime: [LATER("the team channel")], ...READY }),
  row("T5-9", "no target: the first effect stands in the text", { theDuty: { ...DIGEST, by: "gardener" }, theAct: post({ target: [], effect: ["post the weekly digest", "the team channel"] }), list: [["place", "", ...from(HERE)], ["recipient", "", ...ORDER]], grants: [G("G1", "send", HERE)] }, { grant: ["G1"], scope: "granted", atRunTime: [LATER("post the weekly digest")], ...READY }),
  send("T5-10", "pay, only the recipient is known at run time: both texts", byDuty, ORDER, { action: "pay" }, { scope: "owner-said", atRunTime: [LATER("the team channel"), EACH], ...READY }),
  send("R10-1", "no right: nothing to check at run time", ORDER, ORDER, { by: "gardener" }, { scope: "none", atRunTime: [] }),
  row("R10-2", "read needs no right: nothing to check at run time", { theAct: act({ action: "read" }), list: rows(ORDER) }, { scope: "not-needed", atRunTime: [], ...READY }),
  row("R10-3", "delete, the place stands in the duty: nothing to check at run time", { theAct: act({ action: "delete" }), list: rows(["duty", "the grey cabinet"]) }, { scope: "owner-said", atRunTime: [], ...READY }),
  send("R6-20", "place at run time, the recipient comes from a source: the words of the sentence are not enough", ORDER, from(ALL), { by: "gardener", grants: [G("G1", "send", "the team channel")] }, { grant: [], scope: "none", atRunTime: [], ...need("grant", RIGHT(ALL, "send")) }),
  row("R6-21", "a grant with an empty target never fits", { ...other, theAct: act({ target: [] }), list: [["place", "", ...ORDER]], grants: [G("G1", "write", "")] }, { grant: [], scope: "none", atRunTime: [], ...need("intent", WHERE("write")) }),
  row("R6-22", "a grant without a target never fits", { ...other, theAct: act({ target: [] }), list: [["place", "", ...ORDER]], grants: [{ id: "G1", action: "write", source: "s9" }] }, { grant: [], scope: "none", ...need("intent", WHERE("write")) }),
  row("R6-23", "read with a grant for the same place: grant is empty", { theAct: act({ action: "read" }), grants: [G("G1", "read", ROOM)] }, { grant: [], scope: "not-needed", ...READY }),
  send("R6-24", "two recipients that differ: a grant for the first does not fit", byDuty, from("to the crew", "to the guests"), { grants: [G("G1", "send", "to the crew"), G("G2", "send", "the team channel")] }, { grant: [], scope: "none", ...blocked(differ("recipient", "who gets it, or where it goes")) }),
  send("R6-25", "nobody knows the recipient: a grant for the place does not fit, the right is not asked", byDuty, nobody, { by: "gardener", grants: [G("G1", "send", "the team channel")] }, { grant: [], scope: "none", ...need("evidence", ask2("recipient", "who gets it, or where it goes")) }),

  // state and questions
  row("T1-1", "a thing nobody says", { list: thing(...nobody) }, { needs: [design("the key")], ...need("evidence", ask2("the key")) }),
  row("T1-2", "a full stop at the end of a reading falls away", { list: thing("nobody", ["The one is used.", "The other is used."]) }, { waitsFor: waits(["the key", "the key: The one is used, or The other is used?"]) }),
  row("T1-16", "a full stop inside a reading stays", { list: thing("nobody", ["Key 1.2 is used.", "Key 1.3 is used."]) }, { waitsFor: waits(["the key", "the key: Key 1.2 is used, or Key 1.3 is used?"]) }),
  row("T1-17", "a full stop at the end of a line inside a reading stays", { list: thing("nobody", ["It is steel.\nIt is long", "It is brass"]) }, { waitsFor: waits(["the key", "the key: It is steel.\nIt is long, or It is brass?"]) }),
  row("T1-3", "nobody knows the actor", { theAct: act({ actor: [] }), list: open("actor", "", "nobody") }, { actor: [], needs: [], ...need("evidence", ["actor", "Who does it?"]) }),
  row("T1-4", "nobody knows the occasion", { theAct: act(UNTIMED), list: open("occasion", "", "nobody") }, { trigger: [], needs: [], ...need("evidence", ["trigger", "When does it happen?"]) }),
  row("T1-5", "nobody knows the place", { list: rows(nobody) }, { "needs.0": design("target"), ...need("evidence", ask2("target", "the grey cabinet")) }),
  row("T1-6", "nobody knows the place, and the right is missing: only the place is asked", { ...other, list: [["place", "the grey cabinet", ...nobody]] }, { scope: "none", ...need("evidence", ask2("target", "the grey cabinet")) }),
  row("T1-7", "nobody knows the place, and the step has no words for it", { theAct: act({ target: [] }), list: [["place", "", ...nobody]] }, need("evidence", ask2("target", "the exact place or thing it takes hold of"))),
  row("T1-8", "a thing and the right are missing: two questions, the right last", { ...other, list: thing(...nobody) }, need("evidence", ask2("the key"), RIGHT("the grey cabinet"))),
  row("T1-9", "read, nobody knows the place: no need, no question", { theAct: act({ action: "read" }), list: [["place", "the grey cabinet", ...nobody]] }, { place: null, needs: [], ...READY }),
  row("T1-10", "read, nobody knows the thing: it waits", { theAct: act({ action: "read" }), list: thing(...nobody) }, need("evidence", ask2("the key"))),
  row("T1-11", "three things are missing: in the order of the rows", { theAct: act({ actor: [], ...UNTIMED }), list: [["actor", "", "nobody"], ["occasion", "", "nobody"], ["place", "the grey cabinet", "duty", "the grey cabinet"], ["words", "back", ...nobody]] }, need("evidence", ["actor", "Who does it?"], ["trigger", "When does it happen?"], ask2("back"))),
  send("T1-12", "nobody knows the recipient", byDuty, nobody, {}, { needs: [design("recipient"), desk], ...need("evidence", ask2("recipient", "who gets it, or where it goes")) }),
  send("T1-13", "the right is missing, the place is known at run time: the question names the target", ["task", "the order"], ["task", "the order"], { by: "gardener" }, need("grant", RIGHT("the team channel", "send"))),
  row("T1-14", "the right is missing, nothing names a place", { ...other, theAct: act({ target: [] }), list: [["place", "", "task", "the order"]] }, need("intent", WHERE("write"))),
  row("T1-15", "answer by nobody's right: ready", { ...other, theAct: act({ action: "answer" }), list: [["thing", "the key", "duty", "the key"]] }, { scope: "not-needed", ...READY }),
  row("T1-18", "the owner names no place, and it is known only at run time: where, not whether", { theAct: act({ target: [] }), list: [["place", "", ...ORDER]] }, { scope: "none", atRunTime: [], ...need("intent", WHERE("write")) }),
  row("T1-19", "no place, and a thing is missing too: the brief comes first", { ...other, theAct: act({ target: [] }), list: [["place", "", ...ORDER], ["thing", "the key", ...nobody]] }, need("intent", ask2("the key"), WHERE("write"))),
  row("T1-20", "nobody knows the place, and a thing is missing: both are asked, the right is not", { ...other, list: [["place", "the grey cabinet", ...nobody], ["thing", "the key", ...nobody]] }, { scope: "none", ...need("evidence", ask2("target", "the grey cabinet"), ask2("the key")) }),
  // contradictions
  row("T2-8", "two places that differ, and no right: the right is not asked", { ...other, list: rows(from("in room 4", "in room 7")) }, { scope: "none", ...blocked(differ("target", "the grey cabinet")) }),
  row("T2-9", "two proofs that differ about the earlier version", { theAct: act(SIGN), list: sign(...from(CUP, "Old signs are thrown away")) }, { action: "write", needs: [], ...blocked(differ("kept", "a passage that says the earlier version is kept")) }),
  row("T2-1", "two places", { list: rows(from("in room 4", "in room 7")) }, { "needs.0": design("target", ["in room 4", "s1"], ["in room 7", "s2"]), ...blocked(differ("target", "the grey cabinet")) }),
  row("T2-2", "two things", { list: thing(...from("the brass one", "the steel one")) }, { needs: [design("the key", ["the brass one", "s1"], ["the steel one", "s2"])], ...blocked(differ("the key")) }),
  row("T2-3", "two actors", { theAct: act({ actor: [] }), list: open("actor", "", ...from("The porter", "The cook")) }, { actor: [{ text: "The porter", ref: "s1" }, { text: "The cook", ref: "s2" }], ...blocked(differ("actor", "who does it")) }),
  row("T2-4", "two occasions", { theAct: act(UNTIMED), list: open("occasion", "", ...from("At noon", "At night")) }, { trigger: [{ text: "At noon", ref: "s1" }, { text: "At night", ref: "s2" }], ...blocked(differ("trigger", "when it happens")) }),
  row("T2-5", "a contradiction and a missing fact: blocked, both are asked", { list: [...thing(...nobody), ["words", "back", ...from("to the left", "to the right")]] }, blocked(ask2("the key"), differ("back"))),
  row("T2-6", "a contradiction and a missing right: blocked", { ...other, list: thing(...from("the brass one", "the steel one")) }, blocked(differ("the key"), RIGHT("the grey cabinet"))),
  send("T2-7", "two recipients", byDuty, from("to the crew", "to the guests"), {}, { scope: "none", grant: [], ...blocked(differ("recipient", "who gets it, or where it goes")) }),
  // other
  row("R9-1", "other, said by the owner", { theAct: act({ action: "other" }), list: [] }, { action: "other", needs: [], place: null, grant: [], scope: "none", marked: false, actor: ROW.actor, ...need("intent", ["effect", "What exactly is to happen here?"]) }),
  row("R9-2", "other, without actor and occasion, replaces yes, with a grant", { ...other, theAct: act({ action: "other", replaces: "yes", actor: [], trigger: [] }), list: [], grants: [G("G1", "other", "the grey cabinet")] }, { action: "other", actor: [], trigger: [], grant: [], scope: "none", ...need("intent", ["effect", "What exactly is to happen here?"]) }),
  // points and answer do not fit
  ["R1-6", "row", "answers in another order", { ...job(), answer: answersOf(rows()).toReversed() }, "refused"],
  ["R1-7", "row", "an answer too many", { ...job(), points: pointsOf(rows()).slice(0, 3) }, "refused"],
  ["R1-9", "row", "a row the act needs is missing in both", { ...job(), points: pointsOf(rows()).slice(0, 3), answer: answersOf(rows()).slice(0, 3) }, "refused"],
  ["R1-10", "row", "the row place is missing in both", { ...job(), points: pointsOf(rows().slice(1)), answer: answersOf(rows().slice(1)) }, "refused"],
  damaged("R1-11", "the words of a row are others", { words: ["the brown cabinet"] }),
  damaged("R1-12", "the question of a row is another one", { asks: "which one, or what exactly" }),
  damaged("R1-13", "a row has another kind", { kind: "thing" }),
  damaged("R1-14", "a row may be answered otherwise", { answers: ["source", "nobody"] }),
  damaged("R1-15", "a row has another id, in the answer too", { id: "P9" }, "P9"),
  ["R1-16", "row", "two rows changed places, in the answer too", { ...job(), points: swapped(pointsOf(rows())), answer: swapped(answersOf(rows())) }, "refused"],
  ["R1-17", "row", "a row too many, in the answer too", { ...job(), points: pointsOf([...rows(), ["words", "slowly", "duty", "slowly"]]), answer: answersOf([...rows(), ["words", "slowly", "duty", "slowly"]]) }, "refused"],
  ["R1-18", "row", "other has no rows, but some are given", { ...job(), act: act({ action: "other" }) }, "refused"],
  ["R1-8", "row", "a duty without id", { "duty.id": ABSENT }, "refused"],
];

export const questions = [];
