// Tests of `state` 1.1: one note for two answers, cases nobody has tried without the rules, and which saved answer counts. Written from card.md and interface.md only.
// Run in this folder: SUBJECT=<path of state.mjs> node --test
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { EARLIER_CARD, ID, PAIRS, RISK, answer, doubtsOf, find, frameOf, good, kindsOf, load, loadPlaces, loadReader, none, note, readerAnswer, sha, short, sumOfCase, told, whole } from "./state.help.mjs";

const program = await load(), { asksOf } = await loadReader();
await loadPlaces(); // the folders of `whole` need it
const state = (x) => told(() => program.stateOf(x));
const is = (x, word, ...kinds) => deepStrictEqual(short(state(x)), { state: word, kinds });
const byDefault = (over) => good({ asksOf, ...over });
const entries = (x, kind) => (state(x)?.against ?? []).filter((entry) => entry.kind === kind);
const idsOf = (x, kind) => entries(x, kind).map((entry) => entry.case);
const TRY = "not tried whether it can be guessed", ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(ID);

// ---- one note never closes two doubts (N1)
const A = "0a1b2c3d", B = "4e5f6a7b", C = "8c9d0e1f";
// the second reader tells of one doubt that comes from several answers; notes: the reasons of the `settled` notes, each read by somebody else
const several = (asks, reasons, { readers = true, kind = "two-readings", about = kind } = {}) => good({
  before: (x) => {
    x.doubtsOf = (all) => ({ ...doubtsOf(all), doubts: [{ case: ID(3), kind, ...(asks ? { asks } : {}) }] });
    for (const reason of reasons) x.notes.push(note("settled", `${ID(3)}/${about}`, { reason, sha256: sumOfCase(find(x, 3)) }), ...(readers ? [note("read", `${ID(3)}/${about}`, { by: "Berta", sha256: sha(reason) })] : []));
  },
});
const open = (x, ...signs) => {
  const { state: word, against } = state(x) ?? {}, list = (against ?? []).filter((entry) => entry.kind === "doubt open"), [one] = list;
  deepStrictEqual({ word, kinds: kindsOf(against), number: list.length, case: one?.case, begins: one?.what.startsWith("not settled: "), named: signs.filter((sign) => one?.what.includes(sign)) }, { word: "RED", kinds: ["doubt open"], number: 1, case: ID(3), begins: true, named: signs });
};
test("G1-1 one kind of doubt from two answers, a read note without their signs: open, and what names both", () => open(several([A, B], ["The key is right, the line says so."]), A, B));
test("G1-2 the note names only one of the two answers, the first or the second: open", () => { for (const one of [A, B]) open(several([A, B], [`${one}: the key is right.`]), A, B); });
test("G1-3 the note names both answers, and somebody else has read it: GREEN", () => is(several([A, B], [`${A} and ${B}: the key is right in both.`]), "GREEN"));
test("G1-4 two notes, each names one of the two answers: open, because only the newest counts", () => open(several([A, B], [`${A}: the key is right.`, `${B}: the key is right.`]), A, B));
test("G1-5 three answers, the note names two of them: open; all three: GREEN", () => { open(several([A, B, C], [`${A}, ${C}: right.`]), A, B, C); is(several([A, B, C], [`${C} ${B} ${A}: right.`]), "GREEN"); });
test("G1-6 no note at all: open, and what names both answers", () => open(several([A, B], []), A, B));
test("G1-7 the note names both answers, but nobody else has read it: open", () => open(several([A, B], [`${A} and ${B}: right.`], { readers: false }), A, B));
test("G1-8 the note names both answers, but it settles another kind of doubt: open", () => open(several([A, B], [`${A} and ${B}: right.`], { about: "other-answer" }), A, B));
test("G1-9 only the first seven signs of an answer stand in the note: open", () => open(several([A, B], [`${A} and ${B.slice(0, 7)}: right.`]), A, B));
test("G1-10 near miss: a doubt without asks needs no signs in its note: GREEN", () => is(several(null, ["The key is right."]), "GREEN"));

