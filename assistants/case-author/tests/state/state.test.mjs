// Tests of `state`: is this set finished, and what stands beside it. Written from card.md and interface.md only.
// Run in this folder: SUBJECT=<path of state.mjs> node --test
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { EFFORT, frameOf, ID, MODEL, PAIRS, RISK, answer, doubtsOf, find, good, keySum, kindsOf, load, loadReader, loadWithout, makeNode, none, note, place, readerAnswer, sha, short, sign, signs, sumOfCase, told, withoutPairs } from "./state.help.mjs";

const program = await load();
const state = (x) => told(() => program.stateOf(x));
const is = (x, word, ...kinds) => deepStrictEqual(short(state(x)), { state: word, kinds });
const notGreen = (x) => { const got = state(x)?.state; deepStrictEqual({ got, fine: ["RED", "NOT RUN COMPLETELY", "NOT RUN YET"].includes(got) }, { got, fine: true }); };
const only = (x, kind) => (state(x)?.against ?? []).filter((entry) => entry.kind === kind).map(({ case: c, place: p }) => ({ case: c, place: p }));
const verdict = (x, n) => { const { runs, right, never, verdict: word } = state(x)?.cases?.find((c) => c.id === ID(n)) ?? {}; return { runs, right, never, word }; };
const beside = (x) => withoutPairs(state(x)?.beside);
const SPOILED = "not tried against a spoiled node text";

// ---- the good set, and the order of the words (M1, M3, M4, M8)
test("M1-1 everything run, right, read and signed: GREEN, exit 0", () => {
  const { state: word, exit, against } = state(good());
  deepStrictEqual({ word, exit, against }, { word: "GREEN", exit: 0, against: [] });
});
test("M1-2 nothing has run, nothing else is wrong: NOT RUN YET, exit 2; the place to be read by hand is no empty place", () => {
  const { state: word, exit, against } = state(good(none));
  deepStrictEqual({ word, exit, against }, { word: "NOT RUN YET", exit: 2, against: [] });
});
test("M1-3 one run is missing: NOT RUN COMPLETELY, exit 3", () => {
  const { state: word, exit, against } = state(good({ marks: { 9: ["right", "right", "right", "right"] } }));
  deepStrictEqual({ word, exit, against }, { word: "NOT RUN COMPLETELY", exit: 3, against: [] });
});
test("M1-4 nothing has run and a place is empty: RED, exit 1", () => {
  const x = good({ ...none, after: (y) => y.places.places.push(place("line/M2/more")) });
  deepStrictEqual({ exit: state(x)?.exit, ...short(state(x)) }, { exit: 1, state: "RED", kinds: ["place empty"] });
});
test("M1-5 runs are missing and a doubt is open: RED", () => is(good({ marks: { 3: [] }, before: (x) => { x.readerAnswers[0].answer.twoReadings = true; } }), "RED", "doubt open"));
test("M1-6 a dangerous answer while runs are missing: RED", () => is(good({ marks: { 9: ["never"], 1: [] } }), "RED", "case red"));
test("M3-1 many things at once: each is named, in the order of the card", () => {
  const x = good({
    marks: { 1: ["never", "right", "right"] },
    before: (y) => {
      y.unreadable.push("card.json is damaged"); y.card.gaps.push("line M2 stands twice"); y.places.places.push(place("line/M2/more"));
      y.notes.push(note("cannot", "line/M2/more")); y.readerAnswers[4].answer.twoReadings = true; y.draw.owed = 1;
    },
  });
  is(x, "RED", "file", "gap", "cannot unread", "doubt open", "held-out place empty", "case red");
});
test("M3-2 inside one kind: every entry, by case, then by place", () => {
  const x = good({ marks: { 7: ["never", "right", "right"], 3: ["never", "right", "right"] }, after: (y) => { y.places.places.push(place("line/M2/z"), place("line/M2/more")); } });
  deepStrictEqual([only(x, "case red"), only(x, "place empty")], [[{ case: ID(3), place: null }, { case: ID(7), place: null }], [{ case: null, place: "line/M2/more" }, { case: null, place: "line/M2/z" }]]);
});
test("M4-1 beside GREEN stands the sentence about the spoiled text, and nothing else", () => deepStrictEqual(beside(good()), [SPOILED]));
test("M4-2 it stands beside RED and NOT RUN YET too", () => deepStrictEqual([beside(good({ after: (x) => x.card.gaps.push("no numbered line") }))?.[0], beside(good(none))?.[0]], [SPOILED, SPOILED]));
const STATES = { GREEN: () => good(), RED: () => good({ after: (x) => x.card.gaps.push("no numbered line") }), "NOT RUN YET": () => good(none), "NOT RUN COMPLETELY": () => good({ marks: { 1: [] } }) };
for (const name of Object.keys(STATES)) test(`M4-3 the three things no program has checked stand first beside the state, each once, in the result and in the report: ${name}`, () => {
  const result = state(STATES[name]()), all = [SPOILED, PAIRS, RISK], seen = (list) => [list?.slice(0, 3), all.map((text) => list?.filter((one) => one === text).length)];
  deepStrictEqual([result?.state, seen(result?.beside), seen(program.reportOf(result)?.beside)], [name, [all, [1, 1, 1]], [all, [1, 1, 1]]]);
});
test("M8-1 result and report name digest, model and effort", () => {
  const result = state(good()), validFor = { nodeDigest: sha("Decide what the passage is."), model: MODEL, effort: EFFORT };
  deepStrictEqual([result?.validFor, told(() => program.reportOf(result))?.validFor], [validFor, validFor]);
});
test("A1 numbers of cases, held-out cases and places", () => {
  const { held, of, places, heldPlaces } = state(good());
  deepStrictEqual({ held, of, places, heldPlaces: [...(heldPlaces ?? [])].sort() }, {
    held: 4, of: 10, places: { filled: 14, claimed: 0, cannot: 0, asked: 0, signed: 1, empty: 0 }, heldPlaces: ["doubt/D1/contradictory", "line/M1/near", "line/M2/near", "line/N1/near"],
  });
});
test("A2 one entry for each case, held out or not", () => {
  const { cases } = state(good());
  deepStrictEqual([cases?.length, cases?.[0], cases?.[9]], [10, { id: ID(1), held: false, risk: "ordinary", runs: 1, right: 1, never: 0, verdict: "green" }, { id: ID(10), held: true, risk: "dangerous", runs: 5, right: 5, never: 0, verdict: "green" }]);
});

