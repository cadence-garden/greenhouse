// The clean calls of the full way: what goes to the model, what never does, which answers count, and how a call ends. A stand-in plays the model.
import { after, test } from "node:test";
import { deepStrictEqual, match, ok } from "node:assert";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { ACCEPTED, CARD, DESCRIBE, GAP, NO_FORM_CARD, POINT, QUESTION, REFERENCE, SAME, ask, author, clear, inputOf, json, made, names, newFolder, put, read, readSame, reference, sha, standIn, started, text, wordsFor } from "./world.help.mjs";

after(clear);
const node = (name) => readFileSync(join(import.meta.dirname, "../../nodes", `${name}.md`), "utf8");
const answer = (folder, name) => json(folder, `answers/${name}`);

// ---------- the call itself ----------

test("the call is clean: no tools, no customizations, no connections, nothing saved, an empty folder", () => {
  const { got: [one] } = ask(standIn(reference()), "reference", started());
  deepStrictEqual(one.words, ["-p", "--safe-mode", "--tools", "", "--strict-mcp-config", "--no-session-persistence", "--model", "model-1", "--effort", "medium", "--system-prompt-file", "system.txt", "--output-format", "json"]);
  deepStrictEqual([one.files, one.system], [["system.txt"], "You answer exactly in the form asked for."]);
});

// ---------- the reference ----------

test("the reference sees the text of its step, the card and the interface, and nothing else, also in a folder full of tests", () => {
  const folder = made();
  const before = json(folder, "card.json").interface;
  const sorted = names(folder);
  ok(sorted.includes("describe.mjs") && sorted.includes("list.md") && sorted.includes("own.test.mjs"));
  const { got: [one] } = ask(standIn(reference()), "reference", withoutReference(folder));
  deepStrictEqual(inputOf(one), { card: CARD, interface: before });
  deepStrictEqual(one.prompt, `${node("reference")}\n\n---\n\n${JSON.stringify({ card: CARD, interface: before }, null, 1)}`);
});
// The same files, but for the program of the reference.
function withoutReference(from) {
  const folder = newFolder();
  for (const name of names(from)) if (name !== "reference.mjs") put(folder, name, text(from, name));
  return folder;
}
test("the answer of the reference: the program lies in the folder, the choices are saved and told, model, effort and tokens are noted", () => {
  const folder = started(), { code, out } = ask(standIn(reference()), "reference", folder);
  deepStrictEqual([code, text(folder, "reference.mjs"), names(folder, "answers")], [0, REFERENCE, ["001-reference.json"]]);
  const { number, node: name, by, call, answer: saved } = answer(folder, "001-reference.json");
  deepStrictEqual([number, name, by, saved.choices.length], [1, "reference", "a clean call", 1]);
  deepStrictEqual(call, { model: "model-1", effort: "medium", tokens: { in: 123, out: 7 }, tries: 1 });
  match(out, /^choice: level 1000: opens \| error$/m);
  match(out, /130 tokens/);
});
test("a reference that is there stays: nobody is asked", () => {
  const folder = started(); put(folder, "reference.mjs", "// mine\n");
  const { code, errors, got } = ask(standIn(reference()), "reference", folder);
  deepStrictEqual([code, got.length, text(folder, "reference.mjs"), names(folder, "answers")], [1, 0, "// mine\n", []]);
  match(errors, /reference\.mjs/);
});
for (const [what, wrong] of Object.entries({
  "no program": reference({ files: {} }), "a second file": reference({ files: { "reference.mjs": REFERENCE, "own.test.mjs": "1" } }), "a program that cannot be read": reference({ files: { "reference.mjs": "export const open = (" } }),
  "no choices": reference({ choices: undefined }), "a proposal that is none of the answers": reference({ choices: [{ input: "a", answers: ["b", "c"], proposal: "d", why: "e", lines: ["M1"] }] }),
})) test(`the reference, refused and asked once more: ${what}`, () => {
  const folder = started(), { code, got } = ask(standIn(wrong, reference()), "reference", folder);
  deepStrictEqual([code, got.length, text(folder, "reference.mjs"), answer(folder, "001-reference.json").call.tries], [0, 2, REFERENCE, 2]);
});

