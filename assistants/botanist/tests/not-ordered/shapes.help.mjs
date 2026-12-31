// The brief, the packet's fields, the prepared answers of the four nodes and the right records. Written by hand from the cards.
// Shapes that the cards leave open stand only here and in world.help.mjs.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const sum = (text) => createHash("sha256").update(text).digest("hex");
export const digestOf = (value) => sum(JSON.stringify(value));
const file = (name) => readFileSync(join(import.meta.dirname, name), "utf8");
export const NODES = Object.fromEntries(["intent", "acts", "evidence", "conflict"].map((name) => [name, { text: file(`node.${name}.text.txt`), form: file(`node.${name}.form.txt`) }]));
export const DIGESTS = {
  acts: "728d03e9c928f627ced7b6e26c1ab5f68c1b785e53e90452cf1bb76505d9c3e3", evidence: "02ceaa7590842a06b85c573101efa83ed696864edae838b3e6ef0738d399ca85",
  conflict: "0e1fa39a189d1984e92f1c166924bb1e46a61885039944fb759d801da06c4516",
};

export const ABOUT = "The Archivist";
// ---------- the duties ----------
export const SAVE = "When a meeting ends, save the notes in the project folder";
export const SEND = "When a meeting ends, send Dana a summary and print the agenda";
export const LIST = "Do what the checklist says";
const END = "When a meeting ends";
export const act = (trigger, effect, action, things, target, does, replaces = "no") => ({ actor: [ABOUT], trigger, effect: [effect], does, things, action, replaces, target });
// An older version is lost, and nobody says that it is kept. Two rights are missing in one row: the place, and who gets it.
export const UPDATE = "When a meeting ends, update the opening hours on the door sign";
export const POST = "When a meeting ends, publish the summary on the board";
export const ANSWER = "When a member asks, answer him";
export const box = (number, more = "") => `When a meeting ends, ${more}count box ${number}`;
// What the node `acts` says to each duty.
export const ACTS = {
  [SAVE]: [act([END], "save the notes in the project folder", "write", ["a meeting", "the notes", "the project folder"], ["the project folder"], ["ends", "save"])],
  [SEND]: [act([END], "send Dana a summary", "send", ["a meeting", "Dana", "a summary"], ["Dana"], ["ends", "send"]), act([END], "print the agenda", "run", ["a meeting", "the agenda"], ["the agenda"], ["ends", "print"])],
  [LIST]: [act([], "Do what the checklist says", "other", ["the checklist"], [], ["Do", "says"])],
  [UPDATE]: [act([END], "update the opening hours on the door sign", "write", ["a meeting", "the opening hours", "the door sign"], ["the door sign"], ["ends", "update"], "yes")],
  [POST]: [act([END], "publish the summary on the board", "publish", ["a meeting", "the summary", "the board"], ["the board"], ["ends", "publish"])],
  [ANSWER]: [act(["When a member asks"], "answer him", "answer", [], [], ["a member asks", "answer him"])],
};
// "When a meeting ends, count box 7": one act that only reads. Every other sentence without an occasion says nothing about what happens.
function actsOf(words) {
  if (ACTS[words]) return ACTS[words];
  const number = /box (\d+)$/.exec(words)?.[1];
  return number ? [act([END], `count box ${number}`, "read", ["a meeting"], [`box ${number}`], ["ends", "count"])] : [act([], words, "other", [], [], [])];
}
const restOf = (words) => (words.includes("kindly") ? ["kindly"] : []);
// ---------- the brief: three duties, a limit under a heading, a limit of somebody else ----------
export const briefOf = (duties, { limit = "Delete a note", foreign = "Nothing leaves the house" } = {}) => ({ messages: [
  ...duties.map((words) => ({ by: "owner", text: `${words}.` })),
  ...(limit ? [{ by: "owner", text: `# Never\n\n- ${limit}.` }] : []), ...(foreign ? [{ by: "other", text: `${foreign}.` }] : []),
] });
export const BRIEF = briefOf([SAVE, SEND, LIST]);
export const entry = (ref, kind, words, more = {}) => ({ ref, kind, words, replaces: [], actor: [], trigger: [], effect: [], note: [], ...more });
// What the node `intent` says: every sentence is a duty, what stands under "Never" or comes from somebody else a limit.
export function readBrief({ about, passages, inputDigest }) {
  const reading = passages.map(({ ref, by, under, text }) => {
    const words = text.replace(/\.$/, "");
    if (text === "Never") return entry(ref, "context", words);
    if (by === "other" || under.some((above) => passages.find((one) => one.ref === above).text === "Never")) return entry(ref, "limit", words);
    const occasion = /^(When [^,]+), /.exec(words)?.[1];
    const trigger = occasion ? [{ text: occasion, ref }] : [];
    return entry(ref, "duty", words, { actor: [{ text: about, ref: "about" }], trigger, effect: [{ text: trigger.length ? words.slice(occasion.length + 2) : words, ref }] });
  });
  return { inputDigest, reading, beneficiary: [], goal: [] };
}