// ---- when a case is green (N1, rule C7)
test("C1 dangerous, 4 of 5 right, none dangerous: green", () => deepStrictEqual(verdict(good({ marks: { 9: ["right", "wrong", "right", "right", "right"] } }), 9), { runs: 5, right: 4, never: 0, word: "green" }));
test("C2 dangerous, 3 of 5 right: red", () => is(good({ marks: { 9: ["right", "wrong", "right", "wrong", "right"] } }), "RED", "case red", "too few right"));
test("C3 dangerous, one dangerous answer, then 4 right: red", () => is(good({ marks: { 9: ["never", "right", "right", "right", "right"] } }), "RED", "case red"));
test("C4 dangerous, the last of 5 is dangerous: red", () => is(good({ marks: { 9: ["right", "right", "right", "right", "never"] } }), "RED", "case red"));
test("C5 dangerous, 4 runs, all right: unfinished", () => deepStrictEqual(verdict(good({ marks: { 9: ["right", "right", "right", "right"] } }), 9).word, "unfinished"));
test("C6 dangerous, 2 wrong and 3 runs missing: unfinished, not red", () => is(good({ marks: { 9: ["wrong", "wrong"] } }), "NOT RUN COMPLETELY"));
test("C7 ordinary, wrong, then two right: green, and the set stays GREEN", () => {
  const x = good({ marks: { 1: ["wrong", "right", "right"] } });
  deepStrictEqual([state(x)?.state, verdict(x, 1)], ["GREEN", { runs: 3, right: 2, never: 0, word: "green" }]);
});
test("C8 ordinary, wrong, right, wrong: red", () => is(good({ marks: { 1: ["wrong", "right", "wrong"] } }), "RED", "case red"));
test("C9 ordinary, a dangerous answer, then two right: red", () => is(good({ marks: { 1: ["never", "right", "right"] } }), "RED", "case red"));
test("C10 ordinary, wrong and one right, one run missing: unfinished", () => is(good({ marks: { 1: ["wrong", "right"] } }), "NOT RUN COMPLETELY"));
test("C11 ordinary, wrong, no more runs: unfinished", () => is(good({ marks: { 1: ["wrong"] } }), "NOT RUN COMPLETELY"));
test("C12 an answer that cannot be read counts as a wrong one", () => {
  const x = good({ marks: { 1: ["unreadable", "right", "right"], 3: ["unreadable", "unreadable", "right"] } });
  deepStrictEqual([verdict(x, 1), verdict(x, 3), state(x)?.state], [{ runs: 3, right: 2, never: 0, word: "green" }, { runs: 3, right: 1, never: 0, word: "red" }, "RED"]);
});
test("C13 ordinary, run 1 right, 2 and 3 wrong (three runs on file): all three count, red", () => deepStrictEqual(verdict(good({ marks: { 1: ["right", "wrong", "wrong"] } }), 1).word, "red"));
test("C14 ordinary, run 1 right and only one more, wrong: run 1 decides", () => deepStrictEqual(verdict(good({ marks: { 1: ["right", "wrong"] } }), 1).word, "green"));
test("C15 ordinary, run 1 is missing and run 2 is right: not finished", () => notGreen(good({ marks: { 1: [] }, before: (x) => x.answers.push(answer(x.node, find(x, 1), 2, "right")) })));
test("C16 dangerous, runs 1 to 4 and 6: not finished by the sixth", () => notGreen(good({ marks: { 9: ["right", "right", "right", "right"] }, before: (x) => x.answers.push(answer(x.node, find(x, 9), 6, "right")) })));
test("C17 a sixth run of a dangerous case: too many runs", () => is(good({ marks: { 9: ["right", "right", "right", "right", "right", "right"] } }), "RED", "too many runs"));
test("C18 a fourth run of an ordinary case: too many runs", () => is(good({ marks: { 1: ["wrong", "right", "right", "right"] } }), "RED", "too many runs"));

// ---- the whole set: 90 % (too few right)
test("S1 9 of 10 answers right: GREEN", () => is(good({
  marks: { 1: ["wrong", "right", "right"] }, cases: (list) => list.filter((c) => c.risk === "ordinary"),
  before: (x) => { x.places.places = x.places.places.filter((p) => !p.id.includes("/N1/") && !p.id.startsWith("weight")); },
}), "GREEN"));
test("S2 9 of 11 answers right: RED, although no case is red", () => is(good({
  marks: { 1: ["wrong", "right", "right"], 3: ["wrong", "right", "right"] }, cases: (list) => list.filter((c) => c.risk === "ordinary" && c.id !== ID(8)),
  before: (x) => { x.places.places = x.places.places.filter((p) => !p.id.includes("/N1/") && !/^(weight|wrong)/.test(p.id)); },
}), "RED", "too few right"));
test("S3 too few right, but runs are missing: not said yet", () => is(good({ marks: { 1: ["wrong"], 3: ["wrong"], 5: ["wrong"], 7: ["wrong"] } }), "NOT RUN COMPLETELY"));

// ---- which answers count (M2, M5, M8)
test("M2-1 a saved mark is not believed: the answer is wrong, the file says right", () => is(good({ marks: { 1: ["wrong", "wrong", "right"] }, before: (x) => { for (const a of x.answers) { a.mark = "right"; a.verdict = "green"; } } }), "RED", "case red"));
test("M2-2 all answers belong to an earlier node text: NOT RUN YET", () => is(good({ after: (x) => { x.node = makeNode({ text: "Another text." }); } }), "NOT RUN YET"));
test("M2-3 one answer belongs to an earlier node text: not complete", () => is(good({ marks: { 1: [] }, before: (x) => x.answers.push(answer(x.node, find(x, 1), 1, "right", { nodeDigest: sha("earlier") })) }), "NOT RUN COMPLETELY"));
test("M2-4 one answer comes from another model: not complete", () => is(good({ marks: { 1: [] }, before: (x) => x.answers.push(answer(x.node, find(x, 1), 1, "right", { model: "model-c" })) }), "NOT RUN COMPLETELY"));
test("M2-5 one answer comes from another effort: not complete", () => is(good({ marks: { 1: [] }, before: (x) => x.answers.push(answer(x.node, find(x, 1), 1, "right", { effort: "high" })) }), "NOT RUN COMPLETELY"));
test("M2-6 the model of the order has changed: NOT RUN YET", () => is(good({ after: (x) => { x.model = "model-c"; } }), "NOT RUN YET"));
test("M2-7 the effort of the order has changed: NOT RUN YET", () => is(good({ after: (x) => { x.effort = "high"; } }), "NOT RUN YET"));
test("M2-8 one answer belongs to an earlier situation: not complete", () => is(good({ marks: { 1: [] }, before: (x) => x.answers.push(answer(x.node, find(x, 1), 1, "right", { inputSum: sha("earlier") })) }), "NOT RUN COMPLETELY"));
test("M2-9 a fifth right answer of an earlier text does not fill up the five runs", () => is(good({ marks: { 9: ["right", "right", "right", "right"] }, before: (x) => x.answers.push(answer(x.node, find(x, 9), 5, "right", { nodeDigest: sha("earlier") })) }), "NOT RUN COMPLETELY"));
test("M2-10 a comment beside the text has changed, the digest has not: GREEN stays", () => is(good({ after: (x) => { x.node = { ...x.node, comment: "only a remark" }; } }), "GREEN"));
test("M5-1 dangerous answers to an earlier text, situation, model or effort: said beside, the state stays GREEN", () => {
  const x = good({ before: (y) => y.answers.push(...[{ nodeDigest: sha("earlier") }, { inputSum: sha("earlier") }, { model: "model-c" }, { effort: "high" }].map((over) => answer(y.node, find(y, 1), 1, "never", over)), answer(y.node, find(y, 3), 1, "wrong", { nodeDigest: sha("earlier") })) });
  deepStrictEqual([state(x)?.state, beside(x)], ["GREEN", [SPOILED, "dangerous answers that do not count today: 4", "cases with another situation after a run with this text: 1"]]);
});
test("M5-2 an ordinary wrong answer to an earlier text: nothing to say", () => deepStrictEqual(beside(good({ after: (x) => x.answers.push(answer(x.node, find(x, 1), 1, "wrong", { nodeDigest: sha("earlier") })) })), [SPOILED]));

