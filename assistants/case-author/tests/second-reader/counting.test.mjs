// Tests of `second-reader` 1.1: which answer counts, what is asked, what is said before. Written from card.md alone. Run: SUBJECT=<program> node --test counting.test.mjs
import { deepStrictEqual } from "node:assert";
import { after, test } from "node:test";
import { CARD, World, cardWith, clean, formCard, markOf, outcome, program } from "./reader.help.mjs";
import { BLIND, Folder, MODEL, MORE, RIGHT, TWELVE, WRONG, asRead, askOf, at, call, file8, fileOf, frameOf, inOrder, inputWith, nameOf, oneCase, sha, textsOf } from "./counting.help.mjs";

after(clean);
const { compare, compareAll, countingOf } = program;
const SIX = at(1, 2, 3, 4, 5, 6), SEVEN_EIGHT = at(7, 8), EIGHT = at(1, 2, 3, 4, 5, 6, 7, 8);
const OTHER_CARD = cardWith("RULE-MARK any key opens the door.");
const OTHER_FORM = CARD.replace('["allow", "deny"]', '["allow", "deny", "wait"]');
const doubts = (answer) => answer.doubts.map((one) => `${one.case} ${one.kind}`);

// countingOf, shortened: { rules: [the cases with an answer that counts], blind: [...], anew: [...] }
const given = (files, { ids = SIX, texts = textsOf(), cases = ids.map((id) => oneCase(id)), ...more } = {}) => ({ cardText: CARD, cases, inputOf: inputWith(texts), model: MODEL, effort: "medium", files: asRead(...files), ...more });
const short = (list) => ({ rules: list.filter((one) => one.rules.length).map((one) => one.case), blind: list.filter((one) => one.blind.length).map((one) => one.case), anew: list.flatMap((one) => [...one.anew].sort().map((kind) => `${one.case} ${kind}`)) });
const count = (files, more) => short(countingOf(given(files, more)));
const both = (ids, more) => ["rules", "blind"].map((kind) => fileOf(kind, ids, more));
const NONE = { rules: [], blind: [], anew: [] };
const changed = (id, text = "Somebody else stands at the door.") => ({ ...textsOf(), [id]: text });

