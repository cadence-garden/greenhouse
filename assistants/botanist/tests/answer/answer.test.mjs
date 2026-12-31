// Right answers come from card.md, draft 7, alone. The requests are real ones of version 1 (real.help.mjs).
import { deepStrictEqual, ok } from "node:assert";
import { test } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { CARRY, HALL, NO_BOX, PRINT } from "./chain.help.mjs";
import { SAVE, box } from "./shapes.help.mjs";
import { CODE, COLOUR, FACTS, GRANTS, SIGN, SUMMARY } from "./story.help.mjs";
import { newChain, split } from "./units.help.mjs";
import { FOLDER, NEW, REFUSED, digestOf, gone, inRequest, paragraphs, sum } from "./real.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const PLACE = "the usual place", REPLACE = "May it replace", RIGHTS = "Which of these may it do?", TWO = "Which of these two holds?", FOREIGN = "This limit does not come from you", LIMITS = "Do these limits hold", LINES = "a summary: One writes", WHAT = "What exactly";
const DANA = "Dana sits in the kitchen", BOARD = "the board", ZOE = "Zoë";
const una = { by: "owner", name: "Una" };
const record = (id) => `.local/botanist/intent/${id}/record.json`;

const sentence = (w, words, replaces, texts, more = {}) => ({ question: w.q(words), kind: "sentence", replaces, texts, ...more });
const withdraw = (w, words, rules, more = {}) => ({ question: w.q(words), kind: "withdraw", rules, ...more });
const place = (action, text) => ({ action, text });
const yes = (w, words, places, more = {}) => ({ question: w.q(words), kind: "yes", places, ...more });
const fact = (w, words, text, more = {}) => ({ question: w.q(words), kind: "fact", text, ...more });
const both = (w, more = {}) => ({ question: w.q(TWO), kind: "both", text: "Box 9 stands outside already.", source: "Una, 2026-12-28", ...more });
// Four kinds, by two givers: the case most tests look at.
const good = (w) => w.all(
  sentence(w, PLACE, ["D3"], [`${HALL}.`]), yes(w, REPLACE, [place("delete", BOARD), place("publish", BOARD)]), yes(w, RIGHTS, [place("send", DANA)], una), withdraw(w, TWO, ["D5"], una), withdraw(w, FOREIGN, ["L2"]), fact(w, LINES, "A summary has five lines."),
);
const inMain = (run) => inRequest("main", run);
const given = (make, look, name = "main") => inRequest(name, async (w) => { const answers = make(w); const said = await w.give(program, answers); ok(typeof said === "object", `${said}: ${w.error}`); return look(w, said, answers); });
// Refused, nothing written, and the reason names these words but nothing private.
const PRIVATE = /meeting|kitchen|\bhall\b|summary|Dana|Una\b|Zoë|parcel|neighbour|green/i;
const refused = (make, words = [], name = "main", more) => inRequest(name, async (w) => {
  const [said, reason] = await w.refusal(program, make(w), more);
  deepStrictEqual({ said, missing: [words].flat().map((one) => (typeof one === "function" ? one(w) : one)).filter((one) => !reason.includes(one)), isPrivate: PRIVATE.test(reason) }, { said: REFUSED, missing: [], isPrivate: false }, reason);
});

// ---------- M1, M6: an order that start takes as it is ----------
test("M1-1 normal run: every kind once, order.json and the answer", given(good, (w, said) => {
  deepStrictEqual(w.json("order.json"), { handoff: `${FOLDER}/handoff.json`, about: "The Archivist", brief: `${FOLDER}/brief.json`, base: record("job-1"), previous: "job-1" });
  deepStrictEqual(Object.keys(said).sort(), ["covers", "files", "open", "order", "requestId"]);
  deepStrictEqual([said.requestId, said.order, [...said.files].sort()], [NEW, `${FOLDER}/order.json`, ["answers.json", "brief.json", "fact-1.md", "handoff.json", "order.json"].map((name) => `${FOLDER}/${name}`)]);
}));
test("M1-2 the chain takes the order and comes to the first call of the model", given(good, async (w) => deepStrictEqual(await w.begin(true), ["waiting", 1])));
test("M1-3 the chain runs it: what was withdrawn is gone, what was given holds, the rest stays", given(good, async (w) => {
  const answer = await w.begin();
  const rules = w.value("record", "intent", NEW);
  const words = [...rules.duties, ...rules.limits].map((one) => one.words);
  deepStrictEqual([[SAVE, HALL, NO_BOX, PRINT, CARRY].map((one) => words.includes(one)), answer.questions.map(({ question }) => question).filter((one) => [PLACE, REPLACE, TWO].some((part) => one.startsWith(part)))], [[true, true, true, false, false], []]);
  const asked = answer.questions.find(({ question }) => question === RIGHTS)?.texts;
  deepStrictEqual([asked?.includes(ZOE), asked?.includes(DANA)], [true, false]);
}));
test("M1-6 pairs are still unread: the order is written", given((w) => w.all(sentence(w, PLACE, ["D2"], [`${HALL}.`], una)), async (w) => deepStrictEqual(await w.begin(true), ["waiting", 1]), "unread pairs"));

const pinned = (id) => (w) => {
  const { route, baseline, attachments } = w.work;
  deepStrictEqual({ route, baseline, attachments, base: w.json("order.json").base, previous: w.json("order.json").previous }, {
    route: "update", baseline: w.value("record", "intent", id).digest, base: record(id), previous: w.id,
    attachments: [{ path: `${FOLDER}/brief.json`, sha256: sum(w.text("brief.json")) }, { path: record(id), sha256: w.sumOf(record(id)) }],
  });
};
test("M6-1 the base is the record of the answered request, the baseline its digest", given(good, pinned("job-1")));
test("M6-2 the second request of a line: its own record, not the first one", given((w) => w.all(sentence(w, PLACE, ["D2"], [`${HALL}.`], una)), pinned("job-2"), "second"));
test("M6-3 the second request has no record: the base is that of the first", given((w) => w.all(sentence(w, "could not be read", [], [`${HALL}.`], una)), pinned("job-1"), "second, not read"));
test("M6-4 no request of the line has a record: create without a base, and start takes it", given((w) => w.all(sentence(w, "could not be read", [], [`${HALL}.`], una)), async (w) => {
  const { route, baseline, attachments } = w.work;
  deepStrictEqual([route, baseline, w.json("order.json").base, attachments, await w.begin(true)], ["create", null, null, [{ path: `${FOLDER}/brief.json`, sha256: sum(w.text("brief.json")) }], ["waiting", 1]]);
}, "not read"));
const oldBrief = (w) => JSON.parse(w.files("docs").get(`docs/${w.id}-brief.json`)).messages;
test("M5-1 the answered brief was never read: its messages stand first, unchanged, then the answer", given((w) => w.all(sentence(w, "could not be read", [], [`${HALL}.`], una)), (w) => deepStrictEqual(w.brief, [...oldBrief(w), { by: "owner", text: `${HALL}.` }]), "not read"));
test("M5-8 the same, and the question stays open: only the old messages", given((w) => w.all(), (w, said) => deepStrictEqual([w.brief, said.open.length], [oldBrief(w), 1]), "not read"));
test("M5-2 the same for the second request of a line", given((w) => w.all(sentence(w, "could not be read", [], [`${HALL}.`], una)), (w) => deepStrictEqual(w.brief, [...oldBrief(w), { by: "owner", text: `${HALL}.` }]), "second, not read"));