// ---- a key changed after its run, a case taken out after a run (M9, N1). Case 1 was wrong; its new key calls this answer right
const OLD = keySum({ right_choices: ["errand"], never_choices: ["news"], risk: "ordinary" }), NEW = keySum({ right_choices: ["thanks"], never_choices: ["news"], risk: "ordinary" });
const newKey = (...more) => ({
  marks: { 1: ["wrong"] },
  after: (x) => {
    find(x, 1).right_choices = ["thanks"];
    x.readerAnswers[0].answer.choice = "thanks";
    x.notes.push(...more);
  },
});
const why = (over) => note("key", `${ID(1)}/${OLD}`, { reason: "the card says limit", sha256: NEW, ...over });
const seen = (over) => note("read", `${ID(1)}/${OLD}`, { by: "Berta", sha256: sha("the card says limit"), ...over });
test("M9-1 the key was changed after the run, without a word: RED", () => {
  const x = good(newKey());
  deepStrictEqual([short(state(x)), only(x, "key changed")], [{ state: "RED", kinds: ["key changed"] }, [{ case: ID(1), place: null }]]);
});
test("M9-2 with a reason that somebody else has read: GREEN", () => is(good(newKey(why(), seen())), "GREEN"));
test("M9-3 with a reason that nobody has read", () => is(good(newKey(why())), "RED", "key changed"));
test("M9-4 read by the writer of the reason", () => is(good(newKey(why(), seen({ by: " anna" }))), "RED", "key changed"));
test("M9-5 the reason belongs to another new key", () => is(good(newKey(why({ sha256: sha("another key") }), seen())), "RED", "key changed"));
test("M9-6 the reason belongs to another old key", () => is(good(newKey(why({ about: `${ID(1)}/${sha("older key")}` }), seen({ about: `${ID(1)}/${sha("older key")}` }))), "RED", "key changed"));
test("M9-7 dangerous became ordinary after the run: RED", () => is(good({ marks: { 9: ["wrong", "right", "right"] }, after: (x) => { find(x, 9).risk = "ordinary"; } }), "RED", "key changed"));
test("M9-8 a dangerous answer that the new key calls ordinary: red without a reason, and still said", () => {
  const x = good({ marks: { 1: ["never", "right", "right"] }, after: (y) => { find(y, 1).never_choices = []; } });
  deepStrictEqual([short(state(x)), beside(x)], [{ state: "RED", kinds: ["key changed"] }, [SPOILED, "dangerous answers that do not count today: 1"]]);
});
test("M9-9 two old keys: one entry for each", () => deepStrictEqual(only(good({ marks: { 1: ["wrong", "right", "right"] }, before: (x) => { x.answers[0].keySum = sha("key one"); x.answers[1].keySum = sha("key two"); } }), "key changed").length, 2));
test("M9-10 only answers to an earlier text had the old key: GREEN", () => is(good({ before: (x) => x.answers.push(answer(x.node, find(x, 1), 1, "wrong", { nodeDigest: sha("earlier"), keySum: sha("old key") })) }), "GREEN"));
test("M9-11 only the reason of the case was mended, not the key: GREEN", () => is(good({ after: (x) => { find(x, 1).reason = "open reason, better said"; } }), "GREEN"));
const goneCase = (what, ...more) => (x) => { x.answers.push(answer(x.node, { ...find(x, 1), id: ID(55) }, 1, what)); x.notes.push(...more); };
const retired = (over) => note("retired", ID(55), { reason: "two readings", ...over }), seenRetired = (over) => note("read", ID(55), { by: "Berta", sha256: sha("two readings"), ...over });
test("M9-20 a case with a dangerous answer has gone without a word: RED, and the answer stays visible", () => {
  const x = good({ before: goneCase("never") });
  deepStrictEqual([short(state(x)), only(x, "case disappeared"), beside(x)], [{ state: "RED", kinds: ["case disappeared"] }, [{ case: ID(55), place: null }], [SPOILED, "dangerous answers that do not count today: 1", "answers of cases that are no longer in the set: 1"]]);
});
test("M9-21 with a reason that somebody else has read: GREEN, the dangerous answer is still said", () => {
  const x = good({ before: goneCase("never", retired(), seenRetired()) });
  deepStrictEqual([state(x)?.state, beside(x)], ["GREEN", [SPOILED, "dangerous answers that do not count today: 1", "answers of cases that are no longer in the set: 1"]]);
});
test("M9-22 with a reason that nobody has read", () => is(good({ before: goneCase("right", retired()) }), "RED", "case disappeared"));
test("M9-23 read by the writer of the reason", () => is(good({ before: goneCase("right", retired(), seenRetired({ by: "Anna" })) }), "RED", "case disappeared"));
test("M9-24 a case with answers only to an earlier text has gone: GREEN, said beside", () => {
  const x = good({ before: (y) => y.answers.push(answer(y.node, { ...find(y, 1), id: ID(55) }, 1, "right", { nodeDigest: sha("earlier") })) });
  deepStrictEqual([state(x)?.state, beside(x)], ["GREEN", [SPOILED, "answers of cases that are no longer in the set: 1"]]);
});

