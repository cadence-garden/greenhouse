// The briefs, the answers of the node and the right records. Written by hand from the cards; no program made them.
// Shapes that the card left open and that were settled later stand only here.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const sum = (text) => createHash("sha256").update(text).digest("hex");
const file = (name) => readFileSync(join(import.meta.dirname, name), "utf8");
export const NODE_TEXT = file("node.text.txt");
export const NODE_FORM = file("node.form.txt");
export const NODE_DIGEST = "96530dced3429781212f051dbef7dee8d7ef493496fedcbab79ded15b2b93d38";

export const ABOUT = "The Archivist";
export const AUTHORITY = "Change the description of The Archivist";
export const EXCLUSIONS = ["Sending mail", "Changing other assistants"];

// ---------- first brief: the example of the card ----------
export const BRIEF = { messages: [
  { by: "owner", text: "The Archivist files meeting notes.\n\n# When a meeting ends\n\n- Save the notes in the project folder.\n- Send Dana a summary, for example by mail.\n\n# Never\n\n- Delete a note.\n" },
  { by: "gardener", text: "Perhaps it could also tag the notes." },
  { by: "owner", text: "No summary to Dana any more." },
] };
const passage = (ref, at, by, under, text) => ({ ref, at, by, under, text });
export const PASSAGES = [
  passage("p1", 1, "owner", [], "The Archivist files meeting notes."),
  passage("p2", 1, "owner", [], "When a meeting ends"),
  passage("p3", 1, "owner", ["p2"], "Save the notes in the project folder."),
  passage("p4", 1, "owner", ["p2"], "Send Dana a summary, for example by mail."),
  passage("p5", 1, "owner", [], "Never"),
  passage("p6", 1, "owner", ["p5"], "Delete a note."),
  passage("p7", 2, "gardener", [], "Perhaps it could also tag the notes."),
  passage("p8", 3, "owner", [], "No summary to Dana any more."),
];
export const entry = (ref, kind, words, more = {}) => ({ ref, kind, words, replaces: [], actor: [], trigger: [], effect: [], note: [], ...more });
const from = (ref, text) => [{ text, ref }];
export const GOOD = { reading: [
  entry("p1", "duty", "The Archivist files meeting notes", { actor: from("p1", "The Archivist"), effect: from("p1", "files meeting notes") }),
  entry("p2", "context", "When a meeting ends"),
  entry("p3", "duty", "Save the notes in the project folder", { actor: from("about", "The Archivist"), trigger: from("p2", "When a meeting ends"), effect: from("p3", "Save the notes in the project folder") }),
  entry("p4", "duty", "Send Dana a summary", { actor: from("about", "The Archivist"), trigger: from("p2", "When a meeting ends"), effect: from("p4", "Send Dana a summary") }),
  entry("p4", "example", "for example by mail"),
  entry("p5", "context", "Never"),
  entry("p6", "limit", "Delete a note", { effect: from("p6", "Delete a note") }),
  entry("p7", "open", "Perhaps it could also tag the notes", { note: ["Is this wanted?"] }),
  entry("p8", "withdrawal", "No summary to Dana any more", { replaces: [{ ref: "p4", words: ["Send Dana a summary"] }] }),
], beneficiary: [], goal: [] };
// Another good answer: the duty of p3 without its trigger. Two runs at the same time can bring two different ones.
export const GOOD_TOO = { ...GOOD, reading: GOOD.reading.map((one) => (one.ref === "p3" ? { ...one, trigger: [] } : one)) };
// Refused: the trigger of p3 has words that p2 does not hold.
export const BAD = { ...GOOD, reading: GOOD.reading.map((one) => (one.ref === "p3" ? { ...one, trigger: from("p2", "after each meeting") } : one)) };
export const BAD_FAULTS = [{ code: "quote", place: "reading[2].trigger[0]" }];
// Refused for another reason: the owner's goal stands in no passage.
export const BAD_TOO = { ...GOOD, goal: from("p1", "a tidy folder") };
export const BAD_TOO_FAULTS = [{ code: "quote", place: "goal[0]" }];

