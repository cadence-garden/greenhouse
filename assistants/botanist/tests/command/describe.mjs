// Changed for version 1.1 on 2026-12-27. Reason: the command has two more calls, answer and
// review, and its error names every call there is. Changed: R2-1 and R2-2, and the name of the same error in the table of places. Nothing became milder: the whole line is compared letter for letter.
// Right answers come from card.md alone. `chain` is a stand-in (world.help.mjs).
import { ABSENT } from "./kit.mjs";
import { packet } from "./lock.help.mjs";
import { ANSWERS, CODE, COST, COUNTS, NOW, OUT, OUT_READ, PAIRS, SECRET, play, playOrRefuse, question } from "./world.help.mjs";

export const title = "botanist.mjs: start, continue, read, status";
export const lines = {
  A1: { text: "draft 4, a thin adapter", nobody: "context" },
  W1: { text: "who and why", nobody: "context" },
  M1: "each command calls chain once with the matching op and input",
  M2: { text: "the first line is the state and the next step", nobody: "every case of T1 to T6 compares it" },
  M3: { text: "then the open questions, before everything else, with number, whom they concern and texts", nobody: "cases N4, E1, E3 and P2" },
  M4: { text: "the exit code says the state", nobody: "cases T1 to T6" },
  M5: { text: "read without a file shows questions and what is to be read, and changes nothing", nobody: "cases E3-1, P3-1, N2-1 and T4-34" },
  M6: "--json prints the answer of chain unchanged and nothing else",
  M7: "an error is one line with the reason, exit code 2",
  M8: "start, continue and read with a file hold a lock from before chain is called until it has answered",
  N1: "this block calls no model and passes no call on",
  N2: "status, or read without a file, writes a file or calls the model",
  N3: "a state other than ready ends with 0",
  N4: "a question is missing, or a fault is shown as something else",
  N5: "an error shows words of the brief, of a source or of a question",
  N6: "an unknown command, a missing or additional argument reaches chain",
  N7: "two of start, continue and read with a file reach chain for one request at once, or a lock stays behind",
  D1: "not exactly as agreed: error, chain not called",
  D2: "an unknown state: exit code 2, the state is named",
  E1: "continue job-1 with one question: exit code 1",
  E2: { text: "wrong: the same with 0", nobody: "the same input as E1 and N3" },
  E3: "wrong: pairs above the questions",
  X1: { text: "not part: making the order, answering, choosing the reader, a lock between computers", nobody: "excluded by the card" },
  X2: { text: "not part: not paid twice", nobody: "excluded by the card: tests of chain and run" },
  S1: { text: "the Gardener's words", nobody: "source" },
  S2: { text: "card-chain.md, draft 4", nobody: "source" },
  C0: { text: "run in the folder of the project", nobody: "the slow cases of I5 do it" },
  C1: "start <order.json>: the content of the file",
  C2: "continue <request ID>",
  C3: "read <request ID> <readings.json>",
  C4: "read <request ID>: op status",
  C5: "status <request ID>",
  C6: "--json anywhere, once; path from the project folder or absolute; UTF-8, with or without BOM, one JSON value",
  P1: { text: "<state>: <next>", nobody: "the first line of every case of T1 to T6" },
  P2: "the questions", P3: "the reading", P4: "the notes", P5: "the counts", P6: "the cost", P7: "a line break inside a text becomes a blank",
  T1: "ready: 0", T2: "questions, hold: 1", T3: { text: "error or unknown state: 2", nobody: "cases M7, R1 to R4 and D2" }, T4: "to-read: 3", T5: "waiting: 4", T6: "fault: 5",
  R1: "an error goes to err; a reason with botanist. is passed on, of any other only name and code",
  R2: "no or an unknown command", R3: "wrong number of arguments", R4: "a file that cannot be read, or is no JSON",
  R5: { text: "another process holds the lock: already running since <time>, process <number>", nobody: "cases N7-1 to N7-8 compare the whole line" },
  F0: { text: "rules of chain and run", nobody: "context" },
  F1: "this block writes no file; read without a file and status write none, also through chain",
  F2: "after a stop continue goes on: this block passes each call on",
  F3: "a damaged file: an error that names it, exit code 2",
  F4: "a second one ends at once; status and read without a file always work; no lock is left behind",
  I1: "main is exported; importing starts nothing",
  I2: "a promise of the exit code; one line for each out and err",
  I3: "chain gets root, op, input, now",
  I4: { text: "writes no file", nobody: "the same as F1; every case compares the folder" },
  I6: "the lock is a name of the operating system; it cannot be asked: error, chain not called",
  I5: "as a process: present folder, prints, ends with the exit code",
  H6: "an unknown state with --json: the answer unchanged, then an error that names the state, exit code 2",
  B1: { text: "attachments inside the release", nobody: "no answer of this program: it is a matter of the finished folder" },
};

