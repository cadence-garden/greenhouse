// start, disturbed at every step that writes something (M5, N4, N6). What is there afterwards follows from the card, not from the program.
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { FORM, PROSE, disturbed, told, world } from "./small.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const ORDER = { card: { path: "CARD", sha256: "SUM", confirmed: { by: "Rita Vale", source: "YES:2" } }, out: "OUT" };
const X = { prose: PROSE, form: FORM(), order: ORDER, yes: ["The card is good.", "confirmed: SUM"] };
const undisturbed = () => world(X, ({ order, files }) => { const { count } = disturbed(() => program.start(order)); return { count, files: files() }; });

function sweep(kind, moments, look) {
  const { count, files: right } = undisturbed();
  const wrong = [];
  for (let at = 1; at <= count; at += 1) {
    for (const when of moments) {
      const fault = world(X, (place) => look(disturbed(() => program.start(place.order), { at, when, kind }), place, right));
      if (fault) wrong.push(`${when} step ${at}: ${fault}`);
    }
  }
  deepStrictEqual({ steps: count > 0, files: Object.keys(right), wrong }, { steps: true, files: ["card.json", "places.json"], wrong: [] });
}
const both = (files, right) => ["card.json", "places.json"].every((name) => files[name] === right[name]);

test("M5-21 stopped at every step, then started again: both files as without the stop", () => sweep("stop", ["before", "middle", "after"], (_first, { order, files }, right) => {
  const answer = told(() => program.start(order));
  if (answer?.places !== 24) return `started again: ${JSON.stringify(answer)}`;
  if (Object.keys(files()).length !== 2) return `left behind: ${Object.keys(files())}`;
  return both(files(), right) ? "" : "other files than without the stop";
}));
test("N6-21 one step fails: an error leaves no file, a success leaves both", () => sweep("fail", ["before", "middle"], (first, { files }, right) => {
  if (first.error === undefined) return both(files(), right) ? "" : "no error, but the files are not right";
  return Object.keys(files()).length ? `after the error there is ${Object.keys(files())}` : "";
}));
