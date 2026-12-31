// What the table cannot say: the order of the fields, the raw form of a fault, answers of every kind, a damaged question, all three programs in a line.
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { act, answersOf, duty, job, question, ROOM, rows } from "./shapes.help.mjs";
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const good = () => ({ points: answersOf(rows()) });
const told = (run) => { try { return run(); } catch { return "throws"; } };
const kind = (answer) => told(() => { const r = program.check(question(), answer); return [r?.ok, Array.isArray(r?.faults) && r.faults.length > 0 && r.faults.every((f) => f?.code === "shape")]; });
const refused = (answer) => told(() => { const r = program.check(question(), answer); return [r?.ok, Array.isArray(r?.faults) && r.faults.length > 0]; });

test("A4-3 the question: fields in the order of the card", () => {
  const { target, effect, ...others } = act();
  const made = Object(told(() => program.ask({ sources: [{ text: "a", id: "s1" }], act: { target, effect, ...others }, duty: duty(), about: "x" })));
  deepStrictEqual([Object.keys(made), Object.keys(made?.step ?? {}), Object.keys(made?.points?.[0] ?? {}), Object.keys(made?.sources?.[0] ?? {})],
    [["about", "step", "points", "sources"], ["words", "under", "actor", "trigger", "effect", "action", "target"], ["id", "asks", "words", "answers"], ["id", "text"]]);
});
test("R1-20 the row: fields in the order of the card", () => {
  const { needs, place, ...made } = Object(told(() => program.row(job())));
  const all = Object(told(() => program.row(job())));
  deepStrictEqual([Object.keys(all), Object.keys(needs?.[0] ?? {}), Object.keys(place ?? {}), Object.keys(made.actor?.[0] ?? {})],
    [["id", "serves", "kind", "under", "actor", "trigger", "effect", "action", "target", "place", "needs", "grant", "scope", "marked", "atRunTime", "state", "waitsFor", "owner", "resumeAt"], ["name", "when", "provider", "from"], ["text", "ref", "from"], ["text", "ref"]]);
});
test("C5-20 a fault is exactly code and place", () => {
  const answer = good(); answer.points[0].proofs[0].text = "in room 9";
  deepStrictEqual(told(() => program.check(question(), answer)), { ok: false, faults: [{ code: "quote", place: "points[0].proofs[0]" }] });
});
test("C5-21 faults from top to bottom", () => {
  const answer = good();
  answer.points[3].proofs[0].text = "the red key"; answer.points[0].proofs[0].text = "in room 9"; answer.points[2].readings = ["a", "b"];
  deepStrictEqual(told(() => program.check(question(), answer).faults.map((f) => f.place)), ["points[0].proofs[0]", "points[2].readings", "points[3].proofs[0]"]);
});
test("C2-1 null: shape", () => { deepStrictEqual(kind(null), [false, true]); });
test("C2-2 nothing at all: shape", () => { deepStrictEqual(kind(undefined), [false, true]); });
test("C2-3 a text: shape", () => { deepStrictEqual(kind(JSON.stringify(good())), [false, true]); });
test("C2-4 a list: shape", () => { deepStrictEqual(kind(answersOf(rows())), [false, true]); });
test("C2-5 an empty record: refused", () => { deepStrictEqual(refused({}), [false, true]); });
test("C2-6 a row that is null: refused", () => { const answer = good(); answer.points[1] = null; deepStrictEqual(refused(answer), [false, true]); });
test("C2-7 a proof that is null: refused", () => { const answer = good(); answer.points[0].proofs = [null]; deepStrictEqual(refused(answer), [false, true]); });
test("C2-8 readings with null inside: refused", () => { const answer = good(); answer.points[1].readings = [null, null]; deepStrictEqual(refused(answer), [false, true]); });
test("C2-9 a source with the name of a built-in field: refused", () => { const answer = good(); answer.points[0].proofs[0].ref = "constructor"; deepStrictEqual(refused(answer), [false, true]); });
test("C2-10 an answer with the name of a built-in field: refused", () => { const answer = good(); answer.points[0].by = "constructor"; deepStrictEqual(refused(answer), [false, true]); });
test("C2-11 an answer nobody knows: refused", () => { const answer = good(); answer.points[1].by = "maybe"; deepStrictEqual(refused(answer), [false, true]); });
test("C2-13 points is no list: shape at points", () => { deepStrictEqual(told(() => program.check(question(), { points: null }).faults), [{ code: "shape", place: "points" }]); });
test("C2-14 an answer nobody knows, and proofs that are no list: refused", () => { const answer = good(); answer.points[1].by = "maybe"; answer.points[1].proofs = null; deepStrictEqual(refused(answer), [false, true]); });
test("C2-12 an answer that is no record: the place is answer", () => { deepStrictEqual(told(() => program.check(question(), [good()]).faults), [{ code: "shape", place: "answer" }]); });
test("C3-6 a question whose about is blank", () => { deepStrictEqual(told(() => program.check({ ...question(), about: " " }, good())), "throws"); });
test("C3-7 a question without about", () => { deepStrictEqual(told(() => program.check({ ...question(), about: undefined }, good())), "throws"); });
test("C3-1 no question", () => { deepStrictEqual(told(() => program.check(null, good())), "throws"); });
test("C3-2 a question without a step", () => { deepStrictEqual(told(() => program.check({ ...question(), step: undefined }, good())), "throws"); });
test("C3-3 a question without points", () => { deepStrictEqual(told(() => program.check({ ...question(), points: undefined }, good())), "throws"); });
test("C3-4 a question without sources", () => { deepStrictEqual(told(() => program.check({ ...question(), sources: undefined }, good())), "throws"); });
test("C3-5 a damaged question throws for a bad answer too", () => { deepStrictEqual(told(() => program.check({}, null)), "throws"); });
test("C4-1 a refused answer stays as it was, empty readings too", () => {
  const answer = good(); answer.points[1].readings = ["", ""]; answer.points[0].by = "maybe";
  const before = structuredClone(answer), result = told(() => program.check(question(), answer));
  deepStrictEqual([result?.ok, answer], [false, before]);
});
test("C4-2 an accepted answer with empty readings stays as it was", () => {
  const answer = good(); answer.points[1].readings = ["", ""];
  const before = structuredClone(answer), result = told(() => program.check(question(), answer));
  deepStrictEqual([result?.ok, answer], [true, before]);
});
test("R1-21 points, ask, check and row in a line, as on the card", () => {
  const input = { about: "the house assistant", duty: duty(), act: act(), sources: [{ id: "s1", text: `${ROOM}.` }] };
  const made = told(() => {
    const checked = program.check(program.ask(input), good());
    return program.row({ duty: duty(), act: act(), points: program.points(act()), answer: checked.points, grants: [] });
  });
  deepStrictEqual([made?.id, made?.state, made?.scope, made?.place?.text], ["D2.A1", "ready", "owner-said", ROOM]);
});