const SCOPE = "not-checked";
export const D1 = { id: "D1", kind: "duty", from: "brief", ref: "p1", by: "owner", under: [], words: "The Archivist files meeting notes", actor: from("p1", "The Archivist"), trigger: [], effect: from("p1", "files meeting notes"), scope: SCOPE };
export const D2 = { id: "D2", kind: "duty", from: "brief", ref: "p3", by: "owner", under: ["When a meeting ends"], words: "Save the notes in the project folder", actor: from("about", "The Archivist"), trigger: from("p2", "When a meeting ends"), effect: from("p3", "Save the notes in the project folder"), scope: SCOPE };
export const L1 = { id: "L1", kind: "limit", from: "brief", ref: "p6", by: "owner", under: ["Never"], words: "Delete a note", actor: [], trigger: [] };
const missing = (id, concerns, ref) => ({ id, type: "missing-field", concerns, ref, note: null, goesTo: "evidence" });
export const RECORD = {
  schema: 2, revision: "1", about: ABOUT, authority: AUTHORITY, exclusions: EXCLUSIONS, beneficiary: [], goal: [],
  duties: [D1, D2], limits: [L1],
  open: [missing("O1", "D1.trigger", "p1"), missing("O2", "beneficiary", null), missing("O3", "goal", null), { id: "O4", type: "undecided", concerns: "p7", ref: "p7", note: "Is this wanted?", goesTo: "gardener" }],
  replaced: [{ ref: "p4", words: "Send Dana a summary", byRef: "p8", byWords: "No summary to Dana any more", by: null }],
  trace: [
    { ref: "p1", became: ["D1"] }, { ref: "p2", became: ["context"] }, { ref: "p3", became: ["D2"] }, { ref: "p4", became: ["replaced", "example"] },
    { ref: "p5", became: ["context"] }, { ref: "p6", became: ["L1"] }, { ref: "p7", became: ["O4"] }, { ref: "p8", became: ["withdrawal"] },
  ],
  repairs: [], attempts: 1, nodeDigest: NODE_DIGEST, highest: { D: 2, L: 1, O: 4 },
};

// ---------- second brief: a change on the base of the first record ----------
export const BRIEF_2 = { messages: [
  { by: "owner", text: "- Send Lee a summary.\n- Notes older than a year are deleted." },
  { by: "other", text: "Never mail a note outside the house." },
] };
export const BASE_2 = [
  { ref: "D1", by: "owner", kind: "duty", under: [], text: "The Archivist files meeting notes" },
  { ref: "D2", by: "owner", kind: "duty", under: ["When a meeting ends"], text: "Save the notes in the project folder" },
  { ref: "L1", by: "owner", kind: "limit", under: ["Never"], text: "Delete a note" },
];
export const GOOD_2 = { reading: [
  entry("p1", "duty", "Send Lee a summary", { effect: from("p1", "Send Lee a summary") }),
  entry("p2", "duty", "Notes older than a year are deleted", { replaces: [{ ref: "L1", words: [] }], effect: from("p2", "Notes older than a year are deleted") }),
  entry("p3", "limit", "Never mail a note outside the house"),
], beneficiary: from("p1", "Lee"), goal: [] };
const base = (one) => ({ ...one, from: "base" });
const D3 = { id: "D3", kind: "duty", from: "brief", ref: "p1", by: "owner", under: [], words: "Send Lee a summary", actor: [], trigger: [], effect: from("p1", "Send Lee a summary"), scope: SCOPE };
const D4 = { id: "D4", kind: "duty", from: "brief", ref: "p2", by: "owner", under: [], words: "Notes older than a year are deleted", actor: [], trigger: [], effect: from("p2", "Notes older than a year are deleted"), scope: SCOPE };
export const RECORD_2 = {
  schema: 2, revision: "2", about: ABOUT, authority: AUTHORITY, exclusions: EXCLUSIONS, beneficiary: from("p1", "Lee"), goal: [],
  duties: [base(D1), base(D2), D3, D4],
  limits: [{ id: "L2", kind: "limit", from: "brief", ref: "p3", by: "other", under: [], words: "Never mail a note outside the house", actor: [], trigger: [] }],
  open: [
    missing("O5", "D1.trigger", "p1"), missing("O6", "D3.actor", "p1"), missing("O7", "D3.trigger", "p1"), missing("O8", "D4.actor", "p2"), missing("O9", "D4.trigger", "p2"), missing("O10", "goal", null),
    { id: "O11", type: "foreign-limit", concerns: "L2", ref: "p3", note: null, goesTo: "conflict" },
  ],
  replaced: [{ ref: "L1", words: "Delete a note", byRef: "p2", byWords: "Notes older than a year are deleted", by: "D4", limit: { ...L1, from: "base", over: [] } }],
  trace: [{ ref: "D1", became: ["D1"] }, { ref: "D2", became: ["D2"] }, { ref: "L1", became: ["replaced"] }, { ref: "O4", became: ["asked-before"] }, { ref: "p1", became: ["D3"] }, { ref: "p2", became: ["D4"] }, { ref: "p3", became: ["L2"] }],
  repairs: [], attempts: 1, nodeDigest: NODE_DIGEST, highest: { D: 4, L: 2, O: 11 },
};

// ---------- short briefs ----------
export const one = (text, by = "owner") => ({ messages: [{ by, text }] });
export const only = (kind, words, more) => ({ reading: [entry("p1", kind, words, more)], beneficiary: [], goal: [] });
