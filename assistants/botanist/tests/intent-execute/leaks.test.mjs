// What must stay inside: the words of the brief, the files of the run, and an answer to another text. Written from card.md only.
import { deepStrictEqual } from "node:assert";
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { BAD, BAD_TOO, BRIEF_2, GOOD, GOOD_2, entry, one, only } from "./shapes.help.mjs";
import { BRIEF_FILE, ID, REFUSED, brief, inWorld, says } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const PRIVATE = ["Dana", "meeting notes", "project folder", "Delete a note"];
const told = (value) => { const text = typeof value === "string" ? value : JSON.stringify(value ?? ""); return PRIVATE.filter((words) => text.includes(words)); };

// ---------- the brief in a message ----------
const inReason = (error) => inWorld(async (w) => {
  w.model = [(question) => { throw error(question); }, says(GOOD)];
  const answer = await w.start(program);
  const reason = answer?.reason;
  deepStrictEqual([brief(answer), typeof reason, told(reason), brief(await w.go(program))], ["waiting", "string", [], "accepted"]);
});
test("N8-1 the call fails and its message holds the whole question: the reason does not", inReason((question) => new Error(`Command failed: model --prompt ${JSON.stringify(question)}`)));
test("N8-2 the call fails with a text in place of an error: the reason does not hold it", inReason((question) => JSON.stringify(question)));
test("N8-3 the message holds one passage only", inReason((question) => new Error(`cut off after: ${question.passages[2].text}`)));

const inError = (spoil) => inWorld(async (w) => {
  const input = w.order();
  spoil(w, input);
  // The packet names the sum of the spoiled file, so that only its content is wrong.
  const { handoff } = w.order({});
  const answer = await w.try(program, "start", { ...input, handoff });
  deepStrictEqual([answer, told(w.error)], [REFUSED, []]);
});
test("N8-4 the brief is no JSON: the error does not quote it", inError((w) => w.write(BRIEF_FILE, "Delete a note, Dana.")));
test("N8-5 the brief names an unknown author: the error does not quote it", inError((w) => w.write(BRIEF_FILE, JSON.stringify({ messages: [{ by: "Dana", text: "Delete a note." }] }))));
test("N8-6 the brief has an unknown field: the error does not quote it", inError((w) => w.write(BRIEF_FILE, JSON.stringify({ messages: [{ by: "owner", text: "Save the notes." }], extra: "Delete a note" }))));

const spoiledFile = (name, change) => inWorld(async (w) => {
  await w.start(program);
  const place = w.place(name);
  w.write(place, change(w.bytes(name)));
  const answer = await w.go(program);
  deepStrictEqual([answer, told(w.error)], [REFUSED, []]);
});
test("N8-7 a saved source is cut off: the error does not quote it", spoiledFile("source", (text) => text.slice(0, text.indexOf("Dana") + 9)));
test("N8-8 a saved answer was changed: the error does not quote it", spoiledFile("answer-1", (text) => text.replace("Save the notes", "Keep the notes")));

// ---------- a file outside the folder of the run ----------
const outside = (w) => readdirSync(w.root, { recursive: true, withFileTypes: true }).filter((one) => one.isFile()).map((one) => join(one.parentPath, one.name).slice(w.root.length + 1).replaceAll("\\", "/")).filter((name) => !name.startsWith(`.local/botanist/intent/${ID}/`)).sort();
const staysInside = (model) => inWorld(async (w) => {
  const input = w.order();
  const before = outside(w);
  w.model = model;
  const answer = await w.execute(program, "start", input);
  deepStrictEqual([typeof answer?.state, outside(w)], ["string", before]);
});
test("N9-1 a finished run leaves no file beside its folder", staysInside([says(GOOD)]));
test("N9-2 two refused answers leave no file beside it either", staysInside([says(BAD), says(BAD_TOO)]));
test("N9-3 nor does a call that fails", staysInside([() => { throw new Error("usage limit reached"); }]));

// N9-4 and N9-5, the place of the state as a link, stand in links.slow.test.mjs.

// ---------- an answer to another text of the node ----------
const otherNode = (change) => inWorld(async (w) => {
  await w.start(program);
  const saved = w.value("answer-1");
  w.cutAfter("answer-1");
  w.put("answer-1", { ...saved, ...change });
  const answer = await w.go(program);
  deepStrictEqual([typeof saved?.text, answer, /answer-1/.test(w.error)], ["string", REFUSED, true]);
});
test("N3-40 a saved answer was given to another text of the node: error, it does not count", otherNode({ nodeDigest: "5".repeat(64) }));
test("N3-41 a saved answer without the digest of the node: error", otherNode({ nodeDigest: null }));

// ---------- the record of another version of the unit ----------
const byOldVersion = (w) => w.put("record", { ...w.value("record"), unit: "0-old" });
test("U1-3 another version saved the record: the same answer, the digest does not cover the version", inWorld(async (w) => {
  const first = await w.start(program);
  byOldVersion(w);
  deepStrictEqual([brief(first), await w.go(program), Object.hasOwn(first?.record ?? {}, "unit")], ["accepted", first, false]);
}));
test("U1-4 a record of another version is a good base", inWorld(async (w) => {
  const first = await w.start(program);
  byOldVersion(w);
  w.model = [...w.model, says(GOOD_2)];
  const second = await w.start(program, { id: "intent-2", route: "update", revision: "2", baseline: first?.record?.digest, base: w.place("record"), brief: "docs/change.json", text: BRIEF_2 });
  deepStrictEqual([brief(second), second?.record?.parent], ["accepted", first?.record?.digest]);
}));

// ---------- the highest number ever given ----------
const steps = (w) => async (number, before, text, answer) => {
  w.model[w.calls.length] = says(answer);
  return (await w.start(program, { id: `intent-${number}`, revision: String(number), brief: `docs/brief-${number}.json`, text: one(text), ...(before && { route: "update", baseline: before.digest, base: w.place("record", before.requestId) }) }))?.record;
};
test("M6-20 the number of a limit that was withdrawn is not given again", inWorld(async (w) => {
  const step = steps(w);
  const first = await step(1, null, "Never print. Never mail.", { ...only("limit", "Never print"), reading: [entry("p1", "limit", "Never print"), entry("p2", "limit", "Never mail")] });
  const second = await step(2, first, "Mail is allowed.", only("withdrawal", "Mail is allowed", { replaces: [{ ref: "L2", words: [] }] }));
  const third = await step(3, second, "Never burn.", only("limit", "Never burn"));
  deepStrictEqual([first, second, third].map((record) => record?.limits?.map((limit) => `${limit.id} ${limit.words}`)), [["L1 Never print", "L2 Never mail"], ["L1 Never print"], ["L1 Never print", "L3 Never burn"]]);
}));
test("M6-21 no number of an open point is given twice", inWorld(async (w) => {
  const step = steps(w);
  const first = await step(1, null, "Save the notes.", only("duty", "Save the notes"));
  const second = await step(2, first, "Good morning.", only("context", "Good morning"));
  const third = await step(3, second, "Good evening.", only("context", "Good evening"));
  const ids = [first, second, third].flatMap((record) => record?.open?.map((point) => point.id) ?? []);
  deepStrictEqual([ids.length, new Set(ids).size], [15, 15]);
}));