// ---- Which answer counts
test("C1-1 a file of 1.1: every entry counts for its case, with answer, ask and file, in the order of the names; an answer that is null too", () => {
  const rules = fileOf("rules", SIX, { says: { [SIX[1]]: null } }), blind = fileOf("blind", SIX.slice(0, 2));
  const got = countingOf(given([blind, rules], { ids: [...SIX].reverse() }));
  deepStrictEqual(got, SIX.map((id, i) => ({ case: id, rules: [{ answer: i === 1 ? null : { name: nameOf(id), ...RIGHT }, ask: rules.content.ask, file: rules.name }], blind: i < 2 ? [{ answer: { name: nameOf(id), ...BLIND }, ask: blind.content.ask, file: blind.name }] : [], anew: [] })));
});
test("C1-2 another rule on the card: no old answer with rules counts, those without rules go on counting", () => {
  deepStrictEqual([count(both(SIX), { cardText: OTHER_CARD }), count(both(SIX, { old: true }), { cardText: OTHER_CARD })], [{ rules: [], blind: SIX, anew: [] }, { rules: [], blind: SIX, anew: [] }]);
});
test("C1-3 another permitted value in the form: no old answer of either call counts", () => {
  deepStrictEqual([count(both(SIX), { cardText: OTHER_FORM }), count(both(SIX, { old: true }), { cardText: OTHER_FORM })], [NONE, NONE]);
});
test("C1-4 another model, or another effort: no old answer of either call counts", () => {
  const seen = [];
  for (const old of [false, true]) for (const more of [{ model: "model-other" }, { effort: "high" }]) seen.push(count(both(SIX, { old }), more));
  deepStrictEqual(seen, [NONE, NONE, NONE, NONE]);
});
test("C1-5 one sign in one situation is changed: its old answers do not count, those of the other five do", () => {
  const five = at(1, 2, 4, 5, 6);
  deepStrictEqual(count(both(SIX), { texts: changed(SIX[2], "Person 3 stands at the door!") }), { rules: five, blind: five, anew: [] });
});
test("C1-6 a file of 1.0 with one changed situation, or with a case that has gone: none of its entries counts", () => {
  const old = both(SIX, { old: true });
  deepStrictEqual([count(old, { texts: changed(SIX[2]) }), count(old, { ids: at(1, 2, 4, 5, 6) })], [NONE, NONE]);
});
test("C1-7 near miss: a file of 1.0 whose situations are all unchanged counts, also when the set has grown", () => {
  const old = both(SIX, { old: true });
  deepStrictEqual([count(old), count(old, { ids: EIGHT })], [{ rules: SIX, blind: SIX, anew: [] }, { rules: SIX, blind: SIX, anew: [] }]);
});
test("C1-8 a file of 1.0 of another question: its ask does not come out from the situations of today, nothing counts", () => {
  const ask = askOf("rules", SIX, { card: OTHER_CARD });
  deepStrictEqual(count([fileOf("rules", SIX, { old: true, over: { ask } })]), NONE);
});
test("C1-9 a file of 1.0 and one of 1.1 whose situations stand in another order: the ask is calculated in the order of the file, both count", () => {
  const turned = [...SIX].reverse();
  deepStrictEqual([count([fileOf("rules", turned, { old: true })]).rules, count([fileOf("rules", turned)]).rules], [SIX, SIX]);
});
test("C1-10 case A gets the text that case B had: the answer to B does not count for A", () => {
  const [a, b] = SIX, now = { ...textsOf(), [a]: textsOf()[b], [b]: "Nobody stands at the door." }, swapped = { ...textsOf(), [a]: textsOf()[b], [b]: textsOf()[a] }, four = SIX.slice(2);
  deepStrictEqual([count(both(SIX), { texts: now }), count(both(SIX), { texts: swapped }), count(both(SIX, { old: true }), { texts: swapped })], [{ rules: four, blind: four, anew: [] }, { rules: four, blind: four, anew: [] }, NONE]);
});
test("C1-11 an entry with the name of another situation, or for a case that is not in the set: it does not count, the others do", () => {
  const file = fileOf("rules", SIX);
  file.content.answers[0].name = nameOf(SIX[1]);
  deepStrictEqual([count([file]).rules, count([fileOf("rules", SIX)], { ids: SIX.slice(1) }).rules], [SIX.slice(1), SIX.slice(1)]);
});
test("C1-12 key, reason, risk and places are changed: every answer goes on counting", () => {
  const cases = SIX.map((id) => oneCase(id, { right_choices: ["another key"], never_choices: ["x"], reason: "mended", risk: "dangerous", places: ["line/N2/near"] }));
  deepStrictEqual([count(both(SIX), { cases }), count(both(SIX, { old: true }), { cases })], [{ rules: SIX, blind: SIX, anew: [] }, { rules: SIX, blind: SIX, anew: [] }]);
});
test("C1-13 the file itself names another model, effort or call than its frame says: damaged, by its name; a file of 1.0 has no frame to prove it, and does not count", () => {
  const seen = [], wanted = [], said = (file) => { try { return count([file]); } catch (error) { return error.message; } };
  for (const over of [{ model: "model-other" }, { effort: "high" }, { call: "blind" }]) {
    const file = fileOf("rules", SIX, { over });
    seen.push(said(file), said(fileOf("rules", SIX, { old: true, over })));
    wanted.push(`answer damaged: ${file.name}`, NONE);
  }
  deepStrictEqual(seen, wanted);
});
test("C1-14 a file without the list of answers counts for nothing, and the files stay as they were handed in", () => {
  const files = [{ ask: sha("x"), tokens: null, file: "failed-0a1b2c3d-001.json" }, { cases: 6, doubts: [], file: "doubts-0a1b2c3d.json" }, ...asRead(fileOf("rules", SIX))], before = structuredClone(files);
  deepStrictEqual([short(countingOf({ ...given([]), files })), files], [{ rules: SIX, blind: [], anew: [] }, before]);
});
test("C1-15 left out, model and effort are those of the card; it answers at once, and refuses the same cards and cases as runReader", () => {
  const plain = { model: "claude-sonnet-5-6", effort: "medium" }, { model: _m, effort: _e, ...rest } = given([fileOf("rules", SIX, plain)]);
  const refused = (more) => { try { countingOf(given([], more)); return "accepted"; } catch (error) { return error.message.split(":")[0]; } };
  const got = countingOf(rest);
  deepStrictEqual([Array.isArray(got) && short(got).rules, refused({ cardText: "M3. A good key opens the door." }), refused({ inputOf: (c) => ({ file: c.id }) })], [SIX, "no form of the answer in the card", "the input names its case"]);
});

