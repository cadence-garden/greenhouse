// Tests of the unit `second-reader`, written from card.md alone. Run: SUBJECT=<program> node --test reader.test.mjs
import { deepStrictEqual } from "node:assert";
import { createHash } from "node:crypto";
import { after, test } from "node:test";
import { CARD, CASES, FIRST, LINES, NAMES, SECOND, SECRET, World, all, cardWith, clean, good, inputOf, kinds, markOf, outcome, program, saved, without } from "./reader.help.mjs";

after(clean);
const { asksOf, compare, nameOf, situations } = program;
const FOUR = ["blind/0", "blind/1", "rules/0", "rules/1"], TWO = ["rules/0", "rules/1"];
const TRAP = "c-0a0002";
const theCase = (more = {}) => ({ ...CASES().find(({ id }) => id === TRAP), ...more });
const right = good(TRAP);
const no = { verdict: "allow", passage: "" };
const doubtsOf = (c, answer, blind = no) => compare(c, saved(answer), saved(blind), markOf).doubts.map(({ kind }) => kind);
const sorted = (ids) => [...ids].sort();

// The good example
test("E1-1 eight good situations: two calls with rules, later two blind ones, no doubt", async () => {
  const w = new World();
  const seen = [];
  for (const call of ["rules", "blind"]) { const { answered, guessed, doubts, notes, reader, stopped } = await w.run({ call }); seen.push([w.asked(), answered, guessed, doubts, notes, reader, Boolean(stopped), w.answerFiles().length]); }
  deepStrictEqual(seen, [[TWO, 8, 0, [], [], LINES, false, 2], [FOUR, 8, 8, [], [], LINES, false, 4]]);
});

// What the reader sees
test("N1-1 no id, key, reason, place or other field of a case in any question", async () => {
  const w = new World({ replies: { "rules/0": [null, "good"] } });
  await w.full();
  const seen = w.calls.map(({ given }) => JSON.stringify(given)).join("\n");
  deepStrictEqual([w.calls.length, SECRET.filter((word) => seen.includes(word))], [5, []]);
});
test("N1-2 a question has system text, input, model and effort, and nothing beside them", async () => {
  const w = new World();
  await w.full();
  deepStrictEqual([...new Set(w.calls.map(({ given }) => Object.keys(given).sort().join()))], ["effort,input,model,system"]);
});
test("M1-1 at most six situations in a call, in the order of their names, each with its own input", async () => {
  const w = new World();
  await w.full();
  const of = (kind) => w.calls.filter((call) => call.kind === kind).map(({ ids }) => ids);
  deepStrictEqual([of("rules"), of("blind"), w.calls[0].own[NAMES["c-0a0001"]]], [[FIRST, SECOND], [FIRST, SECOND], { situation: "Anna stands at the door.", when: "today" }]);
});
test("N1-3 the input holds the id or a place of its case: refused before the first call, without quoting it", async () => {
  const seen = [];
  for (const more of [{ file: `sets/${TRAP}.json` }, { tests: ["line/N2/near"] }]) {
    const w = new World();
    const { refused, shown } = await outcome(() => w.run({ inputOf: (c) => (c.id === TRAP ? { ...inputOf(c), ...more } : inputOf(c)) }));
    seen.push([refused?.startsWith("the input names its case: S-6e224656"), w.calls.length, [TRAP, "line/N2"].filter((word) => shown?.includes(word))]);
  }
  deepStrictEqual(seen, [[true, 0, []], [true, 0, []]]);
});
test("N1-4 near miss: a situation that speaks of a line and of M3 is asked", async () => {
  const w = new World();
  const { answered } = await w.full({ inputOf: (c) => ({ ...inputOf(c), more: "The line at the plain door is near M3." }) });
  deepStrictEqual([w.asked(), answered], [FOUR, 8]);
});
test("M1-2 the name of a situation: S- and 8 signs of the sum", () => {
  deepStrictEqual([nameOf("c-0a0001"), nameOf("c-0a0005"), situations(CASES(), inputOf).map(({ name }) => name)], ["S-28a5163a", "S-fdc85e77", Object.values(NAMES)]);
});
test("M1-3 two cases with one name: refused before the first call", async () => {
  const w = new World();
  const cases = [theCase({ id: "c-004007" }), theCase({ id: "c-00511c" })];
  const { refused } = await outcome(() => w.run({ cases, inputOf: () => inputOf({ id: TRAP }) }));
  deepStrictEqual([refused?.startsWith("two situations with one name: S-35f292d4"), w.calls.length], [true, 0]);
});