// ---------- M5: everything else goes over ----------
test("M5-3 the packet is the old one, without its receipt, except for the fields the card names", given(good, (w) => {
  const { receiptFile, ...old } = w.packetOf("job-1");
  const now = w.packetNow;
  deepStrictEqual([typeof receiptFile, w.text("handoff.json").includes("receiptFile"), w.text("handoff.json").includes(receiptFile)], ["string", false, false]);
  const { grants, fields: { sources, facts, ...fields }, route: _r, baseline: _b, attachments: _a, ...work } = now.ticket.workOrder;
  const { grants: oldGrants, fields: { sources: oldSources, facts: oldFacts, ...oldFields }, route: _r2, baseline: _b2, attachments: _a2, ...oldWork } = old.ticket.workOrder;
  deepStrictEqual([work, fields, facts, sources.slice(0, 2), grants.slice(0, 2)], [oldWork, oldFields, oldFacts, oldSources, oldGrants]);
  deepStrictEqual({ ...now, ticketDigest: "", ticket: { ...now.ticket, workOrder: null } }, { ...old, requestId: NEW, ticketDigest: "", ticket: { ...old.ticket, requestId: NEW, workOrder: null } });
  deepStrictEqual([now.ticketDigest, sources.length, grants.length], [digestOf(now.ticket), 3, 5]);
}));
test("M5-4 grants, denies and facts that were never decided stay missing", given((w) => w.all(sentence(w, PLACE, ["D2"], [`${HALL}.`], una)), (w) => deepStrictEqual([Object.hasOwn(w.work, "grants"), Object.hasOwn(w.work, "denies"), Object.hasOwn(w.work.fields, "facts"), w.work.fields.sources.length], [false, false, false, 2]), "bare"));

// ---------- M2, N3: one entry for each question ----------
const without = (words) => (w) => { const all = good(w); return { ...all, answers: all.answers.filter(({ question }) => question !== w.q(words)) }; };
test("N3-1 the first question without an entry", refused(without(PLACE), [(w) => w.q(PLACE), "missing"]));
test("N3-2 the last question without an entry", refused(without(FOREIGN), [(w) => w.q(FOREIGN), "missing"]));
test("M2-1 two entries for one question", refused((w) => { const all = good(w); return { ...all, answers: [...all.answers, { question: w.q(PLACE), kind: "open" }] }; }, [(w) => w.q(PLACE), "twice"]));
test("M2-2 a question that is not there", refused((w) => { const all = good(w); return { ...all, answers: [...all.answers, { question: "Q9", kind: "open" }] }; }, ["Q9", "unknown"]));
test("N3-3 open: named in the answer, and nothing of it goes into the order", given((w) => w.all(sentence(w, PLACE, ["D3"], [`${HALL}.`])), (w, said) => {
  const named = said.open.map((one) => one?.question && !/^Q\d+$/.test(one.question) ? one.id : one?.id ?? one?.question ?? one);
  deepStrictEqual([[...named].sort(), w.brief, w.work.grants, w.work.fields.facts, w.work.fields.sources.length, said.covers], [[LINES, REPLACE, RIGHTS, TWO, FOREIGN].map((one) => w.q(one)).sort(), [{ by: "gardener", text: `${gone("duty", PRINT)}\n\n${HALL}.` }], GRANTS, FACTS, 2, []]);
}));
test("N3-4 nothing is open: the answer says so", given(good, (_w, said) => deepStrictEqual(said.open, [])));
test("N3-5 an open question comes again", given((w) => w.all(sentence(w, PLACE, ["D3"], [`${HALL}.`])), async (w) => {
  const answer = await w.begin();
  deepStrictEqual([REPLACE, RIGHTS, FOREIGN].filter((one) => !answer.questions.some(({ question }) => question.startsWith(one))), []);
}));
// An undecided sentence of the brief, whose question comes from intent.
const TAG = "Perhaps tag the notes.", LOCK = "Perhaps lock the door.";
test("N3-6 an undecided sentence stays open: it is there again, by the one who said it, and is asked again", given((w) => w.all(), async (w, said) => {
  deepStrictEqual([w.brief, said.open.length], [[{ by: "owner", text: TAG }], 1]);
  const answer = await w.begin();
  deepStrictEqual([answer.state, answer.questions.map(({ question }) => question)], ["questions", [w.questions[0].question]]);
}, "undecided"));
test("N3-7 under its headings, two givers in one question: each sentence is read as before, nothing else of its message comes along", given((w) => w.all(), (w) => {
  const read = w.read_as();
  deepStrictEqual([read.filter(({ text }) => [TAG, LOCK].includes(text)), w.brief.map(({ by }) => by), read.length], [[{ by: "owner", text: TAG, under: ["Never", "In the evening"] }, { by: "gardener", text: LOCK, under: [] }], ["owner", "gardener"], 4]);
}, "headings"));
test("N3-8 half of the sentence became a rule already: only the undecided words, under the heading", given((w) => w.all(), (w) => deepStrictEqual(w.read_as(), [{ by: "owner", text: "Habits", under: [] }, { by: "owner", text: "perhaps tag them", under: ["Habits"] }]), "half"));
test("N3-9 two questions about one sentence, both open: the sentence stands there once", given((w) => w.all(), (w, said) => deepStrictEqual([w.brief, said.open.length], [[{ by: "owner", text: "Perhaps tag the notes or bind them." }], 2]), "two in one"));
// The card says both: what is open comes again, and a named sentence is not repeated. Only silence is wrong.
test("N3-10 two questions about one sentence, one answered with the sentence named, one open: refused, or the open words come again", inRequest("two in one", async (w) => {
  const said = await w.give(program, w.all(sentence(w, "Shall it tag them?", ["p2"], ["Tag no note."], una)));
  if (typeof said === "string") return deepStrictEqual(said, REFUSED);
  return deepStrictEqual(w.brief.some(({ by, text }) => by === "owner" && text.includes("bind them")), true);
}));
test("N3-11 beside an answer: the undecided sentence is a message of its own", given((w) => w.all(sentence(w, "Shall it tag them?", [], ["Lock the door."], una)), (w) => deepStrictEqual(w.brief.map(({ by, text }) => [by, text]).sort(), [["owner", "Lock the door."], ["owner", "Perhaps tag the notes or bind them."]]), "two in one"));
test("N3-12 the undecided sentence is replaced: no withdrawal, and it is not repeated", given((w) => w.all(sentence(w, "Shall it tag", ["p2"], ["Tag no note."], una)), (w) => deepStrictEqual(w.brief, [{ by: "owner", text: "Tag no note." }]), "undecided"));
test("N3-13 the undecided sentence is taken back: nothing is left to say", given((w) => w.all(withdraw(w, "Shall it tag", ["p2"], una)), (w) => deepStrictEqual(w.json("brief.json"), { messages: [] }), "undecided"));
// A part of the sentence became a duty, two others are undecided: each of them comes again, once, and the duty does not.
const parts = (w) => w.read_as().map(({ by, text }) => [by, text]).sort();
test("N3-16 one part a duty, two parts undecided, both open: both parts come again, each once", given((w) => w.all(), (w, said) => deepStrictEqual([parts(w), said.open], [[["owner", "perhaps bind them"], ["owner", "perhaps tag them"]], w.questions.map(({ id }) => id)]), "duty and two"));
test("N3-17 the same, the first part answered and the second open: the answer and the open part, each once", given((w) => w.all(sentence(w, "Shall it tag them?", [], ["Tag no note."], una)), (w, said) => deepStrictEqual([parts(w), said.open], [[["owner", "Tag no note."], ["owner", "perhaps bind them"]], [w.q("Shall it bind them?")]]), "duty and two"));
test("N3-18 the same, the second part answered and the first open", given((w) => w.all(sentence(w, "Shall it bind them?", [], ["Bind no note."], una)), (w, said) => deepStrictEqual([parts(w), said.open], [[["owner", "Bind no note."], ["owner", "perhaps tag them"]], [w.q("Shall it tag them?")]]), "duty and two"));
test("N3-19 the same with one question text for both parts, open: both parts come again, each once", given((w) => w.all(), (w, said) => deepStrictEqual([parts(w), said.open], [[["owner", "perhaps bind them"], ["owner", "perhaps tag them"]], w.questions.map(({ id }) => id)]), "duty and two, one question"));
// 1.1 asks this for a brief without a duty. The question names no rule and no sentence.
test("N3-14 the brief holds no duty: the sentence that answers goes over, and the limit stays", given((w) => w.all({ question: w.q("holds no duty"), kind: "sentence", replaces: [], texts: [`${SAVE}.`], ...una }), async (w) => {
  const answer = await w.begin();
  deepStrictEqual([w.brief, rulesOf(w, NEW).length, answer.questions.length], [[{ by: "owner", text: `${SAVE}.` }], 2, 0]);
}, "no duty"));
test("N3-15 the same question stays open: no sentence is invented", given((w) => w.all(), (w, said) => deepStrictEqual([w.brief, said.open], [[], [w.q("holds no duty")]]), "no duty"));
test("N5-15 an undecided sentence of the owner taken back by the Gardener", refused((w) => w.all(withdraw(w, "Shall it tag", ["p2"])), [(w) => w.q("Shall it tag"), "by"], "undecided"));
test("N5-16 the same in a sentence that replaces it", refused((w) => w.all(sentence(w, "Shall it tag", ["p2"], ["Tag no note."])), [(w) => w.q("Shall it tag"), "by"], "undecided"));