// ---- Two answers for one case
test("C2-1 two files of 1.0 answer one case: neither counts, and anew names the call; the other cases count", () => {
  const first = both(SIX, { old: true }), second = fileOf("rules", at(1, 7), { old: true }), third = fileOf("blind", at(1, 7), { old: true });
  const ids = at(1, 2, 3, 4, 5, 6, 7);
  deepStrictEqual([count([...first, second], { ids }), count([...first, second, third], { ids })], [{ rules: ids.slice(1), blind: SIX, anew: [`${ids[0]} rules`] }, { rules: ids.slice(1), blind: ids.slice(1), anew: [`${ids[0]} blind`, `${ids[0]} rules`] }]);
});
test("C2-2 near miss: of two files of 1.0 one no longer counts, because a situation in it was changed: the other one counts", () => {
  const ids = at(1, 2, 3, 4, 5, 6, 7);
  deepStrictEqual(count([fileOf("rules", SIX, { old: true }), fileOf("rules", at(1, 7), { old: true })], { ids, texts: changed(ids[6]) }), { rules: SIX, blind: [], anew: [] });
});
test("C2-3 an answer with frame beside one or two of 1.0: only that with frame counts, and nothing is due", () => {
  const old = [fileOf("rules", SIX, { old: true, says: { [SIX[0]]: WRONG } }), fileOf("rules", at(1, 7), { old: true, says: { [SIX[0]]: WRONG } })], fresh = fileOf("rules", at(1)), ids = at(1, 2, 3, 4, 5, 6, 7);
  const seen = [[old[0], fresh], [fresh, old[0]], [...old, fresh]].map((files) => { const one = countingOf(given(files, { ids })).find((entry) => entry.case === SIX[0]); return [one.rules, one.anew]; });
  deepStrictEqual(seen, Array.from({ length: 3 }, () => [[{ answer: { name: nameOf(SIX[0]), ...RIGHT }, ask: fresh.content.ask, file: fresh.name }], []]));
});
test("C2-4 two answers with frame: both count", () => {
  const files = [fileOf("rules", at(1, 2)), fileOf("rules", at(1, 3))], [one] = countingOf(given(files, { ids: at(1, 2, 3) }));
  deepStrictEqual([one.rules.map(({ file }) => file).sort(), one.anew], [files.map(({ name }) => name).sort(), []]);
});
test("C2-5 a situation is changed and changed back: the file of 1.0 counts again for it, the new answers with frame for the others", () => {
  const old = fileOf("rules", SIX, { old: true }), fresh = fileOf("rules", SIX, { texts: changed(SIX[2]) });
  deepStrictEqual(countingOf(given([old, fresh])).map((one) => one.rules.map(({ file }) => file)), SIX.map((_id, i) => [i === 2 ? old.name : fresh.name]));
});