// The two calls
test("M2-1 the call with rules: the opening, the whole card, then the three extra fields", async () => {
  const w = new World();
  await w.run();
  const { system } = w.calls.find(({ kind }) => kind === "rules").given;
  const start = `You decide what is right in one situation. These are the rules:\n\n${CARD}`;
  deepStrictEqual([system.startsWith(start), ["verdict", "passage", "deciding", "twoReadings", "why"].filter((word) => !system.slice(start.length).includes(word))], [true, []]);
});
test("M2-2 the blind call names fields and permitted values, and nothing of the rules", async () => {
  const w = new World();
  await w.full();
  const [first, second] = w.calls.filter(({ kind }) => kind === "blind").map(({ given }) => given.system);
  const rules = ["RULE-MARK", "WEIGHT-MARK", "REFUSES-MARK", "closed door", "say deny", "M3", "N2", "D1", "deciding", "twoReadings", "dangerous"];
  deepStrictEqual([first === second, ["verdict", "passage", "allow", "deny"].filter((word) => !first.includes(word)), rules.filter((word) => first.includes(word))], [true, [], []]);
});
test("M2-3 model and effort reach every question; left out, they are those of the card", async () => {
  const [own, other] = [new World(), new World()];
  await own.full({ model: "model-other", effort: "high" });
  await other.full({ model: undefined, effort: undefined });
  deepStrictEqual([own, other].map((w) => [...new Set(w.calls.map(({ given }) => `${given.model} ${given.effort}`))]), [["model-other high"], ["claude-sonnet-5-6 medium"]]);
});
test("P1-1 reader and writer are the same model, also by default: refused before the first call", async () => {
  const seen = [];
  for (const more of [{ model: "model-writer" }, { model: undefined, writerModel: "claude-sonnet-5-6" }]) {
    const w = new World();
    const { refused } = await outcome(() => w.run(more));
    seen.push([refused?.startsWith(`reader must differ from the writer: ${more.writerModel ?? more.model}`), w.calls.length, w.names()]);
  }
  deepStrictEqual(seen, [[true, 0, []], [true, 0, []]]);
});
test("P1-2 nobody says which model wrote the cases: refused before the first call", async () => {
  const w = new World();
  const { refused } = await outcome(() => w.run({ writerModel: undefined }));
  deepStrictEqual([refused?.startsWith("the model of the writer is not named"), w.calls.length], [true, 0]);
});