// ---------- the first reading ----------

test("the reader gets everything that its step names", () => {
  const folder = made(), { got: [one] } = ask(standIn(read()), "reader", folder), input = inputOf(one);
  ok(one.prompt.startsWith(node("reader")));
  deepStrictEqual(Object.keys(input), ["card", "list", "tests", "cannot", "asked", "questions", "goodExamples", "values", "functions", "gaps", "remarks", "sum"]);
  deepStrictEqual([input.card, input.list, input.sum], [CARD, text(folder, "list.md"), sha(text(folder, "sums.json"))]);
  deepStrictEqual(input.tests, { "doors.help.mjs": text(folder, "doors.help.mjs"), "own.test.mjs": text(folder, "own.test.mjs") });
});
test("what the reader once missed goes along: questions, the good example with its value, the function behind accepted, endless numbers", () => {
  const { got: [one] } = ask(standIn(read()), "reader", made()), input = inputOf(one);
  ok(input.questions.includes(QUESTION));
  deepStrictEqual(input.goodExamples, { door: { input: '{"door":"north","key":{"door":"north","level":2}}', accepted: '{"open":true,"door":"north"}' } });
  deepStrictEqual(input.functions, [["M1-1", "answer", ACCEPTED], ["door", "accepted", ACCEPTED]]);
  match(input.list, /key\.level = Infinity \| refused/);
});
test("an endless number in the good example is shown as itself, and a text of that name as a text", () => {
  const files = { "describe.mjs": DESCRIBE.replace('({ door: "north", key:', '({ far: [Infinity, -Infinity, "Infinity", null], door: "north", key:') };
  const { got: [one] } = ask(standIn(read()), "reader", made({ files }));
  deepStrictEqual(inputOf(one).goodExamples.door.input, '{"far":[Infinity,-Infinity,"Infinity",null],"door":"north","key":{"door":"north","level":2}}');
});
const VALUES = {
  null: "null", text: { "door: key": '"a text"', "door: key.level": '"2"' }, "inside a list": { "all others": '["<good>"]', "door: key": "[{<good>}]", "door: key.level": "[2]" },
  "unknown field": '{<good>,"unknownField":"extra"}', "unknown field in place of door": 'unknownField: "extra"', number: "7", empty: '""', blank: '"  "',
  "last character differs, compared with the rest": '"nortx"', "blank after, compared with the rest": '"<good> "', "capitals, compared with the rest": '"NORTH"',
  fraction: "1.5", smallest: "1", "one below the smallest": "0",
};
test("the value of every made case that the list names only by a word goes along, in both readings", () => {
  const folder = made(), room = standIn(read(), readSame());
  for (const name of ["reader", "same"]) deepStrictEqual(inputOf(ask(room, name, folder).got.at(-1)).values, VALUES);
});
test("a wrong value at an edge is seen: the smallest is 0", () => {
  const { got: [one] } = ask(standIn(read()), "reader", made({ files: { "describe.mjs": DESCRIBE.replace('type: "whole", min: 1', 'type: "whole", min: 0') } })), { values } = inputOf(one);
  deepStrictEqual([values.smallest, values["one below the smallest"], values.fraction], ["0", "-1", "0.5"]);
});
// One field of every type that makes values, in a second situation; the block is never asked about it.
const DIGEST = "ab".repeat(32), MORE = `  many: {
    start: () => ({ name: "Zoe", when: "2026-01-02T03:04:05.678Z", sum: "${DIGEST}", word: "red", yes: true, list: ["one", "two"], count: 3, rows: [{ row: "first" }, { row: "last" }] }),
    run: () => 1, right: "M1", accepted: () => 1,
    lines: Object.fromEntries(["missing", "null", "type", "empty", "blank", "form", "edge", "value", "repeat", "unknown", "almost"].map((kind) => [kind, "D1"])),
    fields: { name: { type: "text", min: 2, max: 90 }, when: { type: "time" }, sum: { type: "digest" }, word: { type: "oneOf", values: ["red", "blue"] }, yes: { type: "yesNo" }, list: { type: "list", of: { type: "text" }, min: 1, max: 70, unique: true }, count: { type: "whole", min: 1, max: 9 }, rows: { type: "list", of: { type: "record", fields: { row: { type: "text" } } } } },
  },
};
export const own`;
test("lengths, times, digests, lists: each word has its value, a long one is cut with its length, and no word is forgotten", () => {
  const folder = made({ files: { "describe.mjs": DESCRIBE.replace("};\nexport const own", () => MORE) } }), { got: [one] } = ask(standIn(read()), "reader", folder), { values } = inputOf(one);
  const expected = {
    "longest, 90 characters": `"<good>${"a".repeat(28)} ... ${"a".repeat(14)}" (90 signs)`, "one too long, 91 characters": `"<good>${"a".repeat(28)} ... ${"a".repeat(14)}" (91 signs)`, "shortest, 2 characters": '"Zo"',
    "impossible day": '"2026-02-30T03:04:05.678Z" (24 signs)', "one sign long": '"<good>0"', "one sign short": `"${DIGEST.slice(1, 35)} ... ${DIGEST.slice(-14)}" (63 signs)`,
    "other value blue": '"blue"', "other value false": "false", largest: "9", "one above the largest": "10", text: { "door: key": '"a text"', "all others": '"draft"', "door: key.level": '"2"', "many: yes": '"true"', "many: count": '"3"' }, "null after a good entry": { "many: list": '["one",null]', "many: rows": "[<good>,null]" }, "repeated entry": '["one","one and another","one"]', "most, 70 entries": '["one","one and another","one and a ... nd another 69"] (70 entries)',
  };
  deepStrictEqual(Object.fromEntries(Object.keys(expected).map((word) => [word, values[word]])), expected);
  deepStrictEqual(values.smallest, "1");
  deepStrictEqual(json(folder, "cases.json").filter(({ id, set }) => set && !Object.keys(values).some((word) => id.endsWith(` ${word}`))), []);
});
test("a good example that only the program can give is never made with the reference: its function goes along", () => {
  const start = '(program) => ({ door: program.open("north", { door: "north", level: 2 }).door, key: { door: "north", level: 2 } })';
  const { code, got: [one] } = ask(standIn(read()), "reader", made({ files: { "describe.mjs": DESCRIBE.replace('() => ({ door: "north", key: { door: "north", level: 2 } })', start) } }));
  deepStrictEqual([inputOf(one).values.smallest, inputOf(one).values["inside a list"]], ["1", { "all others": '["north"]', "door: key": '[{"door":"north","level":2}]', "door: key.level": "[2]" }]);
  deepStrictEqual([code, inputOf(one).goodExamples.door], [0, { input: `only with the program: ${start}`, accepted: "only with the program, see functions" }]);
});
test("only a gap that state takes a signature for is offered; the rest is told as remarks", () => {
  const { got: [one] } = ask(standIn(read()), "reader", made());
  deepStrictEqual([inputOf(one).gaps, inputOf(one).remarks], [[GAP], [POINT]]);
  const { got: [other] } = ask(standIn(read({ signed: {} })), "reader", made({ card: NO_FORM_CARD, files: { "describe.mjs": DESCRIBE.replace(/export const places.*\n/, "") } }));
  deepStrictEqual([inputOf(other).gaps, inputOf(other).remarks], [[], [POINT]]);
});
test("neither reference nor faults go to the first reading, and the reasons under same are only announced", () => {
  const folder = made(), { got: [one] } = ask(standIn(read()), "reader", folder);
  for (const secret of [...REFERENCE.split("\n").filter((line) => line.length > 20), ...Object.entries(SAME).flat(), "the door is not compared"]) ok(!one.prompt.includes(secret) && !one.prompt.includes(JSON.stringify(secret).slice(1, -1)), secret);
});
test("a file of the tests that holds the reference stops the reading before anybody is asked", () => {
  const folder = made({ files: { "copy.help.mjs": `// a copy\n${REFERENCE}` } }), { code, errors, got } = ask(standIn(read()), "reader", folder);
  deepStrictEqual([code, got.length, names(folder, "answers")], [1, 0, []]);
  match(errors, /copy\.help\.mjs/);
});
test("the answer of the reader is saved as state reads it, and until the reasons are read state does not say READY", () => {
  const folder = made(), { code, out } = ask(standIn(read()), "reader", folder);
  deepStrictEqual(code, 0);
  const saved = answer(folder, "001-reader.json");
  deepStrictEqual([saved.number, saved.node, saved.by, saved.answer.sum, saved.answer.signed], [1, "reader", "the second reader", sha(text(folder, "sums.json")), { [GAP]: "open writes nothing" }]);
  deepStrictEqual([saved.answer.duties.same, saved.answer.findings], ["not read yet", [{ place: "same", what: "4 reasons are not read yet: the second reading is missing" }]]);
  deepStrictEqual(saved.call, { model: "model-1", effort: "medium", tokens: { in: 123, out: 7 }, tries: 1 });
  match(out, /ask\.mjs same/);
  ok(author(folder, "state").lines.includes("finding of the reader: same: 4 reasons are not read yet: the second reading is missing"));
});
test("no reason under same: the answer says so, and no second reading is missing", () => {
  const folder = made({ same: {} }), { out } = ask(standIn(read()), "reader", folder), { answer: saved } = answer(folder, "001-reader.json");
  deepStrictEqual([saved.duties.same, saved.findings, /ask\.mjs same/.test(out)], ["no entry", [], false]);
});
test("a finding stays word for word and is told", () => {
  const finding = { place: "N1-1", what: "the card says otherwise" }, folder = made({ same: {} });
  const { code, out } = ask(standIn(read({ findings: [finding] })), "reader", folder);
  deepStrictEqual([code, answer(folder, "001-reader.json").answer.findings], [0, [finding]]);
  match(out, /^finding: N1-1: the card says otherwise$/m);
});
test("changed since the last make: nobody is asked", () => {
  const folder = made(); put(folder, "doors.help.mjs", 'export const SOUTH = "east";\n');
  const { code, errors, got } = ask(standIn(read()), "reader", folder);
  deepStrictEqual([code, got.length], [1, 0]);
  match(errors, /make/);
});
test("the short way: nobody is asked, for none of the three", () => {
  const folder = started({ reader: null });
  for (const name of ["reference", "reader", "same"]) { const { code, errors, got } = ask(standIn(read()), name, folder); deepStrictEqual([code, got.length], [1, 0]); match(errors, /short way/); }
});
test("a card that is not the ordered one: nobody is asked", () => {
  const folder = started(); put(folder, "card.md", `${CARD}\n`);
  const { code, errors, got } = ask(standIn(reference()), "reference", folder);
  deepStrictEqual([code, got.length], [1, 0]);
  match(errors, /^card\.md does not match the order/);
});