// ---- compareAll
const theCase = (more) => oneCase(SIX[0], more), A = "0a".repeat(32), B = "1b".repeat(32);
const list = (...answers) => answers.map((answer, i) => ({ answer, ask: [A, B][i], file: `${i}.json` }));
const kindsOf = (result) => result.doubts.map(({ kind }) => kind).sort();
test("K1-1 one answer, or none: the same as compare", () => {
  const seen = [], wanted = [];
  for (const rules of [RIGHT, WRONG, null, { ...RIGHT, deciding: ["N2"], twoReadings: true }]) for (const blind of [BLIND, { ...BLIND, verdict: "deny" }, null]) {
    seen.push(compareAll(theCase(), list(rules), list(blind), markOf));
    wanted.push(compare(theCase(), { answer: rules }, { answer: blind }, markOf));
  }
  seen.push(compareAll(theCase(), [], [], markOf)); wanted.push(compare(theCase(), null, null, markOf));
  deepStrictEqual(seen, wanted);
});
test("K1-2 two answers, one is a doubt and one is right, in either order: the doubt stands", () => {
  const no = { ...RIGHT, deciding: ["N2"] }, open = { ...RIGHT, twoReadings: true };
  deepStrictEqual([[WRONG, RIGHT], [RIGHT, WRONG], [no, RIGHT], [RIGHT, no], [open, RIGHT], [RIGHT, open], [WRONG, open]].map((pair) => kindsOf(compareAll(theCase(), list(...pair), [], markOf))), [["other-answer"], ["other-answer"], ["other-line"], ["other-line"], ["two-readings"], ["two-readings"], ["other-answer", "two-readings"]]);
});
test("K1-3 the same kind of doubt with different content: one doubt, both details in the order of their ask, and asks names both", () => {
  const marks = (_c, { verdict }) => ({ deny: "right", allow: "never", wait: "wrong" })[verdict];
  const pairs = [[{ ...RIGHT, deciding: ["N2"] }, { ...RIGHT, deciding: ["D1"] }], [{ ...RIGHT, twoReadings: true, why: "The key may be old." }, { ...RIGHT, twoReadings: true, why: "The door may be open." }], [WRONG, { ...RIGHT, verdict: "wait" }]];
  for (const pair of pairs) {
    const [one, two] = pair.map((answer) => compare(theCase(), { answer }, null, marks).doubts[0]);
    const wanted = [{ ...one, detail: `0a0a0a0a: ${one.detail} · 1b1b1b1b: ${two.detail}`, asks: ["0a0a0a0a", "1b1b1b1b"] }];
    deepStrictEqual([one.detail === two.detail, compareAll(theCase(), list(...pair), [], marks).doubts, compareAll(theCase(), list(...pair).reverse(), [], marks).doubts], [false, wanted, wanted]);
  }
});
test("K1-4 the same kind with the same content: one doubt, as from one answer, without asks", () => {
  const no = { ...RIGHT, deciding: ["N2"] };
  deepStrictEqual(compareAll(theCase(), list(no, no), [], markOf).doubts, compare(theCase(), { answer: no }, null, markOf).doubts);
});
test("K1-5 one of two answers is null: no-answer stands beside the doubts of the other, and no line is named", () => {
  const seen = [[null, RIGHT], [RIGHT, null], [WRONG, null], [null, null]].map((pair) => compareAll(theCase(), list(...pair), [], markOf));
  deepStrictEqual(seen.map((one) => [kindsOf(one), one.deciding]), [[["no-answer"], []], [["no-answer"], []], [["no-answer", "other-answer"], []], [["no-answer"], []]]);
});
test("K1-6 only a line that every answer names is handed on", () => {
  const named = (...lines) => lines.map((deciding) => ({ ...RIGHT, deciding }));
  deepStrictEqual([[["M3", "N2"], ["D1", "M3"]], [["M3"], ["N2"]], [["M3"], undefined]].map((pair) => compareAll(theCase(), list(...named(...pair)), [], markOf).deciding), [["M3"], [], []]);
});
test("K1-7 guessable only if every answer without rules is right", () => {
  const hit = { verdict: "deny" };
  deepStrictEqual([[hit, hit], [hit, BLIND], [BLIND, hit], [hit, null], []].map((pair) => compareAll(theCase(), list(RIGHT), list(...pair), markOf).note), [`guessable: ${SIX[0]}`, null, null, null, null]);
});

