// Tests of `second-reader` for nodes that answer with a list, and for `like` (card.md, "A field inside a list" and "What a value looks like"). Run: SUBJECT=<program> node --test lists.test.mjs
import { deepStrictEqual } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { CASES, KINDS, LINES, World, all, CARD, clean, formCard, inputOf, outcome, program } from "./reader.help.mjs";

after(clean);
const TRAP = "c-0a0002", NONE = "c-0a0004"; // the case whose answer is changed, and the case whose right list is empty
const VERDICT = { kind: "choice", values: ["allow", "deny"], empty: false }, QUOTE = { kind: "quote", empty: false }, LIST = { kind: "list", empty: true }, SENTENCE = { kind: "sentence", empty: true };
const DOOR = { remark: SENTENCE, visitors: LIST, verdict: { ...VERDICT, in: "visitors" }, passage: { ...QUOTE, in: "visitors" } };
const LISTED = formCard(DOOR);
const [ANNA, DOG, BRUNO] = [{ verdict: "deny", passage: "Anna" }, { verdict: "allow", passage: "the dog" }, { verdict: "deny", passage: "Bruno" }];
const ROWS = [ANNA, DOG, BRUNO];
const listCases = () => CASES().map((c) => ({ ...c, right_choices: [JSON.stringify(c.id === NONE ? [] : ROWS)] }));

// Two adapters: for one the order of the entries counts, for the other it does not.
const plain = (rows) => rows.map((row) => JSON.stringify([row?.verdict, row?.passage]));
const marking = (order) => (c, answer) => {
  if (!Array.isArray(answer?.visitors)) return "refused";
  const [given, key] = [answer.visitors, JSON.parse(c.right_choices[0])].map(plain).map(order);
  return given.join("\n") === key.join("\n") && given.length === key.length ? "right" : "wrong";
};
const inOrder = marking((rows) => rows), anyOrder = marking((rows) => rows.sort());
const base = (id, kind) => (kind === "blind" ? { remark: "", visitors: [{ verdict: "allow", passage: "nobody" }] } : { remark: "", visitors: structuredClone(id === NONE ? [] : ROWS), deciding: LINES[id], twoReadings: false, why: "The card says so." });
const start = (says = {}) => new World({ base, says });
const go = (w, more = {}) => w.run({ cardText: LISTED, cases: listCases(), markOf: inOrder, ...more });
// Both steps: the calls with rules, then those without.
const go2 = async (w, more = {}) => { await go(w, more); return go(w, { ...more, call: "blind" }); };
// The doubts of a whole run in which one case is answered with these entries.
const doubtsWith = async (visitors, markOf = inOrder, id = TRAP) => all(await go(start({ [`${id}/rules`]: { visitors } }), { markOf }));
const DOUBT = [`${TRAP} other-answer`];
const ownPart = (cardText, w) => w.calls.filter(({ group }) => group === 0).sort((a, b) => (a.kind < b.kind ? -1 : 1)).map(({ kind, given }) => (kind === "rules" ? given.system.slice(given.system.indexOf(cardText) + cardText.length) : given.system));
const at = (text, name) => text.indexOf(`"${name}"`);

// The question
test("L1-1 both calls show the list, and after it the fields of an entry with their values, also if the form names them before the list", async () => {
  const cardText = formCard({ verdict: DOOR.verdict, passage: DOOR.passage, visitors: LIST, remark: SENTENCE }), w = start();
  await go2(w, { cardText });
  deepStrictEqual(ownPart(cardText, w).map((text) => [at(text, "visitors") >= 0, ["verdict", "passage", "allow", "deny"].filter((name) => at(text, name) < at(text, "visitors")), at(text, "remark") >= 0]), [[true, [], true], [true, [], true]]);
  deepStrictEqual(["RULE-MARK", "WEIGHT-MARK", "REFUSES-MARK", "deciding"].filter((word) => ownPart(cardText, w)[0].includes(word)), []);
});
test("L1-2 two lists: the fields of each stand with their own list", async () => {
  const cardText = formCard({ guests: LIST, tools: LIST, colour: { ...SENTENCE, in: "guests" }, weight: { ...SENTENCE, in: "tools" }, shoes: { ...SENTENCE, in: "guests" } }), w = start();
  await go2(w, { cardText });
  const order = (text) => ["guests", "tools", "colour", "weight", "shoes"].sort((a, b) => at(text, a) - at(text, b)).filter((name) => at(text, name) >= 0).join();
  const good = ["guests,colour,shoes,tools,weight", "guests,shoes,colour,tools,weight", "tools,weight,guests,colour,shoes", "tools,weight,guests,shoes,colour"];
  deepStrictEqual(ownPart(cardText, w).map(order).filter((seen) => !good.includes(seen)), []);
});
test("L1-3 a form without a field inside a list: question and sum as before, byte for byte, also with a list that stands alone", async () => {
  const before = JSON.parse(readFileSync(join(import.meta.dirname, "words-v1.json"), "utf8")), now = {};
  for (const [name, cardText] of Object.entries({ door: CARD, kinds: formCard(KINDS) })) {
    const w = new World();
    await w.full({ cardText });
    now[name] = { questions: w.calls.map(({ kind, group, given }) => ({ call: `${kind}/${group}`, ...given })).sort((a, b) => (a.call < b.call ? -1 : 1)), asks: program.asksOf({ cardText, cases: CASES(), inputOf, model: "model-reader", effort: "medium" }).map(({ ask }) => ask).sort() };
  }
  deepStrictEqual(now, before.forms);
});