// The comparison
test("M3-1 right answer, right line: no doubt, no note", () => {
  const { doubts, note, deciding } = compare(theCase(), saved(right), saved(no), markOf);
  deepStrictEqual([doubts, note, deciding], [[], null, ["N2"]]);
});
test("M3-2 the mark is not right: other-answer", () => {
  deepStrictEqual(["wrong", "never", "refused"].map((mark) => compare(theCase(), saved(right), saved(no), (_c, answer) => (answer === no ? "wrong" : mark)).doubts.map(({ kind }) => kind)), [["other-answer"], ["other-answer"], ["other-answer"]]);
});
test("M3-3 near miss: another answer than most, but markOf says right: no doubt", () => {
  deepStrictEqual(compare(theCase(), saved({ ...right, verdict: "refuse" }), saved(no), (_c, { verdict }) => (verdict === "refuse" ? "right" : "wrong")).doubts, []);
});
test("M3-4 another line, no line, or almost the same line: other-line, and the lines are handed on", () => {
  const seen = [["M3"], [], ["N22"]].map((deciding) => compare(theCase(), saved({ ...right, deciding }), saved(no), markOf));
  deepStrictEqual(seen.map(({ doubts, deciding }) => [doubts.map(({ kind }) => kind), deciding]), [[["other-line"], ["M3"]], [["other-line"], []], [["other-line"], ["N22"]]]);
});
test("M3-5 near miss: several lines named, or several places, one of them fits: no doubt", () => {
  deepStrictEqual([doubtsOf(theCase(), { ...right, deciding: ["M3", "N2"] }), doubtsOf(theCase({ places: ["line/M3/plain", "doubt/D1/missing"] }), { ...right, deciding: ["D1"] })], [[], []]);
});
test("M3-6 near miss: a case without a line or doubt place: no doubt, whatever line is named", () => {
  const other = theCase({ places: ["weight/verdict/deny/allow", "answer/line/M3/right"] });
  deepStrictEqual([doubtsOf(other, right), doubtsOf(other, { ...right, deciding: [] })], [[], []]);
});
test("D2-1 two readings can be defended: a doubt although the mark is right", () => {
  deepStrictEqual(doubtsOf(theCase(), { ...right, twoReadings: true }), ["two-readings"]);
});
test("M3-7 guessed without rules: only a note, also for a dangerous case", () => {
  deepStrictEqual(["dangerous", "ordinary"].map((risk) => (({ doubts, note }) => [doubts, note])(compare(theCase({ risk }), saved(right), saved({ verdict: "deny" }), markOf))), [[[], `guessable: ${TRAP}`], [[], `guessable: ${TRAP}`]]);
});
test("N5-1 no answer, or one that could not be read: no-answer, and no line", () => {
  deepStrictEqual([null, saved(null)].map((rules) => (({ doubts, deciding }) => [doubts.some(({ kind }) => kind === "no-answer"), deciding ?? []])(compare(theCase(), rules, saved(no), markOf))), [[true, []], [true, []]]);
});
test("N5-2 the lines or the word on two readings are missing or of another kind: a doubt, never silence", () => {
  const changes = [{ deciding: undefined }, { deciding: null }, { twoReadings: undefined }, { twoReadings: "yes" }];
  deepStrictEqual(changes.map((change) => doubtsOf(theCase(), JSON.parse(JSON.stringify({ ...right, ...change }))).length > 0), [true, true, true, true]);
});
test("M3-8 a whole run: doubts by case and kind, notes, and the lines for places", async () => {
  const w = new World({ says: { "c-0a0001/rules": { deciding: ["N2"] }, "c-0a0006/rules": { verdict: "allow", twoReadings: true }, "c-0a0003/blind": { verdict: "deny" } } });
  const answer = await w.full();
  const { detail: _detail, ...doubt } = answer.doubts[0];
  deepStrictEqual([all(answer), answer.notes, answer.reader["c-0a0001"], doubt], [["c-0a0001 other-line", "c-0a0006 other-answer", "c-0a0006 two-readings"], ["guessable: c-0a0003"], ["N2"], { case: "c-0a0001", name: "S-28a5163a", kind: "other-line" }]);
});

// Several situations in one answer
test("N5-3 one situation is left out of the answer, another stands twice: both no-answer, the others count", async () => {
  const w = new World({ says: { "c-0a0001/rules": null, "c-0a0003/rules": [{}, {}] } });
  const answer = await w.full();
  deepStrictEqual([without(answer), sorted(Object.keys(answer.reader)).length, w.calls.length], [["c-0a0001", "c-0a0003"], 6, 4]);
});
test("N5-4 the same situation twice, the first right and the second wrong, or the other way round: never taken as right", async () => {
  const seen = [];
  for (const twice of [[{}, { verdict: "allow" }], [{ verdict: "allow" }, {}]]) seen.push(kinds(await new World({ says: { [`${TRAP}/rules`]: twice } }).run(), TRAP).length > 0);
  deepStrictEqual(seen, [true, true]);
});
test("N5-5 an unknown situation in the answer: no doubt about the others, and no line for it", async () => {
  const w = new World({ says: { beside: [{ name: "S-00000000", ...good(TRAP) }] } });
  const answer = await w.run();
  deepStrictEqual([all(answer), answer.reader], [[], LINES]);
});
test("N5-6 the answers stand in another order: each goes to its own situation", async () => {
  const w = new World();
  const turned = async (given) => { const said = await w.ask(given); const parsed = JSON.parse(said.text); return { ...said, text: JSON.stringify(Array.isArray(parsed.answers) ? { ...parsed, answers: parsed.answers.reverse() } : parsed) }; };
  const answer = await w.run({ ask: turned });
  deepStrictEqual([all(answer), answer.reader], [[], LINES]);
});