const ORDER = { handoff: "packet.json", about: "gärtner", brief: "briefs/b.md", base: null, previous: null };
const READINGS = [{ key: "R1:L2", reading: "both hold\nfor Zoë" }];
const call = (op, input) => [{ root: "<root>", op, input, now: NOW }];
const TEXTS = { null: "a command line holds only texts", type: "a command line holds only texts" };
const EMPTY_ID = "Input: status with an ID that is empty or blank. Refused here as a missing argument, or passed on to chain? Proposal: refused here, exit code 2, chain not called.";
const command = (word) => ({ type: "oneOf", values: [word], lines: { missing: "N6", value: "N6" }, leave: TEXTS });
const requestId = { type: "text", lines: { missing: "N6" }, leave: TEXTS, open: { empty: EMPTY_ID, blank: EMPTY_ID } };
const file = { type: "text", lines: { missing: "N6", empty: "R4", blank: "R4" }, leave: TEXTS };
const NO_CALL = "without words there is no call; N6-7 has none";
const record = (fields) => ({ call: { type: "record", orMore: true, fields, leave: { missing: NO_CALL, null: NO_CALL, type: NO_CALL } } });
// The good example of each call is asked for with --json at the end.
const calls = {
  start: [{ command: "start", file: "order.json" }, "start", ORDER, { command: command("start"), file }],
  continue: [{ command: "continue", requestId: "job-1" }, "continue", { requestId: "job-1" }, { command: command("continue"), requestId }],
  "read with a file": [{ command: "read", requestId: "job-1", file: "readings.json" }, "read", { requestId: "job-1", readings: READINGS }, {
    command: command("read"),
    requestId: { ...requestId, leave: { ...TEXTS, missing: "read with one argument is the call without a file, whatever the word" } },
    file: { ...file, leave: { ...TEXTS, missing: "that is the other call, read without a file" } },
  }],
  read: [{ command: "read", requestId: "job-1" }, "status", { requestId: "job-1" }, { command: command("read"), requestId }],
  status: [{ command: "status", requestId: "job-1" }, "status", { requestId: "job-1" }, { command: command("status"), requestId }],
};
const LINE = { start: "C1", continue: "C2", "read with a file": "C3", read: "C4", status: "C5" };
const start = (words) => () => ({ call: { ...words }, json: 9, files: { "order.json": JSON.stringify(ORDER), "readings.json": JSON.stringify(READINGS), "packet.json": packet("job-1") }, answer: ANSWERS.ready, now: NOW });

export const situations = {
  ...Object.fromEntries(Object.entries(calls).map(([name, [words, op, input, fields]]) => [name, {
    start: start(words), run: playOrRefuse, right: LINE[name], fields: record(fields),
    accepted: () => ({ code: 0, out: [{ json: ANSWERS.ready }], err: [], calls: call(op, input), changed: false }),
  }])),
  // The same call, but an error is shown and not only "refused".
  error: {
    start: () => ({ ...start({ command: "start", file: "order.json" })(), json: null, throws: () => new Error("botanist.chain: the order has no handoff") }), run: play, right: "R1",
    accepted: () => ({ code: 2, out: [], err: ["botanist: botanist.chain: the order has no handoff"], calls: call("start", ORDER), changed: false }),
  },
};