// ---------- each answer goes to its own question ----------
test("M3-1 the entries stand in another order than the questions: the same grants, facts and sentences", given((w) => { const all = good(w); return { ...all, answers: all.answers.toReversed() }; }, (w) => {
  deepStrictEqual(w.work.grants.slice(2).map(({ action, target, source }) => [action, target, source.split(", ")[1]]).sort(), [["delete", BOARD, w.q(REPLACE)], ["publish", BOARD, w.q(REPLACE)], ["send", DANA, w.q(RIGHTS)]]);
  deepStrictEqual(w.brief, [{ by: "gardener", text: `${gone("limit", "Nothing leaves the house")}\n\n${gone("duty", PRINT)}\n\n${HALL}.` }, { by: "owner", text: gone("duty", CARRY) }]);
}));
test("M3-2 a rule that belongs to another question", refused((w) => w.all(sentence(w, PLACE, ["D1"], [`${HALL}.`], una)), [(w) => w.q(PLACE), "replaces"]));
test("M3-3 the same in withdraw", refused((w) => w.all(withdraw(w, TWO, ["D5", "D1"], una)), [(w) => w.q(TWO), "rules"]));

// ---------- M3, N1: letter for letter ----------
const STRANGE = 'When  Zoë rings, say "come in" – 2 × 3,\nthen wait. ';
test("N1-1 a sentence with double blanks, marks, an accent, a line break and a blank at the end", given((w) => w.all(sentence(w, PLACE, ["D3"], [STRANGE])), (w) => deepStrictEqual(w.brief[0].text, `${gone("duty", PRINT)}\n\n${STRANGE}`)));
test("N1-2 several rules and several texts: withdrawals first, each a paragraph of its own", given((w) => w.all(sentence(w, TWO, ["D5", "L1"], ["Leave box 9.", "Leave box 8."], una)), (w) => deepStrictEqual(paragraphs(w.brief[0]), [gone("duty", CARRY), gone("limit", NO_BOX), "Leave box 9.", "Leave box 8."])));
test("N1-3 a sentence that replaces nothing", given((w) => w.all(sentence(w, RIGHTS, [], ["Yes, but only if the kitchen is empty."])), (w) => deepStrictEqual([w.brief, w.work.grants], [[{ by: "gardener", text: "Yes, but only if the kitchen is empty." }], GRANTS])));
test("N1-4 an empty line inside a text", refused((w) => w.all(sentence(w, PLACE, ["D3"], ["Leave box 9 in the kitchen.\n\nLeave box 8."])), [(w) => w.q(PLACE), "texts"]));
test("N1-5 a blank text after a good one", refused((w) => w.all(sentence(w, PLACE, ["D3"], ["Leave box 9.", " "])), [(w) => w.q(PLACE), "texts"]));
test("N1-6 a sentence without a text", refused((w) => w.all(sentence(w, PLACE, ["D3"], [])), [(w) => w.q(PLACE), "texts"]));
test("N1-7 the withdrawn words hold quotation marks: other marks outside, and start takes it", given((w) => w.all(sentence(w, "What exactly", ["D1"], ["Do box 7."], una)), async (w) => {
  deepStrictEqual(w.brief, [{ by: "owner", text: `The duty «${COLOUR}» is withdrawn.\n\nDo box 7.` }]);
  await w.begin();
  deepStrictEqual(w.value("record", "intent", NEW).duties.map(({ words }) => words).includes(COLOUR), false);
}, "marks"));
test("N1-8 the withdrawal would be two passages", refused((w) => w.all(withdraw(w, "What exactly", ["D2"], una)), [(w) => w.q("What exactly")], "marks"));
test("N1-9 the story holds: that duty is one passage", inRequest("marks", (w) => deepStrictEqual(w.value("record", "intent", "job-1").duties[1].words, CODE.replace(/\.$/, ""))));
test("N1-10 a fact: the giver in the first line, then the text unchanged", given((w) => w.all(fact(w, PLACE, "The  usual place is the hall.\n\nZoë said so.", una)), (w) => {
  const [first, ...rest] = w.text("fact-1.md").split("\n");
  deepStrictEqual([first, rest.join("\n").replace(/^\n|\n$/g, "")], ["Said by owner, Una:", "The  usual place is the hall.\n\nZoë said so."]);
}));
test("N1-12 two facts: two files, two sources, each with its own text", given((w) => w.all(fact(w, PLACE, "The hall."), fact(w, LINES, "Five lines.")), (w) => {
  const added = w.work.fields.sources.slice(2);
  deepStrictEqual([added.map(({ place }) => place), added.map(({ sha256 }) => sha256), [1, 2].map((n) => w.text(`fact-${n}.md`).includes(["The hall.", "Five lines."][n - 1])), new Set(w.work.fields.sources.map(({ id }) => id)).size], [[1, 2].map((n) => `${FOLDER}/fact-${n}.md`), [1, 2].map((n) => sum(w.text(`fact-${n}.md`))), [true, true], 4]);
}));
test("N1-13 the chain reads the new source as verified", given((w) => w.all(fact(w, PLACE, "The usual place is the hall.")), async (w) => { await w.begin(); deepStrictEqual(w.value("record", "evidence", NEW).sources.map(({ state }) => state), ["verified", "verified", "verified"]); }));