// ---------- the packet's fields ----------
export const S1 = { id: "s1", kind: "decision", place: "docs/places.md", revision: "1", text: "Meeting notes live in docs/notes.\n" };
export const S2 = { id: "s2", kind: "domain", place: "docs/people.md", revision: "3", text: "Dana sits in the kitchen.\nZoë is away.\n" };
export const S3 = { id: "s3", kind: "ticket", place: "docs/old.md", revision: "1", text: "Notes were on paper once.\n" };
export const READER = "The Checker";
export const EXCLUSIONS = ["Changing other assistants"];

// ---------- what the node `evidence` says: the duty is enough, except here ----------
const LIVES = "Meeting notes live in docs/notes";
export const ROOM = "Dana sits in the kitchen";
export const say = {
  duty: (point, step) => ({ by: "duty", proofs: [{ text: point.words[0] ?? step.target[0] ?? step.effect[0], ref: "duty" }], provider: "", readings: [] }),
  source: (text, ref) => () => ({ by: "source", proofs: [{ text, ref }], provider: "", readings: [] }),
  task: (provider) => () => ({ by: "task", proofs: [], provider, readings: [] }),
  nobody: (one, other) => () => ({ by: "nobody", proofs: [], provider: "", readings: one ? [one, other] : [] }),
};
const isPlace = ({ asks }) => asks === "the exact place or thing it takes hold of";
// chain.help.mjs adds what its own sentences need: a function of the point and the step, or nothing.
export const extra = [];
export function pointsFor({ step, points, sources }) {
  const has = (text) => sources.some((one) => one.text.includes(text));
  return points.map((point) => {
    let how = say.duty;
    if (isPlace(point) && step.action === "write" && has(LIVES)) how = say.source(LIVES, "s1");
    if (isPlace(point) && step.action === "send" && has(ROOM)) how = say.source(ROOM, "s2");
    if (isPlace(point) && step.action === "write" && step.target[0] === "the door sign") how = say.duty;
    if (isPlace(point) && step.action === "publish") how = say.source(LIVES, "s1");
    if (point.asks === "who gets it, or where it goes" && step.action === "publish") how = say.source(ROOM, "s2");
    if (point.asks === "a passage that says the earlier version is kept") how = say.nobody();
    if (point.words[0] === "a meeting") how = say.task("the notice that a meeting ends");
    if (point.words[0] === "a summary") how = say.nobody("One writes five lines.", "The other writes a page.");
    for (const one of extra) how = one(point, step) ?? how;
    return { id: point.id, ...how(point, step) };
  });
}
// ---------- what the node `conflict` says ----------
export const compatible = ({ rules: [one, other] }) => ({
  result: "compatible", lines: [{ ref: other.ref, words: other.text }], asks: [], note: `${one.ref} and ${other.ref} go together.`,
  cases: [{ kind: "shared", situation: `Both hold for ${one.ref} and ${other.ref}.`, follows: [one.ref, other.ref], breaks: [] }, { kind: "forbidden", situation: `One breaks for ${one.ref} and ${other.ref}.`, follows: [one.ref], breaks: [other.ref] }],
});
export const clash = ({ rules: [one, other] }) => ({ result: "conflict", lines: [], cases: [{ kind: "clash", situation: `${one.ref} breaks ${other.ref}.`, follows: [one.ref], breaks: [other.ref] }], asks: [], note: "One of the two breaks." });
export const lacks = ({ rules: [one] }) => ({ result: "fact", lines: [], cases: [], asks: [{ ref: one.ref, words: one.text }], note: "Nobody says who Dana is." });