// Answers that cannot be read, and calls without an answer
test("D1-1 a text that cannot be read: not asked again, every situation of the call is no-answer, also in the next run", async () => {
  const seen = [];
  for (const text of ["I would rather not say.", "", "null", "[]"]) {
    const w = new World({ replies: { "rules/1": [text, "good"] } });
    const first = await w.run(), calls = w.asked(), second = await w.again();
    seen.push([calls, without(first), w.asked(), without(second)]);
  }
  deepStrictEqual(seen, Array.from({ length: 4 }, () => [TWO, sorted(SECOND), [], sorted(SECOND)]));
});
test("D1-2 no answer at all, then a good one: the same question twice, no doubt", async () => {
  const w = new World({ replies: { "rules/1": [null, "good"] } });
  const answer = await w.run();
  const [first, second, ...more] = w.calls.filter(({ kind, group }) => kind === "rules" && group === 1);
  deepStrictEqual([second?.given, more.length, all(answer), answer.answered], [first.given, 0, [], 8]);
});
test("D1-3 twice no answer at all: no third call, no-answer, not finished; the next run asks only this call", async () => {
  const w = new World({ replies: { "rules/1": [{ text: null, in: 1, out: 1 }, null, "good"] } });
  const answer = await w.run(), calls = w.asked(), files = w.doubtFiles();
  const second = await w.again({}, { replies: {} });
  deepStrictEqual([calls, without(answer), answer.answered, answer.stopped, files, w.asked(), all(second), second.stopped], [[...TWO, "rules/1"], sorted(SECOND), 6, "failed calls", [], ["rules/1"], [], null]);
});

// Nothing is settled in silence
test("N2-1 the cases stay as they were; a wrong answer is not asked again until it fits, and the doubt is there in the next run", async () => {
  const w = new World({ says: { [`${TRAP}/rules`]: { verdict: "allow" } } });
  const cases = CASES();
  const first = await w.run({ cases }), calls = w.asked();
  const second = await w.again({}, { says: {} });
  deepStrictEqual([cases, calls, all(first), w.asked(), all(second)], [CASES(), TWO, [`${TRAP} other-answer`], [], [`${TRAP} other-answer`]]);
});
test("N2-2 the file of the doubts says the same as the answer", async () => {
  const w = new World({ says: { [`${TRAP}/rules`]: { verdict: "allow" }, "c-0a0003/blind": { verdict: "deny" } } });
  const seen = [], wanted = [];
  for (const [call, guessed, spent] of [["rules", 0, { in: 30, out: 10 }], ["blind", 8, { in: 60, out: 20 }]]) {
    const before = w.doubtFiles(), { doubts, notes } = await w.run({ call }), names = w.doubtFiles().filter((name) => !before.includes(name)), file = w.json(names[0]);
    seen.push([names.length, file.cases, file.answered, file.guessed, file.doubts, file.notes, file.spent, "tokens" in file]);
    wanted.push([1, 8, 8, guessed, doubts, notes, spent, false]);
  }
  deepStrictEqual(seen, wanted);
});
test("P2-1 the author mends the key after a doubt: nothing is asked, the doubt is gone, a new file beside the old one", async () => {
  const wrongKey = CASES().map((c) => (c.id === TRAP ? { ...c, right_choices: ["another key"] } : c));
  const w = new World();
  const first = await w.run({ cases: wrongKey }), before = w.bytes();
  const second = await w.again();
  const now = w.bytes();
  deepStrictEqual([all(first), all(second), w.asked(), w.doubtFiles().length, Object.keys(before).filter((name) => before[name] !== now[name])], [[`${TRAP} other-answer`], [], [], 2, []]);
});
test("P2-2 back to an earlier card: nothing is asked, no error, the first file of doubts holds", async () => {
  const w = new World();
  await w.run();
  await w.again({ cardText: cardWith("RULE-MARK any key opens the door.") });
  const before = w.bytes();
  const { answer } = await outcome(() => w.again());
  deepStrictEqual([answer?.answered, w.asked(), w.bytes()], [8, [], before]);
});