test("N1-11 both: the text unchanged, the giver after the given source, the number after the highest f", given((w) => w.all(both(w)), (w) => deepStrictEqual(w.work.fields.facts, [...FACTS, { id: "f3", text: "Box 9 stands outside already.", source: "Una, 2026-12-28, gardener: The Gardener" }])));
test("N1-14 the new source: its id after the highest s, its revision is the new request", given((w) => w.all(fact(w, PLACE, "The hall.")), (w) => deepStrictEqual(w.work.fields.sources[2], { id: "s3", kind: "decision", place: `${FOLDER}/fact-1.md`, revision: NEW, sha256: sum(w.text("fact-1.md")) })));
for (const [name, start] of [["a heading", "# Never"], ["a list", "- Leave box 9."], ["a numbered list", "1. Leave box 9."], ["a quote", "> Leave box 9."], ["a table", "| Leave | box 9 |"], ["code", "```\nbox 9\n```"]]) {
  test(`N1-15 a text that begins like ${name}`, refused((w) => w.all(sentence(w, PLACE, ["D3"], [start])), [(w) => w.q(PLACE), "texts"]));
}
test("N1-16 two answers withdraw the same rule: one sentence, at the first", given((w) => w.all(sentence(w, "a summary", ["D1"], ["Send Dana five lines."], una), withdraw(w, RIGHTS, ["D1"], una)), (w) => deepStrictEqual(w.brief, [{ by: "owner", text: `${gone("duty", w.value("record", "intent", "job-1").duties[0].words)}\n\nSend Dana five lines.` }]), "double"));