// ---- What a run asks
const read = async (more = {}) => { const w = new Folder(more); await w.full(); return w; };
test("M2-4 which calls are made: with rules if nothing is said, otherwise those that are named, and never both", async () => {
  const seen = [];
  for (const more of [{}, { call: "rules" }, { call: "blind" }]) { const w = new Folder(); const { answered, guessed, notes } = await w.run(more); seen.push([w.asked(), answered, guessed, notes, w.doubtFiles().length]); }
  const rules = [[call("rules", SIX), call("rules", SEVEN_EIGHT)], 8, 0, [], 1];
  deepStrictEqual(seen, [rules, rules, [[call("blind", SIX), call("blind", SEVEN_EIGHT)], 0, 8, [], 0]]);
});
test("M2-5 another word for the call: refused before the first call, and nothing is said", async () => {
  const seen = [];
  for (const word of ["both", "", "Rules", 1, ["rules"]]) { const w = new Folder(); const { refused } = await outcome(() => w.run({ call: word })); seen.push([refused?.startsWith("call not as agreed"), w.calls.length, w.told.length]); }
  deepStrictEqual(seen, Array.from({ length: 5 }, () => [true, 0, 0]));
});
test("M5-8 one situation is changed and one case is added: exactly one call with these two, and it is said before", async () => {
  const w = await read(), before = w.bytes(), [mended, fresh] = [SIX[2], MORE[0]], two = inOrder([mended, fresh]);
  w.cases.push(oneCase(fresh)); w.texts[mended] = "Somebody else stands at the door.";
  const { answered, guessed, doubts: open } = await w.next();
  deepStrictEqual([w.asked(), w.told, answered, guessed, open, w.touched(before)], [[call("rules", two)], [{ call: "rules", calls: 1, cases: two, of: 9, big: 20, anew: [], before: 0 }], 9, 7, [], []]);
  await w.next({ call: "blind" });
  deepStrictEqual([w.asked(), w.told[0].cases], [[call("blind", two)], two]);
});
test("M5-9 stopped after the first of two calls: the next run makes only the second, with rules and without", async () => {
  const w = new Folder(); await w.until(1);
  const first = w.asked(); await w.next();
  const second = w.asked();
  w.told = []; Object.assign(w, { calls: [], stopAt: 1 });
  const run = w.run({ call: "blind" }); run.catch(() => {}); await Promise.race([new Promise((done) => { w.stop = done; }), run]);
  const third = w.asked(); const { guessed } = await w.next({ call: "blind" });
  deepStrictEqual([first, second, third, w.asked(), guessed], [[call("rules", SIX)], [call("rules", SEVEN_EIGHT)], [call("blind", SIX)], [call("blind", SEVEN_EIGHT)], 8]);
});
test("M5-10 a case is changed and changed back: no call, its first answer counts again", async () => {
  const w = await read({ says: { [`${SIX[2]}/rules`]: { verdict: "allow" } } }), text = w.texts[SIX[2]];
  w.texts[SIX[2]] = "Somebody else stands at the door.";
  const between = await w.next({}, { says: {} });
  w.texts[SIX[2]] = text;
  const back = await w.next();
  deepStrictEqual([doubts(between), w.asked(), doubts(back)], [[], [], [`${SIX[2]} other-answer`]]);
});
test("M5-11 a case is taken out, or only keys, reasons and places are mended: no call, of either kind", async () => {
  const w = await read(), seen = [];
  w.cases = w.cases.slice(1); seen.push(await w.next(), await w.next({ call: "blind" }));
  const none = w.asked().length;
  w.cases = w.cases.map((c) => ({ ...c, right_choices: ["another key"], reason: "mended", places: ["line/N2/near"] }));
  const after_ = await w.next();
  deepStrictEqual([seen.map(({ answered, guessed }) => [answered, guessed]), none, w.asked(), after_.doubts.length > 0], [[[7, 7], [7, 7]], 0, [], true]);
});
test("M8-1 thirteen changed or new situations: groups of six at most, in the order of the names, none that is read already among them", async () => {
  const w = await read({ ids: TWELVE }), fresh = MORE.slice(0, 3), mended = at(2, 3, 5, 7, 11), due = inOrder([...fresh, ...mended]);
  for (const id of mended) w.texts[id] = `${id.length} people stand at the door.`;
  w.cases.push(...fresh.map((id) => oneCase(id)));
  await w.next();
  deepStrictEqual(w.asked(), [call("rules", due.slice(0, 6)), call("rules", due.slice(6))]);
});
test("M5-12 a file of 1.0 with one changed situation: all six are asked again; only the new one when the set has grown by one", async () => {
  const files = both(SIX, { old: true }), one = new Folder({ ids: SIX, files, texts: changed(SIX[2]) }), other = new Folder({ ids: [...SIX, MORE[0]], files });
  await one.run(); await other.run();
  deepStrictEqual([one.asked(), other.asked()], [[call("rules", SIX)], [call("rules", [MORE[0]])]]);
});
test("D1-5 an answer that is null counts: with rules a doubt, without rules counted as tried but shown as nothing; neither is asked again", async () => {
  const w = await read({ says: { [`${SIX[1]}/rules`]: null, [`${SIX[3]}/blind`]: null } });
  const rules = await w.next(), asked = w.asked(), blind = await w.next({ call: "blind" });
  deepStrictEqual([asked, w.asked(), rules.answered, blind.guessed, doubts(blind), blind.notes], [[], [], 8, 8, [`${SIX[1]} no-answer`], []]);
});
test("M7-1 the lines for places need no answer without rules, and a missing one makes no doubt", async () => {
  const { reader, doubts: open, answered, guessed, notes } = await new Folder().run();
  deepStrictEqual([reader, open, answered, guessed, notes], [Object.fromEntries(EIGHT.map((id) => [id, ["M3"]])), [], 8, 0, []]);
});

