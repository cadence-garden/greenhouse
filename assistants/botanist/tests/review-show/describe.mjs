const COMMAND = "the command, tested in another set";
const FORM = "the card names no error for a wrong form: the form of the answer has been checked before, the file of the question is checked by the command (C4)";

export const title = "review reports, grouped by heading and shown as not accepted";

export const lines = {
  G1: "exactly the same headings: one group; any difference: two",
  G2: "reports without a heading: one group with an empty list",
  G3: "every report stands in exactly one group, letter for letter",
  G4: "groups and reports in the order of the build, the same passage in the order of the answer",
  G5: "nothing added: an empty list",
  G6: "a report on an unknown passage: an error that names it",
  S1: "the first line is always the notice",
  S2: "one line for each finding, in its order",
  S3: "one line for each difference below its finding",
  S4: "each group with its headings and number, each report below it",
  S5: "no group: added: 0",
  S6: "the last line names the passages with nothing to report",
  S7: "never says that reports are the same, never says accepted by itself",
  C1: { text: "review calls review once and prints show", nobody: COMMAND },
  C2: { text: "the other commands never call review", nobody: COMMAND },
  C3: { text: "--json prints one object", nobody: COMMAND },
  C4: { text: "a wrong file: exit code 2", nobody: COMMAND },
  C5: { text: "review throws: exit code 4", nobody: COMMAND },
  C6: { text: "the help names review as not accepted", nobody: COMMAND },
  O1: { text: "who checks the form of the answer", nobody: COMMAND },
  O2: { text: "who makes the question", nobody: COMMAND },
  README: { text: "the README part of 1.1", nobody: COMMAND },
};

const NOTICE_TEXT = "not accepted: may report one finding several times";
const text = (...all) => all.join("\n");
const passage = (ref, under) => ({ ref, under, text: `Text of ${ref}.` });
const report = (ref, words) => ({ ref, words });

// The example of the card. The passage without a heading stands behind the others in the build,
// so that G4 and the example agree (see questions).
const example = () => ({
  question: {
    about: "a small build",
    duties: [
      { ref: "D1", under: ["Duties"], text: "Say the same." },
      { ref: "D2", under: ["Duties"], text: "Send every day." },
    ],
    built: [
      passage("B4", ["Pictures", "You may shorten"]),
      passage("B5", ["Pictures", "You may shorten"]),
      passage("B1", []),
      passage("B2", ["Letters"]),
      passage("B3", ["Letters"]),
    ],
  },
  answer: {
    inputDigest: "0".repeat(64),
    findings: [
      { ref: "D1", result: "kept", places: ["B2"], differences: [], note: "The build says the same." },
      { ref: "D2", result: "changed", places: ["B3"], differences: [{ source: "every day", built: "every week" }], note: "The build sends weekly." },
    ],
    added: [
      report("B4", "Captions stand below."),
      report("B5", "Titles stand above."),
      report("B1", "Call the office first."),
    ],
    plain: ["B2", "B3"],
  },
});

const fields = { question: { type: "json" }, answer: { type: "json" } };
const leave = { missing: FORM, null: FORM };

export const situations = {
  group: {
    start: example,
    run: (program, x) => program.group(x.question, x.answer),
    right: "G3",
    accepted: () => [
      { under: ["Pictures", "You may shorten"], reports: [{ ref: "B4", words: "Captions stand below." }, { ref: "B5", words: "Titles stand above." }] },
      { under: [], reports: [{ ref: "B1", words: "Call the office first." }] },
    ],
    keeps: "G4",
    lines: {},
    leave,
    fields,
  },
  show: {
    start: example,
    run: (program, x) => program.show(x.question, x.answer),
    right: "S4",
    accepted: () => text(
      "not accepted: may report one finding several times",
      'D1 kept: "The build says the same."',
      'D2 changed: "The build sends weekly."',
      '  was "every day", is "every week"',
      'added under "Pictures" > "You may shorten": 2',
      '  B4 "Captions stand below."',
      '  B5 "Titles stand above."',
      "added without a heading: 1",
      '  B1 "Call the office first."',
      "nothing to report at: B2, B3",
    ),
    keeps: "S4",
    lines: {},
    leave,
    fields,
  },
};

const input = (built, added) => ({ "question.built": built, "answer.added": added });
const whole = (value) => ({ is: { "": value } });
const one = (under, ...reports) => ({ under, reports });