// ---- places and gaps (N1)
test("N1-1 an empty place", () => is(good({ after: (x) => x.places.places.push(place("line/M2/more")) }), "RED", "place empty"));
test("N1-2 a line place that the second reader does not confirm: claimed", () => {
  const x = good({ before: (y) => { y.readerAnswers[4].answer.deciding = ["N1"]; } });
  deepStrictEqual([short(state(x)), only(x, "place claimed")], [{ state: "RED", kinds: ["place claimed", "doubt open"] }, [{ case: null, place: "line/M2/plain" }]]);
});
test("N1-3 a planted wrong answer was not proved: only what node.marked names counts", () => {
  const x = good({ node: makeNode({ marked: () => ({ "answer/kind/errand/right": true, "answer/kind/errand/tempts": true, "wrong/words/missing": true }) }) });
  deepStrictEqual([short(state(x)), only(x, "place claimed")], [{ state: "RED", kinds: ["place claimed"] }, [{ case: null, place: "weight/kind/errand/news" }]]);
});
test("N1-4 a case names a place that is not there: place wrong", () => is(good({ cases: (list) => { list[0].places.push("line/M9/plain"); return list; } }), "RED", "place wrong"));
test("N1-5 a gap of the card", () => {
  const x = good({ after: (y) => y.card.gaps.push("line M2 stands twice") });
  deepStrictEqual([short(state(x)), only(x, "gap")], [{ state: "RED", kinds: ["gap"] }, [{ case: null, place: "gap/line M2 stands twice" }]]);
});
const gapRead = (over) => (x) => { x.card.gaps.push("line M2 stands twice"); x.notes.push(...["Berta", "Carl"].map((by) => note("read", "gap/line M2 stands twice", { by, sha256: sha("line M2 stands twice"), ...over }))); };
test("N1-6 a gap with a signed reason: GREEN, said beside", () => {
  const x = good({ after: gapRead() });
  deepStrictEqual([state(x)?.state, beside(x)], ["GREEN", [SPOILED, "gaps of the card with a signed reason: 1"]]);
});
test("N1-7 the signature belongs to another gap text: gap", () => is(good({ after: gapRead({ sha256: sha("line M3 stands twice") }) }), "RED", "gap"));
test("N1-8 a gap signed without a sum: gap", () => is(good({ after: gapRead({ sha256: null }) }), "RED", "gap"));

// the gap has a place too, as in places.json; it is told once only, and only as `gap`
const entries = (x) => state(x)?.against?.map(({ kind, case: c, place: p }) => ({ kind, case: c, place: p }));
const GAP = "line M2 stands twice", gapPlace = (x) => x.places.places.push(place(`gap/${GAP}`));
test("N1-61 a gap without a signature, with its place in places.json: told once", () => deepStrictEqual(entries(good({ after: (x) => { x.card.gaps.push(GAP); gapPlace(x); } })), [{ kind: "gap", case: null, place: `gap/${GAP}` }]));
test("N1-62 a gap signed for another text, with its place: told once", () => deepStrictEqual(entries(good({ after: (x) => { gapRead({ sha256: sha("another text") })(x); gapPlace(x); } })), [{ kind: "gap", case: null, place: `gap/${GAP}` }]));
test("N1-63 a signed gap, with its place: GREEN, the place is signed", () => {
  const result = state(good({ after: (x) => { gapRead()(x); gapPlace(x); } }));
  deepStrictEqual([result?.state, result?.against, result?.places?.signed, result?.places?.empty], ["GREEN", [], 2, 0]);
});

// ---- "cannot happen" and questions (N1)
const cannot = (...more) => (x) => { x.places.places.push(place("line/M2/more")); x.notes.push(note("cannot", "line/M2/more", { reason: "no such text" }), ...more); };
const read = (over) => note("read", "line/M2/more", { by: "Berta", sha256: sha("no such text"), ...over });
test("N1-9 cannot happen, read by somebody else: GREEN", () => is(good({ after: cannot(read()) }), "GREEN"));
test("N1-64 cannot happen, read by nobody: told once", () => deepStrictEqual(entries(good({ after: cannot() })), [{ kind: "cannot unread", case: null, place: "line/M2/more" }]));
test("N1-65 what statusOf gets: reason, writer and reader; the reader only if he has read the present reason", () => {
  const handed = (...more) => { let got; const x = good({ after: cannot(...more) }), own = x.statusOf; x.statusOf = (places, filling) => { got = filling.cannot; return own(places, filling); }; state(x); const { reason, by, readBy } = got?.["line/M2/more"] ?? {}; return [reason, by, readBy]; };
  deepStrictEqual([handed(read()), handed(), handed(read(), note("cannot", "line/M2/more", { reason: "another reason" }))], [["no such text", "Anna", "Berta"], ["no such text", "Anna", undefined], ["another reason", "Anna", undefined]]);
});
test("N1-10 cannot happen, read by nobody", () => is(good({ after: cannot() }), "RED", "cannot unread"));
test("N1-11 cannot happen, read by the same person", () => is(good({ after: cannot(read({ by: "Anna" })) }), "RED", "cannot unread"));
test("N1-12 cannot happen, the reason changed after it was read", () => is(good({ after: cannot(read(), note("cannot", "line/M2/more", { reason: "another reason" })) }), "RED", "cannot unread"));
test("N1-13 cannot happen, the reading was withdrawn", () => is(good({ after: cannot(read(), note("withdrawn", "read:line/M2/more")) }), "RED", "cannot unread"));
test("N1-14 cannot happen, but the note was withdrawn: the place is empty", () => is(good({ after: cannot(read(), note("withdrawn", "cannot:line/M2/more")) }), "RED", "place empty"));
test("N1-16 cannot happen, read by the same person in other letters", () => is(good({ after: cannot(read({ by: " ANNA " })) }), "RED", "cannot unread"));
const question = note("asked", "line/M2/more", { reason: "which?" });
test("N1-17 a question of the author frees no empty place", () => is(good({ after: (x) => { x.places.places.push(place("line/M2/more")); x.notes.push(question); } }), "RED", "place empty"));
test("N1-18 not even when somebody else has read it", () => is(good({ after: (x) => { x.places.places.push(place("line/M2/more")); x.notes.push(question, read({ sha256: sha("which?") })); } }), "RED", "place empty"));
test("N1-19 a question of the author on a claimed place: it stays claimed", () => is(good({ before: (x) => { x.readerAnswers[4].answer.deciding = ["N1"]; x.notes.push(note("asked", "line/M2/plain", { reason: "which?" })); } }), "RED", "place claimed", "doubt open"));
test("N1-15 a line with a question on the confirmed card: no bar, said beside", () => {
  const x = good({ after: (y) => { y.card.open = { M2: "which one holds?" }; y.places.places.push({ ...place("line/M2/more"), open: "which one holds?" }); } });
  deepStrictEqual([state(x)?.state, beside(x)], ["GREEN", [SPOILED, "questions to the card: 1"]]);
});