// ---- the same with saved files, and the program's own `doubtsOf`
const again = (x, n, call, over = {}) => readerAnswer(x.node, find(x, n), call, { file: "again", ...over });
const RULES3 = 4, BLIND3 = 5; // where the answers to case 3 stand
const saying = (x, words) => ({ ...x.readerAnswers[RULES3].answer, ...words });
const settledFor = (x, kind, reason) => [note("settled", `${ID(3)}/${kind}`, { reason, sha256: sumOfCase(find(x, 3)) }), note("read", `${ID(3)}/${kind}`, { by: "Berta", sha256: sha(reason) })];
const twoWhys = (reasonOf) => {
  const build = (reason) => byDefault({ before: (x) => {
    x.readerAnswers.push(again(x, 3, "rules", { answer: saying(x, { twoReadings: true, why: "The end may be open." }) }));
    x.readerAnswers[RULES3].answer = saying(x, { twoReadings: true, why: "The beginning may be open." });
    if (reason) x.notes.push(...settledFor(x, "two-readings", reason));
  } });
  const signs = build().readerAnswers.filter((file) => file.call === "rules" && file.answers.some((one) => one.case === ID(3))).map((file) => file.ask.slice(0, 8));
  return { signs, x: build(reasonOf(signs)) };
};
test("G2-1 two files, the same kind of doubt, different content, one note without signs: open, and what names both files", () => { const { signs, x } = twoWhys(() => "The key is right."); deepStrictEqual(new Set(signs).size, 2); open(x, ...signs); });
test("G2-2 the same, the note names one of them: open", () => { for (const i of [0, 1]) { const { signs, x } = twoWhys((two) => `${two[i]}: the key is right.`); open(x, ...signs); } });
test("G2-3 the same, the note names both: GREEN", () => is(twoWhys((two) => `${two.join(" and ")}: the key is right.`).x, "GREEN"));
test("G2-4 two answers count, one has a doubt and one is right, whichever came first: the doubt is open", () => {
  const seen = [false, true].map((first) => short(state(byDefault({ before: (x) => { x.readerAnswers.push(again(x, 3, "rules", { answer: saying(x, { twoReadings: !first }) })); x.readerAnswers[RULES3].answer = saying(x, { twoReadings: first }); } }))));
  deepStrictEqual(seen, [{ state: "RED", kinds: ["doubt open"] }, { state: "RED", kinds: ["doubt open"] }]);
});
test("G2-5 near miss: two answers count, only one has the doubt, and an ordinary read note settles it: GREEN", () => is(byDefault({ before: (x) => { x.readerAnswers.push(again(x, 3, "rules", { answer: saying(x, { twoReadings: true }) })); x.notes.push(...settledFor(x, "two-readings", "The key is right.")); } }), "GREEN"));
test("G2-6 two answers name different lines: a line that only one names fills no place", () => is(byDefault({ cases: (list) => { list[2].places.push("line/M1/plain"); return list; }, before: (x) => {
  x.readerAnswers.push(again(x, 3, "rules", { answer: saying(x, { deciding: ["M1"] }) })); x.readerAnswers[RULES3].answer = saying(x, { deciding: ["M2"] });
} }), "RED", "place claimed"));

