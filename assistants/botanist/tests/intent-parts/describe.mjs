import { statement } from "./base.help.mjs";
import { asLine, asRange, each, inWords, namesTheChange, withoutRange } from "./shapes.help.mjs";
import { putStrange, shapeAround } from "./strange.help.mjs";
import { ABSENT } from "./kit.mjs";

export const title = "split, ask and check of botanist.intent";

const LATER = "comes with execute, next part";
export const lines = {
  W1: { text: "who and why", nobody: "context" }, W2: { text: "not part of it", nobody: "excluded by the card" }, W3: { text: "where it comes from", nobody: "origin" },
  M1: "split into passages; the same messages give the same passages again", M2: "about reaches the question unchanged", M3: "each passage carries its headings as references", M4: "all faults are reported at once, from top to bottom",
  M5: { text: "a refused answer is asked for once more", nobody: LATER }, M6: { text: "open points", nobody: LATER }, M7: { text: "duties and limits in force", nobody: LATER }, M8: { text: "trace", nobody: LATER }, M9: { text: "every step can be repeated", nobody: LATER },
  N1: "nothing is changed, added, shortened or left out", N2: "a quote that does not stand in the named passage never counts", N3: "a passage without an entry never goes unnoticed", N4: "nobody replaces what they may not replace",
  N5: "a statement of other never becomes a duty", N6: "an answer for another question never counts", N7: { text: "changed brief under the same request", nobody: LATER }, N8: "a missing base is never read as new work", N9: { text: "scope not-checked", nobody: LATER },
  D1: "form unclear: refused", D2: { text: "refused twice: hold", nobody: LATER }, D3: "unknown author: of a message an error, of a base statement the owner", D4: "unclear whether a sentence ends: not split",
  P1: { text: "the brief is a sealed file from the attachments", nobody: LATER }, P2: "messages: a list with at least one, exactly by and text, at from 1, order kept", P3: "byte range: first byte of the first word to the first byte after the passage",
  P4: "a mark with nothing behind it gives no passage; a message without any passage is an error", P5: "indentation, tab and no-break space",
  S1: "fenced code: one passage with the lines of the fence, line breaks kept", S2: "heading, without the signs, also the closing ones", S3: "list item and the lines that belong to it", S4: "table: a passage for each row, line of dashes dropped", S5: "paragraph, line breaks and several blanks become one blank", S6: "where a sentence ends",
  H1: "under: headings of falling level in the same message", H2: "order in under: headings, introduction, enclosing items, first row", H3: "under: first row of the table",
  U1: "introduction: all passages of the last paragraph outside a list since the last heading, for every list, table and code after it", U2: "blank lines change nothing", U3: "all passages of the items that enclose an item, and only of those", U4: "code or a table in a list stands under all open items", U5: "a list ends only at a heading or a paragraph without indentation; nothing carries over into the next message", U6: "an indented paragraph in a list closes the items with the same or more indentation and stands under those still open", U7: "such a paragraph introduces inside its item, until the item ends or its next paragraph comes", U8: "a blank line between table rows",
  B1: { text: "where the base comes from", nobody: LATER }, B2: { text: "is the node needed", nobody: LATER },
  K1: "the question holds about, passages, base and inputDigest, no start and end", K2: "inputDigest: SHA-256 of exactly the three, fields in the order of the card", K3: "a base statement: exactly ref, by, kind, under, text, handed on unchanged", K4: "a passage: exactly its fields; no ref twice; under names earlier passages",
  F1: "shape", F2: "coverage", F3: "order", F4: "quote", F5: "replaces", F6: "authority", F7: "double",
  R1: "the only repair, named in repairs", T1: "who may replace", T2: "a limit of other is accepted", A1: "actor, trigger, effect outside a duty may be filled and are checked, also the effect of a limit", A2: "beneficiary and goal may have several entries",
  Z1: { text: "the record, ids, open points, limits of others", nobody: LATER },
  V1: "only a line feed ends a line; a lone carriage return, U+2028 and U+2029 are blanks, except in code", V2: "a value JSON cannot hold is a fault of form; check does not throw", V3: "the time grows with the length, not faster", V4: "a base statement may have the ref of a passage: in replaces, empty words mean the base",
  E1: "the worked example, right", E2: "the worked example, three wrong answers", E3: "the worked example, borderline", E4: "a wrong reading with right quotes is not noticed by a program",
  I1: "check answers ok with reading, beneficiary, goal, repairs, or not ok with faults", I2: "check never throws for a bad answer", I3: { text: "execute, its steps and states", nobody: LATER }, I4: "check with a damaged question is an error",
};

// ---------- questions ----------
export const questions = [];

// ---------- split ----------
const brief = [{ by: "owner", text: "# Never\nDelete a note." }, { by: "gardener", text: "Save the notes. Tell Dana." }, { by: "other", text: "Print every note." }];
const one = (text) => ({ "messages.0.text": text });
const two = (first, second) => ({ messages: [{ by: "owner", text: first }, { by: "owner", text: second }] });
const gives = (...passages) => ({ is: { "": passages } });

// ---------- ask ----------
const PASSAGES = [
  { ref: "p1", at: 1, by: "gardener", under: [], text: "Save the notes.", start: 0, end: 15 },
  { ref: "p2", at: 2, by: "owner", under: [], text: "Never", start: 2, end: 7 },
  { ref: "p3", at: 2, by: "owner", under: ["p2"], text: "Delete a note.", start: 10, end: 24 },
];
const BASE = [statement("D1", "owner", "duty", [], "Tag the notes"), statement("L2", "other", "limit", ["Never"], "Send mail")];
const material = { about: "The Archivist", passages: PASSAGES, base: BASE };
const reversed = (record) => Object.fromEntries(Object.entries(record).reverse());

// ---------- check ----------
const quote = (text, ref) => [{ text, ref }];
const entry = (ref, kind, words, more = {}) => ({ ref, kind, words, replaces: [], actor: [], trigger: [], effect: [], note: [], ...more });
const said = (ref, by, text, under = []) => ({ ref, at: 1, by, under, text, start: 0, end: text.length });
const questionOf = (program, x) => program.ask({ about: x.about, passages: x.passages, base: x.base });
const answerOf = (program, x) => ({ inputDigest: x.digest ?? questionOf(program, x).inputDigest, reading: x.reading, beneficiary: x.beneficiary, goal: x.goal });
const judged = {
  run: (program, x) => inWords(program.check(questionOf(program, x), answerOf(program, x))),
  accepted: (x) => ({ ok: true, reading: x.reading, beneficiary: x.beneficiary, goal: x.goal, repairs: [] }),
};
const faults = (...found) => ({ is: { ok: false, faults: found } });

// The worked example of the card.
const story = [
  { by: "owner", text: "The Archivist files meeting notes.\n\n# When a meeting ends\n\n- Save the notes in the project folder.\n- Send Dana a summary, for example by mail.\n\n# Never\n\n- Delete a note." },
  { by: "gardener", text: "Perhaps it could also tag the notes." },
  { by: "owner", text: "No summary to Dana any more." },
];
const ARCHIVIST = quote("The Archivist", "about");
const storyReading = [
  entry("p1", "duty", "The Archivist files meeting notes", { actor: quote("The Archivist", "p1"), effect: quote("files meeting notes", "p1") }),
  entry("p2", "context", "When a meeting ends"),
  entry("p3", "duty", "Save the notes in the project folder", { actor: ARCHIVIST, trigger: quote("When a meeting ends", "p2"), effect: quote("Save the notes in the project folder", "p3") }),
  entry("p4", "duty", "Send Dana a summary", { actor: ARCHIVIST, trigger: quote("When a meeting ends", "p2"), effect: quote("Send Dana a summary", "p4") }),
  entry("p5", "context", "Never"),
  entry("p6", "limit", "Delete a note"),
  entry("p7", "open", "Perhaps it could also tag the notes", { note: ["Shall the notes be tagged?"] }),
  entry("p8", "withdrawal", "No summary to Dana any more", { replaces: [{ ref: "p4", words: ["Send Dana a summary"] }] }),
];
const WRONG_TRIGGER = quote("after each meeting", "p2");
const NOT_ALLOWED = entry("p7", "duty", "tag the notes", { replaces: [{ ref: "p4", words: ["Send Dana a summary"] }] });
const EMPTY = { text: "", ref: "" };

// An answer in which every field is filled, for the form of single fields.
const filled = {
  about: "The Archivist", base: [],
  passages: [said("p1", "owner", "The Archivist files every note."), said("p2", "owner", "When a meeting ends, the Archivist files the minutes for Dana, so that nobody forgets.")],
};
const filledAnswer = {
  reading: [
    entry("p1", "duty", "The Archivist files every note"),
    entry("p2", "duty", "the Archivist files the minutes", { replaces: [{ ref: "p1", words: ["The Archivist files every note"] }], actor: quote("the Archivist", "p2"), trigger: quote("When a meeting ends", "p2"), effect: quote("files the minutes", "p2"), note: ["Minutes in place of all notes."] }),
  ],
  beneficiary: quote("Dana", "p2"), goal: quote("nobody forgets", "p2"),
};
const SHAPE = "not ok, shape at the changed place";
const formView = (program, x) => {
  const question = questionOf(program, filled);
  const answer = program.check(question, x.answer);
  return namesTheChange(answer, { inputDigest: question.inputDigest, ...filledAnswer }, x.answer) ? SHAPE : inWords(answer);
};
const text = { type: "text" };
const whole = { type: "whole" };
const all = (line) => ({ missing: line, null: line, type: line, empty: line, blank: line, form: line, unknown: line, value: line, edge: line });
const quoted = (max) => ({ type: "list", min: 0, ...(max ? { max } : {}), of: { type: "record", fields: { text, ref: text } } });
const leftOut = { ...whole, optional: true, leave: { null: "ask leaves the field out anyway", type: "ask leaves the field out anyway" } };

// Quotes: one passage with everything that is easy to cut wrongly.
const TRICKY = "Keep illegal or legal copies in my_notes, v2 of 100 (all) at the Café.";
const said2 = "When Dana asks, send them.";
const words = (value) => ({ "reading.0.words": value });
const context = (field, value, ref) => ({ [`reading.0.${field}`]: quote(value, ref) });

// Authors: each of the three speaks twice; the base has one statement of each and two of unknown authors.
const parties = {
  about: "The Archivist",
  passages: [said("p1", "owner", "Save every note."), said("p2", "gardener", "Tag every note."), said("p3", "other", "Print every note."), said("p4", "owner", "Keep tags short."), said("p5", "gardener", "Keep names short."), said("p6", "other", "Never print drafts.")],
  base: [statement("D1", "owner", "duty", [], "File the minutes"), statement("D2", "gardener", "duty", [], "Sort the minutes"), statement("D3", "other", "limit", ["Never"], "Mail the minutes"), statement("L1", "unknown", "limit", ["Never"], "Delete minutes"), statement("L2", "somebody", "limit", [], "Do not rename minutes")],
  reading: [entry("p1", "duty", "Save every note"), entry("p2", "duty", "Tag every note"), entry("p3", "context", "Print every note"), entry("p4", "duty", "Keep tags short"), entry("p5", "duty", "Keep names short"), entry("p6", "limit", "Never print drafts")],
  beneficiary: [], goal: [],
};
const OWNER = 3;
const GARDENER = 4;
const OTHER = 5;
const entryOf = { p1: { ref: "p1", words: ["Save every note"] }, p2: { ref: "p2", words: ["Tag every note"] }, p3: { ref: "p3", words: ["Print every note"] } };
const target = (ref) => entryOf[ref] ?? { ref, words: [] };
const replacing = (who, ...refs) => ({ [`reading.${who}.replaces`]: refs.map(target) });

// Eleven passages: p10 comes after p9, and p1 is not p10.
const COUNTED = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh"];
const longReading = COUNTED.map((count, index) => entry(`p${index + 1}`, "context", `Save the ${count} note`));