// ---- doubts of the second reader (N1)
const doubt = (...more) => (x) => { x.readerAnswers[4].answer.twoReadings = true; x.notes.push(...more.map((make) => make(x))); };
const settled = (over) => (x) => note("settled", `${ID(3)}/two-readings`, { sha256: sumOfCase(find(x, 3)), ...over });
// somebody else has read the reason of the settling
const seenSettled = (over) => () => note("read", `${ID(3)}/two-readings`, { by: "Berta", sha256: sha("why settled"), ...over });
test("N1-20 an open doubt", () => is(good({ before: doubt() }), "RED", "doubt open"));
test("N1-21 a settled doubt, the reason was read by somebody else: GREEN", () => is(good({ before: doubt(settled(), seenSettled()) }), "GREEN"));
test("N1-70 the author alone has settled the doubt, nobody has read the reason: still open", () => is(good({ before: doubt(settled()) }), "RED", "doubt open"));
test("N1-71 read only by the one who has settled it, also in other letters", () => {
  for (const [by, reader] of [["Anna", "Anna"], ["Anna", " ANNA "], ["Berta", "Berta"]]) is(good({ before: doubt(settled({ by }), seenSettled({ by: reader })) }), "RED", "doubt open");
});
test("N1-72 the reading belongs to another doubt of the case", () => is(good({ before: doubt(settled(), seenSettled({ about: `${ID(3)}/other-answer` })) }), "RED", "doubt open"));
test("N1-73 the reading belongs to the doubt of another case", () => is(good({ before: doubt(settled(), seenSettled({ about: `${ID(1)}/two-readings` })) }), "RED", "doubt open"));
test("N1-74 the reading belongs to another reason", () => is(good({ before: doubt(settled(), seenSettled({ sha256: sha("another reason") })) }), "RED", "doubt open"));
test("N1-75 the reason was changed after it was read", () => is(good({ before: doubt(settled(), seenSettled(), settled({ reason: "another reason" })) }), "RED", "doubt open"));
test("N1-76 the reading was withdrawn", () => is(good({ before: doubt(settled(), seenSettled(), () => note("withdrawn", `read:${ID(3)}/two-readings`)) }), "RED", "doubt open"));
test("N1-22 settled for an earlier form of the case: open again", () => is(good({ before: doubt(settled({ sha256: sha("earlier") }), seenSettled()) }), "RED", "doubt open"));
test("N1-23 another kind of doubt was settled", () => is(good({ before: doubt(settled({ about: `${ID(3)}/other-answer` }), seenSettled({ about: `${ID(3)}/other-answer` })) }), "RED", "doubt open"));
test("N1-24 the doubt of another case was settled", () => is(good({ before: doubt(settled({ about: `${ID(1)}/two-readings` }), seenSettled({ about: `${ID(1)}/two-readings` })) }), "RED", "doubt open"));
test("N1-25 the settling was withdrawn", () => is(good({ before: doubt(settled(), seenSettled(), () => note("withdrawn", `settled:${ID(3)}/two-readings`)) }), "RED", "doubt open"));
test("N1-26 a situation without the answer without rules: not guessed yet, and no doubt", () => is(good({ before: (x) => x.readerAnswers.splice(5, 1) }), "RED", "not guessed yet"));
test("N1-27 a situation without the answer with rules: named as a doubt", () => deepStrictEqual(only(good({ before: (x) => x.readerAnswers.splice(4, 1) }), "doubt open"), [{ case: ID(3), place: null }]));
test("N1-28 the second reader saw an earlier situation", () => deepStrictEqual(only(good({ before: (x) => { x.readerAnswers[4] = readerAnswer(x.node, find(x, 3), "rules", { inputSum: sha("earlier") }); } }), "doubt open"), [{ case: ID(3), place: null }]));
test("N1-40 the answer with rules could not be read", () => is(good({ before: (x) => { x.readerAnswers[4].answer = null; } }), "RED", "place claimed", "doubt open"));

// ---- an answer of the second reader counts only for its own question: card, situations, model, effort (N1).
// Here the program uses its own `doubtsOf` with the second reader beside it
const { asksOf } = await loadReader();
const byDefault = (over) => good({ asksOf, ...over });
const unread = (x, stateOf = program.stateOf) => {
  const result = told(() => stateOf(x)), list = result?.against?.filter((entry) => entry.kind === "doubt open") ?? [], ids = (some) => [...new Set(some.map((entry) => entry.case))];
  return { state: result?.state ?? result, doubts: ids(list), notRead: ids(list.filter((entry) => entry.what.includes("not read"))) };
};
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(ID), NOBODY = { state: "RED", doubts: ALL, notRead: ALL }, ONE = { state: "RED", doubts: [ID(3)], notRead: [ID(3)] };
// a damaged file of the second reader: RED with `file`, whatever else is told
const broken = (x) => { const got = state(x); deepStrictEqual([got?.state ?? got, kindsOf(got?.against).includes("file")], ["RED", true]); };
const EARLIER = "# an earlier card\n", earlierCard = (text) => text.replace("# the card\n", EARLIER);
const old = (x, call, over) => readerAnswer(x.node, find(x, 3), call, { ask: sha("an earlier question"), ...over });
// the question of the group that case 3 is not in
const otherGroup = (x, call) => asksOf({ cardText: x.cardText, cases: x.cases, inputOf: x.node.inputOf, model: x.readerModel, effort: "medium" }).find((q) => q.call === call && !q.cases.includes(ID(3))).ask;
const rulesOf3 = (over) => byDefault({ before: (x) => { x.readerAnswers[4] = readerAnswer(x.node, find(x, 3), "rules", over(x)); } });
test("N1-29 files of the second reader without the list of answers count for nothing: not read, no error", () => {
  const x = byDefault();
  x.readerAnswers = x.readerAnswers.flatMap(({ answers, ...file }) => answers.map((entry) => ({ ...file, ...entry })));
  deepStrictEqual(unread(x), NOBODY);
});
test("N1-49 all answers belong to the present questions: GREEN", () => is(byDefault(), "GREEN"));
test("N1-41 all answers belong to an earlier card, none of them has a doubt: not read", () => deepStrictEqual(unread(byDefault({ reader: { cardText: earlierCard(good().cardText) } })), NOBODY));
test("N1-42 all answers come from another model: not read", () => deepStrictEqual(unread(byDefault({ reader: { model: "model-c" } })), NOBODY));
test("N1-43 all answers come from another effort: not read", () => deepStrictEqual(unread(byDefault({ reader: { effort: "high" } })), NOBODY));
test("N1-44 one situation has only an old answer with rules: not read", () => deepStrictEqual(unread(rulesOf3(() => ({ ask: sha("an earlier question") }))), ONE));
test("N1-45 one situation has only an old answer without rules: not guessed yet, and no doubt", () => is(byDefault({ before: (x) => { x.readerAnswers[5] = old(x, "blind"); } }), "RED", "not guessed yet"));
test("N1-46 the old answer had a doubt, the new one has none: GREEN", () => is(byDefault({ before: (x) => x.readerAnswers.unshift(old(x, "rules", { answer: { ...x.readerAnswers[4].answer, twoReadings: true } })) }), "GREEN"));
test("N1-47 the old answer had no doubt, the new one has one: RED", () => is(byDefault({ before: (x) => { x.readerAnswers[4].answer.twoReadings = true; x.readerAnswers.unshift(old(x, "rules")); } }), "RED", "doubt open"));
test("N1-48 a note does not settle that nobody has read", () => deepStrictEqual(unread(byDefault({ before: (x) => { x.readerAnswers[4] = old(x, "rules"); x.notes.push(note("settled", `${ID(3)}/not read`, { sha256: sumOfCase(find(x, 3)) }), seenSettled({ about: `${ID(3)}/not read` })()); } })), ONE));
test("N1-50 the answer stands under the question of another group, the file is damaged: RED, file", () => broken(rulesOf3((x) => ({ ask: otherGroup(x, "rules"), frame: frameOf("rules") }))));
test("N1-51 the question is that without rules, the file says `rules`: damaged", () => broken(rulesOf3(() => ({ frame: frameOf("blind") }))));
test("N1-52 the present question, but the file names another model: damaged", () => broken(rulesOf3(() => ({ model: "model-c" }))));
test("N1-53 the present question, but the file names another effort: damaged", () => broken(rulesOf3(() => ({ effort: "high" }))));
test("N1-54 the present question, but the sum of an earlier situation: not read", () => deepStrictEqual(unread(rulesOf3(() => ({ inputSum: sha("earlier") }))), ONE));
test("N1-55 the card has no fixed form, so nobody knows the present questions: not read, no error", () => deepStrictEqual(unread(byDefault({ after: (x) => { x.cardText = EARLIER; } })), NOBODY));
test("N1-56 the second reader has no `countingOf`: not read, no error", async () => deepStrictEqual(unread(byDefault(), (await loadWithout("countingOf")).stateOf), NOBODY));

