// What the table cannot say: the order of the fields, the raw form of a fault, answers of every kind, a damaged question.
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { act, duty, recorded } from "./shapes.help.mjs";
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const question = (changes) => ({ about: "the house assistant", duty: duty(changes) });
const good = () => ({ acts: [act()], rest: [] });
const throws = (run) => { try { run(); } catch { return "throws"; } return "goes on"; };
const faults = (answer) => { try { return program.check(question(), answer)?.faults; } catch { return "throws"; } };
const told = (run) => { try { return run(); } catch { return "throws"; } };
// [ok, at least one fault, each with the code shape]; an error of the program is a wrong answer
const kind = (answer) => { try { const r = program.check(question(), answer); return [r?.ok, Array.isArray(r?.faults) && r.faults.length > 0 && r.faults.every((f) => f?.code === "shape")]; } catch { return "throws"; } };

test("A4-1 the question: fields in the order of the sheet", () => {
  const { effect, words, id, ...others } = recorded();
  deepStrictEqual(told(() => JSON.stringify(program.ask({ duty: { effect, ...others, words, id }, about: "x" }))), JSON.stringify({ about: "x", duty: duty() }));
});
test("C1-20 an accepted act: fields in the order of the sheet, id in front", () => {
  const { target, ...others } = act();
  deepStrictEqual(told(() => JSON.stringify(program.check(question(), { rest: [], acts: [{ target, ...others }] }))), JSON.stringify({ ok: true, acts: [{ id: "A1", ...act() }], rest: [] }));
});
test("C5-20 a fault is exactly code and place", () => { deepStrictEqual(told(() => program.check(question(), { acts: [act({ target: ["the red cabinet"] })], rest: [] })), { ok: false, faults: [{ code: "quote", place: "acts[0].target[0]" }] }); });
test("C5-21 faults inside the acts from top to bottom", () => {
  const answer = { acts: [act({ target: ["the red cabinet"], things: ["a guest", "the key", "the key", "a boat"] }), act({ actor: ["The Cook"], does: ["leaves", "jumps"] })], rest: [] };
  const found = faults(answer);
  deepStrictEqual(Array.isArray(found) ? found.map((f) => f?.place) : found, ["acts[0].things[2]", "acts[0].things[3]", "acts[0].target[0]", "acts[1].actor[0]", "acts[1].does[1]"]);
});
test("C2-1 null: shape", () => { deepStrictEqual(kind(null), [false, true]); });
test("C2-2 nothing at all: shape", () => { deepStrictEqual(kind(undefined), [false, true]); });
test("C2-3 a text: shape", () => { deepStrictEqual(kind(JSON.stringify(good())), [false, true]); });
test("C2-4 a number: shape", () => { deepStrictEqual(kind(7), [false, true]); });
test("C2-5 a list: shape", () => { deepStrictEqual(kind([good()]), [false, true]); });
test("C2-6 an empty record: shape", () => { deepStrictEqual(kind({}), [false, true]); });
test("C2-7 an act that is null: shape", () => { deepStrictEqual(kind({ acts: [null], rest: [] }), [false, true]); });
test("C2-8 an act that is a text beside a good one: shape", () => { deepStrictEqual(kind({ acts: [act(), "write"], rest: [] }), [false, true]); });
test("C2-9 a list inside a list of texts: shape", () => { deepStrictEqual(kind({ acts: [act({ things: [["the key"]] })], rest: [] }), [false, true]); });
test("C2-10 an action with the name of a built-in field: shape", () => { deepStrictEqual(kind({ acts: [act({ action: "constructor" })], rest: [] }), [false, true]); });
test("C3-1 no question", () => { deepStrictEqual(throws(() => program.check(null, good())), "throws"); });
test("C3-2 a question without a duty", () => { deepStrictEqual(throws(() => program.check({ about: "x" }, good())), "throws"); });
test("C3-3 a duty without words", () => { deepStrictEqual(throws(() => program.check(question({ words: undefined }), good())), "throws"); });
test("C3-4 a duty whose actor is no list", () => { deepStrictEqual(throws(() => program.check(question({ actor: "The Doorman" }), good())), "throws"); });
test("C3-5 a duty without trigger", () => { deepStrictEqual(throws(() => program.check(question({ trigger: undefined }), good())), "throws"); });
test("C3-6 a duty whose effect is null", () => { deepStrictEqual(throws(() => program.check(question({ effect: null }), good())), "throws"); });
test("C3-7 a damaged question throws for a bad answer too", () => { deepStrictEqual(throws(() => program.check({}, null)), "throws"); });
test("C4-1 a refused answer stays as it was", () => {
  const answer = { acts: [act({ things: ["the key", "the key"], action: "move" })], rest: ["thanks"] }, before = structuredClone(answer);
  const result = told(() => program.check(question(), answer));
  deepStrictEqual([result?.ok, answer], [false, before]);
});
test("C2-11 an answer that is no record: the place is answer", () => { deepStrictEqual(faults([good()]), [{ code: "shape", place: "answer" }]); });
test("C3-9 a question without about", () => { deepStrictEqual(throws(() => program.check({ duty: duty() }, good())), "throws"); });
test("C3-10 a question whose about is blank", () => { deepStrictEqual(throws(() => program.check({ about: " ", duty: duty() }, good())), "throws"); });
test("C5-22 an unknown field stands after the known ones of its record", () => {
  const found = faults({ note: "x", acts: [{ note: "x", ...act({ replaces: "maybe", target: null }) }], rest: [" "] });
  deepStrictEqual(Array.isArray(found) ? found.map((f) => f?.place) : found, ["acts[0].replaces", "acts[0].target", "acts[0].note", "rest[0]", "note"]);
});
test("C5-23 places first, then kept, then the lost words", () => {
  const longer = { about: "x", duty: duty({ words: "When a guest leaves, put the key back into the grey cabinet today." }) };
  const found = told(() => program.check(longer, { acts: [act({ actor: [], target: ["the red cabinet"] })], rest: ["thanks"] }).faults.map((f) => `${f.code} ${f.place}`));
  deepStrictEqual(found, ["quote acts[0].target[0]", "quote rest[0]", "kept acts", "rest rest"]);
});