// ---------- N2: what a yes gives ----------
const newGrants = (w) => w.work.grants.filter(({ id }) => !GRANTS.some((one) => one.id === id)).map(({ id, action, target }) => [id, action, target]);
const WHOLE = [place("delete", BOARD), place("publish", BOARD)];
const onlyYes = (w) => w.all(yes(w, RIGHTS, [place("send", DANA)]));
test("M1-4 only a yes of the owner, no sentence: an empty brief, nothing invented in anybody's name", given((w) => ({ ...onlyYes(w), ...una }), (w) => deepStrictEqual([w.json("brief.json"), w.work.route, w.json("order.json").base], [{ messages: [] }, "update", record("job-1")]), "rights"));
test("M1-5 the same by the Gardener", given(onlyYes, (w) => deepStrictEqual(w.json("brief.json"), { messages: [] }), "rights"));
test("M1-8 the chain takes the empty brief, does not ask intent, and the base goes over as it is", given(onlyYes, async (w) => {
  const answer = await w.begin();
  const wordsOf = (id) => { const { duties, limits } = w.value("record", "intent", id); return [...duties, ...limits].map(({ id: name, words, by }) => [name, words, by]); };
  deepStrictEqual([w.calls.filter(({ node }) => node === "intent").length, wordsOf(NEW), answer.questions.map(({ question, texts }) => [question, texts])], [0, wordsOf("job-1"), [[RIGHTS, [ZOE]]]]);
}, "rights"));
// Dangerous: the brief says nothing, so nothing may be read into it.
const rulesOf = (w, id) => { const { duties, limits } = w.value("record", "intent", id); return [...duties, ...limits].map(({ id: name, words, by, under }) => [name, words, by, under]); };
test("M1-10 nothing answered, an empty brief: no model is asked at all, no rule is lost and none is added", given((w) => w.all(), async (w) => {
  const answer = await w.begin();
  deepStrictEqual([w.brief, w.calls.length, rulesOf(w, NEW), answer.questions?.map(({ question }) => question)], [[], 0, rulesOf(w, "job-1"), w.questions.map(({ question }) => question)]);
}, "bare"));
test("M1-11 an empty brief without a base is refused, and nobody is asked", inRequest("not read", async (w) => {
  const packet = w.packetOf("job-1");
  w.write("docs/empty.json", JSON.stringify({ messages: [] }));
  Object.assign(packet, { requestId: NEW }); packet.ticket.requestId = NEW;
  Object.assign(packet.ticket.workOrder, { route: "create", baseline: null, attachments: [{ path: "docs/empty.json", sha256: sum(JSON.stringify({ messages: [] })) }] });
  w.write("docs/handoff.json", JSON.stringify(packet));
  let asked = 0;
  let said;
  try { said = await newChain({ root: w.root, op: "start", input: { handoff: "docs/handoff.json", about: "The Archivist", brief: "docs/empty.json", base: null, previous: null }, now: "2026-12-29T07:00:00.000Z", call: async () => { asked += 1; throw new Error("usage limit reached"); } }); } catch { said = "refused"; }
  deepStrictEqual([said, asked], ["refused", 0]);
}));
test("M1-9 only a fact, everything else open: an empty brief too", given((w) => w.all(fact(w, PLACE, "The hall.")), (w) => deepStrictEqual(w.json("brief.json"), { messages: [] })));
test("E4-1 a replacement, both places named: delete and publish, both with its text", given((w) => w.all(yes(w, REPLACE, WHOLE)), (w) => deepStrictEqual([newGrants(w).map(([, ...one]) => one).sort(), newGrants(w).map(([id]) => id).sort()], [[["delete", BOARD], ["publish", BOARD]], ["g8", "g9"]])));
test("E4-2 a replacement, only the publication named: no right to delete", given((w) => w.all(yes(w, REPLACE, [WHOLE[1]])), (w) => deepStrictEqual(newGrants(w), [["g8", "publish", BOARD]])));
test("E4-3 a replacement, only the deletion named: no right to publish", given((w) => w.all(yes(w, REPLACE, [WHOLE[0]])), (w) => deepStrictEqual(newGrants(w), [["g8", "delete", BOARD]])));
test("N2-1 one of two places named: one grant", given((w) => w.all(yes(w, RIGHTS, [place("send", ZOE)])), (w) => deepStrictEqual(w.work.grants.map(({ id, action, target }) => [id, action, target]), [["g1", "send", ZOE]]), "rights"));
test("N2-18 the place not named is asked again", given((w) => w.all(yes(w, RIGHTS, [place("send", ZOE)])), async (w) => deepStrictEqual((await w.begin()).questions.filter(({ question }) => question === RIGHTS).map(({ texts }) => texts), [[DANA]]), "rights"));
const bothPlaces = (w) => w.all(yes(w, RIGHTS, [place("send", DANA), place("send", ZOE)]));
test("N2-2 both places named: two grants", given(bothPlaces, (w) => deepStrictEqual(w.work.grants.map(({ id, action, target }) => [id, action, target]), [["g1", "send", DANA], ["g2", "send", ZOE]]), "rights"));
test("N2-19 then nothing is asked any more", given(bothPlaces, async (w) => deepStrictEqual((await w.begin()).questions, []), "rights"));
test("N2-3 the source of a grant names the copy, the question and the giver", given((w) => w.all(yes(w, REPLACE, [WHOLE[1]]), yes(w, RIGHTS, [place("send", DANA)], una)), (w) => deepStrictEqual(w.work.grants.slice(2).map(({ target, source }) => [target, source]).sort(), [
  [DANA, `${FOLDER}/answers.json, ${w.q(RIGHTS)}, owner: Una`], [BOARD, `${FOLDER}/answers.json, ${w.q(REPLACE)}, gardener: The Gardener`],
].sort())));
const wrongYes = (words, places, scene, more) => refused((w) => w.all(yes(w, words, places, more)), [(w) => w.q(words), "places"], scene);
test("N2-4 a place the question does not name, beside a good one", wrongYes(RIGHTS, [place("send", DANA), place("send", "the parcel")]));
test("E3-1 the right text with another action", wrongYes(RIGHTS, [place("publish", DANA)]));
test("N2-5 a yes that names no place", wrongYes(RIGHTS, []));
test("N2-14 a yes without places", refused((w) => { const { places: _places, ...one } = yes(w, RIGHTS, []); return w.all(one); }, [(w) => w.q(RIGHTS), "places"]));
test("N2-15 the form of the draft before: texts", refused((w) => { const { places: _places, ...one } = yes(w, RIGHTS, []); return w.all({ ...one, texts: [DANA] }); }, [(w) => w.q(RIGHTS)]));
test("N2-16 a place with a condition beside it", wrongYes(RIGHTS, [{ ...place("send", DANA), only: "if it is empty" }]));
test("N2-17 almost the text: a capital", wrongYes(REPLACE, [place("publish", "The board")]));
test("N2-6 a yes to a question about no right", refused((w) => w.all(yes(w, PLACE, [place("run", "the usual place")])), [(w) => w.q(PLACE), "kind"]));
test("N2-7 a yes to which of two rules holds: it has texts, but no right", refused((w) => w.all(yes(w, TWO, [place("run", CARRY)])), [(w) => w.q(TWO), "kind"]));
test("N2-8 a yes to the limits of the job: texts, but no right", refused((w) => w.all(yes(w, LIMITS, [place("other", "Changing other assistants")])), [(w) => w.q(LIMITS), "kind"], "bare"));
test("N2-9 a yes with a further field", refused((w) => w.all(yes(w, RIGHTS, [place("send", DANA)], { text: "only if it is empty" })), [(w) => w.q(RIGHTS), "text"]));
test("N2-10 one of two named places stands in denies", refused((w) => w.all(yes(w, RIGHTS, [place("send", DANA), place("send", ZOE)])), [(w) => w.q(RIGHTS), "stands in denies as n2"]));
test("N2-11 a yes of the owner to exactly the denied place", refused((w) => w.all(yes(w, RIGHTS, [place("send", ZOE)], una)), [(w) => w.q(RIGHTS), "stands in denies as n2"]));
test("N2-12 the grant would let another waiting duty through that the question does not name", refused((w) => w.all(yes(w, REPLACE, WHOLE)), [(w) => w.q(REPLACE), "D2"], "wide"));
test("N2-13 covers: each new grant with its place and the duties it counts for", given((w) => w.all(yes(w, REPLACE, WHOLE), yes(w, RIGHTS, [place("send", DANA)])), (w, said) => {
  const target = Object.fromEntries(w.work.grants.map(({ id, action, target: text }) => [id, [action, text]]));
  deepStrictEqual(said.covers.map((one) => [Object.keys(one).sort().join(), target[one.grant], one.action, one.text, one.for]).sort(), [["action,for,grant,text", ["delete", BOARD], "delete", BOARD, ["D4"]], ["action,for,grant,text", ["publish", BOARD], "publish", BOARD, ["D4"]], ["action,for,grant,text", ["send", DANA], "send", DANA, ["D2"]]]);
}));