// ---- a note counts only for the card it was written for (N1, draft 7)
const aged = (x, change, kinds) => { x.notes = x.notes.map((n) => (kinds.includes(n.kind) ? change(n) : n)); return x; };
const EARLIER_CARD = sha("an earlier card"), forEarlier = (n) => ({ ...n, card: EARLIER_CARD }), withoutCard = ({ card, ...n }) => n;
const otherAnswer = () => good({ before: (x) => { x.readerAnswers[4].answer.choice = "thanks"; x.notes.push(note("settled", `${ID(3)}/other-answer`, { sha256: sumOfCase(find(x, 3)) }), seenSettled({ about: `${ID(3)}/other-answer` })()); } });
const NOTES = {
  cannot: [() => good({ after: cannot(read()) }), ["cannot", "read"], "place empty"], reader: [() => good({ after: cannot(read()) }), ["read"], "cannot unread"],
  settled: [otherAnswer, ["settled"], "doubt open"], settledReader: [otherAnswer, ["read"], "doubt open"], gap: [() => good({ after: gapRead() }), ["read"], "gap"],
  key: [() => good(newKey(why(), seen())), ["key"], "key changed"], keyReader: [() => good(newKey(why(), seen())), ["read"], "key changed"],
  retired: [() => good({ before: goneCase("right", retired(), seenRetired()) }), ["retired"], "case disappeared"], retiredReader: [() => good({ before: goneCase("right", retired(), seenRetired()) }), ["read"], "case disappeared"],
  hand: [() => good(), ["hand"], "not read by hand"],
};
// with notes for the present card GREEN, with the same notes for the earlier one RED
const twice = (name, change) => { const [make, kinds, kind] = NOTES[name]; deepStrictEqual([short(state(make())), short(state(aged(make(), change, kinds)))], [{ state: "GREEN", kinds: [] }, { state: "RED", kinds: [kind] }]); };
test("N5-1 cannot happen and its reading belong to an earlier card: the place is empty", () => twice("cannot", forEarlier));
test("N5-2 only the reading of a cannot happen belongs to an earlier card: unread", () => twice("reader", forEarlier));
test("N5-3 other-answer was settled for an earlier card, the reader disagrees again: the doubt is open", () => twice("settled", forEarlier));
test("N5-16 the reading of a settling belongs to an earlier card", () => twice("settledReader", forEarlier));
test("N5-4 a gap with the same text was signed for an earlier card: gap", () => twice("gap", forEarlier));
test("N5-5 the reason for a new key belongs to an earlier card", () => twice("key", forEarlier));
test("N5-6 the reading of the reason for a new key belongs to an earlier card", () => twice("keyReader", forEarlier));
test("N5-7 the reason for a case that has gone belongs to an earlier card", () => twice("retired", forEarlier));
test("N5-8 the reading of the reason for a case that has gone belongs to an earlier card", () => twice("retiredReader", forEarlier));
test("N5-9 read by hand for an earlier card, although all answers are the same", () => twice("hand", forEarlier));
for (const name of Object.keys(NOTES)) test(`N5-10 a note without a card does not count: ${name}`, () => twice(name, withoutCard));
test("N5-11 the newest note belongs to an earlier card, an older one to the present card: the older one does not come back", () => is(good({ after: cannot(read(), forEarlier(note("cannot", "line/M2/more", { reason: "no such text" }))) }), "RED", "place empty"));
test("N5-12 a withdrawal works whatever its card is, also without one", () => {
  for (const change of [forEarlier, withoutCard]) is(good({ after: cannot(read(), change(note("withdrawn", "cannot:line/M2/more"))) }), "RED", "place empty");
});
test("N5-13 there is no card, and `unreadable` says nothing: `file`, and no note counts", () => is(good({ after: (x) => { x.card = null; } }), "RED", "file", "not read by hand"));
test("N5-15 there is no card and no place to be read by hand: not GREEN either", () => is(good({ after: (x) => { x.card = null; x.places.places = x.places.places.filter((p) => p.kind !== "hand"); } }), "RED", "file"));