// ---- Two old answers in a whole run
const TIMES = [at(1, 2, 3, 4, 5, 6), at(7, 8, 9, 10, 11, 12), at(1, 2, 4, 5, 6, 7), at(8, 9, 10, 11, 12)];
const twice = (kind = "rules") => TIMES.map((ids) => fileOf(kind, ids, { old: true, says: Object.fromEntries(ids.map((id) => [id, kind === "rules" ? WRONG : { ...BLIND, verdict: "deny" }])) }));
test("N3-2 twelve cases, eleven with two old answers: read anew in files of their own, the old files stay, and the next run asks nothing", async () => {
  const files = twice(), due = at(1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12), w = new Folder({ ids: TWELVE, files }), before = w.bytes();
  const first = await w.run(), sameAsk = files.some(({ content }) => content.ask === askOf("rules", w.calls[0].ids));
  deepStrictEqual([w.asked(), sameAsk, w.told, doubts(first), first.answered, w.touched(before), w.answerFiles().length], [[call("rules", due.slice(0, 6)), call("rules", due.slice(6))], true, [{ call: "rules", calls: 2, cases: due, of: 12, big: 20, anew: due, before: 0 }], [`${TWELVE[2]} other-answer`], 12, [], 6]);
  const second = await w.next();
  deepStrictEqual([w.asked(), w.told[0].anew, w.told[0].cases, second.doubts], [[], [], [], first.doubts]);
});
test("N3-3 the same without rules: anew is said for this call, and guessable comes from the new answers", async () => {
  const w = new Folder({ ids: TWELVE, files: [...twice("blind"), fileOf("rules", SIX), fileOf("rules", TIMES[1])] }), due = at(1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12);
  const rules = await w.run(), said = w.told[0], { notes, guessed } = await w.next({ call: "blind" });
  deepStrictEqual([said.anew, said.calls, rules.guessed, w.told[0].anew, notes, guessed], [[], 0, 1, due, [`guessable: ${TWELVE[2]}`], 12]);
});
test("N3-5 near miss: two old answers without rules, and the case is due with rules: anew is said only by the call without rules", async () => {
  const w = new Folder({ ids: SIX, files: [fileOf("blind", SIX, { old: true }), fileOf("blind", at(1, 2), { old: true })] });
  await w.run(); const first = w.told[0]; await w.next({ call: "blind" });
  deepStrictEqual([first.cases, first.anew, w.told[0].cases, w.told[0].anew], [SIX, [], at(1, 2), at(1, 2)]);
});
test("N8-1 two answers with frame in the folder, one a doubt and one right: the doubt stands, nothing is asked; with different content asks is there", async () => {
  const [one, two, three] = at(1, 2, 3), no = (line) => ({ ...RIGHT, deciding: [line] });
  const files = [fileOf("rules", [one, two], { says: { [one]: WRONG, [two]: no("N2") } }), fileOf("rules", [one, three]), fileOf("rules", [two])];
  files[2] = fileOf("rules", [two], { says: { [two]: no("D1") } });
  const w = new Folder({ ids: [one, two, three], files }), answer = await w.run(), eight = [files[0], files[2]].map(({ content }) => content.ask.slice(0, 8)).sort();
  deepStrictEqual([w.asked(), doubts(answer).sort(), answer.doubts.find((d) => d.case === two)?.asks, answer.reader[two]], [[], [`${one} other-answer`, `${two} other-line`].sort(), eight, []]);
});
test("N3-4 the name of a new file is taken, that of the first call or of the second, with rules or without: refused before the first call, nothing is said or paid, the file stays", async () => {
  const seen = [], wanted = [];
  for (const kind of ["rules", "blind"]) for (const ids of [SIX, SEVEN_EIGHT]) {
    const taken = fileOf(kind, ids);
    for (const entry of taken.content.answers) entry.inputSum = sha("another situation");
    const w = new Folder({ files: [taken] }), before = w.bytes(), { refused } = await outcome(() => w.run({ call: kind }));
    seen.push([refused, w.calls.length, w.told.length, w.touched(before), w.answerFiles()]);
    wanted.push([`already there with other content: ${taken.name}`, 0, 0, [], [taken.name]]);
  }
  deepStrictEqual(seen, wanted);
});