// ---- a case that nobody has tried without the rules (N1)
test("G3-1 one case without an answer without rules: RED, one entry with these words", () => deepStrictEqual([state(byDefault({ before: (x) => x.readerAnswers.splice(BLIND3, 1) }))].map(({ state: word, exit, against }) => ({ word, exit, against })), [{ word: "RED", exit: 1, against: [{ kind: "not guessed yet", what: TRY, case: ID(3), place: null }] }]));
test("G3-2 everything is read, run and right, and nobody has tried without the rules: RED, one entry for each case", () => {
  const x = byDefault({ before: (y) => { y.readerAnswers = y.readerAnswers.filter((one) => one.call === "rules"); } });
  deepStrictEqual([short(state(x)), idsOf(x, "not guessed yet")], [{ state: "RED", kinds: ["not guessed yet"] }, ALL]);
});
test("G3-3 the same before anything has run: RED, not NOT RUN YET", () => is(byDefault({ ...none, before: (x) => { x.readerAnswers = x.readerAnswers.filter((one) => one.call === "rules"); } }), "RED", "not guessed yet"));
test("G3-4 no note settles it", () => is(byDefault({ before: (x) => {
  x.readerAnswers.splice(BLIND3, 1);
  for (const kind of ["not guessed yet", "guessable", "not read", "no-answer"]) x.notes.push(...settledFor(x, kind, TRY));
} }), "RED", "not guessed yet"));
test("G3-5 neither with rules nor without: both are told, each once", () => {
  const x = byDefault({ before: (y) => y.readerAnswers.splice(RULES3, 2) });
  deepStrictEqual([kindsOf(state(x)?.against), idsOf(x, "doubt open"), idsOf(x, "not guessed yet"), entries(x, "doubt open")[0]?.what.includes("not read")], [["place claimed", "doubt open", "not guessed yet"], [ID(3)], [ID(3)], true]);
});
test("G3-6 the answer without rules came and cannot be read: it was tried, GREEN", () => is(byDefault({ before: (x) => { x.readerAnswers[BLIND3].answer = null; } }), "GREEN"));
test("G3-7 the answer without rules hits the key: guessable, no bar, GREEN", () => is(byDefault({ before: (x) => { for (const one of x.readerAnswers) if (one.call === "blind") one.answer = { choice: "errand" }; } }), "GREEN"));
test("G3-8 what the second reader names as not tried is told, with one that is handed in too", () => {
  const x = good({ after: (y) => { y.doubtsOf = (all) => ({ ...doubtsOf(all), unguessed: [ID(9), ID(4)] }); } });
  deepStrictEqual([short(state(x)), idsOf(x, "not guessed yet")], [{ state: "RED", kinds: ["not guessed yet"] }, [ID(4), ID(9)]]);
});
test("G3-9 in the report a held-out case is only a number", () => {
  const report = told(() => program.reportOf(state(byDefault({ before: (x) => { x.readerAnswers = x.readerAnswers.filter((one) => one.call === "rules" || ![2, 3, 4].map(ID).includes(one.case)); } }))));
  deepStrictEqual([report?.against, report?.hidden, [ID(2), ID(4)].filter((id) => JSON.stringify(report).includes(id))], [[{ kind: "not guessed yet", what: TRY, case: ID(3), place: null }], [{ kind: "not guessed yet", number: 2 }], []]);
});
test("G3-10 the same from the folders: RED, not guessed yet", () => deepStrictEqual(short(whole(program, byDefault({ before: (x) => x.readerAnswers.splice(BLIND3, 1) }))), { state: "RED", kinds: ["not guessed yet"] }));