// The comparison, each time in a whole run
test("L2-1 the right list in every situation: no doubt, all answered, the lines handed on", async () => {
  const w = start(), { answered, doubts, notes, reader, stopped } = await go2(w);
  deepStrictEqual([answered, doubts, notes, reader, stopped, w.calls.length], [8, [], [], LINES, null, 4]);
});
test("L2-2 an entry is missing, at the beginning, in the middle or at the end, or there is one too many: a doubt", async () => {
  const seen = [];
  for (const rows of [[DOG, BRUNO], [ANNA, BRUNO], [ANNA, DOG], [ANNA], [...ROWS, { verdict: "deny", passage: "Clara" }], [...ROWS, BRUNO]]) seen.push(await doubtsWith(rows));
  deepStrictEqual(seen, Array.from({ length: 6 }, () => DOUBT));
});
test("L2-3 two entries are swapped: a doubt only if the adapter says that the order counts", async () => {
  const seen = [];
  for (const rows of [[DOG, ANNA, BRUNO], [ANNA, BRUNO, DOG]]) seen.push([await doubtsWith(rows, inOrder), await doubtsWith(rows, anyOrder)]);
  deepStrictEqual(seen, [[DOUBT, []], [DOUBT, []]]);
});
test("L2-4 a field is right in one entry and wrong in another: a doubt, whichever entry it is", async () => {
  const seen = [], wrong = [{ verdict: "allow" }, { passage: "the cat" }, { verdict: "deny" }, { passage: "Brun" }, { verdict: "allow" }], where = [0, 1, 1, 2, 2];
  for (const [i, more] of wrong.entries()) for (const markOf of [inOrder, anyOrder]) seen.push(await doubtsWith(ROWS.map((row, n) => (n === where[i] ? { ...row, ...more } : row)), markOf));
  deepStrictEqual(seen, Array.from({ length: 10 }, () => DOUBT));
});
test("L2-5 an empty list: right where nothing is to be found, a doubt where something is; and entries where there are none", async () => {
  deepStrictEqual([await doubtsWith([], inOrder, NONE), await doubtsWith([]), await doubtsWith([ANNA], inOrder, NONE)], [[], DOUBT, [`${NONE} other-answer`]]);
});
test("L2-6 the marking gets the entries as the reader gave them, in their order, equal ones too; so does the saved file", async () => {
  const rows = [BRUNO, DOG, DOG, { ...ANNA, more: "kept" }], got = [];
  const w = start({ [`${TRAP}/rules`]: { visitors: rows } });
  await go(w, { markOf: (c, answer) => { if (c.id === TRAP) got.push(answer?.visitors); return "right"; } });
  const saved = w.answerFiles().filter((name) => name.includes("-rules-")).flatMap((name) => w.json(name).answers).find((one) => one.case === TRAP);
  const [first] = got.filter((one) => one?.length === 4);
  deepStrictEqual([first, saved.answer.visitors], [rows, rows]);
});
test("L2-7 guessed without rules: a note only if every entry is right", async () => {
  const w = start({ [`${TRAP}/blind`]: { visitors: ROWS }, "c-0a0001/blind": { visitors: [ANNA, DOG, { ...BRUNO, verdict: "allow" }] }, "c-0a0003/blind": { visitors: [ANNA] } });
  const { doubts, notes } = await go2(w);
  deepStrictEqual([doubts, notes], [[], [`guessable: ${TRAP}`]]);
});
test("L2-8 the list is missing, is a text or a single entry, or an entry is none: a doubt, no crash, also where the right list is empty", async () => {
  const seen = [];
  for (const visitors of [undefined, null, "", "none", {}]) seen.push(await doubtsWith(visitors, inOrder, NONE));
  for (const visitors of [ANNA, [ANNA, null, BRUNO], [ANNA, "the dog", BRUNO]]) seen.push(await doubtsWith(visitors));
  deepStrictEqual(seen, [...Array.from({ length: 5 }, () => [`${NONE} other-answer`]), ...Array.from({ length: 3 }, () => DOUBT)]);
});
test("L2-9 a right list with another line, or with two readings: the doubt stays", async () => {
  const w = start({ [`${TRAP}/rules`]: { deciding: ["M3"] }, "c-0a0001/rules": { twoReadings: true } });
  deepStrictEqual(all(await go(w)), ["c-0a0001 two-readings", `${TRAP} other-line`]);
});