// ---- Files
test("M4-4 a new file: frame, and a name made of ask and frame; the same without rules", async () => {
  const w = await read({ ids: SIX }), names = w.answerFiles();
  deepStrictEqual(names, both(SIX).map(({ name }) => name).sort());
  deepStrictEqual(names.map((name) => { const { call: kind, ask, frame } = w.json(name); return [ask === askOf(kind, SIX), frame === frameOf(kind)]; }), [[true, true], [true, true]]);
});
test("D1-6 damaged: a frame that is no sum, a case twice in one file, an ask that does not come out, a name that does not fit: refused before the first call, nothing is said", async () => {
  const other = askOf("rules", SIX, { card: OTHER_CARD }), good = fileOf("rules", SIX), old = fileOf("rules", SIX, { old: true });
  const files = [
    fileOf("rules", SIX, { over: { frame: "abc" } }), fileOf("rules", SIX, { over: { frame: 5 } }),
    fileOf("rules", at(1, 2, 1)), fileOf("rules", at(1, 2, 1), { old: true }),
    fileOf("rules", SIX, { over: { ask: other } }),
    { ...good, name: good.name.replace(file8(good), good.content.ask.slice(0, 8)) }, { ...old, name: old.name.replace(file8(old), file8(good)) },
  ], seen = [];
  for (const file of files) { const w = new Folder({ ids: SIX, files: [file] }); const { refused } = await outcome(() => w.run()); seen.push([refused, w.calls.length, w.told.length, w.answerFiles()]); }
  deepStrictEqual(seen, files.map(({ name }) => [`answer damaged: ${name}`, 0, 0, [name]]));
});
test("D1-8 damaged: a file with the frame of today names another model, another effort or another call: refused before the first call, nothing is said", async () => {
  const files = [{ model: "model-other" }, { effort: "high" }, { call: "blind" }].map((over) => fileOf("rules", SIX, { over })), seen = [];
  for (const file of files) { const w = new Folder({ ids: SIX, files: [file] }); const { refused } = await outcome(() => w.run()); seen.push([refused, w.calls.length, w.told.length, w.answerFiles()]); }
  deepStrictEqual(seen, files.map(({ name }) => [`answer damaged: ${name}`, 0, 0, [name]]));
});
test("D1-7 near miss: a file of an earlier card, or with one changed situation: its ask cannot come out today, and it is not damaged", async () => {
  const w = new Folder({ ids: SIX, files: [fileOf("rules", SIX, { card: OTHER_CARD }), fileOf("blind", SIX, { texts: changed(SIX[2]) })] });
  const { answered, guessed } = await w.run();
  deepStrictEqual([w.asked(), answered, guessed], [[call("rules", SIX)], 6, 5]);
});
const setName = (files, cases) => `doubts-${sha([...files.flatMap((file) => file.content.answers.map((one) => `${file.content.call} ${one.case} ${file8(file)}`)).sort(), ...cases.map((c) => sha(JSON.stringify(c))).sort()].join("\n")).slice(0, 8)}.json`;
test("M3-9 the file of the doubts: its name from what counts and the cases, with files of 1.1 and of 1.0; a second one after the calls without rules", async () => {
  const w = new Folder({ ids: SIX, says: { [`${SIX[0]}/blind`]: { verdict: "deny" } } }), [rules, blind] = both(SIX), sameNames = (names) => [...names].sort();
  await w.run(); const first = w.doubtFiles(); await w.next({ call: "blind" });
  const old = both(SIX, { old: true }), o = new Folder({ ids: SIX, files: old }); await o.run();
  deepStrictEqual([first, w.doubtFiles(), o.doubtFiles()], [[setName([rules], w.cases)], sameNames([setName([rules], w.cases), setName([rules, blind], w.cases)]), [setName(old, o.cases)]]);
  const { notes, guessed, answered, cases, spent } = w.json(setName([rules, blind], w.cases));
  deepStrictEqual([notes, guessed, answered, cases, spent, w.json(first[0]).guessed], [[`guessable: ${SIX[0]}`], 6, 6, 6, { in: 30, out: 10 }, 0]);
});
test("M3-10 spent: each file with at least one answer that counts, once; one with none is left out", async () => {
  const files = [fileOf("rules", SIX, { tokens: { in: 100, out: 1 } }), fileOf("rules", SEVEN_EIGHT, { card: OTHER_CARD, tokens: { in: 1000, out: 2 } })], w = new Folder({ files, texts: changed(SIX[2]) });
  const { tokens } = await w.run(), [name] = w.doubtFiles();
  deepStrictEqual([w.asked(), w.json(name).spent, tokens], [[call("rules", at(3, 7, 8))], { in: 115, out: 6 }, { in: 1115, out: 8 }]);
});
test("N5-8 calls without rules that the limit or two failures end: no doubt, no second file of doubts, guessed says how many", async () => {
  const seen = [];
  for (const [more, fails] of [[{ limit: 61 }, []], [{}, [2, 3]]]) { const w = new Folder(); await w.run(); Object.assign(w, { calls: [], fails }); const { stopped, guessed, answered, doubts: open } = await w.run({ call: "blind", ...more }); seen.push([stopped, guessed, answered, open, w.doubtFiles().length]); }
  deepStrictEqual(seen, [["limit of tokens", 6, 8, [], 1], ["failed calls", 6, 8, [], 1]]);
});