// ---- which saved answer counts
test("G4-1 another rule text on the card: nothing is read with rules, but the answers without rules go on counting", () => is(byDefault({ reader: { cardText: EARLIER_CARD } }), "RED", "place claimed", "doubt open"));
test("G4-2 another model of the reader: neither counts", () => is(byDefault({ reader: { model: "model-c" } }), "RED", "place claimed", "doubt open", "not guessed yet"));
test("G4-3 the answer counts for its case, whichever others stood in the same call: each in a file of its own, or one by itself", () => {
  is(byDefault({ before: (x) => { for (const one of x.readerAnswers) one.file = one.case; } }), "GREEN");
  is(byDefault({ before: (x) => { x.readerAnswers[RULES3].file = "alone"; x.readerAnswers[BLIND3].file = "alone"; } }), "GREEN");
});
const asOld = (x) => { for (const one of x.readerAnswers) one.old = true; };
test("G4-4 all files are those of 1.0, and nothing has changed: GREEN, from the folders too", () => { is(byDefault({ before: asOld }), "GREEN"); deepStrictEqual(short(whole(program, byDefault({ before: asOld }))), { state: "GREEN", kinds: [] }); });
test("G4-5 a file of 1.0 with one changed situation: none of its cases is read, those of the other file are", () => {
  const x = byDefault({ before: (y) => { asOld(y); y.readerAnswers[RULES3].inputSum = sha("an earlier situation"); } }), group = asksOf({ cardText: x.cardText, cases: x.cases, inputOf: x.node.inputOf, model: x.readerModel }).find((one) => one.call === "rules" && one.cases.includes(ID(3))).cases;
  deepStrictEqual([idsOf(x, "doubt open"), idsOf(x, "not guessed yet"), group.length < 10], [[...group].sort(), [], true]);
});
test("G4-6 two files of 1.0 answer one case: neither counts, the case is not read", () => {
  const x = byDefault({ before: (y) => { asOld(y); y.readerAnswers.push(again(y, 3, "rules", { old: true })); } });
  deepStrictEqual([idsOf(x, "doubt open"), entries(x, "doubt open")[0]?.what.includes("not read")], [[ID(3)], true]);
});
test("G4-7 beside an answer of 1.1 those of 1.0 say nothing: an old doubt is gone, a new one stands", () => {
  const seen = [false, true].map((fresh) => short(state(byDefault({ before: (x) => { asOld(x); x.readerAnswers.push(again(x, 3, "rules", { answer: saying(x, { twoReadings: fresh }) })); x.readerAnswers[RULES3].answer = saying(x, { twoReadings: !fresh }); } }))));
  deepStrictEqual(seen, [{ state: "GREEN", kinds: [] }, { state: "RED", kinds: ["doubt open"] }]);
});
test("G4-8 case 1 gets the situation of case 3: the answer to 3 does not count for 1", () => {
  const x = byDefault();
  x.cases = x.cases.map((c) => (c.id === ID(1) ? { ...c, order: { ...find(x, 3).order } } : c));
  deepStrictEqual([idsOf(x, "doubt open"), idsOf(x, "not guessed yet")], [[ID(1)], [ID(1)]]);
});

// ---- a damaged file (D1): RED with `file`, and the line does not see its name
const damaged = (alter, before = () => {}) => { const x = byDefault({ before }); alter(x.readerAnswers.find((file) => file.call === "rules" && file.answers.some((one) => one.case === ID(3)))); return x; };
const BROKEN = {
  "its frame is no sha256": () => damaged((file) => { file.frame = "abc"; }),
  "one case stands in it twice": () => damaged((file) => { file.answers.push(structuredClone(file.answers[0])); }),
  "its ask does not come out": () => damaged((file) => { file.ask = sha("another question"); }),
  "it names another model than its frame": () => damaged((file) => { file.model = "model-c"; }),
};
for (const name of Object.keys(BROKEN)) test(`G5-1 a saved answer is damaged, RED with file, and in the report only a number: ${name}`, () => {
  const x = BROKEN[name](), got = state(x), report = told(() => program.reportOf(got));
  deepStrictEqual([got?.state, kindsOf(got?.against).includes("file"), kindsOf(report?.against).includes("file"), report?.hidden?.find((one) => one.kind === "file")?.number], ["RED", true, false, 1]);
});
test("G5-2 near miss: files of an earlier card lie beside the present ones, nothing is damaged: GREEN", () => is(byDefault({ before: (x) => x.readerAnswers.push(again(x, 3, "rules", { frame: frameOf("rules", { cardText: EARLIER_CARD }) })) }), "GREEN"));
void answer;