// ---------- the second reading ----------

test("the second reading sees the reasons, and its word joins the first answer in a new file", () => {
  const folder = made(), room = standIn(read(), readSame());
  ask(room, "reader", folder);
  const { code, got } = ask(room, "same", folder), input = inputOf(got[1]);
  ok(got[1].prompt.startsWith(node("same")));
  deepStrictEqual([code, input.same, input.card, input.list], [0, SAME, CARD, text(folder, "list.md")]);
  ok(!got[1].prompt.includes("need(key.door === door)"));
  deepStrictEqual(names(folder, "answers"), ["001-reader.json", "002-reader.json"]);
  const saved = answer(folder, "002-reader.json");
  deepStrictEqual([saved.number, saved.by, saved.answer], [2, "the second reader", { ...answer(folder, "001-reader.json").answer, findings: [], duties: { fromProgram: "none found", idle: "none found", weak: "none found", cannot: "none found", same: "4 reasons read, all true" } }]);
});
test("a wrong reason is a finding beside those of the first reading; read again it is replaced, not doubled", () => {
  const first = { place: "N1-1", what: "a" }, wrong = { place: "same/[key !== null &&]", what: "b" }, folder = made(), room = standIn(read({ findings: [first] }), readSame({ findings: [wrong] }), readSame());
  for (const name of ["reader", "same"]) ask(room, name, folder);
  deepStrictEqual(answer(folder, "002-reader.json").answer.findings, [first, wrong]);
  ask(room, "same", folder);
  deepStrictEqual(answer(folder, "003-reader.json").answer.findings, [first]);
});
test("the second reading before the first, or after a change of the tests: nobody is asked", () => {
  const folder = made(), room = standIn(read(), readSame());
  deepStrictEqual([ask(room, "same", folder).code, names(folder, "answers")], [1, []]);
  ask(room, "reader", folder);
  put(folder, "doors.help.mjs", 'export const SOUTH = "west";\n');
  author(folder, "make");
  const { code, got, errors } = ask(room, "same", folder);
  deepStrictEqual([code, got.length, names(folder, "answers")], [1, 1, ["001-reader.json"]]);
  match(errors, /reader/);
});
test("the reasons were taken out after the first reading: the answer says no entry, and nobody is asked", () => {
  const folder = made(), room = standIn(read(), readSame());
  ask(room, "reader", folder);
  put(folder, "faults.mjs", text(folder, "faults.mjs").replace(/export const same.*\n/, ""));
  const { code, got } = ask(room, "same", folder), { answer: saved } = answer(folder, "002-reader.json");
  deepStrictEqual([code, got.length, saved.duties.same, saved.findings], [0, 1, "no entry", []]);
});