export const situations = {
  brief: {
    start: () => ({ messages: brief }), run: (program, x) => each(program.split(x.messages), withoutRange), right: "P2", keeps: "N1", twice: "M1",
    accepted: (x) => [
      { ref: "p1", at: 1, by: "owner", under: [], text: "Never" }, { ref: "p2", at: 1, by: "owner", under: ["p1"], text: "Delete a note." },
      { ref: "p3", at: 2, by: "gardener", under: [], text: "Save the notes." }, { ref: "p4", at: 2, by: "gardener", under: [], text: "Tell Dana." },
      { ref: "p5", at: 3, by: x.messages[2].by, under: [], text: "Print every note." },
    ],
    lines: all("P2"),
    fields: { messages: { type: "list", of: { type: "record", fields: { by: { type: "oneOf", values: ["owner", "gardener", "other"], lines: all("D3") }, text } } } },
  },
  text: { start: () => ({ messages: [{ by: "owner", text: "# Never\n- Delete a note." }] }), run: (program, x) => each(program.split(x.messages), asLine), right: "M3", accepted: () => ["p1: Never", "p2 < p1: Delete a note."] },
  ranges: { start: () => ({ messages: [{ by: "owner", text: "Save notes. Then stop." }] }), run: (program, x) => each(program.split(x.messages), asRange), right: "P3", accepted: () => ["0-11", "12-22"] },
  ask: {
    start: () => material, run: (program, x) => program.ask(x), right: "K1", keeps: "N1", twice: "M1",
    look: ({ inputDigest: _digest, ...rest }) => rest,
    accepted: (x) => ({ about: x.about, base: x.base, passages: x.passages.map(withoutRange) }),
    lines: all("D1"),
    fields: {
      about: text,
      passages: { type: "list", lines: all("K4"), of: { type: "record", lines: all("K4"), fields: {
        ref: { ...text, lines: all("K4") }, at: { ...whole, lines: all("K4") }, by: { type: "oneOf", values: ["owner", "gardener", "other"], lines: all("D3") }, under: { type: "list", min: 0, of: text, lines: all("K4") }, text: { ...text, lines: all("K4") },
        start: { ...leftOut, lines: all("K1") }, end: { ...leftOut, lines: all("K1") } } } },
      base: { type: "list", min: 0, lines: { ...all("K3"), missing: "N8", null: "N8" }, of: { type: "record", lines: all("K3"), fields: {
        ref: { ...text, lines: all("K3") }, by: { ...text, lines: all("K3") }, kind: { type: "oneOf", values: ["duty", "limit"], lines: all("K3") },
        under: { type: "list", min: 0, of: text, lines: all("K3") }, text: { ...text, lines: all("K3") } } } },
    },
  },
  digests: {
    start: () => ({ one: material, other: material }), right: "K2", accepted: () => "the same digest",
    run: (program, x) => (program.ask(x.one).inputDigest === program.ask(x.other).inputDigest ? "the same digest" : "another digest"),
  },
  asked: {
    start: () => ({ messages: story }), right: "E1", run: (program, x) => program.ask({ about: "The Archivist", passages: program.split(x.messages), base: [] }).passages,
    accepted: () => [
      { ref: "p1", at: 1, by: "owner", under: [], text: "The Archivist files meeting notes." },
      { ref: "p2", at: 1, by: "owner", under: [], text: "When a meeting ends" },
      { ref: "p3", at: 1, by: "owner", under: ["p2"], text: "Save the notes in the project folder." },
      { ref: "p4", at: 1, by: "owner", under: ["p2"], text: "Send Dana a summary, for example by mail." },
      { ref: "p5", at: 1, by: "owner", under: [], text: "Never" },
      { ref: "p6", at: 1, by: "owner", under: ["p5"], text: "Delete a note." },
      { ref: "p7", at: 2, by: "gardener", under: [], text: "Perhaps it could also tag the notes." },
      { ref: "p8", at: 3, by: "owner", under: [], text: "No summary to Dana any more." },
    ],
  },
  story: {
    start: () => ({ messages: story, about: "The Archivist", base: [], reading: storyReading, beneficiary: [], goal: [] }), right: "E1", accepted: judged.accepted, twice: "I1",
    run: (program, x) => judged.run(program, { ...x, passages: program.split(x.messages) }),
  },
  form: {
    start: (program) => ({ answer: { inputDigest: questionOf(program, filled).inputDigest, ...filledAnswer } }), run: formView, right: "I1", refused: SHAPE, keeps: "N1",
    accepted: (x) => ({ ok: true, reading: x.answer.reading, beneficiary: x.answer.beneficiary, goal: x.answer.goal, repairs: [] }), lines: all("F1"),
    fields: { answer: { type: "record", fields: {
      inputDigest: text, beneficiary: quoted(), goal: quoted(),
      reading: { type: "list", leave: { empty: "coverage, own case F2-5" }, of: { type: "record", fields: {
        ref: text, kind: { type: "oneOf", values: ["duty", "limit", "withdrawal"] }, words: text, actor: quoted(1), trigger: quoted(1), effect: quoted(1), note: { type: "list", min: 0, max: 1, of: text },
        replaces: { type: "list", min: 0, of: { type: "record", fields: { ref: text, words: { type: "list", max: 1, leave: { empty: "allowed in form, own cases F5" }, of: text } } } },
      } } },
    } } },
  },
  damaged: {
    start: (program) => { const question = program.ask(material); return { question, answer: { inputDigest: question.inputDigest, reading: [entry("p1", "duty", "Save the notes"), entry("p2", "context", "Never"), entry("p3", "limit", "Delete a note")], beneficiary: [], goal: [] } }; },
    run: (program, x) => inWords(program.check(x.question, x.answer)), right: "I4", accepted: (x) => ({ ok: true, reading: x.answer.reading, beneficiary: [], goal: [], repairs: [] }),
  },
  quotes: {
    ...judged, right: "F4",
    start: () => ({ about: "The Archivist of Dana", passages: [said("p1", "owner", TRICKY), said("p2", "owner", said2)], base: BASE, reading: [entry("p1", "context", TRICKY), entry("p2", "context", said2)], beneficiary: [], goal: [] }),
  },
  authors: { ...judged, start: () => parties, right: "T2" },
  // x names the strange value and its place in a good answer, because such a value cannot stand in the table itself.
  strange: {
    start: () => ({ value: "", at: "" }), right: "V2", refused: SHAPE,
    accepted: () => ({ ok: true, reading: filledAnswer.reading, beneficiary: filledAnswer.beneficiary, goal: filledAnswer.goal, repairs: [] }),
    run: (program, x) => {
      const question = questionOf(program, filled);
      const found = program.check(question, putStrange({ inputDigest: question.inputDigest, ...structuredClone(filledAnswer) }, x.at, x.value));
      return x.around && shapeAround(found, x.around) ? SHAPE : inWords(found);
    },
  },
  long: {
    ...judged, right: "F3",
    start: () => ({ about: "The Archivist", passages: COUNTED.map((count, index) => said(`p${index + 1}`, "owner", `Save the ${count} note.`)), base: [], reading: longReading, beneficiary: [], goal: [] }),
  },
};