// ---- the order does not ask whether the cases can be guessed (1.2): nothing stands against the set, one line stands beside it
const LINE = "whether the cases can be guessed: not tried";
const quiet = (over = {}) => { const x = byDefault(over); delete x.tryGuessing; return x; };
const noBlind = (x) => { x.readerAnswers = x.readerAnswers.filter((one) => one.call === "rules"); };
const lines = (list) => list?.filter((text) => text.includes("guess"));
test("G6-1 nobody has tried and the order does not ask: GREEN, one line directly after that on risk, in the result and in the report", () => {
  const got = state(quiet({ before: noBlind })), all = ["not tried against a spoiled node text", PAIRS, RISK, LINE];
  deepStrictEqual([short(got), got?.exit, got?.beside, told(() => program.reportOf(got))?.beside], [{ state: "GREEN", kinds: [] }, 0, all, all]);
});
test("G6-2 three of ten have no answer without rules: the line says so and names no case", () => {
  const got = state(quiet({ before: (x) => { x.readerAnswers = x.readerAnswers.filter((one) => one.call === "rules" || ![2, 3, 4].map(ID).includes(one.case)); } }));
  deepStrictEqual([short(got), lines(got?.beside)], [{ state: "GREEN", kinds: [] }, [`${LINE} for 3 of 10 cases`]]);
});
test("G6-3 a set begun with 1.1, every case was tried: the paid answers count, GREEN, and no line", () => {
  const got = state(quiet());
  deepStrictEqual([short(got), lines(got?.beside)], [{ state: "GREEN", kinds: [] }, []]);
});
test("G6-4 the order asks for it: RED as before, and the line does not stand there as well", () => {
  const got = state(byDefault({ before: noBlind }));
  deepStrictEqual([short(got), idsOf(byDefault({ before: noBlind }), "not guessed yet"), lines(got?.beside)], [{ state: "RED", kinds: ["not guessed yet"] }, ALL, []]);
});
test("G6-5 before anything has run: NOT RUN YET, no longer RED", () => is(quiet({ ...none, before: noBlind }), "NOT RUN YET"));
test("G6-9 the line stands beside NOT RUN YET and beside RED too", () => {
  const seen = [quiet({ ...none, before: noBlind }), quiet({ before: (x) => { x.readerAnswers[RULES3].answer = saying(x, { twoReadings: true }); noBlind(x); } })].map(state);
  deepStrictEqual(seen.map((got) => [got?.state, lines(got?.beside)]), [["NOT RUN YET", [LINE]], ["RED", [LINE]]]);
});
test("G6-6 each kind of doubt is found just as well without the answers without rules", () => {
  const spoil = { "other-answer": { choice: "thanks" }, "other-line": { deciding: ["N1"] }, "two-readings": { twoReadings: true } };
  const seen = Object.values(spoil).map((words) => [quiet, byDefault].map((make) => state(make({ before: (x) => { x.readerAnswers[RULES3].answer = saying(x, words); if (make === quiet) noBlind(x); } }))?.against));
  deepStrictEqual([seen.map(([one, other]) => JSON.stringify(one) === JSON.stringify(other)), seen.map(([one]) => one?.filter((entry) => entry.kind === "doubt open").map((entry) => [entry.what, entry.case]))], [[true, true, true], Object.keys(spoil).map((kind) => [[kind, ID(3)]])]);
});
test("G6-7 the same from the folders: no field and `false` are GREEN with the line, `true` is RED", () => {
  const from = (value) => { const x = byDefault({ before: noBlind }); x.tryGuessing = value; const got = whole(program, x); return [got?.state, lines(got?.beside)]; };
  deepStrictEqual([undefined, false, true].map(from), [["GREEN", [LINE]], ["GREEN", [LINE]], ["RED", []]]);
});
test("G6-8 another value in the order is an error, never read as yes or no", () => {
  const from = (value) => { const x = byDefault(); x.tryGuessing = value; return whole(program, x, undefined, ({ orderFile, closedFile }) => told(() => program.readFolders({ orderFile, closed: closedFile })))?.error; };
  deepStrictEqual(["true", 1, 0, null, [], {}].map(from), Array(6).fill("order not as agreed: tryGuessing"));
});