// ---------- every state with every call ----------
const LINE_OF_STATE = { ready: "T1", questions: "T2", hold: "T2", "to-read": "T4", waiting: "T5", fault: "T6" };
const VARIANT = { start: "start", continue: "continue", "read with a file": "read/with a file", read: "read/without a file", status: "status" };
const callNames = Object.keys(calls);
const cells = Object.keys(ANSWERS).flatMap((state, s) => callNames.map((name, c) => ({ state, name, id: `${LINE_OF_STATE[state]}-${s * 10 + c + 1}`, place: `cell/call/${state}/${VARIANT[name]}` })));
const JSON_CASES = callNames.map((name, c) => ({ name, id: `M6-${c + 1}`, place: `condition/call/with --json/${VARIANT[name]}` }));
const plain = (answer) => ({ json: null, answer });
// The state ready, with other fields in the answer.
const shown = (changes, out) => [plain({ ...ANSWERS.ready, ...changes }), { is: { code: 0, out } }];
const FIRST = OUT.ready[0];
const costOf = (changes) => ({ cost: { ...ANSWERS.ready.cost, ...changes } });

export const own = [
  ...cells.map(({ state, name, id }) => [id, name, `${name}, state ${state}`, plain(ANSWERS[state]), { is: { code: CODE[state], out: (name === "read" ? OUT_READ : OUT)[state], err: [], changed: false } }]),
  // --json at the first place, with a state that is not ready: the code is the one of the state.
  ...JSON_CASES.map(({ name, id }) => [id, name, `${name} with --json in front, state to-read`, { json: 0, answer: ANSWERS["to-read"] }, { is: { code: 3, out: [{ json: ANSWERS["to-read"] }], err: [], calls: call(calls[name][1], calls[name][2]) } }]),
  ["M6-11", "status", "--json in the middle", { json: 1 }, "accepted"],
  ["M6-12", "status", "an answer with a field this block does not know, a line break and an accent", { answer: { ...ANSWERS.ready, next: "one\ntwo Ä", extra: { a: [null, 1.5] } } }, { is: { out: [{ json: { ...ANSWERS.ready, next: "one\ntwo Ä", extra: { a: [null, 1.5] } } }] } }],

  // ---------- the arguments ----------
  ["C1-1", "start", "a file in a folder below", { "call.file": "in/two/order.json", files: { "in/two/order.json": '{"about":"other"}' } }, { is: { calls: call("start", { about: "other" }) } }],
  ["C3-1", "read with a file", "a file in a folder below", { "call.file": "in/two/readings.json", files: { "in/two/readings.json": "[7]" } }, { is: { calls: call("read", { requestId: "job-1", readings: [7] }) } }],
  ["C2-1", "continue", "the ID goes on as it is", { "call.requestId": "Job-7 Ä" }, { is: { calls: call("continue", { requestId: "Job-7 Ä" }) } }],
  ["C4-1", "read", "the ID goes on as it is", { "call.requestId": "Job-7 Ä" }, { is: { calls: call("status", { requestId: "Job-7 Ä" }) } }],
  ["C5-1", "status", "the ID goes on as it is", { "call.requestId": "Job-7 Ä" }, { is: { calls: call("status", { requestId: "Job-7 Ä" }) } }],
  ["C6-1", "start", "an absolute path", { "call.file": "<root>/order.json" }, "accepted"],
  ["C6-2", "start", "a byte order mark", { files: { "order.json": '\uFEFF{"about":"gärtner"}' } }, { is: { calls: call("start", { about: "gärtner" }) } }],
  ["C6-3", "read with a file", "null is one JSON value: still a reading, never a status", { files: { "readings.json": "null" } }, { is: { calls: call("read", { requestId: "job-1", readings: null }) } }],
  ["C6-4", "read with a file", "an empty list is a reading", { files: { "readings.json": " []\n" } }, { is: { calls: call("read", { requestId: "job-1", readings: [] }) } }],
  ["C6-5", "start", "not UTF-8", { files: { "order.json": Buffer.from([0x22, 0x67, 0xe4, 0x72, 0x22]) } }, "refused"],
  ["N6-1", "start", "no file", { "call.file": ABSENT, json: null }, "refused"],
  ["N6-2", "start", "a second file", { argv: ["start", "order.json", "readings.json"] }, "refused"],
  ["N6-3", "continue", "a file too many", { "call.file": "readings.json" }, "refused"],
  ["N6-4", "status", "a file too many", { "call.file": "readings.json" }, "refused"],
  ["N6-5", "read with a file", "a second file", { argv: ["read", "job-1", "readings.json", "order.json"] }, "refused"],
  ["N6-6", "read", "no ID", { argv: ["read"] }, "refused"],
  ["N6-7", "status", "nothing at all", { argv: [] }, "refused"],
  ["N6-8", "status", "--json alone", { argv: ["--json"] }, "refused"],
  ["N6-9", "status", "the name of a function every object has", { "call.command": "toString" }, "refused"],
  ["N6-10", "status", "constructor", { "call.command": "constructor" }, "refused"],
  ["N6-11", "status", "the beginning of a command", { "call.command": "stat" }, "refused"],
  ["D1-1", "status", "--json twice", { argv: ["--json", "status", "job-1", "--json"] }, "refused"],
  ["D1-2", "status", "--JSON", { argv: ["status", "job-1", "--JSON"] }, "refused"],
  ["D1-3", "status", "an unknown option", { argv: ["status", "job-1", "--force"] }, "refused"],

  // ---------- the parts of the output ----------
  ["N4-1", "status", "ready, and a question about a limit is still there", ...shown({ questions: [question("Q1", "This limit does not come from you. Does it hold?", { for: ["L1"] })] }, [FIRST, "Questions: 1", "Q1 (L1): This limit does not come from you. Does it hold?", COUNTS, COST])],
  ["N4-2", "continue", "a fault with questions and pairs", plain({ ...ANSWERS.fault, questions: ANSWERS.questions.questions, toRead: PAIRS }), { is: { code: 5, out: [OUT.fault[0], ...OUT.questions.slice(1, 7), "To read: 2", ...OUT.fault.slice(1)] } }],
  ["N4-3", "status", "twelve questions, in the order of the answer", ...shown({ questions: Array.from({ length: 12 }, (_, n) => question(`Q${12 - n}`, `Number ${n}?`)) }, [FIRST, "Questions: 12", "Q12 (D5): Number 0?", "Q11 (D5): Number 1?", "Q10 (D5): Number 2?", "Q9 (D5): Number 3?", "Q8 (D5): Number 4?", "Q7 (D5): Number 5?", "Q6 (D5): Number 6?", "Q5 (D5): Number 7?", "Q4 (D5): Number 8?", "Q3 (D5): Number 9?", "Q2 (D5): Number 10?", "Q1 (D5): Number 11?", COUNTS, COST])],
  ["N4-4", "status", "two questions with the same words are two", ...shown({ questions: [question("Q1", "Where?"), question("Q2", "Where?", { for: ["D6"] })] }, [FIRST, "Questions: 2", "Q1 (D5): Where?", "Q2 (D6): Where?", COUNTS, COST])],
  ["E1-1", "continue", "one question is open", plain({ ...ANSWERS.questions, questions: ANSWERS.questions.questions.slice(0, 1) }), { is: { code: 1, out: [OUT.questions[0], "Questions: 1", "Q1 (D5): Where do the notes lie?", ...OUT.questions.slice(7)] } }],
  ["E3-1", "read", "the questions stand above the pairs", plain({ ...ANSWERS["to-read"], questions: ANSWERS.questions.questions }), { is: { out: [OUT_READ["to-read"][0], ...OUT.questions.slice(1, 7), ...OUT_READ["to-read"].slice(3)] } }],
  ["P2-1", "status", "a question with texts and without a case", ...shown({ questions: [question("Q1", "Which?", { texts: ["one", "two", "three"] })] }, [FIRST, "Questions: 1", "Q1 (D5): Which?", "  - one", "  - two", "  - three", COUNTS, COST])],
  ["P2-2", "status", "a case without texts", ...shown({ questions: [question("Q1", "Which?", { case: { situation: "It rains." } })] }, [FIRST, "Questions: 1", "Q1 (D5): Which?", "  case: It rains.", COUNTS, COST])],
  ["P3-1", "read", "one pair", ...shown({ toRead: PAIRS.slice(1) }, [FIRST, "To read: 1", { json: PAIRS.slice(1) }, COUNTS, COST])],
  ["P3-2", "status", "one pair: only the number", ...shown({ toRead: PAIRS.slice(1) }, [FIRST, "To read: 1", COUNTS, COST])],
  ["P4-1", "status", "three notes, in the order of the answer", ...shown({ notes: [{ type: "rest", for: ["D3"], text: "kept" }, { type: "at-run-time", for: ["D1"], text: "the address" }, { type: "left-out", for: ["p3"], text: "Not taken over: pay." }] }, [FIRST, "Notes: 3", "rest (D3): kept", "at-run-time (D1): the address", "left-out (p3): Not taken over: pay.", COUNTS, COST])],
  ["P5-1", "status", "five numbers that all differ", ...shown({ counts: { duties: 15, limits: 6, ready: 7, waiting: 5, blocked: 3 } }, [FIRST, "Duties 15: 7 ready, 5 waiting, 3 blocked. Limits 6.", COST])],
  ["P6-1", "status", "input is null", ...shown(costOf({ input: null }), [FIRST, COUNTS, "Paid answers 4, second attempts 1, taken over 2, tokens unknown"])],
  ["P6-2", "status", "output is null", ...shown(costOf({ output: null }), [FIRST, COUNTS, "Paid answers 4, second attempts 1, taken over 2, tokens unknown"])],
  ["P6-3", "status", "no token at all is 0, not unknown", ...shown({ cost: { calls: 0, repeated: 0, carried: 9, input: 0, output: 0 } }, [FIRST, COUNTS, "Paid answers 0, second attempts 0, taken over 9, tokens 0"])],
  ["P7-1", "status", "a line break in the next step", ...shown({ next: "Call\nlater" }, ["ready: Call later", COUNTS, COST])],
  ["P7-2", "status", "line breaks in a question, a text and a case", ...shown({ questions: [question("Q1", "Where\nis\nit?", { texts: ["one\ntwo"], case: { situation: "It\nrains." } })] }, [FIRST, "Questions: 1", "Q1 (D5): Where is it?", "  - one two", "  case: It rains.", COUNTS, COST])],
  ["P7-3", "status", "a line break in a note", ...shown({ notes: [{ type: "rest", for: ["D3"], text: "one\ntwo" }] }, [FIRST, "Notes: 1", "rest (D3): one two", COUNTS, COST])],
  ["P7-4", "status", "two blanks and an accent stay", ...shown({ questions: [question("Q1", "Is  it Zoë?")] }, [FIRST, "Questions: 1", "Q1 (D5): Is  it Zoë?", COUNTS, COST])],

  // ---------- the errors ----------
  ["R2-1", "error", "no command", { argv: [] }, { is: { err: ["botanist: commands: start, continue, read, status, answer, review (review: not accepted)"], calls: [] } }],
  ["R2-2", "error", "an unknown command", { argv: ["instruct", "job-1"] }, { is: { err: ["botanist: commands: start, continue, read, status, answer, review (review: not accepted)"], calls: [] } }],
  ["R3-1", "error", "start without a file", { argv: ["start"] }, { is: { err: ["botanist: start: node botanist.mjs start <order.json>"], calls: [] } }],
  ["R3-2", "error", "continue without an ID", { argv: ["continue"] }, { is: { err: ["botanist: continue: node botanist.mjs continue <request ID>"], calls: [] } }],
  ["R3-3", "error", "status with two IDs", { argv: ["status", "job-1", "job-2"] }, { is: { err: ["botanist: status: node botanist.mjs status <request ID>"], calls: [] } }],
  ["R4-1", "error", "no such file", { argv: ["start", "none.json"] }, { is: { code: 2, out: [], err: ["botanist: none.json: cannot be read"], calls: [] } }],
  ["R4-2", "error", "a folder", { files: { "sub/order.json": "{}" }, argv: ["start", "sub"] }, { is: { code: 2, err: ["botanist: sub: cannot be read"], calls: [] } }],
  ["R4-3", "error", "no such file, with --json", { argv: ["read", "job-1", "none.json", "--json"] }, { is: { code: 2, out: [], err: ["botanist: none.json: cannot be read"], calls: [] } }],
  ["R4-4", "error", "two values", { files: { "order.json": "{} {}" } }, { is: { err: ["botanist: order.json: no JSON"], calls: [] } }],
  ["R4-5", "error", "an empty file", { files: { "order.json": "" } }, { is: { err: ["botanist: order.json: no JSON"], calls: [] } }],
  ["N5-1", "error", "a file that is no JSON is not quoted", { files: { "order.json": SECRET } }, { is: { code: 2, out: [], err: ["botanist: order.json: no JSON"], calls: [] } }],
  ["N5-2", "error", "readings that are no JSON are not quoted", { files: { "readings.json": `[{"note": "${SECRET}"},]` }, argv: ["read", "job-1", "readings.json"] }, { is: { code: 2, out: [], err: ["botanist: readings.json: no JSON"], calls: [] } }],
  ["N5-3", "error", "an error of the program behind chain: only its name", { throws: () => new TypeError(`cannot read "${SECRET}"`) }, { is: { code: 2, out: [], err: ["botanist: TypeError"] } }],
  ["N5-4", "error", "a reason that only begins alike is not passed on", { throws: () => new Error(`botanist, ${SECRET}`) }, { is: { code: 2, out: [], err: ["botanist: Error"] } }],
  ["N5-5", "error", "the word stands in the middle", { throws: () => new RangeError(`${SECRET} in botanist.chain: x`) }, { is: { code: 2, out: [], err: ["botanist: RangeError"] } }],
  ["R1-1", "error", "chain throws at once, not later", { sync: true }, "accepted"],
  ["R1-2", "error", "a TypeError whose reason begins with botanist.", { throws: () => new TypeError("botanist.run: job-1 is not there") }, { is: { code: 2, err: ["botanist: botanist.run: job-1 is not there"] } }],
  ["R1-3", "error", "with --json the error is the same", { json: 9 }, { is: { code: 2, out: [], err: ["botanist: botanist.chain: the order has no handoff"] } }],
  ["M7-1", "error", "a line break in the reason", { throws: () => new Error("botanist.chain: no\nhandoff") }, { is: { code: 2, err: ["botanist: botanist.chain: no handoff"] } }],
  ["F3-1", "error", "a damaged file is named", { argv: ["continue", "job-1"], throws: () => new Error("botanist.run: evidence/job-1/order.json is damaged") }, { is: { code: 2, out: [], err: ["botanist: botanist.run: evidence/job-1/order.json is damaged"], calls: call("continue", { requestId: "job-1" }) } }],
];