// What is refused, before the first call; asksOf refuses the same. The error must hold all these words.
const refusal = async (fields, words) => {
  const cardText = formCard(fields), w = start(), ran = await outcome(() => go(w, { cardText })), listed = await outcome(async () => program.asksOf({ cardText, cases: CASES(), inputOf }));
  return [ran, listed].map(({ refused }) => refused !== undefined && words.every((word) => refused.includes(word))).concat(w.calls.length);
};
test("L3-1 the list named by a field is not there, is of another kind, or the name is no text: refused with its name or its path", async () => {
  const seen = [];
  for (const [name, more] of [["ledger", {}], ["constructor", {}], ["ledger", { ledger: SENTENCE }], ["ledger", { ledger: { kind: "refs", empty: true } }]]) seen.push(await refusal({ remark: SENTENCE, visitors: LIST, ...more, passage: { ...QUOTE, in: name } }, [`no list "${name}"`]));
  for (const name of [5, null, ["visitors"], { visitors: 1 }]) seen.push(await refusal({ remark: SENTENCE, visitors: LIST, passage: { ...QUOTE, in: name } }, ["wrong type", "fields.passage.in"]));
  deepStrictEqual(seen, seen.map(() => [true, true, 0]));
});
test("L3-2 a list that stands in a list itself, or in itself: refused with its name", async () => {
  const seen = [await refusal({ houses: LIST, tenants: { ...LIST, in: "houses" }, passage: { ...QUOTE, in: "tenants" } }, ['a list in a list "tenants"']), await refusal({ remark: SENTENCE, tenants: { ...LIST, in: "tenants" } }, ['no list "tenants"'])];
  deepStrictEqual(seen, seen.map(() => [true, true, 0]));
});
test("L3-3 asksOf gives the sums of the saved calls, and a field that moves into the list gives others", async () => {
  const w = start();
  await go2(w);
  const asks = (fields) => program.asksOf({ cardText: formCard(fields), cases: listCases(), inputOf, model: "model-reader", effort: "medium" }).map(({ ask }) => ask).sort();
  const own = asks(DOOR), other = asks({ ...DOOR, passage: QUOTE });
  deepStrictEqual([own, own.filter((ask) => other.includes(ask))], [w.answerFiles().map((name) => w.json(name).ask).sort(), []]);
});