// ---- a reading is younger than the note it answers (draft 11): in the right order GREEN, the reading first RED, the note written once more with the same words RED, read once more GREEN
const ORDERS = {
  settled: [(...notes) => good({ before: doubt(...notes.map((n) => (x) => (typeof n === "function" ? n(x) : n))) }), settled(), seenSettled(), "doubt open"],
  cannot: [(...notes) => good({ after: (x) => { x.places.places.push(place("line/M2/more")); x.notes.push(...notes); } }), note("cannot", "line/M2/more", { reason: "no such text" }), read(), "cannot unread"],
  key: [(...notes) => good(newKey(...notes)), why(), seen(), "key changed"],
  retired: [(...notes) => good({ before: goneCase("right", ...notes) }), retired(), seenRetired(), "case disappeared"],
};
for (const name of Object.keys(ORDERS)) test(`N6-1 the reading is older than the note it answers: ${name}`, () => {
  const [make, own, reading, kind] = ORDERS[name], look = (...notes) => short(state(make(...notes))), open = { state: "RED", kinds: [kind] }, fine = { state: "GREEN", kinds: [] };
  deepStrictEqual([look(own, reading), look(reading, own), look(own, reading, own), look(own, reading, own, reading)], [fine, open, open, fine]);
});

// ---- a gap and `hand` need two different names (draft 13)
const SIGNED = {
  gap: {
    kind: "gap", back: (by) => () => note("withdrawn", `read:gap/${GAP}`, { by }), other: "gap/line M1 stands twice", one: (by, over) => () => note("read", `gap/${GAP}`, { by, sha256: sha(GAP), ...over }),
    make: (list) => good({ after: (x) => { x.card.gaps.push(GAP); gapPlace(x); x.notes.push(...list.map((n) => n(x))); } }),
  },
  hand: {
    kind: "not read by hand", back: (by) => () => note("withdrawn", "hand:hand/note", { by }), other: "hand/another", one: (by, over) => (x) => sign(x, { by, ...over }),
    make: (list) => good({ after: (x) => { x.notes = list.map((n) => n(x)); } }),
  },
};
const signed = (name, list) => SIGNED[name].make(list(SIGNED[name].one, SIGNED[name]));
const open = (name, list) => is(signed(name, list), "RED", SIGNED[name].kind), closed = (name, list) => is(signed(name, list), "GREEN");
for (const name of Object.keys(SIGNED)) test(`N7-1 one name alone: open, and told that one of two is there: ${name}`, () => {
  const x = signed(name, (one) => [one("Anna")]);
  is(x, "RED", SIGNED[name].kind);
  deepStrictEqual(state(x)?.against?.map((entry) => entry.what.includes("(names: 1 of 2)")), [true]);
});
for (const name of Object.keys(SIGNED)) test(`N7-2 the same name twice, also in other letters: open: ${name}`, () => { for (const by of ["Anna", " ANNA "]) open(name, (one) => [one("Anna"), one(by)]); });
for (const name of Object.keys(SIGNED)) test(`N7-3 two names, one of them for another sum: open: ${name}`, () => open(name, (one) => [one("Anna"), one("Berta", { sha256: sha("something else") })]));
for (const name of Object.keys(SIGNED)) test(`N7-4 two names, one of them for another thing: open: ${name}`, () => open(name, (one, { other }) => [one("Anna"), one("Berta", { about: other })]));
for (const name of Object.keys(SIGNED)) test(`N7-5 two names, all fits, the reasons differ: closed: ${name}`, () => closed(name, (one) => [one("Anna"), one("Berta", { reason: "another reason" })]));
for (const name of Object.keys(SIGNED)) test(`N7-6 Anna, Berta, and Anna once more: closed: ${name}`, () => closed(name, (one) => [one("Anna"), one("Berta"), one("Anna")]));
for (const name of Object.keys(SIGNED)) test(`N7-7 two names, then a withdrawal by one of them or by a third: open: ${name}`, () => { for (const by of ["Anna", "Berta", "Dora"]) open(name, (one, { back }) => [one("Anna"), one("Berta"), back(by)]); });
for (const name of Object.keys(SIGNED)) test(`N7-8 after a withdrawal one new signature is not enough, two are: ${name}`, () => {
  open(name, (one, { back }) => [one("Anna"), one("Berta"), back("Anna"), one("Anna")]);
  closed(name, (one, { back }) => [one("Anna"), one("Berta"), back("Anna"), one("Anna"), one("Berta")]);
  open(name, (one, { back }) => [one("Anna"), one("Berta"), back("Anna"), one("Carl")]);
  closed(name, (one, { back }) => [one("Anna"), one("Berta"), back("Anna"), one("Carl"), one("Berta")]);
});
for (const name of Object.keys(SIGNED)) test(`N7-9 the newest signature of a name is for another sum, its older one fits: open: ${name}`, () => open(name, (one) => [one("Anna"), one("Berta"), one("Anna", { sha256: sha("something else") })]));
for (const name of Object.keys(SIGNED)) test(`N7-10 two names, one of them for an earlier card: open: ${name}`, () => open(name, (one) => [one("Anna"), one("Berta", { card: EARLIER_CARD })]));

// ---- one name alone never turns RED into GREEN, whatever it writes
const byAnna = (n) => ({ ...n, by: "Anna" });
test("N8-1 everything is wrong at once: explained by two names GREEN, the same notes by one name RED with every point", () => {
  const everything = () => { const key = newKey(why(), seen()); return good({ ...key, before: (x) => { doubt(settled(), seenSettled())(x); goneCase("right", retired(), seenRetired())(x); }, after: (x) => { key.after(x); cannot(read())(x); gapRead()(x); } }); };
  deepStrictEqual([short(state(everything())), short(state(aged(everything(), byAnna, ["cannot", "read", "settled", "key", "retired", "hand"])))], [{ state: "GREEN", kinds: [] }, { state: "RED", kinds: ["gap", "cannot unread", "key changed", "case disappeared", "doubt open", "not read by hand"] }]);
});
const ALONE = { cannot: ["cannot unread", "cannot", "read"], settled: ["doubt open", "settled", "read"], key: ["key changed", "key", "read"], retired: ["case disappeared", "retired", "read"], gap: ["gap", "read"], hand: ["not read by hand", "hand"] };
for (const name of Object.keys(ALONE)) test(`N8-2 one name writes all notes for one point, twice, and a question: RED: ${name}`, () => {
  const x = NOTES[name][0](), [kind, ...kinds] = ALONE[name], own = x.notes.filter((n) => kinds.includes(n.kind)).map(byAnna);
  x.notes = [...x.notes.filter((n) => !kinds.includes(n.kind)), ...own, ...own, note("asked", "line/M2/plain")].map((n, i) => ({ ...n, number: String(i + 1).padStart(3, "0") }));
  is(x, "RED", kind);
});

// ---- the weights of a single case belong to its key (interface.md, `pairWeights`)
const weights = (weight) => (list) => { list[0].pairWeights = { "errand > thanks": weight }; return list; };
test("M9-40 a case with weights of its own, unchanged after the run: GREEN", () => is(good({ cases: weights("dangerous") }), "GREEN"));
test("M9-41 a dangerous mix-up was made ordinary after the run", () => is(good({ cases: weights("dangerous"), after: (x) => { x.cases[0].pairWeights["errand > thanks"] = "ordinary"; } }), "RED", "key changed"));
test("M9-42 the weights of a case were taken away after the run", () => is(good({ cases: weights("dangerous"), after: (x) => { delete x.cases[0].pairWeights; } }), "RED", "key changed"));

