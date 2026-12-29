// Tests of `state`: what the line may see of it (reportOf). Written from card.md and interface.md only.
// Run in this folder: SUBJECT=<path of state.mjs> node --test
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { ID, answer, find, good, load, makeNode, note, place, sha, told, withoutPairs } from "./state.help.mjs";

const program = await load();
const report = (x) => told(() => program.reportOf(program.stateOf(x)));
const seen = (x) => { const { against, hidden } = report(x) ?? {}; return { against: against?.map(({ kind, case: c, place: p }) => [kind, c ?? p]), hidden: hidden?.map(({ kind, number }) => `${kind}: ${number}`).sort() }; };
const never3 = ["never", "right", "right"];

// ---- the report for the line (M7, N3, D2)
test("R1 the good set: word, numbers, the open cases, nothing hidden", () => {
  const { state, heldOut, heldOutResults, open, against, hidden, beside, places } = report(good()) ?? {};
  deepStrictEqual({ state, heldOut, heldOutResults, first: open?.[0], ids: open?.map((c) => c.id), against, hidden, beside: withoutPairs(beside), places }, {
    state: "GREEN", heldOut: "4 of 10", heldOutResults: { green: 4, red: 0, unfinished: 0 }, first: { id: ID(1), risk: "ordinary", runs: 1, right: 1, never: 0, verdict: "green" },
    ids: [ID(1), ID(3), ID(5), ID(7), ID(8), ID(9)], against: [], hidden: [], beside: ["not tried against a spoiled node text"], places: { filled: 14, claimed: 0, cannot: 0, asked: 0, signed: 1, empty: 0 },
  });
});
test("R2 a claimed place that only a held-out case names: hidden", () => deepStrictEqual(seen(good({ before: (x) => { x.readerAnswers[6].answer.deciding = ["N1"]; } })), { against: [], hidden: ["doubt open: 1", "place claimed: 1"] }));
test("R3 a claimed place that an open case names: shown", () => deepStrictEqual(seen(good({ before: (x) => { x.readerAnswers[4].answer.deciding = ["N1"]; } })), { against: [["place claimed", "line/M2/plain"], ["doubt open", ID(3)]], hidden: [] }));
test("R4 a claimed place that an open and a held-out case name: hidden", () => deepStrictEqual(seen(good({ cases: (list) => { list[3].places.push("line/M2/plain"); return list; }, before: (x) => { x.readerAnswers[4].answer.deciding = ["N1"]; x.readerAnswers[6].answer.deciding = ["N1"]; } })), { against: [["doubt open", ID(3)]], hidden: ["doubt open: 1", "place claimed: 2"] }));
test("R5 an empty place that nobody names, and a gap of the card: shown", () => deepStrictEqual(seen(good({ after: (x) => { x.places.places.push(place("line/M2/more")); x.card.gaps.push("no numbered line"); } })), { against: [["gap", "gap/no numbered line"], ["place empty", "line/M2/more"]], hidden: [] }));
test("R6 a red held-out case is a number, a red open case has its id", () => {
  const x = good({ marks: { 1: never3, 2: never3, 4: [] } });
  deepStrictEqual([seen(x), report(x)?.heldOutResults], [{ against: [["case red", ID(1)]], hidden: ["case red: 1"] }, { green: 2, red: 1, unfinished: 1 }]);
});
test("R7 doubts, changed keys and too many runs of held-out cases: hidden", () => deepStrictEqual(seen(good({
  marks: { 4: ["right", "right", "right", "right"] }, before: (x) => { x.readerAnswers[2].answer.twoReadings = true; x.answers.find((a) => a.case === ID(6)).keySum = sha("old key"); },
})), { against: [], hidden: ["doubt open: 1", "key changed: 1", "too many runs: 1"] }));
test("R8 a line without an open case and a place owed: always hidden", () => deepStrictEqual(seen(good({ after: (x) => { x.draw.held.push(ID(9)); x.draw.owed = 1; } })), { against: [], hidden: ["held-out place empty: 1", "no open case: 1"] }));
test("R9 a damaged file of the closed folder: hidden; a damaged card.json: shown", () => deepStrictEqual(report(good({ after: (x) => x.unreadable.push(`closed: runs/${ID(2)}-1.json is damaged`, "card.json is damaged") })), {
  ...report(good()), state: "RED", against: [{ kind: "file", what: "card.json is damaged", case: null, place: null }], hidden: [{ kind: "file", number: 1 }],
}));
const about = (word) => (cases) => cases.filter((c) => c.reason.startsWith(word)).slice(0, 1).map((c) => `${c.id}: bad answer stays right: ${c.reason}`);
test("R10 a problem of the marking with a held-out case: hidden", () => deepStrictEqual(seen(good({ node: makeNode({ problems: about("SECRET") }) })), { against: [], hidden: ["marking: 1"] }));
test("R11 a problem of the marking with an open case: shown with its text", () => deepStrictEqual(report(good({ node: makeNode({ problems: about("open") }) }))?.against, [{ kind: "marking", what: `${ID(1)}: bad answer stays right: open reason 1`, case: null, place: null }]));
test("R12 a problem that shows only with all cases together: hidden", () => deepStrictEqual(seen(good({ node: makeNode({ problems: (cases) => (cases.length === 10 ? ["set: errand is right in more than half"] : []) }) })), { against: [], hidden: ["marking: 1"] }));
test("R13 a reason nobody has read, for a place a held-out case names: hidden", () => deepStrictEqual(seen(good({ after: (x) => x.notes.push(note("cannot", "line/M2/near")) })).against, []));
test("R14 never drawn: no case is shown, nobody can say which one is open", () => {
  const { open, against } = report(good({ marks: { 1: never3 }, after: (x) => { x.draw = null; } })) ?? {};
  deepStrictEqual({ open, cases: against?.filter((entry) => entry.case) }, { open: [], cases: [] });
});
test("R15 a case that came after the draw is not shown", () => {
  const { open, against } = report(good({ marks: { 9: ["never", "right", "right", "right", "right"] }, after: (x) => { x.draw.cases.splice(8, 1); } })) ?? {};
  deepStrictEqual([open?.map((c) => c.id), against?.filter((entry) => entry.case)], [[ID(1), ID(3), ID(5), ID(7), ID(8)], []]);
});
test("R16 a held-out case that has gone: its id is not shown", () => {
  const x = good({ before: (y) => { y.answers.push(answer(y.node, { ...find(y, 2), id: ID(55) }, 1, "never")); y.draw.cases.push(ID(55)); y.draw.held.push(ID(55)); } });
  deepStrictEqual([JSON.stringify(report(x)).includes(ID(55)), seen(x).hidden?.includes("case disappeared: 1")], [false, true]);
});
test("R17 everything is wrong with the held-out cases: no id, text, line or place of them, and no entry is lost", () => {
  const x = good({
    marks: { 2: never3, 4: ["wrong", "wrong", "right"], 6: ["never", "right", "right", "right"], 10: ["never", "never"] },
    cases: (list) => { list[1].places.push("line/SECRETPLACE/plain"); list[1].finding = "SECRET finding"; list[3].pair = "SECRET pair"; return list; },
    before: (y) => {
      for (const r of y.readerAnswers) if (find({ cases: y.cases }, Number(r.case.slice(2))).reason.startsWith("SECRET")) r.answer = { ...r.answer, deciding: [], twoReadings: true, why: "SECRET why" };
      y.answers.find((a) => a.case === ID(2)).keySum = sha("old key"); y.readerAnswers.splice(3, 1); y.draw.owed = 2; y.draw.held.push(ID(9)); y.unreadable.push(`closed: runs/${ID(6)}-9.json is damaged`);
      y.notes.push(note("cannot", "doubt/D1/contradictory", { reason: "SECRET reason" }), note("settled", `${ID(4)}/two-readings`, { reason: "SECRET settled" }));
    },
    node: makeNode({ problems: about("SECRET") }),
  });
  const result = told(() => program.stateOf(x)), shown = report(x), text = JSON.stringify(shown) ?? "";
  deepStrictEqual({
    found: ["SECRET", ID(2), ID(4), ID(6), ID(9), ID(10), "line/M1/near", "line/M2/near", "line/N1/", "doubt/D1/contradictory", "N1 "].filter((word) => text.includes(word)),
    entries: result?.against?.length > 12, same: shown?.hidden?.reduce((n, h) => n + h.number, shown.against.length) === result?.against?.length,
  }, { found: [], entries: true, same: true });
});
test("R19 one half of a pair is held out, the other one is open: the report shows neither the held-out half nor the text of the pair", () => {
  const report = program.reportOf(program.stateOf(good({ cases: (list) => { list[0].pair = "SECRET pair"; list[1].pair = "SECRET pair"; return list; } }))), text = JSON.stringify(report);
  deepStrictEqual([report.state, text.includes(ID(2)), text.includes("SECRET")], ["RED", false, false]);
});
test("R18 a kind stands once in `hidden`, with its number", () => deepStrictEqual(report(good({ marks: { 2: never3, 4: never3 } }))?.hidden, [{ kind: "case red", number: 2 }]));
test("N4-1 stateOf and reportOf change nothing of what they get", () => {
  const x = good({ marks: { 2: never3 }, after: (y) => y.notes.push(note("settled", `${ID(1)}/two-readings`)) });
  x.notes.reverse();
  const before = JSON.stringify(x);
  const result = program.stateOf(x), then = JSON.stringify(result);
  program.reportOf(result);
  deepStrictEqual([JSON.stringify(x) === before, JSON.stringify(result) === then], [true, true]);
});