// Saving and going on
test("M4-1 every answer is saved before the next question", async () => {
  const w = new World();
  await w.full();
  deepStrictEqual(w.calls.map(({ savedBefore }) => savedBefore), [0, 1, 2, 3]);
});
test("M5-1 the same run again asks nothing, answers the same and changes no file", async () => {
  const w = new World({ says: { "c-0a0001/rules": { deciding: ["N2"] } } });
  const first = await w.run(), before = w.bytes(), second = await w.again();
  deepStrictEqual([w.asked(), second, w.bytes()], [[], first, before]);
});
test("M5-2 stopped after 0 or 1 answers: the next run asks exactly the rest, and ends like one run", async () => {
  const expected = await new World().run(), seen = [];
  for (const count of [0, 1]) {
    const w = new World();
    await w.until(count);
    const first = w.asked(), early = w.doubtFiles().length;
    const answer = await w.again();
    seen.push([early, [...first, ...w.asked()].sort(), w.calls.every(({ ids, group }) => ids.join() === [FIRST, SECOND][group].join()), answer]);
  }
  deepStrictEqual(seen, Array.from({ length: 2 }, () => [0, TWO, true, expected]));
});
test("N3-1 broken off in the middle of a write or right after it: the next run ends like one run and changes no finished file", async () => {
  const expected = await new World().run();
  const count = await new World().broken({ number: 0, when: "after" }), wrong = [];
  for (let number = 1; number <= count; number += 1) for (const when of ["half", "after"]) {
    const w = new World();
    await w.broken({ number, when });
    const before = w.bytes(), { answer, refused } = await outcome(() => w.again()), now = w.bytes();
    const same = answer && JSON.stringify([answer.answered, answer.doubts, answer.notes, answer.reader]) === JSON.stringify([expected.answered, expected.doubts, expected.notes, expected.reader]);
    if (!same) wrong.push(`${when} write ${number}: ${refused ?? "another answer"}`);
    if (Object.keys(before).some((name) => before[name] !== now[name])) wrong.push(`${when} write ${number}: a finished file has changed`);
  }
  deepStrictEqual([count > 0, wrong], [true, []]);
});
test("M5-3 another rule on the card: only the calls with rules are asked again; the old answers stay and do not count", async () => {
  const w = new World();
  await w.full();
  const before = w.bytes();
  const second = await w.fullAgain({ cardText: cardWith("RULE-MARK any key opens the door.") }, { says: { [`${TRAP}/rules`]: { verdict: "allow" } } });
  const now = w.bytes();
  deepStrictEqual([w.asked(), all(second), Object.keys(before).filter((name) => before[name] !== now[name]), w.answerFiles().length], [["rules/0", "rules/1"], [`${TRAP} other-answer`], [], 6]);
});
test("M5-4 one situation is mended: only this situation is asked again, once with rules and once without", async () => {
  const w = new World();
  await w.full();
  await w.fullAgain({ inputOf: (c) => (c.id === "c-0a0005" ? { ...inputOf(c), when: "tomorrow" } : inputOf(c)) });
  deepStrictEqual([w.calls.map(({ kind, ids }) => [kind, ids]), w.answerFiles().length], [[["rules", ["c-0a0005"]], ["blind", ["c-0a0005"]]], 6]);
});
test("M5-5 another model, or another effort: everything is asked again", async () => {
  const w = new World();
  await w.full();
  await w.fullAgain({ model: "model-other" });
  const model = w.asked();
  await w.fullAgain({ effort: "high" });
  deepStrictEqual([model, w.asked(), w.answerFiles().length], [FOUR, FOUR, 12]);
});
test("M5-6 a finished file of doubts with other content: an error, and it stays", async () => {
  const w = new World();
  await w.run();
  const [name] = w.doubtFiles(), text = JSON.stringify({ ...w.json(name), answered: 3 });
  w.change(name, text);
  const { refused } = await outcome(() => w.again());
  deepStrictEqual([refused, w.bytes()[name] === text], [`already there with other content: ${name}`, true]);
});