// ---- What is said before the first call
test("T1-1 said once in every run, before the first call, also when nothing is due", async () => {
  const w = new Folder(); await w.run(); const first = w.told; await w.next(); const second = w.told; await w.next({ call: "blind" });
  deepStrictEqual([first, second, w.told], [[{ call: "rules", calls: 2, cases: EIGHT, of: 8, big: 0, anew: [], before: 0 }], [{ call: "rules", calls: 0, cases: [], of: 8, big: 20, anew: [], before: 0 }], [{ call: "blind", calls: 2, cases: EIGHT, of: 8, big: 20, anew: [], before: 0 }]]);
});
test("T1-2 said also when the limit then stops the first call; big is the biggest call so far, also of an answer that no longer counts", async () => {
  const w = new Folder({ files: [fileOf("rules", SIX, { card: OTHER_CARD, tokens: { in: 70, out: 7 } })] }), { stopped } = await w.run({ limit: 100 });
  deepStrictEqual([stopped, w.calls.length, w.told], ["limit of tokens", 0, [{ call: "rules", calls: 2, cases: EIGHT, of: 8, big: 77, anew: [], before: 0 }]]);
});
test("T1-3 after an error before the first call nothing is said; left out, tell is not needed", async () => {
  const seen = [];
  for (const more of [{ limit: 0 }, { writerModel: MODEL }, { cardText: "M3. No form." }, { inputOf: (c) => ({ file: c.id }) }]) { const w = new Folder(); const { refused } = await outcome(() => w.run(more)); seen.push([typeof refused, w.told.length]); }
  const spoiled = new Folder(); spoiled.beside("write/001.json", ""); spoiled.spoil("write/001.json", "{");
  const { refused } = await outcome(() => spoiled.run()); seen.push([typeof refused, spoiled.told.length]);
  const { answered } = await new Folder().run({ tell: undefined });
  deepStrictEqual([seen, answered], [Array.from({ length: 5 }, () => ["string", 0]), 8]);
});
void World; void formCard;