// Up to 1.3.0 the second reading dropped every finding that the first one had put at the place "same", and the state could say READY without it. The first of these two begins like the mark.
const OWN = [{ place: "same", what: "the second reading is missing in the list of N1-1" }, { place: "same/N1-1", what: "asks what N1-2 asks" }];
const KEPT = OWN.map(({ place, what }) => ({ place: `first reading, ${place}`, what }));
const REPLACED = { place: "same/[key !== null &&]", what: "b" };
test("a finding of the first reading at the place same stays after the second reading, and the state is not READY", () => {
  const folder = made(), room = standIn(read({ findings: OWN }), readSame());
  for (const name of ["reader", "same"]) ask(room, name, folder);
  deepStrictEqual(answer(folder, "002-reader.json").answer.findings, KEPT);
  const { lines } = author(folder, "state");
  for (const { place, what } of KEPT) ok(lines.includes(`finding of the reader: ${place}: ${what}`));
  ok(!lines.some((line) => line.startsWith("READY")));
});
test("it stays also when the second reading is made again, which replaces only its own findings", () => {
  const folder = made(), room = standIn(read({ findings: OWN }), readSame({ findings: [REPLACED] }), readSame());
  for (const name of ["reader", "same"]) ask(room, name, folder);
  deepStrictEqual(answer(folder, "002-reader.json").answer.findings, [...KEPT, REPLACED]);
  ask(room, "same", folder);
  deepStrictEqual(answer(folder, "003-reader.json").answer.findings, KEPT);
});
test("it stays also when there is no reason, and when a reason comes only after the first reading", () => {
  const folder = made({ same: {} }), room = standIn(read({ findings: OWN }), readSame()), faults = text(made(), "faults.mjs");
  for (const name of ["reader", "same"]) ask(room, name, folder);
  deepStrictEqual(answer(folder, "002-reader.json").answer.findings, KEPT);
  const later = made({ same: {} }), again = standIn(read({ findings: OWN }), readSame());
  ask(again, "reader", later); put(later, "faults.mjs", faults); ask(again, "same", later);
  deepStrictEqual(answer(later, "002-reader.json").answer.findings, KEPT);
});
// Its words end like the mark, but it stands at another place.
const NEAR = { place: "same/N1-1", what: "of this record the second reading is missing" };
test("an answer that a helper gave and somebody saved by hand: only the mark goes", () => {
  const folder = made(), room = standIn(read(), readSame());
  ask(room, "reader", folder);
  const saved = answer(folder, "001-reader.json");
  put(folder, "answers/001-reader.json", JSON.stringify({ ...saved, answer: { ...saved.answer, findings: [OWN[0], { place: "same", what: "the second reading is missing" }, NEAR] } }));
  ask(room, "same", folder);
  deepStrictEqual(answer(folder, "002-reader.json").answer.findings, [KEPT[0], { ...NEAR, place: `first reading, ${NEAR.place}` }]);
});