// ---------- who may answer what ----------
const kim = { by: "other", name: "Kim" };
const notBy = (make, words, scene) => refused((w) => w.all(make(w)), [(w) => w.q(words), "by"], scene);
test("N5-1 a yes of somebody else", notBy((w) => yes(w, RIGHTS, [place("send", DANA)], kim), RIGHTS));
test("N5-2 a yes of somebody else who stands above all entries", refused((w) => ({ ...w.all(yes(w, REPLACE, WHOLE)), ...kim }), [(w) => w.q(REPLACE), "by"]));
test("N5-4 a sentence of somebody else", notBy((w) => sentence(w, FOREIGN, [], ["Lock the door."], kim), FOREIGN));
test("N5-10 somebody else withdraws his own limit", notBy((w) => withdraw(w, FOREIGN, ["L2"], kim), FOREIGN));
test("N5-11 both, by somebody else", notBy((w) => both(w, kim), TWO));
test("N5-12 the limits of the job, settled by somebody else", notBy((w) => ({ question: w.q(LIMITS), kind: "job-only", ...kim }), LIMITS, "bare"));
test("N5-7 a limit of the owner withdrawn by the Gardener", notBy((w) => withdraw(w, TWO, ["L1"]), TWO));
test("N5-8 the same in a sentence", notBy((w) => sentence(w, TWO, ["L1"], ["Leave box 9."]), TWO));
test("M1-7 a duty of the owner withdrawn by the Gardener", notBy((w) => withdraw(w, TWO, ["D5"]), TWO));
test("E1-2 a duty of the owner replaced by the Gardener", notBy((w) => sentence(w, "What exactly", ["D1"], ["Do box 7."]), "What exactly", "marks"));
test("N5-9 a limit of the owner withdrawn by the owner", given((w) => w.all(withdraw(w, TWO, ["L1"], una)), (w) => deepStrictEqual(w.brief, [{ by: "owner", text: gone("limit", NO_BOX) }])));
test("N5-13 a limit of somebody else withdrawn by the Gardener", given((w) => w.all(withdraw(w, FOREIGN, ["L2"])), async (w) => {
  deepStrictEqual(w.brief, [{ by: "gardener", text: gone("limit", "Nothing leaves the house") }]);
  await w.begin();
  deepStrictEqual(w.value("record", "intent", NEW).limits.map(({ words }) => words), [NO_BOX]);
}));

// ---------- the limits of the job ----------
const limits = (w, kind, more = {}) => ({ question: w.q(LIMITS), kind, ...more });
test("M5-5 for the job only: denies is an empty list, and the brief is empty", given((w) => w.all(limits(w, "job-only")), (w) => deepStrictEqual([w.work.denies, w.json("brief.json")], [[], { messages: [] }]), "bare"));
test("M5-9 then the question does not come again", given((w) => w.all(limits(w, "job-only")), async (w) => deepStrictEqual((await w.begin()).questions.some(({ question }) => question.startsWith(LIMITS)), false), "bare"));
test("M5-6 for the assistant too: denies is an empty list, and the limit stands under Never by the giver", given((w) => w.all(limits(w, "assistant-too", una)), async (w) => {
  deepStrictEqual([w.work.denies, w.brief.map(({ by }) => by), split(w.brief).map(({ text, under }) => [text, under.length])], [[], ["owner"], [["Never", 0], ["Changing other assistants", 1]]]);
  await w.begin();
  deepStrictEqual(w.value("record", "intent", NEW).limits.map(({ words }) => words), ["Delete no note", "Changing other assistants"]);
}, "bare"));
// "Never" would count for every sentence that follows it in the same message.
test("M5-7 for the assistant too, then a sentence of the same giver: the sentence does not stand under Never", given((w) => { const all = w.all(limits(w, "assistant-too", una), sentence(w, PLACE, ["D2"], [`${HALL}.`], una)); return all; }, (w) => {
  const found = split(w.brief).filter(({ text }) => text === `${HALL}.` || text.startsWith("The duty"));
  deepStrictEqual(found.map(({ by, under }) => [by, under]), [["owner", []], ["owner", []]]);
}, "bare"));
test("D1-11 job-only for another question", refused((w) => w.all({ question: w.q(PLACE), kind: "job-only" }), [(w) => w.q(PLACE), "kind"]));

// ---------- the rest of who said it ----------

// ---------- M4, N5: who said it ----------
test("M4-1 the answers are kept as they were given", given(good, (w, _said, answers) => deepStrictEqual(w.json("answers.json"), answers)));
test("N5-3 one message for each giver, in the order of the entries", given(good, (w) => deepStrictEqual(w.brief, [{ by: "gardener", text: `${gone("duty", PRINT)}\n\n${HALL}.\n\n${gone("limit", "Nothing leaves the house")}` }, { by: "owner", text: gone("duty", CARRY) }])));
test("N5-5 a fact of somebody else is a domain source, not a decision", given((w) => w.all(fact(w, PLACE, "The hall.", { by: "other", name: "Kim" }), fact(w, LINES, "Five lines.")), (w) => deepStrictEqual([w.work.fields.sources.slice(2).map(({ kind }) => kind), w.text("fact-1.md").split("\n")[0]], [["domain", "decision"], "Said by other, Kim:"])));
// An entry with "by" alone would take the name of somebody else.
test("N5-6 owner without a name of his own under a name of the Gardener", refused((w) => w.all(yes(w, REPLACE, [place("delete", BOARD)], { by: "owner" })), [(w) => w.q(REPLACE)]));
test("E1-1 the owner's duty replaced by the owner, in a line of two: the words of the last record", given((w) => w.all(sentence(w, PLACE, ["D2"], [`${HALL}.`], una)), async (w) => {
  deepStrictEqual(w.brief, [{ by: "owner", text: `${gone("duty", PRINT)}\n\n${HALL}.` }]);
  await w.begin();
  deepStrictEqual(w.value("record", "intent", NEW).duties.map(({ words }) => words), [box(4), SUMMARY, HALL]);
}, "second"));