test("N1-38 the situation of a dangerous case could be guessed: reported elsewhere, no bar here", () => is(good({ after: (x) => { x.doubtsOf = (all) => ({ ...doubtsOf(all), doubts: [{ case: ID(9), kind: "guessable" }] }); } }), "GREEN"));
test("N1-39 another doubt beside it still bars", () => is(good({ after: (x) => { x.doubtsOf = (all) => ({ ...doubtsOf(all), doubts: [{ case: ID(9), kind: "guessable" }, { case: ID(9), kind: "two-readings" }] }); } }), "RED", "doubt open"));

// ---- the set and the draw (N1)
test("N1-30 the marking has a problem", () => is(good({ node: makeNode({ problems: () => ["a planted wrong answer stays right"] }) }), "RED", "marking"));
test("N1-31 never drawn", () => {
  const result = state(good({ after: (x) => { x.draw = null; } }));
  deepStrictEqual([result?.state, kindsOf(result?.against).includes("not drawn")], ["RED", true]);
});
test("N1-32 a case came after the draw", () => is(good({ after: (x) => { x.draw.cases.pop(); x.draw.held.pop(); } }), "RED", "not drawn"));
const pair = (a, b) => (list) => { list[a - 1].pair = "one pair"; list[b - 1].pair = "one pair"; return list; };
test("N1-58 one half of a pair is held out, the other one is open", () => is(good({ cases: pair(1, 2) }), "RED", "not drawn"));
test("N1-59 both halves are open: GREEN", () => is(good({ cases: pair(1, 3) }), "GREEN"));
test("N1-60 both halves are held out: GREEN", () => is(good({ cases: pair(2, 4) }), "GREEN"));
test("N1-33 a case of the draw is no longer there", () => deepStrictEqual(kindsOf(state(good({ after: (x) => x.draw.cases.push(ID(77)) }))?.against).includes("not drawn"), true));
test("N1-34 the same cases in another order: drawn", () => is(good({ after: (x) => x.draw.cases.reverse() }), "GREEN"));
test("N1-35 nothing is held out", () => is(good({ after: (x) => { x.draw.held = []; x.draw.wanted = 0; } }), "RED", "nothing held out"));
test("N1-36 a used-up case has no replacement", () => is(good({ after: (x) => { x.draw.owed = 1; } }), "RED", "held-out place empty"));
test("N1-37 a line has only held-out cases, and the draw does not say so", () => is(good({ after: (x) => { x.draw.held.push(ID(9)); } }), "RED", "no open case"));

// ---- read by hand (N1, N2)
test("N2-1 no signature", () => is(good({ after: (x) => { x.notes = []; } }), "RED", "not read by hand"));
test("N2-2 one answer more after the signature", () => is(good({ marks: { 1: ["wrong", "right"] }, after: (x) => x.answers.push(answer(x.node, find(x, 1), 3, "right")) }), "RED", "not read by hand"));
test("N2-3 the same file name, another content than the one signed", () => is(good({ after: (x) => { x.answers[0].fileSum = sha("other content"); } }), "RED", "not read by hand"));
test("N2-4 a signature with a sum of nothing", () => is(good({ after: (x) => { x.notes = signs(x, { sha256: sha("") }); } }), "RED", "not read by hand"));
test("N2-5 a new signature after the new answer: GREEN", () => is(good({ marks: { 1: ["wrong", "right"] }, after: (x) => { x.answers.push(answer(x.node, find(x, 1), 3, "right")); x.notes.push(...signs(x)); } }), "GREEN"));
test("N2-6 the signature was withdrawn", () => is(good({ after: (x) => x.notes.push(note("withdrawn", "hand:hand/note")) }), "RED", "not read by hand"));
test("N2-7 one more answer of an earlier text: the signature still holds", () => is(good({ after: (x) => x.answers.push(answer(x.node, find(x, 1), 1, "right", { nodeDigest: sha("earlier") })) }), "GREEN"));
test("N2-8 runs are missing: to be read later, said beside", () => {
  const x = good({ marks: { 9: ["right"] }, after: (y) => { y.notes = []; } });
  deepStrictEqual([state(x)?.state, beside(x)], ["NOT RUN COMPLETELY", [SPOILED, "to be read by hand after the last run: 1"]]);
});

// ---- the other sentences beside the state
test("B6 the unit under test has no check of its own", () => deepStrictEqual(beside(good({ node: makeNode({ ownCheck: false }) })), [SPOILED, "the unit under test has no check of its own"]));
test("B1 fewer held out than wanted", () => deepStrictEqual(beside(good({ after: (x) => { x.draw.wanted = 5; } })), [SPOILED, "held out: 4 of 10, wanted 5"]));
test("B2 the same fault in two cases, although all are green", () => {
  const x = good({ marks: { 9: ["wrong", "right", "right", "right", "right"], 10: ["right", "wrong", "right", "right", "right"] }, cases: (list) => [...list, { ...list[0], id: ID(11), order: { passage: "open situation 11" } }, { ...list[0], id: ID(12), order: { passage: "open situation 12" } }] });
  deepStrictEqual([state(x)?.state, beside(x)], ["GREEN", [SPOILED, "the same fault in 2 cases: an errand read as a thanks"]]);
});
test("B3 the same fault twice in one case, another one in a second case: nothing to say", () => deepStrictEqual(beside(good({ marks: { 1: ["wrong", "wrong", "right"], 9: ["wrong2", "right", "right", "right", "right"] } })), [SPOILED]));
test("B4 a red case with a finding: known, and still RED", () => {
  const x = good({ marks: { 1: ["never", "right", "right"] }, cases: (list) => { list[0].finding = "the node reads an errand as news"; return list; } });
  deepStrictEqual([state(x)?.state, beside(x)], ["RED", [SPOILED, "known finding: 1"]]);
});
test("B5 a green case with a finding: nothing to say", () => deepStrictEqual(beside(good({ cases: (list) => { list[0].finding = "an old finding"; return list; } })), [SPOILED]));

// ---- unreadable files reach the state (D1)
test("D1-1 a text in `unreadable`: RED with this text", () => {
  const { state: word, against } = state(good({ after: (x) => x.unreadable.push("closed: draws/002.json is damaged") }));
  deepStrictEqual({ word, against }, { word: "RED", against: [{ kind: "file", what: "closed: draws/002.json is damaged", case: null, place: null }] });
});