// ---------- answers that do not count ----------

for (const [what, wrong] of Object.entries({
  "no record": "I found nothing.", "a list": "[]", "another sum": read({ sum: "0".repeat(64) }), "a duty without a word": read({ duties: { fromProgram: "none found", idle: " ", weak: "none found", cannot: "none found" } }),
  "a finding without its place": read({ findings: [{ what: "wrong" }] }), "no findings": read({ findings: undefined }), "a gap that was not offered": read({ signed: { "gap/no fixed form: states, stops and repeats have no places": "none" } }), "a gap signed with a blank": read({ signed: { [GAP]: " " } }),
})) test(`the reader, refused and asked once more: ${what}`, () => {
  const folder = made(), { code, got } = ask(standIn(wrong, read()), "reader", folder);
  deepStrictEqual([code, got.length, answer(folder, "001-reader.json").call], [0, 2, { model: "model-1", effort: "medium", tokens: { in: 246, out: 14 }, tries: 2 }]);
  ok(got[1].prompt.startsWith(got[0].prompt) && got[1].prompt.length > got[0].prompt.length, "the reason of the refusal goes along");
});
for (const [what, wrong] of Object.entries({ "no word on the reasons": readSame({ duties: {} }), "a finding on something else": readSame({ findings: [{ place: "N1-1", what: "x" }] }) })) test(`the second reading, refused and asked once more: ${what}`, () => {
  const folder = made(), room = standIn(read(), wrong, readSame());
  ask(room, "reader", folder);
  const { code, got } = ask(room, "same", folder);
  deepStrictEqual([code, got.length, answer(folder, "002-reader.json").answer.duties.same], [0, 3, "4 reasons read, all true"]);
});
test("a record inside of a code block counts", () => {
  const folder = made();
  deepStrictEqual([ask(standIn(`Here it is:\n\`\`\`json\n${JSON.stringify(read())}\n\`\`\``), "reader", folder).code, names(folder, "answers")], [0, ["001-reader.json"]]);
});
test("refused twice: no third call, no answer, exit code 2, a helper is named, and both tries are noted", () => {
  const folder = made(), { code, errors, got } = ask(standIn("no", "no", read()), "reader", folder);
  deepStrictEqual([code, got.length, names(folder, "answers"), names(folder, "calls")], [2, 2, [], ["001-reader.json"]]);
  match(errors, /helper/);
  const { model, effort, tries } = json(folder, "calls/001-reader.json");
  deepStrictEqual([model, effort, tries.map(({ tokens }) => tokens), tries.map(({ text: said }) => said)], ["model-1", "medium", [{ in: 123, out: 7 }, { in: 123, out: 7 }], ["no", "no"]]);
});
for (const [what, raw] of Object.entries({ "nothing comes back": "", "the model reports an error": JSON.stringify({ type: "result", is_error: true, result: "signed out", usage: {} }) })) test(`${what}: no answer, exit code 2, and nobody is asked a second time`, () => {
  const folder = made(), { code, got } = ask(standIn({ raw }, read()), "reader", folder);
  deepStrictEqual([code, got.length, names(folder, "answers"), names(folder, "calls")], [2, 1, [], ["001-reader.json"]]);
});
test("--show gives the whole question and asks nobody", () => {
  const folder = made(), { code, out, got } = ask(standIn(read()), "reader", folder, { more: ["--show"] });
  deepStrictEqual([code, got.length, names(folder, "calls"), inputOf({ prompt: out.trimEnd() }).card], [0, 0, [], CARD]);
  ok(out.startsWith(node("reader")));
});
for (const [what, words, says] of [["no model", (all) => all.filter((_one, at) => at !== 3 && at !== 4), /model/], ["a model with other signs", (all) => all.with(4, "a;b"), /model/], ["an unknown word", (all) => [...all, "--fast"], /--fast/], ["an unknown step", (all) => all.with(1, "survivor"), /survivor/]]) test(`the command is refused: ${what}`, () => {
  const room = standIn(read()), folder = made(), { status, stderr } = spawnSync(process.execPath, words(wordsFor(room, "reader", folder)), { encoding: "utf8" });
  match(stderr.split("\n")[0], says);
  deepStrictEqual([status, names(room).filter((name) => /^got-/.test(name)), names(folder, "calls")], [1, [], []]);
});