export const own = [
  ["G1-1", "group", "two headings differ in one letter",
    input([passage("B1", ["Picture"]), passage("B2", ["Pictures"])], [report("B1", "a"), report("B2", "b")]),
    whole([one(["Picture"], report("B1", "a")), one(["Pictures"], report("B2", "b"))])],
  ["G1-2", "group", "two headings differ in a capital, a third in a space at the end",
    input([passage("B1", ["Pictures"]), passage("B2", ["pictures"]), passage("B3", ["Pictures "])], [report("B1", "a"), report("B2", "b"), report("B3", "c")]),
    whole([one(["Pictures"], report("B1", "a")), one(["pictures"], report("B2", "b")), one(["Pictures "], report("B3", "c"))])],
  ["G1-3", "group", "the same headings in another order",
    input([passage("B1", ["Pictures", "Letters"]), passage("B2", ["Letters", "Pictures"])], [report("B1", "a"), report("B2", "b")]),
    whole([one(["Pictures", "Letters"], report("B1", "a")), one(["Letters", "Pictures"], report("B2", "b"))])],
  ["G1-4", "group", "only the outer heading differs",
    input([passage("B1", ["Pictures", "Rules"]), passage("B2", ["Letters", "Rules"])], [report("B1", "a"), report("B2", "b")]),
    whole([one(["Pictures", "Rules"], report("B1", "a")), one(["Letters", "Rules"], report("B2", "b"))])],
  ["G1-5", "group", "one passage stands one level deeper",
    input([passage("B1", ["Pictures"]), passage("B2", ["Pictures", "Rules"])], [report("B1", "a"), report("B2", "b")]),
    whole([one(["Pictures"], report("B1", "a")), one(["Pictures", "Rules"], report("B2", "b"))])],
  ["G1-6", "group", "one heading holds the sign that could join two",
    input(
      [passage("B1", ["A", "B"]), passage("B2", ["A > B"]), passage("B3", ["A,B"]), passage("B4", ["A\nB"]), passage("B5", ['A","B'])],
      [report("B1", "a"), report("B2", "b"), report("B3", "c"), report("B4", "d"), report("B5", "e")]),
    whole([
      one(["A", "B"], report("B1", "a")), one(["A > B"], report("B2", "b")), one(["A,B"], report("B3", "c")),
      one(["A\nB"], report("B4", "d")), one(['A","B'], report("B5", "e")),
    ])],
  ["G1-7", "group", "the same headings again after another heading: still one group",
    input([passage("B1", ["Pictures"]), passage("B2", ["Letters"]), passage("B3", ["Pictures"])], [report("B1", "a"), report("B2", "b"), report("B3", "c")]),
    whole([one(["Pictures"], report("B1", "a"), report("B3", "c")), one(["Letters"], report("B2", "b"))])],

  ["G2-1", "group", "two reports without a heading, far apart",
    input([passage("B1", ["Pictures"]), passage("B2", []), passage("B3", ["Pictures"]), passage("B4", [])],
      [report("B1", "a"), report("B2", "b"), report("B3", "c"), report("B4", "d")]),
    whole([one(["Pictures"], report("B1", "a"), report("B3", "c")), one([], report("B2", "b"), report("B4", "d"))])],
  ["G2-2", "group", "a heading without words is still a heading",
    input([passage("B1", [""]), passage("B2", [])], [report("B1", "a"), report("B2", "b")]),
    whole([one([""], report("B1", "a")), one([], report("B2", "b"))])],

  ["G3-1", "group", "words with quotes, line breaks and spaces at both ends",
    input([passage("B1", ["Pictures"])], [report("B1", '  Say "yes",\r\nthen\tgo \\ on. Zoë  ')]),
    whole([one(["Pictures"], report("B1", '  Say "yes",\r\nthen\tgo \\ on. Zoë  '))])],
  ["G3-2", "group", "the same passage twice with the same words",
    input([passage("B1", ["Pictures"])], [report("B1", "a"), report("B1", "a")]),
    whole([one(["Pictures"], report("B1", "a"), report("B1", "a"))])],
  ["G3-3", "group", "two passages with the same words under one heading",
    input([passage("B1", ["Pictures"]), passage("B2", ["Pictures"])], [report("B1", "a"), report("B2", "a")]),
    whole([one(["Pictures"], report("B1", "a"), report("B2", "a"))])],
  ["G3-4", "group", "other fields in the question are ignored",
    { "question.more": "x", ...input([{ ...passage("B1", ["Pictures"]), kind: "rule" }], [report("B1", "a")]) },
    whole([one(["Pictures"], report("B1", "a"))])],
  ["G3-5", "group", "a heading that is a word of the language",
    input([passage("B1", ["__proto__"]), passage("B2", ["constructor"])], [report("B1", "a"), report("B2", "b")]),
    whole([one(["__proto__"], report("B1", "a")), one(["constructor"], report("B2", "b"))])],

  ["G4-1", "group", "the answer names the groups in another order than the build",
    input([passage("B1", ["Pictures"]), passage("B2", ["Letters"])], [report("B2", "b"), report("B1", "a")]),
    whole([one(["Pictures"], report("B1", "a")), one(["Letters"], report("B2", "b"))])],
  ["G4-2", "group", "inside a group the order of the build, not of the answer or the names",
    input([passage("B9", ["Pictures"]), passage("B10", ["Pictures"]), passage("B2", ["Pictures"])],
      [report("B2", "c"), report("B10", "b"), report("B9", "a")]),
    whole([one(["Pictures"], report("B9", "a"), report("B10", "b"), report("B2", "c"))])],
  ["G4-3", "group", "the same passage twice, with another between: the order of the answer",
    input([passage("B1", ["Pictures"]), passage("B2", ["Pictures"])], [report("B1", "z"), report("B2", "m"), report("B1", "a")]),
    whole([one(["Pictures"], report("B1", "z"), report("B1", "a"), report("B2", "m"))])],
  ["G4-4", "group", "a passage that is not reported does not bring its heading forward",
    input([passage("B1", ["Pictures"]), passage("B2", ["Letters"]), passage("B3", ["Pictures"])], [report("B2", "b"), report("B3", "c")]),
    whole([one(["Letters"], report("B2", "b")), one(["Pictures"], report("B3", "c"))])],
  ["G4-5", "group", "headings that are numbers keep the order of the build",
    input([passage("B1", ["2"]), passage("B2", ["1"])], [report("B1", "a"), report("B2", "b")]),
    whole([one(["2"], report("B1", "a")), one(["1"], report("B2", "b"))])],

  ["G4-6", "group", "the later group has more reports than the first",
    input([passage("B1", ["Pictures"]), passage("B2", ["Letters"]), passage("B3", ["Letters"])], [report("B1", "a"), report("B2", "b"), report("B3", "c")]),
    whole([one(["Pictures"], report("B1", "a")), one(["Letters"], report("B2", "b"), report("B3", "c"))])],

  ["G5-1", "group", "nothing added", { "answer.added": [] }, whole([])],

  ["G6-1", "group", "one of two reports is on an unknown passage",
    { "answer.added": [report("B4", "a"), report("B77", "b")] }, "refused"],
  ["G6-2", "group", "the name differs only in a capital", { "answer.added": [report("b4", "a")] }, "refused"],
  ["G6-3", "group", "the name is a word of the language", { "answer.added": [report("constructor", "a")] }, "refused"],
  ["G6-4", "group", "the name is that of a duty, not of a passage", { "answer.added": [report("D1", "a")] }, "refused"],

  // Read from G6 with S4: show prints the groups of group, and no S line has a form for an unknown passage.
  ["G6-7", "show", "one of two reports is on an unknown passage: no text without it",
    { "answer.added": [report("B4", "a"), report("B77", "b")] }, "refused"],

  ["S1-1", "show", "nothing was found at all",
    { "answer.findings": [], "answer.added": [], "answer.plain": [] },
    whole(text(NOTICE_TEXT, "added: 0", "nothing to report at: -"))],

  ["S2-1", "show", "findings in another order than the duties, a note with quotes and a line break, an empty note",
    {
      "answer.findings": [
        { ref: "D2", result: "changed", places: [], differences: [], note: 'It says "weekly".\nD9 kept: "x"' },
        { ref: "D1", result: "kept", places: [], differences: [], note: "" },
      ],
      "answer.added": [],
    },
    whole(text(NOTICE_TEXT, 'D2 changed: "It says \\"weekly\\".\\nD9 kept: \\"x\\""', 'D1 kept: ""', "added: 0", "nothing to report at: B2, B3"))],

  ["S3-1", "show", "two findings with differences, one with two, with quotes and a line break",
    {
      "answer.findings": [
        { ref: "D1", result: "changed", places: [], differences: [{ source: 'the "old"\nway', built: "" }, { source: "a", built: "b\\c" }], note: "n1" },
        { ref: "D2", result: "changed", places: [], differences: [{ source: "c", built: "d" }], note: "n2" },
      ],
      "answer.added": [],
    },
    whole(text(
      NOTICE_TEXT,
      'D1 changed: "n1"',
      '  was "the \\"old\\"\\nway", is ""',
      '  was "a", is "b\\\\c"',
      'D2 changed: "n2"',
      '  was "c", is "d"',
      "added: 0",
      "nothing to report at: B2, B3",
    ))],

  ["S4-1", "show", "headings and words with quotes and line breaks",
    { "answer.findings": [], ...input([passage("B1", ['The "big"\npictures', "Rules"])], [report("B1", 'Say "yes".\nadded: 0')]) },
    whole(text(NOTICE_TEXT, 'added under "The \\"big\\"\\npictures" > "Rules": 1', '  B1 "Say \\"yes\\".\\nadded: 0"', "nothing to report at: B2, B3"))],
  ["S4-2", "show", "one heading with the joining sign beside two headings",
    { "answer.findings": [], ...input([passage("B1", ["A > B"]), passage("B2", ["A", "B"])], [report("B1", "a"), report("B2", "b")]), "answer.plain": [] },
    whole(text(NOTICE_TEXT, 'added under "A > B": 1', '  B1 "a"', 'added under "A" > "B": 1', '  B2 "b"', "nothing to report at: -"))],
  ["S4-3", "show", "only reports without a heading, one passage twice",
    { "answer.findings": [], ...input([passage("B1", []), passage("B2", [])], [report("B2", "c"), report("B1", "a"), report("B1", "b")]), "answer.plain": [] },
    whole(text(NOTICE_TEXT, "added without a heading: 3", '  B1 "a"', '  B1 "b"', '  B2 "c"', "nothing to report at: -"))],

  ["S5-1", "show", "findings, but nothing added", { "answer.added": [] },
    whole(text(
      NOTICE_TEXT,
      'D1 kept: "The build says the same."',
      'D2 changed: "The build sends weekly."',
      '  was "every day", is "every week"',
      "added: 0",
      "nothing to report at: B2, B3",
    ))],

  ["S6-1", "show", "one passage with nothing to report",
    { "answer.findings": [], "answer.added": [], "answer.plain": ["B2"] },
    whole(text(NOTICE_TEXT, "added: 0", "nothing to report at: B2"))],

  ["S7-1", "show", "the word accepted in a note, a difference, a heading and a report, with quotes and line breaks",
    {
      "answer.findings": [{ ref: "D1", result: "changed", places: [], differences: [{ source: "accepted", built: "not\naccepted" }], note: 'all\naccepted: "yes"' }],
      ...input([passage("B1", ['"accepted"\nrules'])], [report("B1", 'x\naccepted "y"')]),
      "answer.plain": [],
    },
    whole(text(
      NOTICE_TEXT,
      'D1 changed: "all\\naccepted: \\"yes\\""',
      '  was "accepted", is "not\\naccepted"',
      'added under "\\"accepted\\"\\nrules": 1',
      '  B1 "x\\naccepted \\"y\\""',
      "nothing to report at: -",
    ))],
  ["S7-2", "show", "two passages reported with the same words: both shown, nothing said about it",
    { "answer.findings": [], ...input([passage("B1", ["Pictures"]), passage("B2", ["Pictures"])], [report("B1", "a"), report("B2", "a")]), "answer.plain": [] },
    whole(text(NOTICE_TEXT, 'added under "Pictures": 2', '  B1 "a"', '  B2 "a"', "nothing to report at: -"))],
  ["S7-3", "show", "every duty kept and nothing added: still not called accepted",
    {
      "answer.findings": [{ ref: "D1", result: "kept", places: ["B2"], differences: [], note: "n" }],
      "answer.added": [],
    },
    whole(text(NOTICE_TEXT, 'D1 kept: "n"', "added: 0", "nothing to report at: B2, B3"))],
];

export const questions = [
  "Input: built is B1 without a heading, then B4 under \"Pictures\", both reported. G4 puts the group without a heading first; the example of the card shows it last, although its B1 looks like the first passage. Which one? Proposal: G4 as written, no special place for the group without a heading.",
  "Input: built holds the same ref twice, under different headings, and added reports it. First passage, both, or error? Proposal: an error that names the ref.",
  "Input: a ref or a result with a line break, or the result \"accepted\". S2, S4 and S6 write both without quotes, so the text could begin a line of its own or say accepted. Does the form check rule this out? Proposal: yes, and the card says so.",
  "Input: plain is [\"B3\", \"B2\"] and built has B2 first. S6 names no order. Proposal: the order of plain.",
];
