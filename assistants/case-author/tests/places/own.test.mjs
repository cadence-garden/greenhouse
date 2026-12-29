// Words left out inside a field or a weight: an error with the path, never a gap and never nothing (M3, D1, N1, N5).
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { FORM, PROSE, cardText, flushes, told, world } from "./small.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
function without(path, change) {
  const form = FORM();
  change(form);
  const { error, where } = told(() => program.readCard(cardText({ prose: PROSE, form }))) ?? {};
  deepStrictEqual({ error, where }, { error: "fixed form: wrong type", where: path });
}
test("N1-21 a weight without its weight: an error with its path", () => without("weights[0].weight", (form) => { delete form.weights[0].weight; }));
test("N1-22 a weight without instead: an error with its path", () => without("weights[0].instead", (form) => { delete form.weights[0].instead; }));
test("N1-23 a field without kind: an error with its path", () => without("fields.words.kind", (form) => { delete form.fields.words.kind; }));
test("N1-24 a choice without values: an error with its path", () => without("fields.kind.values", (form) => { delete form.fields.kind.values; form.weights = []; }));
test("N1-25 a weight without why: an error with its path", () => without("weights[0].why", (form) => { delete form.weights[0].why; }));
test("N1-26 a weight without right: an error with its path", () => without("weights[0].right", (form) => { delete form.weights[0].right; }));
test("N1-27 a weight without field: an error with its path", () => without("weights[0].field", (form) => { delete form.weights[0].field; }));
test("M5-22 both files are flushed before they get their names", () => {
  const order = { card: { path: "CARD", sha256: "SUM", confirmed: { by: "Rita Vale", source: "YES:1" } }, out: "OUT" };
  const answer = world({ prose: PROSE, form: FORM(), order, yes: ["confirmed: SUM"] }, (place) => flushes(() => program.start(place.order)));
  deepStrictEqual(answer, { places: 24, twice: true, early: false });
});