// ---------- the end of a call ----------

// Whoever still runs looks for "go" every 20 ms and leaves the file "went-on".
async function wentOn(room) {
  writeFileSync(join(room, "go"), "");
  for (const until = Date.now() + 1000; !existsSync(join(room, "went-on")) && Date.now() < until;) await pause(20);
  return existsSync(join(room, "went-on"));
}
// Until the stand-in waits. A program that ends before asks nobody.
async function waits(room, child) { while (!existsSync(join(room, "waits"))) { ok(child.exitCode === null, "the program ended without a call"); await pause(20); } }
test("limit of time: the call is gone, no answer, nobody is asked again", async () => {
  const folder = made(), room = standIn("wait", read()), { code, got } = ask(room, "reader", folder, { more: ["--limit", "1"], shortMinute: true });
  deepStrictEqual([code, got.length, names(folder, "answers"), json(folder, "calls/001-reader.json").tries[0].word], [2, 1, [], "limit of time, 1 minutes"]);
  deepStrictEqual(await wentOn(room), false);
});
test("the check works: without a stop the call is seen to go on", async () => {
  const folder = made(), room = standIn("wait"), child = spawn(process.execPath, wordsFor(room, "reader", folder), { stdio: "ignore" }), ended = once(child, "exit");
  await waits(room, child);
  deepStrictEqual(await wentOn(room), true);
  await ended;
});
// Windows has no such signals between processes: a program that is ended from outside is ended hard there.
if (process.platform === "win32") console.log("Not on this system: the case of a program that is ended by a signal, see tests/README.md");
else test("the program is ended by SIGTERM: its call is gone too, and the note stays", { timeout: 60_000 }, async () => {
  const folder = made(), room = standIn("wait"), child = spawn(process.execPath, wordsFor(room, "reader", folder), { stdio: "ignore" }), ended = once(child, "exit");
  await waits(room, child);
  child.kill("SIGTERM");
  deepStrictEqual(await ended, [null, "SIGTERM"]);
  deepStrictEqual([await wentOn(room), json(folder, "calls/001-reader.json").tries[0].word], [false, "asked, no answer yet"]);
});