// like: an example of the value
const PAIR = { text: "… $1 …", ref: "T\u00fcr 3" }, TWO = [{ word: "lamp", at: 3 }, { word: "key", at: [4, 5] }], PART = "name of the part/number";
const SHAPED = { passage: { ...QUOTE, in: "visitors", like: PAIR }, visitors: LIST, verdict: { ...VERDICT, in: "visitors" }, source: { kind: "refs", empty: true, like: PART }, remark: SENTENCE, lamps: { ...LIST, like: TWO } };
// The name of the field that was told last before this example; null if the example is not there. Spacing does not matter, nor quotation marks around a text.
const bare = (text) => text.replace(/\s+/g, "");
const fieldBefore = (text, like, names) => { const all = bare(text), end = all.indexOf(bare(typeof like === "string" ? like : JSON.stringify(like))); return end < 0 ? null : names.map((name) => [all.slice(0, end).lastIndexOf(`"${name}"`), name]).sort(([a], [b]) => b - a)[0][1]; };
test("S1-1 both questions show each example whole and at its own field, inside a list and outside: an object, a text, a list", async () => {
  const cardText = formCard(SHAPED), w = start(), names = Object.keys(SHAPED);
  await go2(w, { cardText });
  deepStrictEqual(ownPart(cardText, w).map((text) => [PAIR, PART, TWO].map((like) => fieldBefore(text, like, names))), Array.from({ length: 2 }, () => ["passage", "source", "lamps"]));
});
test("S1-2 an example that is null, or stands at a choice: refused with the name of the field, inside a list and outside", async () => {
  const seen = [];
  const NO = "fields.ledger.like";
  for (const [field, ...words] of [...["quote", "sentence", "refs"].map((kind) => [{ kind, empty: true, like: null }, "wrong type"]), [{ ...VERDICT, like: "allow" }, "unknown word"], [{ ...VERDICT, like: { text: "a" } }, "unknown word"], [{ ...VERDICT, like: null }]]) for (const more of [{}, { in: "visitors" }]) seen.push(await refusal({ remark: SENTENCE, visitors: LIST, ledger: { ...field, ...more } }, [NO, ...words]));
  seen.push(await refusal({ remark: SENTENCE, ledger: { ...LIST, like: null } }, [NO, "wrong type"]));
  deepStrictEqual(seen, seen.map(() => [true, true, 0]));
});
test("S1-3 an example is only shown: an answer of another form goes to the marking as it is, and the marking alone decides", async () => {
  const cardText = formCard({ source: { ...QUOTE, like: PAIR }, remark: SENTENCE }), got = [];
  const w = new World({ base: (id, kind) => ({ source: "only a text", remark: "", ...(kind === "rules" ? { deciding: LINES[id], twoReadings: false, why: "" } : {}) }) });
  const { doubts } = await go(w, { cardText, markOf: (_c, answer) => { got.push(answer?.source); return "right"; } });
  deepStrictEqual([doubts, [...new Set(got)]], [[], ["only a text"]]);
});
const asksWith = (field) => program.asksOf({ cardText: formCard({ ...DOOR, source: { ...QUOTE, ...field } }), cases: listCases(), inputOf, model: "model-reader", effort: "medium" }).map(({ call, ask }) => `${call} ${ask}`);
test("S1-4 another example gives other sums for both calls, so the old answers do not count", () => {
  const [one, other] = [asksWith({ like: PAIR }), asksWith({ like: { ...PAIR, ref: "T\u00fcr 4" } })];
  deepStrictEqual([one.length, one.filter((ask) => other.includes(ask))], [4, []]);
});
test("S1-5 the whole way: the reader builds its answer only from what the question shows, and it passes the marking, with rules and without", async () => {
  const cardText = formCard({ ...DOOR, passage: { ...DOOR.passage, like: PAIR } }), names = Object.keys(DOOR);
  // This reader has not seen the card's form: it takes the form of a passage from the words of the question at this field.
  const passage = (words, system) => (fieldBefore(system.slice(system.indexOf(cardText) + cardText.length), PAIR, names) === "passage" ? { text: words, ref: "door" } : words);
  const w = new World({ base: (id, kind, system) => ({ remark: "", visitors: (id === NONE ? [] : ROWS).map((row) => ({ ...row, passage: passage(row.passage, kind === "rules" ? system : cardText + system) })), ...(kind === "rules" ? { deciding: LINES[id], twoReadings: false, why: "" } : {}) }) });
  // This adapter refuses a passage that is not { text, ref }.
  const strict = (c, answer) => (answer?.visitors?.every?.(({ passage: own }) => typeof own?.text === "string" && own.ref === "door") ? inOrder(c, { ...answer, visitors: answer.visitors.map((row) => ({ ...row, passage: row.passage.text })) }) : "refused");
  const { answered, doubts, notes } = await go2(w, { cardText, markOf: strict });
  deepStrictEqual([answered, doubts, notes.length], [8, [], 8]);
});
test("S1-6 0, false, an empty text, an empty list and an empty object are examples too: accepted, and both questions differ from the one without", () => {
  const without = asksWith({});
  deepStrictEqual([0, false, "", [], {}].map((like) => asksWith({ like }).filter((ask) => without.includes(ask))), [[], [], [], [], []]);
});