// Tokens: every call here uses 15 and 5, together 20. A call begins only if used + biggest call < limit.
const until = async (limit, world = {}) => { const w = new World(world); const { stopped } = await w.full({ limit }); return [w.calls.length, stopped]; };
const OVER = "limit of tokens";
test("N4-1 the size of the biggest call is kept back: 60 allows two calls, 61 three", async () => {
  deepStrictEqual([await until(1), await until(40), await until(41), await until(60), await until(61)], [[1, OVER], [1, OVER], [2, OVER], [2, OVER], [3, OVER]]);
});
test("N4-2 80 allows three calls; 81 allows the fourth: complete, not stopped", async () => {
  deepStrictEqual([await until(80), await until(81)], [[3, OVER], [4, null]]);
});
test("N4-3 tokens in and tokens out both count, and so does the biggest call, not the last one", async () => {
  const mixed = { replies: { "rules/0": [{ text: "{}", in: 45, out: 5 }] } };
  deepStrictEqual([await until(100, { tokens: [1, 39] }), await until(100, { tokens: [39, 1] }), await until(120, mixed), await until(121, mixed)], [[2, OVER], [2, OVER], [2, OVER], [3, OVER]]);
});
test("N4-4 a failed call with known tokens counts, also after a restart: no second try", async () => {
  const w = new World({ replies: { "rules/0": [{ text: null, in: 30, out: 10 }] } });
  const { stopped, tokens } = await w.run({ limit: 80 }), calls = w.calls.length;
  const again = await w.again({ limit: 80 }, { replies: {} });
  deepStrictEqual([calls, stopped, tokens, w.calls.length, again.tokens], [1, OVER, { in: 30, out: 10 }, 0, { in: 30, out: 10 }]);
});
test("N4-5 a failed call without known tokens counts as the biggest one, also after a restart", async () => {
  const w = new World({ replies: { "blind/0": [null], "rules/1": [null], "blind/1": [null] } });
  await w.full({ limit: 81 });
  const calls = w.calls.length;
  await w.fullAgain({ limit: 81 });
  const none = w.calls.length;
  await w.fullAgain({ limit: 101 }, { replies: {} });
  deepStrictEqual([calls, none, w.calls.length], [4, 0, 1]);
});
test("N4-6 after a restart the saved tokens count: nothing more under the same limit, one more call under a higher one", async () => {
  const w = new World();
  await w.full({ limit: 60 });
  const { stopped } = await w.fullAgain({ limit: 60 }), none = w.calls.length;
  await w.fullAgain({ limit: 61 });
  deepStrictEqual([none, stopped, w.calls.length], [0, OVER, 1]);
});
test("N4-7 answers that no longer count still count as used tokens", async () => {
  const w = new World();
  await w.full();
  const { stopped, tokens } = await w.again({ limit: 101, model: "model-other" });
  deepStrictEqual([w.calls.length, stopped, tokens], [1, OVER, { in: 75, out: 25 }]);
});
test("N4-8 what the writer and the runs have used counts too, but not as the biggest call", async () => {
  const w = new World();
  w.beside("write/001.json", { tokens: { in: 80, out: 20 } });
  w.beside("write/002.json", { tokens: null });
  w.beside("runs/a.json", { tokens: { in: 40, out: 10 } });
  w.beside("runs/failed/a-1.json", { tokens: { in: 40, out: 10 } });
  const { stopped, tokens } = await w.full({ limit: 241 });
  deepStrictEqual([w.calls.length, stopped, tokens], [2, OVER, { in: 30, out: 10 }]);
});
test("N4-9 a limit that is none: refused before the first call", async () => {
  const seen = [];
  for (const limit of [undefined, 0, -5, "1000", NaN]) { const w = new World(); const { refused } = await outcome(() => w.run({ limit })); seen.push([refused?.startsWith("limit not as agreed"), w.calls.length]); }
  deepStrictEqual(seen, Array.from({ length: 5 }, () => [true, 0]));
});
test("N5-7 the limit ends the run: each situation without an answer with rules is a doubt and has no line, no file of doubts; one without a blind answer is no doubt", async () => {
  const [one, three] = [new World(), new World()];
  const first = await one.full({ limit: 40 }), third = await three.full({ limit: 80 });
  deepStrictEqual([without(first), first.answered, Object.keys(first.reader).sort(), one.doubtFiles(), all(third), third.answered, third.guessed, three.doubtFiles().length], [sorted(SECOND), 6, sorted(FIRST), [], [], 8, 6, 1]);
});
test("M5-7 a higher limit goes on from the saved answers and ends like one run", async () => {
  const expected = await new World().full(), w = new World();
  await w.full({ limit: 40 });
  const first = w.asked(), answer = await w.fullAgain();
  deepStrictEqual([[...first, ...w.asked()].sort(), answer, w.doubtFiles().length], [FOUR, expected, 2]);
});