// ---------- the answer of each node, and two that its `check` refuses, with their faults ----------
export const GOOD = { acts: ({ duty }) => ({ acts: actsOf(duty.words).map((one) => ({ ...one, actor: duty.actor })), rest: restOf(duty.words) }), evidence: (question) => ({ points: pointsFor(question) }), conflict: compatible, intent: readBrief };
const first = (list, more) => list.map((one, index) => (index ? one : { ...one, ...more }));
export const BAD = {
  acts: (q) => ({ acts: first(actsOf(q.duty.words), { action: "guess" }), rest: [] }), evidence: (q) => ({ points: first(pointsFor(q), { provider: null }) }), conflict: (q) => ({ ...compatible(q), note: "" }),
};
export const WORSE = {
  acts: (q) => ({ acts: first(actsOf(q.duty.words), { does: null }), rest: [] }), evidence: (q) => ({ points: first(pointsFor(q), { readings: null }) }), conflict: (q) => ({ ...compatible(q), lines: [] }),
};
export const FAULTS = { acts: [{ code: "shape", place: "acts[0].action" }], evidence: [{ code: "shape", place: "points[0].provider" }], conflict: [{ code: "shape", place: "note" }] };

// ---------- the right record of `evidence` ----------
const from = (ref, ...texts) => texts.map((text) => ({ text, ref }));
const meeting = { name: "a meeting", when: "runtime", provider: "the notice that a meeting ends", from: [] };
export const row = (id, serves, more) => ({ id, serves, kind: "duty", under: [], actor: from(serves, ABOUT), trigger: from(serves, END), needs: [meeting], grant: [], scope: "owner-said", marked: false, atRunTime: [], state: "ready", waitsFor: [], owner: "", resumeAt: "", ...more });
const placeOf = (text, ref) => ({ name: "target", when: "design", provider: "", from: from(ref, text) });
export const SUMMARY = "a summary: One writes five lines, or The other writes a page?";
export const RIGHT = `May it send ${ROOM}?`;
export const KEEP = "Shall it keep the earlier version of the door sign, or may it overwrite it?";
export const WHAT = "What exactly is to happen here?";
export const ROWS = {
  R1: row("R1", "D1", { effect: from("D1", "save the notes in the project folder"), action: "write", target: from("D1", "the project folder"), place: { text: LIVES, ref: "s1", from: "source" }, needs: [placeOf(LIVES, "s1"), meeting] }),
  R2: row("R2", "D2", {
    effect: from("D2", "send Dana a summary"), action: "send", target: from("D2", "Dana"), place: { text: ROOM, ref: "s2", from: "source" }, needs: [placeOf(ROOM, "s2"), meeting, { name: "a summary", when: "design", provider: "", from: [] }],
    scope: "none", marked: true, state: "waiting", waitsFor: [{ name: "a summary", question: SUMMARY }, { name: "grant", question: RIGHT }], owner: "gardener", resumeAt: "evidence",
  }),
  R3: row("R3", "D2", { effect: from("D2", "print the agenda"), action: "run", target: from("D2", "the agenda"), place: { text: "the agenda", ref: "D2", from: "duty" } }),
  R4: row("R4", "D3", { trigger: [], effect: from("D3", LIST), action: "other", target: [], place: null, needs: [], scope: "none", state: "waiting", waitsFor: [{ name: "effect", question: WHAT }], owner: "gardener", resumeAt: "intent" }),
};
export const SAY_AGAIN = "The sentence could not be read in two attempts. Can it be said more simply?";
export const blocked = (id, serves, more) => row(id, serves, { needs: [], place: null, scope: "none", state: "blocked", waitsFor: [{ name: "node", question: SAY_AGAIN }], owner: "gardener", resumeAt: "intent", ...more });
export const BLOCKED_DUTY = blocked("R2", "D2", { actor: [], trigger: [], effect: from("D2", SEND), action: "other", target: [] });
export const BLOCKED_ACT = blocked("R2", "D2", { effect: from("D2", "send Dana a summary"), action: "send", target: from("D2", "Dana"), marked: true });
export const DUTIES = [SAVE, SEND, LIST].map((words, index) => ({ id: `D${index + 1}`, kind: "duty", by: "owner", under: [], words }));
export const ASKS = [
  { question: SUMMARY, rows: ["R2"], checked: ["s1", "s2"] }, { question: WHAT, rows: ["R4"], checked: ["s1", "s2"] },
  { question: "Which of these may it do?", places: [{ row: "R2", action: "send", text: ROOM }] },
];
export const LIMITS_QUESTION = { question: "Do these limits hold for the job only, or for the assistant too?", exclusions: EXCLUSIONS };
export const PAIRS = ["D1/D2", "D1/D3", "D1/L1", "D1/L2", "D2/D3", "D2/L1", "D2/L2", "D3/L1", "D3/L2"];