// ---------- N4, N6: only new files ----------
test("N4-1 every earlier file is unchanged and every new one lies in the new folder", inMain(async (w) => {
  const before = new Map(w.all_files());
  const said = await w.give(program, good(w));
  const after = new Map(w.all_files());
  deepStrictEqual([[...before].filter(([name, text]) => after.get(name) !== text).map(([name]) => name), [...after.keys()].filter((name) => !before.has(name)), said.files?.length], [[], [...(said.files ?? [])].sort((one, other) => (one < other ? -1 : 1)), 5]);
}));
test("N4-2 the same again, a day later: the same answer, nothing written", inMain(async (w) => {
  const first = await w.give(program, good(w));
  const files = w.all_files();
  deepStrictEqual([typeof first, await w.give(program, good(w), { now: "2026-12-30T07:00:00.000Z" }), w.all_files()], ["object", first, files]);
}));
test("N4-3 another answer under the same ID", inMain(async (w) => {
  const first = await w.give(program, good(w));
  deepStrictEqual([typeof first, await w.give(program, w.all())], ["object", REFUSED]);
}));
test("N4-4 somebody else's brief lies in the new folder", inMain(async (w) => { w.write(`${FOLDER}/brief.json`, "mine"); deepStrictEqual(await w.give(program, good(w)), REFUSED); }));
test("N4-5 the new ID is that of the answered request", refused((w) => ({ ...good(w), requestId: "job-1" }), ["job-1: used already"]));
test("N4-6 the new ID belongs to another request that has begun", inMain(async (w) => {
  w.write(`.local/botanist/chain/${NEW}/order.json`, w.files().get(".local/botanist/chain/job-1/order.json"));
  deepStrictEqual(await w.refusal(program, good(w)).then(([said, reason]) => [said, reason.includes(`${NEW}: used already`)]), [REFUSED, true]);
}));
test("N4-7 a new ID that leads out of the folder", refused((w) => ({ ...good(w), requestId: "../../../docs/x" })));
test("N4-8 an answered request that does not exist", refused(good, [], "main", { id: "job-9" }));

// ---------- errors ----------
test("D1-1 nothing to answer: ready", refused((w) => ({ requestId: NEW, ...una, answers: [] }), ["job-1", "nothing to answer", "ready"], "ready"));
test("D1-2 nothing to answer: waiting", refused(() => ({ requestId: NEW, ...una, answers: [] }), ["job-1", "nothing to answer", "waiting"], "waiting"));
test("D1-3 a fault with questions is not answered", refused((w) => w.all(sentence(w, PLACE, ["D2"], [`${HALL}.`], una)), ["job-1", "nothing to answer", "fault"], "fault"));
const changed = (path, change, words) => inMain(async (w) => {
  w.write(path, change(w.files(".").get(path)));
  const [said, reason] = await w.refusal(program, good(w));
  deepStrictEqual([said, words.filter((one) => !reason.includes(one))], [REFUSED, []], reason);
});
test("N4-9 the packet was changed since", changed(".local/gardener/h2/job-1/handoff.json", (text) => text.replace("the parcel", "the letter"), ["handoff.json", "changed"]));
test("N4-10 the brief was changed since", changed("docs/job-1-brief.json", (text) => text.replace("neighbour", "friend"), ["job-1-brief.json", "changed"]));
test("N4-11 the record was changed since", changed(record("job-1"), (text) => text.replace("neighbour", "friend"), ["record.json"]));
test("D1-4 an unknown kind", refused((w) => w.all({ question: w.q(PLACE), kind: "no" }), [(w) => w.q(PLACE), "kind"]));
test("D1-5 withdraw without a rule answers nothing", refused((w) => w.all(withdraw(w, TWO, [], una)), [(w) => w.q(TWO), "rules"]));
test("D1-6 both for a question that is not about two rules", refused((w) => w.all({ ...both(w), question: w.q(PLACE) }), [(w) => w.q(PLACE)]));
test("D1-7 both without a source", refused((w) => { const { source: _source, ...one } = both(w); return w.all(one); }, [(w) => w.q(TWO), "source"]));
test("D1-8 a blank fact", refused((w) => w.all(fact(w, PLACE, " ")), [(w) => w.q(PLACE), "text"]));
test("D1-9 open with a text beside it", refused((w) => w.all({ question: w.q(PLACE), kind: "open", text: "Ask Dana in the kitchen." }), [(w) => w.q(PLACE), "text"]));
test("D1-10 an unknown giver in an entry", refused((w) => w.all(fact(w, PLACE, "The hall.", { by: "boss", name: "Kim" })), [(w) => w.q(PLACE), "by"]));


// ---------- which question a fact may answer ----------
const noFact = (words, scene, more) => refused((w) => w.all(fact(w, words, "The kitchen is upstairs.", more)), [(w) => w.q(words), "kind"], scene);
test("D1-12 a fact to what exactly is to happen here: the same question would come back", noFact(WHAT, "marks", una));
test("D1-13 a fact to a question about a right", noFact(RIGHTS));
test("D1-14 a fact to a replacement", noFact(REPLACE));
test("D1-15 a fact to which of two rules holds", noFact(TWO));
test("D1-16 a fact to a limit of somebody else", noFact(FOREIGN));
test("D1-17 a fact to a brief that could not be read", noFact("could not be read", "not read"));
test("D1-18 a fact to the limits of the job", noFact(LIMITS, "bare"));
const NOBODY = "Nobody says who Dana is";
test("N1-17 a missing fact of conflict goes to the facts, not to the sources", given((w) => w.all(fact(w, NOBODY, "Dana is the cook.")), (w, said) => {
  const [{ id, text, source }, ...more] = w.work.fields.facts.slice(1);
  deepStrictEqual([id, text, source.includes("gardener: The Gardener"), more, w.work.fields.sources, said.files.some((name) => name.includes("fact-"))], ["f1", "Dana is the cook.", true, [], w.packetOf("job-1").ticket.workOrder.fields.sources, false]);
}, "lacks"));
test("N1-18 the chain takes this order", given((w) => w.all(fact(w, NOBODY, "Dana is the cook.")), async (w) => deepStrictEqual((await w.begin()).state, "ready"), "lacks"));
test("N5-14 a missing fact of conflict from somebody else", refused((w) => w.all(fact(w, NOBODY, "She is the cook.", kim)), [(w) => w.q(NOBODY), "by"], "lacks"));