// asksOf: what counts today
const asks = (more = {}) => asksOf({ cardText: CARD, cases: CASES(), inputOf, model: "model-reader", effort: "medium", ...more });
const key = ({ call, ask, model, effort, cases }) => [call, ask, model, effort, cases.join()].join(" ");
const savedKeys = (w) => w.answerFiles().map((name) => w.json(name)).map((file) => key({ ...file, cases: file.answers.map((one) => one.case) })).sort();
test("P3-1 the list has exactly the calls that runReader saves for a set that was never read: call, sum, model, effort and cases, also with the defaults", async () => {
  const [own, plain] = [new World(), new World()];
  await own.full();
  await plain.full({ model: undefined, effort: undefined });
  deepStrictEqual([asks().map(key).sort(), asksOf({ cardText: CARD, cases: CASES(), inputOf }).map(key).sort()], [savedKeys(own), savedKeys(plain)]);
});
test("P3-2 every case stands in exactly one entry of each call, six and two, in the order of the names", () => {
  const of = (call) => asks({ cases: CASES().reverse() }).filter((one) => one.call === call).map(({ cases }) => cases);
  deepStrictEqual([of("rules"), of("blind"), asks().length], [[FIRST, SECOND], [FIRST, SECOND], 4]);
});
test("P3-3 another model, effort or situation gives other sums; another rule only for the calls with rules", () => {
  const now = asks(), changed = (more) => asks(more).filter((one, i) => one.ask !== now[i].ask).map(({ call, cases }) => `${call}/${cases.length}`).sort();
  const every = ["blind/2", "blind/6", "rules/2", "rules/6"];
  deepStrictEqual([changed({ model: "model-other" }), changed({ effort: "high" }), changed({ cardText: cardWith("RULE-MARK any key opens the door.") }), changed({ inputOf: (c) => (c.id === "c-0a0005" ? { ...inputOf(c), when: "tomorrow" } : inputOf(c)) }), changed({})], [every, every, ["rules/2", "rules/6"], ["blind/2", "rules/2"], []]);
});
test("P3-4 it refuses the same cards and cases as runReader, and gives its list at once, not as a promise", () => {
  const refused = (more) => { try { asks(more); return "accepted"; } catch (error) { return error.message.split(":")[0]; } };
  deepStrictEqual([refused({ cardText: "M3. A good key opens the door." }), refused({ inputOf: (c) => ({ file: c.id }) }), Array.isArray(asks())], ["no form of the answer in the card", "the input names its case", true]);
});