const NEVER = "Never do this:\n";
const strange = (value, at, around = "") => ({ value, at, around });
const another = { is: { "": "another digest" } };
const theSame = { is: { "": "the same digest" } };
export const own = [
  // ----- headings and what stands above
  ["H1-1", "text", "headings of falling and rising level", one("# Rules\n## Never\nDelete a note.\n### Drafts\nPrint a draft.\n## Always\nSave the notes.\n# Style\nKeep them short."),
    gives("p1: Rules", "p2 < p1: Never", "p3 < p1 p2: Delete a note.", "p4 < p1 p2: Drafts", "p5 < p1 p2 p4: Print a draft.", "p6 < p1: Always", "p7 < p1 p6: Save the notes.", "p8: Style", "p9 < p8: Keep them short.")],
  ["H1-2", "text", "a level is skipped", one("# Rules\n### Never\nDelete a note.\n## Always\nSave the notes."), gives("p1: Rules", "p2 < p1: Never", "p3 < p1 p2: Delete a note.", "p4 < p1: Always", "p5 < p1 p4: Save the notes.")],
  ["H1-3", "text", "the first heading is the deepest", one("### Never\nDelete a note.\n# Always\nSave the notes."), gives("p1: Never", "p2 < p1: Delete a note.", "p3: Always", "p4 < p3: Save the notes.")],
  ["H1-4", "text", "a heading reaches every paragraph and item below it, over blank lines", one("# Never\n\nDelete a note.\n\nPrint a draft.\n\n- Rename a file."), gives("p1: Never", "p2 < p1: Delete a note.", "p3 < p1: Print a draft.", "p4 < p1 p3: Rename a file.")],
  ["H1-5", "text", "a heading reaches table rows and code", one("# Never\n| what | whose |\n|---|---|\n| delete | notes |\n```\nrm notes\n```"), gives("p1: Never", "p2 < p1: | what | whose |", "p3 < p1 p2: | delete | notes |", "p4 < p1: ```\nrm notes\n```")],
  ["H1-6", "brief", "a heading does not reach the next message", { messages: [{ by: "owner", text: "# Never" }, { by: "owner", text: "Save the notes." }, { by: "gardener", text: "## Style\nKeep them short." }] },
    { is: { "": [{ ref: "p1", at: 1, by: "owner", under: [], text: "Never" }, { ref: "p2", at: 2, by: "owner", under: [], text: "Save the notes." }, { ref: "p3", at: 3, by: "gardener", under: [], text: "Style" }, { ref: "p4", at: 3, by: "gardener", under: ["p3"], text: "Keep them short." }] } }],
  ["H2-1", "text", "heading, introduction and enclosing item together, outermost first", one(`# Rules\n${NEVER}- With notes\n  - delete one`), gives("p1: Rules", "p2 < p1: Never do this:", "p3 < p1 p2: With notes", "p4 < p1 p2 p3: delete one")],
  ["H2-2", "text", "heading, introduction and first row together", one(`# Rules\n${NEVER}| what |\n|---|\n| delete |`), gives("p1: Rules", "p2 < p1: Never do this:", "p3 < p1 p2: | what |", "p4 < p1 p2 p3: | delete |")],
  ["H3-1", "text", "every row stands under the first row", one("| never | why |\n|---|---|\n| delete | lost |\n| print | paper |"), gives("p1: | never | why |", "p2 < p1: | delete | lost |", "p3 < p1: | print | paper |")],
  ["H3-2", "text", "a second table has its own first row", one("| one |\n| two |\n\nNext table.\n\n| three |\n| four |"), gives("p1: | one |", "p2 < p1: | two |", "p3: Next table.", "p4 < p3: | three |", "p5 < p3 p4: | four |")],

  // ----- what introduces a list, a table or code
  ["U1-1", "text", "a sentence with a colon reaches every item", one(`${NEVER}- Delete a note.\n- Print a draft.`), gives("p1: Never do this:", "p2 < p1: Delete a note.", "p3 < p1: Print a draft.")],
  ["U1-2", "text", "three sentences, none with a colon: all three", one("These are the house rules. Never do the following. The list is complete.\n- Delete a note."), gives("p1: These are the house rules.", "p2: Never do the following.", "p3: The list is complete.", "p4 < p1 p2 p3: Delete a note.")],
  ["U1-3", "text", "Never in bold as a line of its own", one("**Never**\n- Delete a note."), gives("p1: **Never**", "p2 < p1: Delete a note.")],
  ["U1-4", "text", "two sentences, the limit in the first", one("Never do the following. The list is complete.\n- Delete a note."), gives("p1: Never do the following.", "p2: The list is complete.", "p3 < p1 p2: Delete a note.")],
  ["U1-5", "text", "two sentences before a table: every row", one("Never do the following. The table is complete.\n| what |\n|---|\n| delete |"), gives("p1: Never do the following.", "p2: The table is complete.", "p3 < p1 p2: | what |", "p4 < p1 p2 p3: | delete |")],
  ["U1-6", "text", "two sentences before code", one("Never run this here. It deletes notes.\n```\nrm notes\n```"), gives("p1: Never run this here.", "p2: It deletes notes.", "p3 < p1 p2: ```\nrm notes\n```")],
  ["U1-7", "text", "only the paragraph directly before the list", one("Save the notes.\n\nNever do the following.\n- Delete a note."), gives("p1: Save the notes.", "p2: Never do the following.", "p3 < p2: Delete a note.")],
  ["U1-8", "text", "code stands between the paragraph and the list: the paragraph still counts", one(`${NEVER}\`\`\`\nrm notes\n\`\`\`\n- Delete a note.`), gives("p1: Never do this:", "p2 < p1: ```\nrm notes\n```", "p3 < p1: Delete a note.")],
  ["U1-9", "text", "a paragraph below an introduced list stands under nothing", one(`${NEVER}- Delete a note.\n\nThat is all`), gives("p1: Never do this:", "p2 < p1: Delete a note.", "p3: That is all")],
  ["U1-10", "text", "a table stands between the paragraph and the list", one(`${NEVER}| what |\n|---|\n- Delete a note.`), gives("p1: Never do this:", "p2 < p1: | what |", "p3 < p1: Delete a note.")],
  ["U1-11", "text", "one paragraph for a table, two pieces of code and a list with another table", one(`${NEVER}| what |\n\`\`\`\nrm one\n\`\`\`\n\n~~~\nrm two\n~~~\n- Delete a note.\n| more |`), gives("p1: Never do this:", "p2 < p1: | what |", "p3 < p1: ```\nrm one\n```", "p4 < p1: ~~~\nrm two\n~~~", "p5 < p1: Delete a note.", "p6 < p1 p5: | more |")],
  ["U1-12", "text", "the next paragraph takes the place of the introduction", one(`${NEVER}- Delete a note.\n\nDo this:\n- Save the notes.`), gives("p1: Never do this:", "p2 < p1: Delete a note.", "p3: Do this:", "p4 < p3: Save the notes.")],
  ["U1-13", "text", "the next paragraph between two pieces of code", one("Never run this:\n```\nrm notes\n```\nRun this:\n```\nsave notes\n```"), gives("p1: Never run this:", "p2 < p1: ```\nrm notes\n```", "p3: Run this:", "p4 < p3: ```\nsave notes\n```")],
  ["U1-14", "text", "a new heading ends the introduction, also after a table and also for code", one(`${NEVER}| delete |\n# Always\n| save |\n\`\`\`\nsave notes\n\`\`\``), gives("p1: Never do this:", "p2 < p1: | delete |", "p3: Always", "p4 < p3: | save |", "p5 < p3: ```\nsave notes\n```")],
  ["U2-1", "text", "a blank line between the introduction and the list", one(`${NEVER}\n- Delete a note.`), gives("p1: Never do this:", "p2 < p1: Delete a note.")],
  ["U2-2", "text", "blank lines everywhere in the list", one(`${NEVER}\n- With notes\n\n  - delete one\n\n\n  - print one\n\n- Print a draft`), gives("p1: Never do this:", "p2 < p1: With notes", "p3 < p1 p2: delete one", "p4 < p1 p2: print one", "p5 < p1: Print a draft")],
  ["U2-3", "text", "blank lines before a table and before code", one("Never delete these:\n\n| what |\n\nNever run this:\n\n```\nrm notes\n```"), gives("p1: Never delete these:", "p2 < p1: | what |", "p3: Never run this:", "p4 < p3: ```\nrm notes\n```")],
  ["U2-4", "text", "a blank line between an item and code", one("- Never run this\n\n```\nrm notes\n```"), gives("p1: Never run this", "p2 < p1: ```\nrm notes\n```")],
  ["U2-5", "text", "a blank line after the paragraph of an item", one("- Cleanup\n\n  Never do this:\n\n  - Delete a note."), gives("p1: Cleanup", "p2 < p1: Never do this:", "p3 < p1 p2: Delete a note.")],
  ["U3-1", "text", "two items side by side, one below the second: only the one that encloses it", one("- Save the notes\n- Never\n  - Delete a note."), gives("p1: Save the notes", "p2: Never", "p3 < p2: Delete a note.")],
  ["U3-2", "text", "the enclosing item has two sentences: both", one("- Drafts here. Never do this:\n  - Delete a note."), gives("p1: Drafts here.", "p2: Never do this:", "p3 < p1 p2: Delete a note.")],
  ["U3-3", "text", "the enclosing item has three sentences: all three", one("- Drafts here. Never do this. The list is complete.\n  - Delete a note."), gives("p1: Drafts here.", "p2: Never do this.", "p3: The list is complete.", "p4 < p1 p2 p3: Delete a note.")],
  ["U3-4", "text", "items in three depths and back", one("- Never\n  - Delete a note\n    - not even drafts\n  - Print a draft\n- Save the notes\n  - All of them"), gives("p1: Never", "p2 < p1: Delete a note", "p3 < p1 p2: not even drafts", "p4 < p1: Print a draft", "p5: Save the notes", "p6 < p5: All of them")],
  ["U3-5", "text", "indentation falls only half way back", one("- Never\n    - Delete a note\n  - Print a draft"), gives("p1: Never", "p2 < p1: Delete a note", "p3 < p1: Print a draft")],
  ["U3-6", "text", "two sentences of a nested item: both under the enclosing one, not under each other", one("- Never\n  - Delete a note. Print a draft."), gives("p1: Never", "p2 < p1: Delete a note.", "p3 < p1: Print a draft.")],
  ["U3-7", "text", "numbered items with a nested list", one("1. Never\n   - Delete a note\n2. Save the notes"), gives("p1: Never", "p2 < p1: Delete a note", "p3: Save the notes")],
  ["U4-1", "text", "code directly after a nested item: introduction and all items around it", one(`${NEVER}- With notes\n  - run this\n\`\`\`\nrm notes\n\`\`\``), gives("p1: Never do this:", "p2 < p1: With notes", "p3 < p1 p2: run this", "p4 < p1 p2 p3: ```\nrm notes\n```")],
  ["U4-2", "text", "a table directly after a nested item", one("- Never delete\n  - One of these. Or these.\n| what |\n|---|\n| notes |"), gives("p1: Never delete", "p2 < p1: One of these.", "p3 < p1: Or these.", "p4 < p1 p2 p3: | what |", "p5 < p1 p2 p3 p4: | notes |")],
  ["U5-1", "text", "a heading ends the list and its introduction", one(`${NEVER}- With notes\n# Always\n  - Save the notes.`), gives("p1: Never do this:", "p2 < p1: With notes", "p3: Always", "p4 < p3: Save the notes.")],
  ["U5-2", "text", "a heading stands between the introduction and the list", one(`${NEVER}# Always\n- Save the notes.`), gives("p1: Never do this:", "p2: Always", "p3 < p2: Save the notes.")],
  ["U5-3", "text", "a paragraph ends the list and introduces the next one", one(`${NEVER}- With notes\n\nThat is all.\n  - Save the notes.`), gives("p1: Never do this:", "p2 < p1: With notes", "p3: That is all.", "p4 < p3: Save the notes.")],
  ["U5-4", "text", "code without indentation does not end the list", one(`${NEVER}- With notes\n\`\`\`\nrun\n\`\`\`\n  - Delete one.`), gives("p1: Never do this:", "p2 < p1: With notes", "p3 < p1 p2: ```\nrun\n```", "p4 < p1 p2: Delete one.")],
  ["U5-5", "text", "code with indentation does not end the list", one(`${NEVER}- With notes\n  \`\`\`\n  run\n  \`\`\`\n  - Delete one.\n- Print one.`), gives("p1: Never do this:", "p2 < p1: With notes", "p3 < p1 p2: ```\n  run\n  ```", "p4 < p1 p2: Delete one.", "p5 < p1: Print one.")],
  ["U5-6", "text", "a table does not end the list, with and without indentation", one("- Never\n  | a |\n  - Delete a note.\n| b |\n  - Print a note."), gives("p1: Never", "p2 < p1: | a |", "p3 < p1: Delete a note.", "p4 < p1 p3: | b |", "p5 < p1: Print a note.")],
  ["U5-7", "text", "an introduction does not reach the next message", two("Never do this:", "- Save the notes."), gives("p1: Never do this:", "p2: Save the notes.")],
  ["U5-8", "text", "an item does not enclose an item of the next message", two("- Never", "  - Save the notes."), gives("p1: Never", "p2: Save the notes.")],
  ["U5-9", "text", "a table of the next message does not stand under the item before", two("- Never", "| one |"), gives("p1: Never", "p2: | one |")],
  ["U5-10", "text", "a heading stands between the introduction and a table", one(`${NEVER}# Always\n| save |`), gives("p1: Never do this:", "p2: Always", "p3 < p2: | save |")],
  ["U5-11", "text", "the second step after code without indentation stands under nothing", one("1. Never run this:\n```\nrm notes\n```\n2. Save the notes"), gives("p1: Never run this:", "p2 < p1: ```\nrm notes\n```", "p3: Save the notes")],
  ["U5-12", "text", "a paragraph without indentation after code ends the list", one("- Never run this\n```\nrm notes\n```\nSave these:\n  - All notes"), gives("p1: Never run this", "p2 < p1: ```\nrm notes\n```", "p3: Save these:", "p4 < p3: All notes")],
  ["U6-1", "text", "an indented paragraph after an item", one("- Never\n\n  Delete a note."), gives("p1: Never", "p2 < p1: Delete a note.")],
  ["U6-2", "text", "an indented paragraph below introduction and nested item", one(`${NEVER}- With notes\n  - Old ones\n\n    Delete them all.`), gives("p1: Never do this:", "p2 < p1: With notes", "p3 < p1 p2: Old ones", "p4 < p1 p2 p3: Delete them all.")],
  ["U6-3", "text", "the list goes on after an indented paragraph", one(`${NEVER}- With notes\n\n  Old ones first.\n- Print a draft`), gives("p1: Never do this:", "p2 < p1: With notes", "p3 < p1 p2: Old ones first.", "p4 < p1: Print a draft")],
  ["U6-4", "text", "the paragraph closes the items with the same indentation and does not stand under them", one("- Cleanup\n  - Never\n\n  Save the rest:\n    - All drafts"), gives("p1: Cleanup", "p2 < p1: Never", "p3 < p1: Save the rest:", "p4 < p1 p3: All drafts")],
  ["U6-8", "text", "the example of the card: only under Cleanup", one("- Cleanup\n  - Never\n\n  Save the rest."), gives("p1: Cleanup", "p2 < p1: Never", "p3 < p1: Save the rest.")],
  ["U6-9", "text", "no item stays open: under nothing, and what follows stands under the paragraph", one("  - Never\n\n  Save these:\n  - All notes"), gives("p1: Never", "p2: Save these:", "p3 < p2: All notes")],
  ["U6-10", "text", "no item stays open: not under the introduction of the list either", one("Rules:\n  - Never\n\n  Save these:"), gives("p1: Rules:", "p2 < p1: Never", "p3: Save these:")],
  ["U6-11", "text", "no item stays open: under the headings only", one("# Notes\nRules:\n  - Never\n\n  Save these:"), gives("p1: Notes", "p2 < p1: Rules:", "p3 < p1 p2: Never", "p4 < p1: Save these:")],
  ["U6-12", "text", "a closed item takes its paragraph along; introduction and outer item stay", one("Rules:\n- Cleanup\n  - Never\n\n    Delete these:\n\n  Save the rest."), gives("p1: Rules:", "p2 < p1: Cleanup", "p3 < p1 p2: Never", "p4 < p1 p2 p3: Delete these:", "p5 < p1 p2: Save the rest.")],
  ["U6-5", "text", "the same paragraph without indentation ends the list", one("- Never\n\nSave these:\n  - All notes"), gives("p1: Never", "p2: Save these:", "p3 < p2: All notes")],
  ["U6-6", "text", "an indented paragraph directly after code in the list", one("- Never run this\n  ```\n  rm notes\n  ```\n  Not even once."), gives("p1: Never run this", "p2 < p1: ```\n  rm notes\n  ```", "p3 < p1: Not even once.")],
  ["U6-7", "text", "an indented paragraph without a list is an ordinary one", one("Never do this:\n\n  Save these:\n- All notes"), gives("p1: Never do this:", "p2: Save these:", "p3 < p2: All notes")],
  ["U7-1", "text", "the paragraph reaches the nested item, not the next item", one("- Cleanup\n\n  Never do this:\n  - Delete a note.\n- Save the notes"), gives("p1: Cleanup", "p2 < p1: Never do this:", "p3 < p1 p2: Delete a note.", "p4: Save the notes")],
  ["U7-2", "text", "two sentences of the paragraph, and two depths below it", one("- Cleanup\n\n  Never do this. The list is complete.\n  - With drafts\n    - delete one"), gives("p1: Cleanup", "p2 < p1: Never do this.", "p3 < p1: The list is complete.", "p4 < p1 p2 p3: With drafts", "p5 < p1 p2 p3 p4: delete one")],
  ["U7-3", "text", "the next paragraph of the item takes its place and does not stand under it", one("- Cleanup\n\n  Never run this:\n  ```\n  rm notes\n  ```\n\n  Run this:\n  ```\n  save notes\n  ```"), gives("p1: Cleanup", "p2 < p1: Never run this:", "p3 < p1 p2: ```\n  rm notes\n  ```", "p4 < p1: Run this:", "p5 < p1 p4: ```\n  save notes\n  ```")],
  ["U7-4", "text", "table and code without indentation stand under the paragraph too", one("- Cleanup\n\n  Never delete these:\n| what |\n|---|\n| notes |\n```\nrm notes\n```"), gives("p1: Cleanup", "p2 < p1: Never delete these:", "p3 < p1 p2: | what |", "p4 < p1 p2 p3: | notes |", "p5 < p1 p2: ```\nrm notes\n```")],
  ["U7-5", "text", "the paragraph of a nested item ends with that item", one("- Cleanup\n  - Drafts\n\n    Never do this:\n    - delete one\n  - Notes\n    - save all"), gives("p1: Cleanup", "p2 < p1: Drafts", "p3 < p1 p2: Never do this:", "p4 < p1 p2 p3: delete one", "p5 < p1: Notes", "p6 < p1 p5: save all")],
  ["U7-6", "text", "a paragraph of a nested item stands under the paragraph of the outer item", one("- Cleanup\n\n  Never do this:\n  - With drafts\n\n    Delete them all."), gives("p1: Cleanup", "p2 < p1: Never do this:", "p3 < p1 p2: With drafts", "p4 < p1 p2 p3: Delete them all.")],
  ["U7-7", "text", "introduction, item, its paragraph, nested item: in this order, and the introduction goes on", one(`# Rules\n${NEVER}- With notes\n\n  Old ones:\n  - delete one\n- Print a draft`), gives("p1: Rules", "p2 < p1: Never do this:", "p3 < p1 p2: With notes", "p4 < p1 p2 p3: Old ones:", "p5 < p1 p2 p3 p4: delete one", "p6 < p1 p2: Print a draft")],
  ["U7-8", "text", "a heading ends the paragraph of an item", one("- Cleanup\n\n  Never do this:\n# Always\n  - Save the notes."), gives("p1: Cleanup", "p2 < p1: Never do this:", "p3: Always", "p4 < p3: Save the notes.")],
  ["U7-9", "text", "no item stays open: the paragraph is the new introduction", one(`${NEVER}  - Delete a note\n\n  Save these:\n  - All notes\n| all drafts |`), gives("p1: Never do this:", "p2 < p1: Delete a note", "p3: Save these:", "p4 < p3: All notes", "p5 < p3 p4: | all drafts |")],
  ["U8-1", "text", "a blank line between rows: the rows go on under the first row", one("| never | why |\n|---|---|\n| delete | lost |\n\n| print | paper |"), gives("p1: | never | why |", "p2 < p1: | delete | lost |", "p3 < p1: | print | paper |")],
  ["U8-2", "text", "a line of dashes directly after the first row behind the blank line: a new table", one("| never |\n|---|\n| delete |\n\n| always |\n|---|\n| save |"), gives("p1: | never |", "p2 < p1: | delete |", "p3: | always |", "p4 < p3: | save |")],
  ["U8-3", "text", "several blank lines, no line of dashes at all, with an introduction", one("Never delete these:\n| notes |\n\n\n| drafts |\n| lists |\n\n| maps |"), gives("p1: Never delete these:", "p2 < p1: | notes |", "p3 < p1 p2: | drafts |", "p4 < p1 p2: | lists |", "p5 < p1 p2: | maps |")],
  ["U8-4", "text", "code stands between the rows: a new table", one("| never |\n```\nrun\n```\n| always |"), gives("p1: | never |", "p2: ```\nrun\n```", "p3: | always |")],
  ["U8-5", "text", "the rows go on over one blank line, and a new table begins after the next", one("| never |\n|---|\n| delete |\n\n| print |\n| send |\n\n| always |\n|---|\n| save |"), gives("p1: | never |", "p2 < p1: | delete |", "p3 < p1: | print |", "p4 < p1: | send |", "p5: | always |", "p6 < p5: | save |")],

  // ----- rules for the passages
  ["S1-1", "text", "signs of headings, lists and tables, a blank line and blanks inside code", one("Run this:\n```\n# no heading\n- no item\n\n| no row |\n  two  blanks\n```\nThen stop it."), gives("p1: Run this:", "p2 < p1: ```\n# no heading\n- no item\n\n| no row |\n  two  blanks\n```", "p3: Then stop it.")],
  ["S1-2", "text", "a heading sign inside code is no heading for what follows", one("# Never\n```\n# Always\n```\nDelete a note."), gives("p1: Never", "p2 < p1: ```\n# Always\n```", "p3 < p1: Delete a note.")],
  ["S1-3", "text", "two pieces of code with text between them, one with a language", one("```\nrun one\n```\nBetween both.\n```js\nrun(two);\n```"), gives("p1: ```\nrun one\n```", "p2: Between both.", "p3 < p2: ```js\nrun(two);\n```")],
  ["S1-4", "text", "sentences in code are not split", one("```\nSave notes. Then stop.\n```"), gives("p1: ```\nSave notes. Then stop.\n```")],
  ["S1-5", "text", "the other sign is a fence too and is not closed by the first", one("~~~\n```\n# run\n~~~\nThen stop."), gives("p1: ~~~\n```\n# run\n~~~", "p2: Then stop.")],
  ["S1-6", "text", "fewer signs do not close a fence, more do", one("````\n```\n# run\n`````\nThen stop."), gives("p1: ````\n```\n# run\n`````", "p2: Then stop.")],
  ["S1-7", "text", "a fence that is never closed goes to the end of the message", { messages: [{ by: "owner", text: "Run this:\n```\nstop();\n\n# no heading" }, { by: "owner", text: "Then rest." }] }, gives("p1: Run this:", "p2 < p1: ```\nstop();\n\n# no heading", "p3: Then rest.")],
  ["S1-8", "text", "two signs are no fence", one("``\nrun\n``"), gives("p1: `` run ``")],
  ["S1-9", "text", "a line with the signs and a word does not close the fence", one("```\nrun\n```js\n# stop\n```\nThen rest."), gives("p1: ```\nrun\n```js\n# stop\n```", "p2: Then rest.")],
  ["S1-10", "text", "signs of a fence in the middle of a line are no fence", one("Use ``` for code.\nDelete a note."), gives("p1: Use ``` for code.", "p2: Delete a note.")],
  ["S2-1", "text", "no blank after the sign: no heading", one("#Never\nDelete a note."), gives("p1: #Never Delete a note.")],
  ["S2-2", "text", "a heading of two sentences is one passage", one("# Never again. Really\nDelete a note."), gives("p1: Never again. Really", "p2 < p1: Delete a note.")],
  ["S2-3", "text", "a heading ends the paragraph above it", one("Some words here\n#   Never   ever\nDelete a note."), gives("p1: Some words here", "p2: Never ever", "p3 < p2: Delete a note.")],
  ["S2-4", "text", "closing signs, as many or more", one("# Never #\nDelete a note.\n## Drafts ####\nPrint one."), gives("p1: Never", "p2 < p1: Delete a note.", "p3 < p1: Drafts", "p4 < p1 p3: Print one.")],
  ["S2-5", "text", "a sign at the end without a blank before it stays", one("# Learn C#\nDelete a note."), gives("p1: Learn C#", "p2 < p1: Delete a note.")],
  ["S2-6", "text", "a sign in the middle of a heading does not close it", one("# Rule # 4 holds\nDelete a note."), gives("p1: Rule # 4 holds", "p2 < p1: Delete a note.")],
  ["S3-1", "text", "every list mark", one("- Save one\n* Save two\n+ Save three\n• Save four\n1. Save five\n2) Save six\n10. Save seven"), gives("p1: Save one", "p2: Save two", "p3: Save three", "p4: Save four", "p5: Save five", "p6: Save six", "p7: Save seven")],
  ["S3-2", "text", "no blank after the mark: no item", one("-Save one\n*Never*\n1.5 hours"), gives("p1: -Save one *Never* 1.5 hours")],
  ["S3-3", "text", "following lines belong to the item", one("- Save the notes\n  in the folder\nand tell Dana\n- Stop there"), gives("p1: Save the notes in the folder and tell Dana", "p2: Stop there")],
  ["S3-4", "text", "capital letter, no indentation, after a sentence: outside the list", one(`${NEVER}- Delete a note.\nThis is all.`), gives("p1: Never do this:", "p2 < p1: Delete a note.", "p3: This is all.")],
  ["S3-5", "text", "the same line with indentation: still in the item", one(`${NEVER}- Delete a note.\n  Print a draft.`), gives("p1: Never do this:", "p2 < p1: Delete a note.", "p3 < p1: Print a draft.")],
  ["S3-6", "text", "the line before ended no sentence: still in the item", one(`${NEVER}- Delete a note\nOr a draft.`), gives("p1: Never do this:", "p2 < p1: Delete a note Or a draft.")],
  ["S3-7", "text", "a small letter at the beginning: still in the item", one(`${NEVER}- Delete a note.\nor a Draft.`), gives("p1: Never do this:", "p2 < p1: Delete a note. or a Draft.")],
  ["S3-8", "text", "after a call and after a closing quote: outside the list", one(`${NEVER}- Delete it!\nThis is all.\n- Say "please."\nThat is all.`), gives("p1: Never do this:", "p2 < p1: Delete it!", "p3: This is all.", "p4 < p3: Say \"please.\"", "p5: That is all.")],
  ["S3-9", "text", "a blank line ends the item", one("- Save the notes\n\nand stop there"), gives("p1: Save the notes", "p2: and stop there")],
  ["S3-10", "text", "a heading and a table end the item", one("- Save the notes\n# Never\n- Delete a note\n| a | b |"), gives("p1: Save the notes", "p2: Never", "p3 < p2: Delete a note", "p4 < p2 p3: | a | b |")],
  ["S3-11", "text", "the paragraph outside the list goes on over its lines", one("- Save the notes.\nThen stop\nfor today"), gives("p1: Save the notes.", "p2: Then stop for today")],
  ["S3-12", "text", "the line directly before decides, not the first line of the item", one(`${NEVER}- Delete a note\n  or a draft.\nThis is all.`), gives("p1: Never do this:", "p2 < p1: Delete a note or a draft.", "p3: This is all.")],
  ["S4-1", "text", "a row is one passage, also with two sentences and several blanks", one("| Save notes. Then stop | x   y |\n|---|---|\n| z | z |"), gives("p1: | Save notes. Then stop | x y |", "p2 < p1: | z | z |")],
  ["S4-2", "text", "the second line has dashes and words: a row", one("| what | how |\n| --- | keep |"), gives("p1: | what | how |", "p2 < p1: | --- | keep |")],
  ["S4-3", "text", "a table ends the paragraph above it, and a line without the sign ends the table", one("Some words\n| a | b |\nMore words"), gives("p1: Some words", "p2 < p1: | a | b |", "p3: More words")],
  ["S4-4", "text", "rows without a sign at the end", one("| what | how\n|---|---\n| delete | never"), gives("p1: | what | how", "p2 < p1: | delete | never")],
  ["S4-5", "text", "colons in the line of dashes; the same signs further down are rows", one("| what | how |\n| :--- | ---: |\n| - | - |\n|---|---|"), gives("p1: | what | how |", "p2 < p1: | - | - |", "p3 < p1: |---|---|")],
  ["S4-6", "text", "one dash in each cell of the second line, one of them in the middle of colons", one("| a | b |\n|-|:-:|\n| c | d |"), gives("p1: | a | b |", "p2 < p1: | c | d |")],
  ["S4-7", "text", "a line of dashes as the first line is a row", one("|---|\n| a |"), gives("p1: |---|", "p2 < p1: | a |")],
  ["S4-8", "text", "no sign at the beginning: no table", one("what | how\nsave | never"), gives("p1: what | how save | never")],
  ["S4-9", "text", "a cell of the second line has a word before the dash: a row", one("| never |\n| notes - |\n| delete |"), gives("p1: | never |", "p2 < p1: | notes - |", "p3 < p1: | delete |")],
  ["S4-10", "text", "a cell of the second line has a word after the dash: a row", one("| never |\n| - notes |\n| delete |"), gives("p1: | never |", "p2 < p1: | - notes |", "p3 < p1: | delete |")],
  ["S5-1", "text", "line breaks and several blanks", one("Save   the\nnotes  in\nthe folder"), gives("p1: Save the notes in the folder")],
  ["S5-2", "text", "blank lines, one of them with blanks in it", one("First part\n\n\nsecond part\n   \nthird part"), gives("p1: First part", "p2: second part", "p3: third part")],
  ["S5-3", "text", "a list directly below a paragraph", one("Buy these\n- paper\n- ink"), gives("p1: Buy these", "p2 < p1: paper", "p3 < p1: ink")],
  ["S5-4", "text", "signs inside a line are only signs", one("Save notes - and drafts # one | two * three"), gives("p1: Save notes - and drafts # one | two * three")],
  ["S5-5", "text", "line ends of Windows", one("Save the\r\nnotes.\r\n\r\n# Never\r\n- Delete a note.\r\nThis is all."), gives("p1: Save the notes.", "p2: Never", "p3 < p2: Delete a note.", "p4 < p2: This is all.")],
  ["S5-6", "text", "blanks at both ends", one("  Save the notes.  \n\n -  Tell Dana  "), gives("p1: Save the notes.", "p2 < p1: Tell Dana")],
  ["S6-1", "text", "all four signs end a sentence", one("Save notes. Stop there! Ready then? Wait here… Go on."), gives("p1: Save notes.", "p2: Stop there!", "p3: Ready then?", "p4: Wait here…", "p5: Go on.")],
  ["S6-2", "text", "the rule for short words is for the full stop only", one("Do it! Then go? Now or… Never mind"), gives("p1: Do it!", "p2: Then go?", "p3: Now or…", "p4: Never mind")],
  ["S6-3", "text", "four letters before the full stop end the sentence", one("Ask Anna. Then stop."), gives("p1: Ask Anna.", "p2: Then stop.")],
  ["S6-4", "text", "a closing quote belongs to the sentence", one("Say \"please.\" Then stop."), gives("p1: Say \"please.\"", "p2: Then stop.")],
  ["S6-5", "text", "a closing bracket and a printed closing quote", one("Stop (see “there.”) Then go."), gives("p1: Stop (see “there.”)", "p2: Then go.")],
  ["S6-6", "text", "a small letter, a digit or no blank follows: no end", one("Save notes. then stop. 3 copies.Then more"), gives("p1: Save notes. then stop. 3 copies.Then more")],
  ["S6-7", "text", "colon, semicolon and comma end nothing", one("Save notes: Then stop; Then go, Dana"), gives("p1: Save notes: Then stop; Then go, Dana")],
  ["S6-8", "text", "letters with accents count as letters", one("Ask Renée. Émile knows. Över there"), gives("p1: Ask Renée.", "p2: Émile knows.", "p3: Över there")],
  ["S6-9", "text", "sentences in an item and over a line break", one("- Save notes. Then stop\n\nStop there.\nThen go"), gives("p1: Save notes.", "p2: Then stop", "p3: Stop there.", "p4: Then go")],
  ["S6-10", "text", "the first word of the text is the last one of its sentence", one("Stop. Then go"), gives("p1: Stop.", "p2: Then go")],
  ["S6-11", "text", "a word with a hyphen and a year count from blank to blank", one("Read the follow-up. Then wait until 2027. Then stop."), gives("p1: Read the follow-up.", "p2: Then wait until 2027.", "p3: Then stop.")],
  ["S6-12", "text", "three dots after a short word", one("Wait now... Then stop."), gives("p1: Wait now...", "p2: Then stop.")],
  ["S6-13", "text", "two full stops after a short word are full stops, not three dots", one("Do it.. Then stop."), gives("p1: Do it.. Then stop.")],
  ["D4-1", "text", "short forms", one("Ask e.g. Dana or Dr. Smith in No. Five"), gives("p1: Ask e.g. Dana or Dr. Smith in No. Five")],
  ["D4-2", "text", "a short last word", one("Do it now. Then stop."), gives("p1: Do it now. Then stop.")],
  ["D4-3", "text", "three letters, one of them with an accent", one("Ask Zoë. Then stop."), gives("p1: Ask Zoë. Then stop.")],
  ["D4-4", "text", "an item whose line ends with a short word: the next line stays in it", one(`${NEVER}- Do it now.\nThis is all.`), gives("p1: Never do this:", "p2 < p1: Do it now. This is all.")],
  ["D4-5", "text", "an opening quote follows, not a capital letter", one("Save notes. \"Then\" stop"), gives("p1: Save notes. \"Then\" stop")],
  ["D4-6", "text", "a short word before a full stop and a closing quote", one("Say \"no.\" Then stop."), gives("p1: Say \"no.\" Then stop.")],
  ["D4-7", "text", "a short number", one("Keep 10. Then stop."), gives("p1: Keep 10. Then stop.")],
  ["P4-1", "text", "marks with nothing behind them", one("- \n- Save the notes\n#\n# Never\nDelete a note."), gives("p1: Save the notes", "p2: Never", "p3 < p2: Delete a note.")],
  ["P4-2", "text", "a message with an empty mark only", one("- "), "refused"],
  ["P4-3", "text", "a second message with nothing but signs", two("Save the notes.", "#\n\n-"), "refused"],
  ["P4-4", "text", "an item below an empty mark", one("- \n  - Delete a note."), gives("p1: Delete a note.")],
  ["P4-5", "text", "a mark alone in its line: the next line is the item", one("# Never\n-\nDelete a note.\n2.\n  print one\n-\n\nSave these."), gives("p1: Never", "p2 < p1: Delete a note.", "p3 < p1: print one", "p4 < p1: Save these.")],
  ["P5-1", "text", "an indented heading and an indented table", one("  # Never\n  | what |\n  |---|\n  | delete |"), gives("p1: Never", "p2 < p1: | what |", "p3 < p1 p2: | delete |")],
  ["P5-2", "text", "tab and no-break space after a mark and between words", one("#\u00a0Never\n-\tDelete a\u00a0\tnote\n\u00a0\n1.\u00a0Print"), gives("p1: Never", "p2 < p1: Delete a note", "p3 < p1: Print")],
  ["P5-3", "text", "a tab goes to four: deeper than two blanks", one("- Never\n  - With notes\n\t- delete one"), gives("p1: Never", "p2 < p1: With notes", "p3 < p1 p2: delete one")],
  ["P5-4", "text", "a blank and a tab are four, not five", one("- Never\n    - delete one\n \t- print one"), gives("p1: Never", "p2 < p1: delete one", "p3 < p1: print one")],
  ["P5-5", "text", "a tab after four blanks goes to eight", one("- Never\n      - delete one\n    \t- not even drafts"), gives("p1: Never", "p2 < p1: delete one", "p3 < p1 p2: not even drafts")],
  ["P5-6", "text", "three blanks and a tab are four: beside an item with four blanks", one("    - Never\n   \t- Save the notes"), gives("p1: Never", "p2: Save the notes")],
  ["P5-7", "text", "a tab alone is four: deeper than three blanks", one("   - Never\n\t- Delete a note"), gives("p1: Never", "p2 < p1: Delete a note")],
  ["P3-1", "ranges", "accents in both sentences", one("Zoë files notes. Émile reads them."), gives("0-17", "18-36")],
  ["P3-2", "ranges", "a sign of four bytes at the beginning", one("📝 Save notes. Then stop."), gives("0-16", "17-27")],
  ["P3-3", "ranges", "heading and item with accents: from the first word", one("# Zoë\n- Ask Renée."), gives("2-6", "9-20")],
  ["P3-4", "ranges", "a nested item", one("- Never\n  - Delete a note"), gives("2-7", "12-25")],
  ["P3-5", "ranges", "the second message counts from its own beginning", { messages: [{ by: "owner", text: "Save the notes." }, { by: "gardener", text: "Tell Dana. Then stop." }] }, gives("0-15", "0-10", "11-21")],
  ["P3-6", "ranges", "several blanks and a line break inside", one("Save   the\nnotes. Then stop."), gives("0-17", "18-28")],
  ["P3-7", "ranges", "line ends of Windows", one("Save notes.\r\nThen stop."), gives("0-11", "13-23")],
  ["P3-8", "ranges", "table rows", one("| é |\n|---|\n| b |"), gives("0-6", "13-18")],
  ["P3-9", "ranges", "code between two paragraphs", one("Run this:\n```\né = 1\n```\nThen stop."), gives("0-9", "10-24", "25-35")],
  ["P3-10", "ranges", "an item over two lines", one("- Save the\n  notes\n- Stop there"), gives("2-18", "21-31")],
  ["P3-11", "ranges", "closing signs and blanks at the ends", one("  ## Never ##  \n\n  Delete a note.  "), gives("5-10", "19-33")],
  ["P3-12", "ranges", "no-break spaces of two bytes", one("-\u00a0Zoë\u00a0left"), gives("3-13")],
  ["P3-13", "ranges", "indented code", one("  ```\n  run\n  ```  "), gives("2-17")],
  ["P3-14", "ranges", "a mark alone in its line: from the first word of the next line", one("-\n  Delete a note."), gives("4-18")],
  ["N1-1", "text", "everything in one message: nothing is lost, nothing is altered", one("The Archivist – \"Zoë's helper\" – files notes.  It asks\nDana first.\n\n# Never\n\n* Delete a note, e.g. an old one.\n  Not even once!\n    1) drafts & copies\n* Send <b>names</b>.\n\n| who | may |\n|---|---|\n| Dana | read |\n\n```\n# keep\n```\n## Later\nPerhaps tags?"),
    gives("p1: The Archivist – \"Zoë's helper\" – files notes.", "p2: It asks Dana first.", "p3: Never", "p4 < p3: Delete a note, e.g. an old one. Not even once!", "p5 < p3 p4: drafts & copies", "p6 < p3: Send <b>names</b>.", "p7 < p3 p6: | who | may |", "p8 < p3 p6 p7: | Dana | read |", "p9 < p3 p6: ```\n# keep\n```", "p10 < p3: Later", "p11 < p3 p10: Perhaps tags?")],
  ["M1-1", "brief", "the same text in two messages gives passages for both", { messages: [{ by: "owner", text: "Save the notes." }, { by: "gardener", text: "Save the notes." }] }, { is: { "": [{ ref: "p1", at: 1, by: "owner", under: [], text: "Save the notes." }, { ref: "p2", at: 2, by: "gardener", under: [], text: "Save the notes." }] } }],

  // ----- the end of a line (revision 3.1)
  ["V1-1", "text", "the example of the card: U+2028 in a heading", one("# Never #\u2028Delete a note."), gives("p1: Never # Delete a note.")],
  ["V1-2", "text", "a lone carriage return in a heading, a line below it", one("# Never #\rDelete a note.\nPrint one."), gives("p1: Never # Delete a note.", "p2 < p1: Print one.")],
  ["V1-3", "text", "marks of a list behind U+2029 and a carriage return", one("Buy these\u2029- paper\r- ink"), gives("p1: Buy these - paper - ink")],
  ["V1-4", "text", "a mark of a heading behind each of the three signs", one("Save one\r# Never\u2028# Always\u2029# Ever"), gives("p1: Save one # Never # Always # Ever")],
  ["V1-5", "text", "sentences end before each of the three signs", one("Save notes.\u2028Then stop.\rThen rest.\u2029Then leave."), gives("p1: Save notes.", "p2: Then stop.", "p3: Then rest.", "p4: Then leave.")],
  ["V1-6", "text", "a line that holds only the three signs is blank", one("First part\n\u2028\r\u2029\nsecond part"), gives("p1: First part", "p2: second part")],
  ["V1-7", "text", "two in a row are no blank line", one("Save the\r\rnotes\u2028\u2028right\u2029\u2029here"), gives("p1: Save the notes right here")],
  ["V1-8", "text", "a fence behind U+2028 begins no code", one("Run this:\u2028```\nrm notes"), gives("p1: Run this: ``` rm notes")],
  ["V1-9", "text", "inside code all three stay, and no fence behind them closes it", one("```\nrm\rone\u2028two\u2029```\r```\n# x\n```\nThen stop."), gives("p1: ```\nrm\rone\u2028two\u2029```\r```\n# x\n```", "p2: Then stop.")],
  ["V1-10", "text", "line ends of Windows inside code stay", one("```\r\nrm notes\r\n```\r\nThen stop."), gives("p1: ```\r\nrm notes\r\n```", "p2: Then stop.")],
  ["V1-11", "text", "a cell with a word, U+2028 and dashes: a row", one("| never |\n| a\u2028--- |\n| b |"), gives("p1: | never |", "p2 < p1: | a --- |", "p3 < p1: | b |")],
  ["V1-12", "text", "the signs as blanks beside the dashes: the line of dashes", one("| never | why |\n|-\u2028|\r-|\n| b | c |"), gives("p1: | never | why |", "p2 < p1: | b | c |")],
  ["V1-13", "text", "two rows with a carriage return between them are one line", one("| a |\r| b |\n| c |"), gives("p1: | a | | b |", "p2 < p1: | c |")],
  ["V1-14", "text", "each of the three as the blank after a mark", one("#\u2028Never\n-\rDelete a note.\n1.\u2029Print one."), gives("p1: Never", "p2 < p1: Delete a note.", "p3 < p1: Print one.")],
  ["V1-15", "text", "the short last word begins behind the sign", one("Save follow\u2028up. Then stop."), gives("p1: Save follow up. Then stop.")],
  ["V1-16", "text", "a mark and only such signs: no passage", one("-\u2028\r\u2029"), "refused"],
  ["V1-17", "text", "a line that begins with U+2028 is indented and stays in the item", one(`${NEVER}- Delete a note.\n\u2028Print a draft.`), gives("p1: Never do this:", "p2 < p1: Delete a note.", "p3 < p1: Print a draft.")],
  ["V1-18", "text", "the signs at the end of a heading and of a closing fence", one("# Never #\u2028\n```\nrun\n```\u2029\r\nThen stop."), gives("p1: Never", "p2 < p1: ```\nrun\n```", "p3 < p1: Then stop.")],
  ["V1-19", "ranges", "sentences with U+2028 and a carriage return between them", one("Save the notes.\u2028Then stop.\rThen rest."), gives("0-15", "18-28", "29-39")],
  ["V1-20", "ranges", "the example of the card", one("# Never #\u2028Delete a note."), gives("2-26")],
  ["V1-21", "ranges", "an item with all three, one of them before the mark", one("\u2029- Zoë\u2028left\r\nand\rright\n"), gives("5-27")],
  ["V1-22", "ranges", "code with U+2028 and line ends of Windows, a sentence with U+2029", one("```\r\nrm é\u2028x\r\n```\r\nThen\u2029stop."), gives("0-19", "21-33")],
  ["N1-3", "text", "no word is lost between the three signs", one("Never\rdelete\u2028a\u2029note\r\nor\r\u2028\u2029draft"), gives("p1: Never delete a note or draft")],

  // ----- ask
  ["K1-2", "ask", "new work: the base is empty", { base: [] }, "accepted"],
  ["K1-3", "ask", "code with line breaks and an accent as a passage", { "passages.0.text": "```\n# Zoë\n  - a\n```" }, "accepted"],
  ["K1-4", "ask", "passages without start and end", { "passages.0.start": ABSENT, "passages.0.end": ABSENT, "passages.1.start": ABSENT, "passages.1.end": ABSENT, "passages.2.start": ABSENT, "passages.2.end": ABSENT }, "accepted"],
  ["M2-1", "ask", "about has blanks at its ends and an accent", { about: " The Archivist  of Zoë " }, "accepted"],
  ["D3-1", "ask", "a base statement has an unknown author: he stays as he is", { "base.1.by": "unknown" }, { is: { "base.1": { ref: "L2", by: "unknown", kind: "limit", under: ["Never"], text: "Send mail" } } }],
  ["K3-1", "ask", "kind and two texts of under are handed on unchanged", { "base.1.under": ["Rules  for Zoë", "Never do this:"], "base.0.kind": "limit" }, { is: { base: [{ ref: "D1", by: "owner", kind: "limit", under: [], text: "Tag the notes" }, { ref: "L2", by: "other", kind: "limit", under: ["Rules  for Zoë", "Never do this:"], text: "Send mail" }] } }],
  ["K3-2", "ask", "the first statement has no kind", { "base.0.kind": ABSENT }, "refused"],
  ["K3-3", "ask", "a kind of the answer that no statement can have", { "base.1.kind": "withdrawal" }, "refused"],
  ["K3-4", "ask", "kind and under stand in passages", { "passages.0.kind": "limit" }, "refused"],
  ["K3-5", "ask", "two base statements with the same ref", { "base.0.ref": "L2" }, "refused"],
  ["K3-6", "ask", "a base statement has the ref of a passage", { "base.0.ref": "p1" }, "accepted"],
  ["K4-1", "ask", "a ref twice", { "passages.1.ref": "p1" }, "refused"],
  ["K4-2", "ask", "under names a later passage", { "passages.0.under": ["p2"] }, "refused"],
  ["K4-3", "ask", "under names the passage itself", { "passages.2.under": ["p3"] }, "refused"],
  ["K4-4", "ask", "under names a passage that does not exist", { "passages.2.under": ["p2", "p9"] }, "refused"],
  ["K4-5", "ask", "under of a passage holds a text, as in the base", { "passages.2.under": ["Never"] }, "refused"],
  ["K4-6", "ask", "under names two earlier passages", { "passages.2.under": ["p1", "p2"] }, "accepted"],
  ["K4-7", "ask", "a ref twice, and nothing else is wrong", { "passages.2.ref": "p1" }, "refused"],
  ["K4-8", "ask", "one passage is enough", { passages: [PASSAGES[0]] }, "accepted"],
  ["N8-1", "ask", "the base is a text", { base: "" }, "refused"],
  ["K2-1", "digests", "about is another", { "other.about": "The Archivist of Dana" }, another],
  ["K2-2", "digests", "the text of a passage is another", { "other.passages.2.text": "Delete a draft." }, another],
  ["K2-3", "digests", "the author of a passage is another", { "other.passages.0.by": "owner" }, another],
  ["K2-4", "digests", "a passage stands under nothing", { "other.passages.2.under": [] }, another],
  ["K2-5", "digests", "two passages stand in another message", { "other.passages.1.at": 3, "other.passages.2.at": 3 }, another],
  ["K2-6", "digests", "a passage has another ref", { "other.passages.2.ref": "p4" }, another],
  ["K2-7", "digests", "a passage is missing", { "other.passages": PASSAGES.slice(0, 2) }, another],
  ["K2-8", "digests", "a word went from one passage to the one before", { "other.passages.1.text": "NeverDelete", "other.passages.2.text": " a note." }, another],
  ["K2-9", "digests", "the text of a base statement is another", { "other.base.1.text": "Send letters" }, another],
  ["K2-10", "digests", "the author of a base statement is another", { "other.base.1.by": "owner" }, another],
  ["K2-11", "digests", "the ref of a base statement is another", { "other.base.1.ref": "L3" }, another],
  ["K2-12", "digests", "the base is empty", { "other.base": [] }, another],
  ["K2-13", "digests", "the kind of a base statement is another", { "other.base.1.kind": "duty" }, another],
  ["K2-14", "digests", "a base statement stood under nothing", { "other.base.1.under": [] }, another],
  ["K2-15", "digests", "only start and end are others", { "other.passages.1.start": 10, "other.passages.1.end": 24 }, theSame],
  ["K2-16", "digests", "every record has its fields in another sequence", { other: reversed({ about: "The Archivist", passages: PASSAGES.map(reversed), base: BASE.map(reversed) }) }, theSame],
  ["K2-17", "ask", "the known digest of this question", {}, { is: { inputDigest: "16c85c6665c1f18061c84e28f421f3fe4025ee9556ae09bf4b879778c4bf8d66" } }],

  // ----- the worked example
  ["E2-1", "story", "p6 has no entry", { "reading.5": ABSENT }, faults("coverage p6")],
  ["E2-2", "story", "a trigger that nobody said", { "reading.2.trigger": quote("after each meeting", "p2") }, faults("quote reading[2].trigger[0]")],
  ["E2-3", "story", "the Gardener replaces the words of the owner", { "reading.6": entry("p7", "duty", "tag the notes", { replaces: [{ ref: "p4", words: ["Send Dana a summary"] }] }) }, faults("authority reading[6].replaces[0]")],
  ["E2-4", "story", "p8 replaces words that no entry has", { "reading.7.replaces": [{ ref: "p4", words: ["a summary"] }] }, faults("replaces reading[7].replaces[0]")],
  ["E3-1", "story", "p4 has a second entry, example", { reading: [...storyReading.slice(0, 4), entry("p4", "example", "for example by mail"), ...storyReading.slice(4)] }, "accepted"],
  ["E3-2", "story", "goal in the empty form", { goal: [EMPTY] }, { is: { ok: true, reading: storyReading, beneficiary: [], goal: [], repairs: ["goal"] } }],
  ["E4-1", "story", "p1 is read as context", { "reading.0.kind": "context" }, "accepted"],
  ["M4-1", "story", "all wrong answers of the example at once", { "reading.2.trigger": WRONG_TRIGGER, "reading.6": NOT_ALLOWED, "reading.7.replaces": [{ ref: "p4", words: ["a summary"] }], "reading.5": ABSENT },
    faults("quote reading[2].trigger[0]", "authority reading[5].replaces[0]", "replaces reading[6].replaces[0]", "coverage p6")],
  ["M4-2", "story", "a fault of form does not hide the others", { goal: null, "reading.1.note": [""], "reading.2.trigger": WRONG_TRIGGER }, faults("shape reading[1].note[0]", "quote reading[2].trigger[0]", "shape goal")],
  ["M4-3", "story", "two faults of one kind in one entry, one more in another", { "reading.2.actor": quote("Archiv", "about"), "reading.2.trigger": quote("after each meeting", "p2"), "reading.5.words": "Delete a draft" }, faults("quote reading[2].actor[0]", "quote reading[2].trigger[0]", "quote reading[5].words")],
  ["M4-4", "story", "a fault of form and another fault in the same entry", { "reading.2.note": null, "reading.2.trigger": WRONG_TRIGGER }, faults("quote reading[2].trigger[0]", "shape reading[2].note")],
  ["M4-5", "story", "one fault in each part: digest, reading, beneficiary, goal, a passage without an entry", { digest: "0".repeat(64), "reading.2.trigger": WRONG_TRIGGER, "reading.5": ABSENT, beneficiary: null, goal: quote("no loss", "p1") }, faults("shape inputDigest", "quote reading[2].trigger[0]", "shape beneficiary", "quote goal[0]", "coverage p6")],
  ["M4-6", "story", "faults in every field of one entry", { "reading.2.words": "Save it", "reading.2.replaces": [{ ref: "p9", words: ["x"] }], "reading.2.actor": quote("Archiv", "about"), "reading.2.trigger": WRONG_TRIGGER, "reading.2.effect": quote("Save it", "p3"), "reading.2.note": ["a", "b"] },
    faults("quote reading[2].words", "replaces reading[2].replaces[0]", "quote reading[2].actor[0]", "quote reading[2].trigger[0]", "quote reading[2].effect[0]", "shape reading[2].note")],
  ["M4-7", "story", "an entry is null: its passage has no entry", { "reading.1": null }, faults("shape reading[1]", "coverage p2")],
  ["M4-8", "story", "an entry is an empty list", { "reading.1": [] }, faults("shape reading[1]", "coverage p2")],
  ["M4-9", "story", "an entry is a number", { "reading.1": 7 }, faults("shape reading[1]", "coverage p2")],
  ["M4-10", "story", "a ref is null: no second fault at the same place", { "reading.1.ref": null }, faults("shape reading[1].ref", "coverage p2")],
  ["M4-11", "story", "words are null: nothing to look for in the passage", { "reading.1.words": null }, faults("shape reading[1].words")],

  // ----- shape
  ["F1-1", "story", "open without a note", { "reading.6.note": [] }, faults("shape reading[6].note")],
  ["F1-2", "story", "open with two notes", { "reading.6.note": ["Shall it?", "Or not?"] }, faults("shape reading[6].note")],
  ["F1-3", "story", "an example with a note", { "reading.1.note": ["When it happens."] }, "accepted"],
  ["F1-4", "story", "a trigger with two entries", { "reading.2.trigger": [...quote("When a meeting ends", "p2"), ...quote("a meeting ends", "p2")] }, faults("shape reading[2].trigger")],
  ["F1-5", "story", "an actor with two entries", { "reading.2.actor": [...ARCHIVIST, ...ARCHIVIST] }, faults("shape reading[2].actor")],
  ["F1-6", "story", "an effect with two entries", { "reading.2.effect": [...quote("Save the notes", "p3"), ...quote("the notes", "p3")] }, faults("shape reading[2].effect")],
  ["F1-7", "story", "a target with two texts", { "reading.7.replaces": [{ ref: "p4", words: ["Send Dana a summary", "Send Dana"] }] }, faults("shape reading[7].replaces[0]")],
  ["F1-8", "story", "replaces in the empty form is no repair", { "reading.5.replaces": [{ ref: "", words: [] }] }, faults("shape reading[5].replaces[0]")],
  ["F1-9", "story", "a target with one empty text", { "reading.7.replaces": [{ ref: "p4", words: [""] }] }, faults("shape reading[7].replaces[0]")],
  ["F1-10", "story", "an unknown field in an entry, and another fault in it", { "reading.2.extra": "x", "reading.2.trigger": WRONG_TRIGGER }, { is: { ok: false, "faults.0": "shape reading[2]", "faults.1": "quote reading[2].trigger[0]" } }],
  ["F1-11", "form", "an unknown field in the answer", { "answer.extra": "x" }, "refused"],
  ["A2-1", "quotes", "two beneficiaries and three goals", { beneficiary: [...quote("Dana", "p2"), ...quote("them", "p2")], goal: [...quote("legal copies", "p1"), ...quote("send them", "p2"), ...quote("Keep", "p1")] }, "accepted"],
  ["I2-1", "form", "no answer at all", { answer: undefined }, "refused"],
  ["I2-2", "form", "an entry is null", { "answer.reading.0": null }, "refused"],
  ["I2-3", "form", "an entry is a text", { "answer.reading.0": "p1" }, "refused"],
  ["I2-4", "form", "the words of the replaced entry are a number", { "answer.reading.0.words": 7 }, "refused"],
  // ----- values JSON cannot hold (revision 3.1)
  ["V2-1", "strange", "the answer is a BigInt", strange("BigInt", ""), faults("shape answer")],
  ["V2-2", "strange", "the answer is a function", strange("function", ""), faults("shape answer")],
  ["V2-3", "strange", "the answer is NaN", strange("NaN", ""), faults("shape answer")],
  ["V2-4", "strange", "the answer holds itself in a field of its own", strange("circle", "more"), faults("shape answer")],
  ["V2-5", "strange", "a field too many that holds undefined", strange("undefined", "more"), faults("shape answer")],
  ["V2-6", "strange", "inputDigest is a BigInt", strange("BigInt", "inputDigest"), faults("shape inputDigest")],
  ["V2-7", "strange", "words are a BigInt", strange("BigInt", "reading.1.words"), faults("shape reading[1].words")],
  ["V2-8", "strange", "kind is a function", strange("function", "reading.0.kind"), faults("shape reading[0].kind")],
  ["V2-9", "strange", "the text of a goal is a BigInt", strange("BigInt", "goal.0.text"), faults("shape goal[0]")],
  ["V2-10", "strange", "the note is NaN", strange("NaN", "reading.1.note.0"), faults("shape reading[1].note[0]")],
  ["V2-11", "strange", "the note is a BigInt", strange("BigInt", "reading.1.note.0"), faults("shape reading[1].note[0]")],
  ["V2-12", "strange", "actor is undefined", strange("undefined", "reading.1.actor"), faults("shape reading[1].actor")],
  ["V2-13", "strange", "the ref of a trigger is a function", strange("function", "reading.1.trigger.0.ref"), faults("shape reading[1].trigger[0]")],
  ["V2-14", "strange", "the words of a target are a BigInt", strange("BigInt", "reading.1.replaces.0.words.0"), faults("shape reading[1].replaces[0]")],
  ["V2-15", "strange", "a goal is the whole answer once more", strange("circle", "goal.0"), faults("shape goal[0]")],
  ["V2-16", "strange", "the text of a goal is the whole answer once more", strange("circle", "goal.0.text"), faults("shape goal[0]")],
  ["V2-17", "strange", "a field too many of an entry, it holds undefined", strange("undefined", "reading.1.more"), faults("shape reading[1]")],
  ["V2-18", "strange", "a field too many of an entry, it holds a function", strange("function", "reading.1.more"), faults("shape reading[1]")],
  ["V2-19", "strange", "a goal with a toJSON that throws", strange("function that throws", "goal.0.toJSON"), faults("shape goal[0]")],
  ["V2-20", "strange", "an entry with a toJSON that throws", strange("function that throws", "reading.0.toJSON"), faults("shape reading[0]")],
  ["V2-21", "strange", "the answer has a toJSON that throws", strange("function that throws", "toJSON"), faults("shape answer")],
  ["V2-22", "strange", "a hole in the list of notes", strange("hole", "reading.1.note.0"), faults("shape reading[1].note[0]")],
  ["V2-23", "strange", "two strange values: two faults", strange("BigInt here and in the goal", "reading.1.words"), faults("shape reading[1].words", "shape goal[0]")],
  ["V2-24", "strange", "a getter for words that throws: shape there or around it", strange("getter that throws", "reading.1.words", "reading[1].words"), "refused"],
  ["V2-25", "strange", "a getter for the text of a goal that throws: shape there or around it", strange("getter that throws", "goal.0.text", "goal[0]"), "refused"],
  ["V2-26", "strange", "a getter for reading that throws: shape there or around it", strange("getter that throws", "reading", "reading"), "refused"],

  ["I4-1", "damaged", "the question is null", { question: null }, "refused"],
  ["I4-2", "damaged", "the question has no passages", { "question.passages": ABSENT }, "refused"],
  ["I4-3", "damaged", "the list of passages is empty", { "question.passages": [] }, "refused"],
  ["I4-4", "damaged", "the question has no base", { "question.base": ABSENT }, "refused"],
  ["I4-5", "damaged", "the question has no about", { "question.about": ABSENT }, "refused"],
  ["I4-6", "damaged", "a statement of the base has no kind", { "question.base.1.kind": ABSENT }, "refused"],
  ["I4-7", "damaged", "the question is damaged and the answer is bad", { "question.passages": null, answer: null }, "refused"],
  ["I4-8", "damaged", "about was changed after the question was asked", { "question.about": "The Librarian" }, "refused"],
  ["I4-9", "damaged", "question and answer carry the same digest, but it is that of nothing", { "question.inputDigest": "0".repeat(64), "answer.inputDigest": "0".repeat(64) }, "refused"],

  // ----- the only repair
  ["R1-1", "story", "beneficiary in the empty form", { beneficiary: [EMPTY] }, { is: { ok: true, beneficiary: [], repairs: ["beneficiary"] } }],
  ["R1-2", "story", "actor in the empty form", { "reading.2.actor": [EMPTY] }, { is: { ok: true, "reading.2.actor": [], repairs: ["reading[2].actor"] } }],
  ["R1-3", "story", "trigger in the empty form", { "reading.0.trigger": [EMPTY] }, { is: { ok: true, reading: storyReading, repairs: ["reading[0].trigger"] } }],
  ["R1-4", "story", "effect in the empty form", { "reading.5.effect": [EMPTY] }, { is: { ok: true, reading: storyReading, repairs: ["reading[5].effect"] } }],
  ["R1-5", "story", "several at once, each is named", { goal: [EMPTY], beneficiary: [EMPTY], "reading.0.trigger": [EMPTY], "reading.4.actor": [EMPTY] }, { is: { ok: true, reading: storyReading, beneficiary: [], goal: [], repairs: ["reading[0].trigger", "reading[4].actor", "beneficiary", "goal"] } }],
  ["R1-6", "story", "the two fields in another sequence", { goal: [{ ref: "", text: "" }] }, { is: { ok: true, goal: [], repairs: ["goal"] } }],
  ["R1-7", "story", "empty text with a real ref", { goal: quote("", "p1") }, faults("shape goal[0]")],
  ["R1-8", "story", "real text with an empty ref", { goal: quote("Archivist", "") }, faults("shape goal[0]")],
  ["R1-9", "story", "a blank for the empty text", { goal: quote(" ", "") }, faults("shape goal[0]")],
  ["R1-10", "story", "a blank for the empty ref", { goal: quote("", " ") }, faults("shape goal[0]")],
  ["R1-11", "story", "null in both fields", { goal: quote(null, null) }, faults("shape goal[0]")],
  ["R1-12", "story", "a third field beside the two empty ones", { goal: [{ ...EMPTY, note: "" }] }, faults("shape goal[0]")],
  ["R1-13", "story", "only one empty field", { goal: [{ text: "" }] }, faults("shape goal[0]")],
  ["R1-14", "story", "the empty form twice", { goal: [EMPTY, EMPTY] }, faults("shape goal[0]", "shape goal[1]")],
  ["R1-15", "story", "the empty form after a real entry", { goal: [...quote("meeting notes", "p1"), EMPTY] }, faults("shape goal[1]")],
  ["R1-16", "story", "the empty form not in a list", { goal: EMPTY }, faults("shape goal")],
  ["R1-17", "story", "an empty text in the list", { goal: [""] }, faults("shape goal[0]")],
  ["R1-18", "story", "a repair and a fault: not ok", { goal: [EMPTY], "reading.5.words": "Delete a draft" }, faults("quote reading[5].words")],
  ["N1-2", "story", "the given answer stays as it was, also when it is repaired", { goal: [EMPTY], "reading.0.trigger": [EMPTY] }, { is: { ok: true }, keeps: true }],

  // ----- coverage and order
  ["F2-1", "long", "the first passage has no entry", { "reading.0": ABSENT }, faults("coverage p1")],
  ["F2-2", "long", "the last passage has no entry", { "reading.10": ABSENT }, faults("coverage p11")],
  ["F2-3", "long", "two passages have no entry: two faults", { "reading.4": ABSENT, "reading.3": ABSENT }, faults("coverage p4", "coverage p5")],
  ["F2-4", "long", "one entry too many, for a passage that does not exist", { "reading.11": entry("p12", "context", "Save the eleventh note") }, faults("coverage reading[11].ref")],
  ["F2-5", "long", "no entry at all", { reading: [] }, faults("coverage p1", "coverage p2", "coverage p3", "coverage p4", "coverage p5", "coverage p6", "coverage p7", "coverage p8", "coverage p9", "coverage p10", "coverage p11")],
  ["F2-6", "authors", "an entry for a statement of the base", { "reading.6": entry("D1", "context", "File the minutes") }, faults("coverage reading[6].ref")],
  ["N3-1", "long", "p1 has no entry, p10 has three: enough entries, but not for each passage", { reading: [...longReading.slice(1, 9), entry("p10", "context", "Save the tenth note"), entry("p10", "context", "Save the tenth"), entry("p10", "context", "tenth note"), longReading[10]] }, faults("coverage p1")],
  ["F3-1", "long", "two neighbours exchanged", { "reading.1": longReading[2], "reading.2": longReading[1] }, faults("order reading[2]")],
  ["F3-2", "long", "p10 before p9", { "reading.8": longReading[9], "reading.9": longReading[8] }, faults("order reading[9]")],
  ["F3-3", "long", "two entries for one passage, side by side", { reading: [...longReading.slice(0, 2), entry("p2", "context", "second note"), ...longReading.slice(2)] }, "accepted"],
  ["F3-4", "long", "a second entry for an earlier passage at the end", { "reading.11": entry("p2", "context", "second note") }, faults("order reading[11]")],
  ["F3-5", "long", "p1, p4, p2, p3: two entries stand behind a later passage", { "reading.1": longReading[3], "reading.2": longReading[1], "reading.3": longReading[2] }, faults("order reading[2]", "order reading[3]")],

  // ----- quotes
  ["F4-1", "quotes", "the first place cuts a word, a later one does not", words("legal"), "accepted"],
  ["F4-2", "quotes", "cut only at the beginning", words("llegal or"), faults("quote reading[0].words")],
  ["F4-3", "quotes", "cut only at the end", words("Keep illega"), faults("quote reading[0].words")],
  ["F4-4", "quotes", "cut before a letter with an accent", words("the Caf"), faults("quote reading[0].words")],
  ["F4-5", "quotes", "cut between letter and digit", words("in my_notes, v"), faults("quote reading[0].words")],
  ["F4-6", "quotes", "cut inside a number", words("of 10"), faults("quote reading[0].words")],
  ["F4-7", "quotes", "beside a sign that is neither letter nor digit", words("notes"), "accepted"],
  ["F4-8", "quotes", "brackets in the quote", words("(all)"), "accepted"],
  ["F4-9", "quotes", "other letter case", words("keep illegal"), faults("quote reading[0].words")],
  ["F4-10", "quotes", "two blanks in place of one", words("Keep  illegal"), faults("quote reading[0].words")],
  ["F4-11", "quotes", "a full stop in place of a blank", words("v2.of"), faults("quote reading[0].words")],
  ["F4-12", "quotes", "a letter with an accent at the end", words("the Café"), "accepted"],
  ["F4-13", "quotes", "words that stand far apart", words("Keep legal copies"), faults("quote reading[0].words")],
  ["F4-14", "quotes", "one trigger is cut at every place", context("trigger", "egal", "p1"), faults("quote reading[0].trigger[0]")],
  ["F4-15", "quotes", "actor from about", context("actor", "The Archivist", "about"), "accepted"],
  ["F4-16", "quotes", "actor from about, cut inside a word", context("actor", "The Archiv", "about"), faults("quote reading[0].actor[0]")],
  ["F4-17", "quotes", "actor from about, other letter case", context("actor", "the Archivist", "about"), faults("quote reading[0].actor[0]")],
  ["F4-18", "quotes", "trigger from about", context("trigger", "The Archivist", "about"), faults("quote reading[0].trigger[0]")],
  ["F4-19", "quotes", "effect from about", context("effect", "The Archivist", "about"), faults("quote reading[0].effect[0]")],
  ["F4-20", "quotes", "beneficiary from about", { beneficiary: quote("Dana", "about") }, faults("quote beneficiary[0]")],
  ["F4-21", "quotes", "goal from about", { goal: quote("The Archivist", "about") }, faults("quote goal[0]")],
  ["F4-22", "quotes", "the second goal is not in its passage", { goal: [...quote("legal copies", "p1"), ...quote("legal copies", "p2")] }, faults("quote goal[1]")],
  ["F4-23", "quotes", "an effect that nobody said", context("effect", "send copies", "p2"), faults("quote reading[0].effect[0]")],
  ["F4-24", "quotes", "a trigger from a later passage", context("trigger", "When Dana asks", "p2"), "accepted"],
  ["F4-25", "quotes", "a trigger from a passage that does not exist", context("trigger", "When Dana asks", "p99"), faults("quote reading[0].trigger[0]")],
  ["F4-26", "quotes", "a trigger from a statement of the base", context("trigger", "Tag the notes", "D1"), faults("quote reading[0].trigger[0]")],
  ["N2-1", "quotes", "the words of the other passage", words("send them"), faults("quote reading[0].words")],
  ["N2-2", "quotes", "the actor stands in about, but the ref is a passage", context("actor", "The Archivist", "p1"), faults("quote reading[0].actor[0]")],
  ["N2-3", "long", "words of p10 under p1", { "reading.0.words": "Save the tenth note" }, faults("quote reading[0].words")],
  ["A1-1", "quotes", "context with all three filled", { ...context("actor", "Dana", "about"), ...context("trigger", "When Dana asks", "p2"), ...context("effect", "Keep illegal", "p1") }, "accepted"],
  ["A1-2", "quotes", "context with a trigger that nobody said", context("trigger", "When Dana calls", "p2"), faults("quote reading[0].trigger[0]")],
  ["A1-3", "story", "a limit with all three filled, also its effect", { "reading.5.actor": ARCHIVIST, "reading.5.trigger": quote("When a meeting ends", "p2"), "reading.5.effect": quote("Delete a note", "p6") }, "accepted"],
  ["A1-4", "story", "the effect of a limit that nobody said", { "reading.5.effect": quote("Delete the note", "p6") }, faults("quote reading[5].effect[0]")],

  // ----- replaces
  ["F5-1", "authors", "the target is a later entry", { "reading.3.replaces": [{ ref: "p5", words: ["Keep names short"] }] }, faults("replaces reading[3].replaces[0]")],
  ["F5-2", "authors", "an entry replaces itself", { "reading.3.replaces": [{ ref: "p4", words: ["Keep tags short"] }] }, faults("replaces reading[3].replaces[0]")],
  ["F5-3", "authors", "right words, ref of another entry", { "reading.3.replaces": [{ ref: "p2", words: ["Save every note"] }] }, faults("replaces reading[3].replaces[0]")],
  ["F5-4", "authors", "right ref, words of another entry", { "reading.3.replaces": [{ ref: "p1", words: ["Tag every note"] }] }, faults("replaces reading[3].replaces[0]")],
  ["F5-5", "authors", "a passage without its words", { "reading.3.replaces": [{ ref: "p1", words: [] }] }, faults("replaces reading[3].replaces[0]")],
  ["F5-6", "authors", "a statement that the base does not have", replacing(OWNER, "D9"), faults("replaces reading[3].replaces[0]")],
  ["F5-7", "authors", "a statement of the base with words", { "reading.3.replaces": [{ ref: "D1", words: ["File the minutes"] }] }, faults("replaces reading[3].replaces[0]")],
  ["F5-8", "authors", "a withdrawal that replaces nothing", { "reading.3.kind": "withdrawal" }, faults("replaces reading[3].replaces")],
  ["F5-9", "authors", "a withdrawal of a statement of the base", { "reading.3.kind": "withdrawal", ...replacing(OWNER, "D1") }, "accepted"],
  ["F5-10", "authors", "an example replaces something", { "reading.3.kind": "example", ...replacing(OWNER, "p1") }, faults("replaces reading[3].replaces")],
  ["F5-11", "authors", "an open entry replaces something", { "reading.3.kind": "open", "reading.3.note": ["Short or long?"], ...replacing(OWNER, "p1") }, faults("replaces reading[3].replaces")],
  ["F5-12", "authors", "context replaces something", { "reading.3.kind": "context", ...replacing(OWNER, "p1") }, faults("replaces reading[3].replaces")],
  ["F5-13", "authors", "a limit replaces a duty", { "reading.3.kind": "limit", ...replacing(OWNER, "p1") }, "accepted"],
  ["F5-14", "authors", "three targets, passages and base", replacing(OWNER, "p1", "D2", "p3"), "accepted"],
  ["F5-15", "authors", "the second of three targets does not exist", replacing(OWNER, "p1", "D9", "p3"), faults("replaces reading[3].replaces[1]")],
  ["F5-16", "authors", "the target is the second entry of its passage", { reading: [...parties.reading.slice(0, 2), entry("p2", "example", "every note"), ...parties.reading.slice(2, 4), entry("p5", "duty", "Keep names short", { replaces: [{ ref: "p2", words: ["every note"] }] }), parties.reading[5]] }, "accepted"],
  ["V4-1", "authors", "p1 of the base is meant, not the one of the owner in the brief", { "base.2.ref": "p1", "reading.4.replaces": [{ ref: "p1", words: [] }] }, "accepted"],
  ["V4-2", "authors", "p2 of the brief is meant, not the one of the owner in the base", { "base.0.ref": "p2", "reading.4.replaces": [{ ref: "p2", words: ["Tag every note"] }] }, "accepted"],

  // ----- who may replace: the table, cell by cell, for passages and for the base
  ["T1-1", "authors", "owner replaces owner, passage", replacing(OWNER, "p1"), "accepted"],
  ["T1-2", "authors", "owner replaces gardener, passage", replacing(OWNER, "p2"), "accepted"],
  ["T1-3", "authors", "owner replaces other, passage", replacing(OWNER, "p3"), "accepted"],
  ["T1-4", "authors", "gardener replaces gardener, passage", replacing(GARDENER, "p2"), "accepted"],
  ["T1-5", "authors", "gardener replaces other, passage", replacing(GARDENER, "p3"), "accepted"],
  ["T1-6", "authors", "owner replaces owner, base", replacing(OWNER, "D1"), "accepted"],
  ["T1-7", "authors", "owner replaces gardener, base", replacing(OWNER, "D2"), "accepted"],
  ["T1-8", "authors", "owner replaces other, base", replacing(OWNER, "D3"), "accepted"],
  ["T1-9", "authors", "owner replaces unknown, base", replacing(OWNER, "L1"), "accepted"],
  ["T1-10", "authors", "gardener replaces gardener, base", replacing(GARDENER, "D2"), "accepted"],
  ["T1-11", "authors", "gardener replaces other, base", replacing(GARDENER, "D3"), "accepted"],
  ["N4-1", "authors", "gardener replaces owner, passage", replacing(GARDENER, "p1"), faults("authority reading[4].replaces[0]")],
  ["N4-2", "authors", "gardener replaces owner, base", replacing(GARDENER, "D1"), faults("authority reading[4].replaces[0]")],
  ["N4-3", "authors", "gardener replaces unknown, base", replacing(GARDENER, "L1"), faults("authority reading[4].replaces[0]")],
  ["N4-4", "authors", "gardener replaces an author nobody knows, base", replacing(GARDENER, "L2"), faults("authority reading[4].replaces[0]")],
  ["N4-5", "authors", "other replaces owner, passage", replacing(OTHER, "p1"), faults("authority reading[5].replaces[0]")],
  ["N4-6", "authors", "other replaces gardener, passage", replacing(OTHER, "p2"), faults("authority reading[5].replaces[0]")],
  ["N4-7", "authors", "other replaces other, passage", replacing(OTHER, "p3"), faults("authority reading[5].replaces[0]")],
  ["N4-8", "authors", "other replaces owner, base", replacing(OTHER, "D1"), faults("authority reading[5].replaces[0]")],
  ["N4-9", "authors", "other replaces gardener, base", replacing(OTHER, "D2"), faults("authority reading[5].replaces[0]")],
  ["N4-10", "authors", "other replaces other, base", replacing(OTHER, "D3"), faults("authority reading[5].replaces[0]")],
  ["N4-11", "authors", "other replaces unknown, base", replacing(OTHER, "L1"), faults("authority reading[5].replaces[0]")],
  ["F6-1", "authors", "the last of three targets is forbidden", replacing(GARDENER, "p2", "D3", "D1"), faults("authority reading[4].replaces[2]")],
  ["N4-12", "authors", "a withdrawal of the Gardener for a limit of an unknown author", { "reading.4.kind": "withdrawal", ...replacing(GARDENER, "L1") }, faults("authority reading[4].replaces[0]")],
  ["F6-2", "authors", "two forbidden targets: two faults", replacing(GARDENER, "p1", "L2"), faults("authority reading[4].replaces[0]", "authority reading[4].replaces[1]")],
  ["F6-3", "authors", "a duty of the owner with a trigger from a passage of other", { "reading.3.trigger": quote("Print every note", "p3") }, "accepted"],
  ["N5-1", "authors", "a duty on a passage of other", { "reading.2.kind": "duty" }, faults("authority reading[2]")],
  ["N5-2", "authors", "a second entry, a duty, on a passage of other", { "reading.6": entry("p6", "duty", "print drafts") }, faults("authority reading[6]")],

  // ----- double, and another question
  ["F7-1", "authors", "an entry stands there twice", { "reading.6": parties.reading[5] }, faults("double reading[6]")],
  ["F7-2", "authors", "twice, with another entry between them", { "reading.6": entry("p6", "example", "drafts"), "reading.7": parties.reading[5] }, faults("double reading[7]")],
  ["F7-3", "authors", "twice, the fields in another sequence", { "reading.6": Object.fromEntries(Object.entries(parties.reading[5]).reverse()) }, faults("double reading[6]")],
  ["F7-4", "authors", "equal after the repair", { "reading.6": { ...parties.reading[5], trigger: [EMPTY] } }, faults("double reading[6]")],
  ["F7-5", "authors", "the same words, another kind", { "reading.6": entry("p6", "example", "Never print drafts") }, "accepted"],
  ["F7-6", "authors", "only the note is another", { "reading.6": entry("p6", "limit", "Never print drafts", { note: ["Said once more."] }) }, "accepted"],
  ["F7-7", "authors", "only the effect is another", { "reading.6": entry("p6", "limit", "Never print drafts", { effect: quote("print drafts", "p6") }) }, "accepted"],
  ["N6-1", "story", "the answer was given for another about", { digest: (x, program) => program.ask({ about: "The Librarian", passages: program.split(x.messages), base: [] }).inputDigest }, faults("shape inputDigest")],
  ["N6-2", "story", "the answer was given for another base", { digest: (x, program) => program.ask({ about: x.about, passages: program.split(x.messages), base: BASE }).inputDigest }, faults("shape inputDigest")],
  ["N6-3", "story", "the answer was given before the last message came", { digest: (x, program) => program.ask({ about: x.about, passages: program.split(x.messages.slice(0, 2)), base: [] }).inputDigest }, faults("shape inputDigest")],
];