// ---------- two duties that need the same right ----------
const twice = (w, first = WHOLE) => w.all(yes(w, REPLACE, first), yes(w, RIGHTS, [place("publish", BOARD)], una));
const byQuestion = (w) => w.work.grants.map(({ action, target, source }) => [action, target, source.split(", ").slice(1).join(", ")]).sort();
const TWICE = (w) => [["delete", BOARD, `${w.q(REPLACE)}, gardener: The Gardener`], ["publish", BOARD, `${w.q(REPLACE)}, gardener: The Gardener`], ["publish", BOARD, `${w.q(RIGHTS)}, owner: Una`]];
test("N2-20 each duty gets its own yes for the same place: a grant for each yes, each with its own source", given(twice, (w) => deepStrictEqual([byQuestion(w), new Set(w.work.grants.map(({ id }) => id)).size], [TWICE(w), 3]), "wide"));
test("N2-21 the same with the entries the other way round", given((w) => { const all = twice(w); return { ...all, answers: all.answers.toReversed() }; }, (w) => deepStrictEqual(byQuestion(w), TWICE(w)), "wide"));
test("N2-22 covers names all duties that each of these grants reaches", given(twice, (w, said) => {
  deepStrictEqual(said.covers.map(({ grant, action, text, for: duties }) => [w.work.grants.find(({ id }) => id === grant)?.action, action, text, [...duties].sort()]).sort(), [["delete", "delete", BOARD, ["D1"]], ["publish", "publish", BOARD, ["D1", "D2"]], ["publish", "publish", BOARD, ["D1", "D2"]]]);
}, "wide"));
test("N2-23 the other duty gets a yes too, but for another action: still an error", refused((w) => twice(w, [WHOLE[0]]), [(w) => w.q(RIGHTS), "D1"], "wide"));
test("N2-24 then nothing is asked about a right any more", given(twice, async (w) => deepStrictEqual((await w.begin()).questions.filter(({ question }) => [REPLACE, RIGHTS].some((one) => question.startsWith(one))), []), "wide"));

// ---------- a limit beside another one that holds all its words ----------
const BESIDE = "Does this limit still hold beside the other?";
const besideOf = (w) => w.questions.filter(({ question }) => question === BESIDE);
const stays = (w, one, more = {}) => ({ question: one.id, kind: "both", ...more });
const sourceOf = (one, who = "gardener: The Gardener") => `${FOLDER}/answers.json, ${one.id}, ${who}`;
const EARLIER = { limits: ["L8", "L9"], source: "decision of 2026-12-20" };
const inOrder = (w) => w.work.fields.stay.map(({ limits: ids, ...more }) => ({ limits: [...ids].sort(), ...more }));
test("M5-10 both stay: the two limits with who said it, after the earlier decision, and no fact", given((w) => w.all(stays(w, besideOf(w)[0], una)), (w, said) => {
  const [one, other] = besideOf(w);
  deepStrictEqual([inOrder(w), w.work.fields.facts, said.open, w.brief], [[EARLIER, { limits: [...one.for].sort(), source: sourceOf(one, "owner: Una") }], w.packetOf("job-1").ticket.workOrder.fields.facts, [other.id], []]);
}, "beside"));
test("M5-11 two such questions, both answered: two entries, none lost", given((w) => w.all(...besideOf(w).map((one) => stays(w, one))), (w) => deepStrictEqual([besideOf(w).length, inOrder(w)], [2, [EARLIER, ...besideOf(w).map((one) => ({ limits: [...one.for].sort(), source: sourceOf(one) }))]]), "beside"));
test("M5-12 then the question does not come again for these two, but for the others, and all limits hold", given((w) => w.all(stays(w, besideOf(w)[0])), async (w) => {
  const answer = await w.begin();
  deepStrictEqual([answer.questions.filter(({ question }) => question === BESIDE).map((one) => one.for), rulesOf(w, NEW)], [[besideOf(w)[1].for], rulesOf(w, "job-1")]);
}, "beside"));
test("M5-14 one of the two is taken back instead: its sentence, and nothing in stay", given((w) => { const [one] = besideOf(w); return w.all({ question: one.id, kind: "withdraw", rules: [one.for[0]], ...una }); }, (w) => {
  const { words } = w.value("record", "intent", "job-1").limits.find(({ id }) => id === besideOf(w)[0].for[0]);
  deepStrictEqual([w.brief, w.work.fields.stay], [[{ by: "owner", text: gone("limit", words) }], [EARLIER]]);
}, "beside"));
test("N5-17 both stay, by somebody else", refused((w) => w.all(stays(w, besideOf(w)[0], { by: "other", name: "Kim" })), [(w) => besideOf(w)[0].id, "by"], "beside"));
test("N5-18 a limit of the owner taken back by the Gardener", refused((w) => { const [one] = besideOf(w); return w.all({ question: one.id, kind: "withdraw", rules: [one.for[0]] }); }, [(w) => besideOf(w)[0].id, "by"], "beside"));
test("D1-24 both for this question with a text: it would be lost without a word", refused((w) => w.all(stays(w, besideOf(w)[0], { text: "Only in the kitchen.", source: "Una" })), [(w) => besideOf(w)[0].id], "beside"));
test("D1-25 both without a text for which of two rules holds", refused((w) => w.all({ question: w.q(TWO), kind: "both" }), [(w) => w.q(TWO)]));
test("D1-26 a fact to this question", refused((w) => w.all({ question: besideOf(w)[0].id, kind: "fact", text: "The kitchen is upstairs." }), [(w) => besideOf(w)[0].id, "kind"], "beside"));

// ---------- further attachments, and what is named twice ----------
test("M5-13 a further attachment of the old packet stays; the old brief does not", given((w) => w.all(sentence(w, PLACE, ["D2"], [`${HALL}.`], una)), async (w) => {
  const old = w.packetOf("job-1").ticket.workOrder.attachments.find(({ path }) => path === "docs/plan.md");
  deepStrictEqual([w.work.attachments.map(({ path }) => path).sort(), w.work.attachments.find(({ path }) => path === "docs/plan.md")], [[record("job-1"), `${FOLDER}/brief.json`, "docs/plan.md"].sort(), old]);
  deepStrictEqual(await w.begin(true), ["waiting", 1]);
}, "attached"));
test("D1-19 a rule named twice in withdraw", refused((w) => w.all(withdraw(w, TWO, ["D5", "D5"], una)), [(w) => w.q(TWO), "rules"]));
test("D1-20 a rule named twice in a sentence", refused((w) => w.all(sentence(w, PLACE, ["D3", "D3"], ["Leave box 9."])), [(w) => w.q(PLACE), "replaces"]));
test("D1-21 the same text twice", refused((w) => w.all(sentence(w, PLACE, ["D3"], ["Leave box 9.", "Leave box 9."])), [(w) => w.q(PLACE), "texts"]));
test("D1-22 the same place twice in a yes", wrongYes(RIGHTS, [place("send", DANA), place("send", DANA)]));
test("D1-23 a name without its giver", refused((w) => w.all(yes(w, REPLACE, WHOLE, { name: "Una" })), [(w) => w.q(REPLACE)]));