export const places = {
  ...Object.fromEntries([...cells, ...JSON_CASES].map(({ id, place }) => [id, [place]])),
  "C1-1": ["condition/call/with a file/start"], "C3-1": ["condition/call/with a file/read/with a file"],
  "C2-1": ["condition/call/without a file/continue"], "C4-1": ["condition/call/without a file/read/without a file"], "C5-1": ["condition/call/without a file/status"],
  "N6-1": ["condition/call/without a file/start"], "N6-3": ["condition/call/with a file/continue"], "N6-4": ["condition/call/with a file/status"],
  "N7-1": ["error/call/already running"], "R2-2": ["error/call/commands: start, continue, read, status, answer, review (review: not accepted)"], "R3-3": ["error/call/wrong number of arguments"], "R4-1": ["error/call/cannot be read"], "N5-1": ["error/call/no JSON"],
};
export const cannot = {
  "condition/call/with a file/read/without a file": "with a file it is the other variant of read",
  "condition/call/without a file/read/with a file": "without a file it is the other variant of read",
};
export const questions = [
  "DANGEROUS. Input: the answer of chain has the state ready, but a field is missing or has another type, for example no `questions`. Exit code 0, or 2? Not tested. Proposal: exit code 2 and one line of error, since otherwise a question could be missing without a word.",
  "DANGEROUS. Input: a second `continue` while the holder is too busy to answer, for example in an endless loop. F4 says that the error names the number of a process that hangs, but such a process cannot tell it. The tests want exit code 2, one line, chain not called (I6). Proposal: `<request ID>: already running, but the process does not answer`, after at most 2 seconds.",
  "Input: `read` without a file, pairs to read. The JSON in one line, or in several? The tests take both. Proposal: one line, since P7 wants one thing in one line.",
  "Input: `read` with a file, and pairs are still to be read. P3 names no form for this call. The tests want `To read: <number>` without JSON, as for start and continue. Proposal: so.",
  "Input: a file that cannot be read. Is <path> the path as it was given, or the whole one? The tests take both. Proposal: as given.",
  "Input: `read` with no or with three arguments. Which of its two calls stands in the reason? The tests want only the beginning, up to <request ID>. Proposal: `node botanist.mjs read <request ID> [<readings.json>]`.",
  "Input: an error of chain with a code, such as ENOENT. How do name and code stand together? The tests want both words in the line and nothing of the text. Proposal: `botanist: Error ENOENT`.",
  "Input: a note whose `for` is empty, or names two. P4 says only `(<for>)`. The tests want the type and the text in one line. Proposal: as for questions: joined by \", \", left out if empty.",
  "Input: an unknown state without --json. With --json it is settled: the answer unchanged, then an error that names the state, exit code 2. Is it the same without --json? The tests want exit code 2 and the state named in either output. Proposal: the same.",
  "Input: a text with \\r\\n. One blank or two? The tests want only that no line break is left. Proposal: one.",
  "Input: `status --help`, a request ID that begins with a hyphen. Refused here, or passed on to chain? Not tested. Proposal: refused, since no request ID begins so.",
  "Input: a saved request whose .local/botanist/chain/<ID>/order.json is no JSON, `status` with the real chain. F3 wants exit code 2 and the name of the file. The place is put together from F1 and card-chain.md. Is it right? The slow case F3-2 rests on it.",
  "Input: `start`, the packet named by `handoff`. In which field stands its request ID? The tests write it into `requestId`, `ticket.requestId` and `ticket.workOrder.requestId`. Is the path counted from the project folder? Proposal: the place that `chain` itself reads, from the project folder.",
  "Input: `already running since <time>`. Is the time in UTC with milliseconds, as `now`? And is it the `now` handed in or the clock? The tests want the form, not the value. Proposal: `now` as it goes to chain.",
  "Input: the ID JOB-1 while job-1 runs, elsewhere than on Windows. The tests let both work there and refuse the second on Windows, as I6 says. A disk of a Mac does not tell capitals apart either. Proposal: as I6.",
  "Input: B1, sums.json of the release. Which form has it? Wanted is only: one record in it holds the sum of blocks/attachments/index.mjs and a path to a file with the same sum. Proposal: `{ \"blocks/attachments/index.mjs\": { \"sha256\": \"...\", \"from\": \"<path from the project folder>\" } }`.",
];