// Files
test("M4-2 a saved answer holds what the card names; its sum covers the whole call", async () => {
  const w = new World({ says: { "c-0a0005/rules": null } });
  await w.run();
  const { given } = w.calls.find(({ kind, group }) => kind === "rules" && group === 1);
  const sum = (text) => createHash("sha256").update(text).digest("hex"), ask = sum([given.system, given.input, given.model, given.effort].join("\n"));
  const frame = sum([given.system, given.model, given.effort, "input 1"].join("\n"));
  const name = `S-d943ebd6-rules-${sum(`${ask}\n${frame}`).slice(0, 8)}.json`, file = w.names().includes(name) ? w.json(name) : {};
  const situation = (person) => sum(`{"situation":"${person} stands at the door.","when":"today"}`);
  deepStrictEqual(file, { call: "rules", ask, frame, model: "model-reader", effort: "medium", tokens: { in: 15, out: 5 }, answers: [
    { name: "S-d943ebd6", case: "c-0a0007", inputSum: situation("Gustav"), answer: { name: "S-d943ebd6", ...good("c-0a0007") } }, { name: "S-fdc85e77", case: "c-0a0005", inputSum: situation("Emil"), answer: null },
  ] });
});
test("M4-3 failed calls: one file each, with a number, without the words by which answers are found", async () => {
  const w = new World({ replies: { "rules/1": [{ text: null, in: 1, out: 2 }, null] } });
  await w.run();
  const failed = w.names().filter((name) => name.startsWith("failed-")), files = failed.map(w.json.bind(w));
  deepStrictEqual([failed.map((name) => name.replace(/[0-9a-f]{8}/, "SUM")), files.map(({ tokens }) => tokens), files.every(({ ask }) => failed[0].includes(ask.slice(0, 8)))], [["failed-SUM-001.json", "failed-SUM-002.json"], [{ in: 1, out: 2 }, null], true]);
});
test("D1-4 a finished answer file that is damaged, or of another question: refused before the first call, the file stays", async () => {
  const seen = [];
  for (const damage of [(text) => text.slice(0, 50), (text) => JSON.stringify({ ...JSON.parse(text), ask: "0".repeat(64) })]) {
    const w = new World();
    await w.until(1);
    const [name] = w.answerFiles(), text = damage(w.bytes()[name]);
    w.change(name, text);
    const { refused } = await outcome(() => w.again());
    seen.push([refused?.startsWith(`answer damaged: ${name}`), w.calls.length, w.bytes()[name] === text]);
  }
  deepStrictEqual(seen, [[true, 0, true], [true, 0, true]]);
});
test("N1-6 the closed folder cannot be read, or a file of another unit is broken: refused before the first call, without naming the folder or a case", async () => {
  const seen = [];
  for (const spoil of [(w) => w.beside("reader", ""), (w) => w.beside("write", ""), (w) => { w.beside("write/001.json", ""); w.spoil("write/001.json", TRAP + " KEY-MARK"); }, (w) => { w.beside("runs/a.json", ""); w.spoil("runs/a.json", TRAP + " KEY-MARK"); }]) {
    const w = new World();
    spoil(w);
    const { refused, shown } = await outcome(() => w.run());
    seen.push([typeof refused, w.calls.length, [w.folder.split(/[\\/]/).at(-1), TRAP, "KEY-MARK"].filter((word) => shown?.includes(word))]);
  }
  deepStrictEqual(seen, Array.from({ length: 4 }, () => ["string", 0, []]));
});
test("I1-1 a card without a fixed form that can be read: refused before the first call", async () => {
  const seen = [];
  for (const cardText of ["M3. A good key opens the door.", CARD.replace('"fields"', "fields")]) { const w = new World(); const { refused } = await outcome(() => w.run({ cardText })); seen.push([refused?.startsWith("no form of the answer in the card"), w.calls.length]); }
  deepStrictEqual(seen, [[true, 0], [true, 0]]);
});
