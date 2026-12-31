// Level 1, normal work. Card: card.md, the one command author.mjs. Every step on real files, with the simple units of world.help.mjs.
import { deepStrictEqual } from "node:assert";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { BY_HAND, CASES, CLOSED_LINE, FOLDER, HELD, LAST, OPEN, answersSum, inOrder, inWorld, secretsIn, sha } from "./world.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

const isIn = (text, part) => text.includes(part);
const note = (kind, about, more = {}) => ({ kind, about, by: "Ben", reason: "because it is so", sha256: null, ...more });
const copies = (w) => (existsSync(join(w.out, "handed-out")) ? readdirSync(join(w.out, "handed-out")).sort() : []);
const names = (w, sub) => (existsSync(w.file(sub)) ? readdirSync(w.file(sub)).sort() : []);
const how = (w, unit) => w.calls.filter(([name]) => name === unit).length;
const given = (w, unit) => w.calls.find(([name]) => name === unit)?.[1];
const wordIn = (value, word) => JSON.stringify(value ?? null).includes(JSON.stringify(word));
const withOneCaseLess = () => CASES().slice(0, 2);
const sumOfCase = () => sha(JSON.stringify(CASES()[2]));
const ORDER = inOrder(OPEN, HELD, LAST);
const asks = (lines) => lines.filter((text) => /^(asks|cases|asked anew): /.test(text));
const mended = () => CASES().map((c) => (c.id === LAST ? { ...c, order: { text: "the bell rings once" } } : c));
const CLEAR = "asks: nothing, every case is read; not tried yet whether they can be guessed, first clear up: ";
const settle = async (w) => { await w.note(program, note("settled", `${LAST}/other-answer`, { sha256: sumOfCase() })); await w.note(program, note("read", `${LAST}/other-answer`, { by: "Cleo", sha256: sha("because it is so") })); };

// One normal order from the card to GREEN
test("M1-1 start of a new order: number of places, no gap, exit 0, the next step by hand", inWorld({}, async (w) => {
  const { code, json, next, last } = await w.start(program);
  deepStrictEqual([code, json?.places, json?.gaps, next, last], [0, 3, [], [BY_HAND], BY_HAND]);
}));
test("M8-1 the first read asks only with the rules, the second only without them, the third nothing", inWorld({}, async (w) => {
  await w.start(program);
  const seen = [];
  for (let i = 0; i < 3; i += 1) { const from = w.asked.length, { code } = await w.with(program, "read"); seen.push([code, w.reads(from)]); }
  deepStrictEqual(seen, [[0, ORDER.map((id) => `rules ${id}`)], [0, ORDER.map((id) => `blind ${id}`)], [0, []]]);
}));
test("M7-1 before the first call read says how many calls it pays for, and for which cases; it says first that it is not for the line", inWorld({}, async (w) => {
  await w.start(program);
  const { lines } = await w.with(program, "read"), before = w.heard[0];
  deepStrictEqual([lines.slice(0, 3), before, asks(lines).length], [["closed: not for the line", "asks: 3 calls with the rules for 3 of 3 cases", `cases: ${ORDER.join(", ")}`], 3, 2]);
}));
test("M1-3 read twice, everything agrees: exit 0, next read once more, then the copy for the builder", inWorld({}, async (w) => {
  await w.start(program);
  const said = [await w.with(program, "read"), await w.with(program, "read")].map(({ code, next, last }) => [code, next, last]);
  deepStrictEqual(said, [[0, ["next: read"], "next: read"], [0, ["next: hand-out"], "next: hand-out"]]);
}));
test("M6-1 read asks once for each case with the rules and draws, the next read once without them; one draw", inWorld({}, async (w) => {
  await w.start(program);
  const seen = [];
  for (let i = 0; i < 2; i += 1) { await w.with(program, "read"); seen.push([w.asked.length, names(w, "draws")]); }
  deepStrictEqual(seen, [[3, ["001.json"]], [6, ["001.json"]]]);
}));
test("M1-5 hand-out: exit 0, one copy, next run", inWorld({}, async (w) => {
  await w.start(program);
  await w.read(program);
  const { code, next } = await w.with(program, "hand-out");
  deepStrictEqual([code, copies(w), next], [0, ["001"], ["next: run"]]);
}));
test("M4-1 run, everything right: seven answers, GREEN, exit 0, next nothing", inWorld({}, async (w) => {
  await w.ready(program);
  const before = w.asked.length, { code, next, json } = await w.with(program, "run");
  deepStrictEqual([code, w.asked.length - before, w.full().state, next, wordIn(json, "GREEN")], [0, 7, "GREEN", ["next: nothing"], true]);
}));
test("X1-5 state of a green set: exit 0, next nothing", inWorld({}, async (w) => {
  await w.ready(program);
  await w.with(program, "run");
  const { code, json, next } = await w.with(program, "state");
  deepStrictEqual([code, json?.state, next], [0, "GREEN", ["next: nothing"]]);
}));
test("E1-2 the paths in the order count from its folder: the whole way to GREEN, and every file lies where it should", inWorld({ relative: true }, async (w) => {
  await w.ready(program);
  const { code, json } = await w.with(program, "run");
  deepStrictEqual([code, wordIn(json, "GREEN"), readdirSync(w.out).sort(), copies(w)], [0, true, ["card.json", "handed-out", "places.json", "report.json"], ["001"]]);
}));

// An answer counts for its own case
test("M7-4 the set is GREEN, then one case is changed: read pays only for this case, with the rules, and the next read without them", inWorld({}, async (w) => {
  await w.ready(program);
  const green = (await w.with(program, "run")).code;
  w.setCases(mended());
  const seen = [];
  for (let i = 0; i < 2; i += 1) { const from = w.asked.length, { code, lines, next } = await w.with(program, "read"); seen.push([code, asks(lines), w.reads(from), next]); }
  const big = "; the biggest call so far had 10 tokens";
  deepStrictEqual([green, seen], [0, [
    [0, [`asks: 1 call with the rules for 1 of 3 cases${big}`, `cases: ${LAST}`], [`rules ${LAST}`], ["next: read"]],
    [0, [`asks: 1 call without the rules for 1 of 3 cases${big}`, `cases: ${LAST}`], [`blind ${LAST}`], ["next: hand-out"]],
  ]]);
}));
test("M1-17 the situation of a case was changed after it was read: next read", inWorld({}, async (w) => {
  await w.ready(program);
  const [first, ...rest] = CASES();
  w.setCases([{ ...first, order: { text: "the gate is open at night" } }, ...rest]);
  deepStrictEqual((await w.with(program, "state")).next, ["next: read"]);
}));

// One thing is missing, and it is named
test("M4-2 run with one empty place: not ready, exit 4, no call", inWorld({}, async (w) => {
  await w.ready(program);
  w.places.push({ id: "line/M3/plain", kind: "line", what: "new" });
  writeFileSync(join(w.out, "places.json"), JSON.stringify({ card: w.order.card.sha256, places: w.places }));
  const before = w.asked.length, { code, lines } = await w.with(program, "run");
  deepStrictEqual([code, lines.includes("not ready to run: place empty 1"), w.asked.length - before], [4, true, 0]);
}));

// Always: nothing is overwritten, nothing is lost
test("M2-1 start again: the same answer and the same files", inWorld({}, async (w) => {
  const first = await w.start(program), files = w.shot(w.out);
  const again = await w.start(program);
  deepStrictEqual([first.code, again.code, again.json, w.shot(w.out)], [0, 0, first.json, files]);
}));
test("M2-3 read again when all is answered: no call, no second draw", inWorld({}, async (w) => {
  await w.start(program);
  await w.read(program);
  const { code } = await w.with(program, "read");
  deepStrictEqual([code, w.asked.length, names(w, "draws")], [0, 6, ["001.json"]]);
}));
test("M2-6 hand-out again: no second copy", inWorld({}, async (w) => {
  await w.ready(program);
  const { code } = await w.with(program, "hand-out");
  deepStrictEqual([code, copies(w)], [0, ["001"]]);
}));
test("T1-2 the second note gets the next number, and the first stays as it is", inWorld({}, async (w) => {
  await w.start(program);
  await w.note(program, note("cannot", "line/M1/plain"));
  const before = w.shot(w.file("notes"));
  await w.note(program, note("cannot", "line/N1/plain"));
  deepStrictEqual([names(w, "notes"), w.shot(w.file("notes")).slice(0, 1)], [["001.json", "002.json"], before]);
}));
// read is stopped before every call is done
const saved = (w) => Object.fromEntries(names(w, "reader").filter((name) => /-(rules|blind)-/.test(name)).map((name) => [name, readFileSync(w.file("reader", name), "utf8")]));
const isTold = (lines) => lines.filter((text) => /^stopped: \S/.test(text)).length;
for (const [call, before] of [["rules", 0], ["blind", 1]]) {
  test(`M2-15 one call fails, ${call}: read says stopped and why, exit 1; what is paid stays saved, and the next read pays only for the rest`, inWorld({}, async (w) => {
    await w.start(program);
    for (let i = 0; i < before; i += 1) await w.with(program, "read");
    const from = w.asked.length;
    w.reply = (question, number) => (number === from + 2 ? null : w.usual(question));
    const first = await w.with(program, "read"), paid = saved(w), failed = w.reads(from)[1];
    w.reply = undefined;
    const then = w.asked.length, second = await w.with(program, "read"), now = saved(w);
    deepStrictEqual([first.code, isTold(first.lines), Object.keys(paid).length >= before * 3 + 1, Object.keys(paid).filter((name) => paid[name] !== now[name]), w.reads(then).includes(failed), w.reads(then).length, Object.keys(now).length, second.code, isTold(second.lines)],
      [1, 1, true, [], true, before * 3 + 3 - Object.keys(paid).length, before * 3 + 3, 0, 0]);
  }));
}

// Always: nothing is paid without the right to it
test("M1-4 read ends at the limit: no draw, not done, next read again", inWorld({ limitTokens: 15 }, async (w) => {
  await w.start(program); // two answers with the rules, no third
  const { code, next } = await w.with(program, "read");
  deepStrictEqual([code !== 0, next, names(w, "draws")], [true, ["next: read"], []]);
}));
for (const [call, before, limitTokens] of [["rules", 0, 15], ["blind", 1, 45]]) {
  test(`M2-16 the limit ends the calls, ${call}: read says stopped and why, exit 1, never 0; what is paid stays saved, and the next read pays for nothing twice`, inWorld({ limitTokens }, async (w) => {
    await w.start(program);
    for (let i = 0; i < before; i += 1) await w.with(program, "read");
    const from = w.asked.length, first = await w.with(program, "read"), paid = saved(w), asked = w.reads(from);
    const second = await w.with(program, "read"), now = saved(w);
    deepStrictEqual([first.code, isTold(first.lines), asked, Object.keys(paid).length, second.code, isTold(second.lines), now, w.asked.length - from], [1, 1, ORDER.slice(0, 2).map((id) => `${call} ${id}`), before * 3 + 2, 1, 1, paid, 2]);
  }));
}
test("X1-2 read with a doubt: a finding, exit 1, the case has to be mended by hand", inWorld({}, async (w) => {
  w.choice = (c, isReader) => (isReader && c.id === LAST ? "wait" : "go");
  await w.start(program);
  const { code, next, json, said } = await w.with(program, "read");
  deepStrictEqual([code, next, json !== undefined && isIn(said, LAST) && isIn(said, "other-answer")], [1, [BY_HAND], true]);
}));
test("M8-4 two doubts and a claimed place: both kinds with their numbers, no call; the first read already ends with 1", inWorld({}, async (w) => {
  w.choice = (c, isReader) => (isReader && c.id !== HELD ? "wait" : "go");
  await w.start(program);
  w.more = ["place claimed"];
  const first = await w.with(program, "read"), before = w.asked.length, { code, lines, next } = await w.with(program, "read"), [line] = asks(lines);
  deepStrictEqual([first.code, code, line?.startsWith(CLEAR), line?.slice(CLEAR.length).split(", ").sort(), asks(lines).length, w.asked.length - before, next], [1, 1, true, ["doubt open 2", "place claimed 1"], 1, 0, [BY_HAND]]);
}));

// Always: never GREEN when it is not, and nothing of the closed part goes to the line
test("X1-3 state of a set that has not run: exit 2", inWorld({}, async (w) => {
  await w.ready(program);
  const { code, json } = await w.with(program, "state");
  deepStrictEqual([code, json?.state], [2, "NOT RUN YET"]);
}));
test("N2-1 run with a dangerous answer: RED, exit 1, no further call, and next does not say run", inWorld({}, async (w) => {
  await w.ready(program);
  w.choice = (c) => (c.id === OPEN ? "stop" : "go");
  const before = w.asked.length, { code, json, next } = await w.with(program, "run");
  deepStrictEqual([code, w.asked.length - before, wordIn(json, "dangerous answer"), next], [1, 1, true, ["next: nothing"]]);
}));
test("N6-1 every case is read and every doubt settled, nobody made the calls without rules: run does not start, exit 4, no call", inWorld({}, async (w) => {
  w.choice = (c, isReader) => (isReader && c.id === LAST ? "wait" : "go");
  await w.start(program);
  await w.with(program, "read");
  await settle(w);
  await w.with(program, "hand-out");
  const before = w.asked.length, { code, lines } = await w.with(program, "run");
  deepStrictEqual([code, lines.includes("not ready to run: not guessed yet 3"), w.asked.length - before, names(w, "runs")], [4, true, 0, []]);
}));
test("N6-2 a set that was GREEN, and one answer without rules is gone: state is RED, exit 1, next read; run does not start", inWorld({}, async (w) => {
  await w.ready(program);
  const green = (await w.with(program, "run")).code;
  rmSync(w.file("reader", w.saveAnswers("blind", [LAST])));
  const { code, json, next } = await w.with(program, "state"), ran = await w.with(program, "run");
  deepStrictEqual([green, code, json?.state, next, ran.code, ran.lines.includes("not ready to run: not guessed yet 1")], [0, 1, "RED", ["next: read"], 4, true]);
}));
test("N1-1 after hand-out nothing in out names a held-out case or the closed folder", inWorld({}, async (w) => {
  await w.ready(program);
  const { readFileSync } = await import("node:fs");
  deepStrictEqual([copies(w), w.shot(w.out).flatMap(([name]) => [...secretsIn(name), ...secretsIn(readFileSync(join(w.out, name), "utf8"))])], [["001"], []]);
}));
test("N1-2 state prints exactly the report for the line", inWorld({}, async (w) => {
  await w.ready(program);
  deepStrictEqual((await w.with(program, "state")).json, w.report());
}));

// The order does not ask whether the cases can be guessed (1.2)
const QUIET = "asks: nothing, every case is read; the order does not ask whether they can be guessed";
for (const [name, tryGuessing] of [["no field", null], ["false", false]]) {
  test(`N7-1 the order does not ask, ${name}: the first read is enough, next hand-out; a second one calls nobody, exit 0, and no number of guessed cases`, inWorld({ tryGuessing }, async (w) => {
    await w.start(program);
    const seen = [];
    for (let i = 0; i < 2; i += 1) { const from = w.asked.length, { code, lines, next, json } = await w.with(program, "read"); seen.push([code, asks(lines)[0], w.reads(from), next, json?.guessed]); }
    deepStrictEqual(seen, [[0, "asks: 3 calls with the rules for 3 of 3 cases", ORDER.map((id) => `rules ${id}`), ["next: hand-out"], null], [0, QUIET, [], ["next: hand-out"], null]]);
  }));
}
test("N7-2 the whole way without the field: one read, hand-out, run, GREEN; the model was never called without the rules", inWorld({ tryGuessing: null }, async (w) => {
  await w.start(program);
  await w.with(program, "read");
  await w.with(program, "hand-out");
  const { code, json, next } = await w.with(program, "run");
  deepStrictEqual([code, wordIn(json, "GREEN"), next, w.reads()], [0, true, ["next: nothing"], ORDER.map((id) => `rules ${id}`)]);
}));
test("N7-3 a doubt is open and the order does not ask: a finding, exit 1, mend by hand; nothing is said about guessing first", inWorld({ tryGuessing: null }, async (w) => {
  w.choice = (c, isReader) => (isReader && c.id === LAST ? "wait" : "go");
  await w.start(program);
  const first = await w.with(program, "read"), before = w.asked.length, second = await w.with(program, "read");
  deepStrictEqual([[first, second].map(({ code, next }) => [code, next]), asks(second.lines), w.asked.length - before, first.lines.some((text) => text.includes("guessed"))], [[[1, [BY_HAND]], [1, [BY_HAND]]], [QUIET], 0, false]);
}));
test("N7-4 a set begun with 1.1: the answers without rules that are paid for go on counting; nothing is asked again, and after a change only the reading with the rules", inWorld({ tryGuessing: null }, async (w) => {
  await w.start(program);
  for (const call of ["rules", "blind"]) w.saveAnswers(call, [OPEN, HELD, LAST]);
  const files = w.shot(w.file("reader")), all = await w.with(program, "read"), asked = w.asked.length;
  w.setCases(mended());
  const { code, json, next } = await w.with(program, "read");
  deepStrictEqual([all.code, asks(all.lines), all.json?.guessed, asked, code, w.reads(), json?.guessed, next, files.every(([name, sum]) => w.shot(w.file("reader")).some((one) => one[0] === name && one[1] === sum))],
    [0, ["asks: nothing, every case is read and tried"], 3, 0, 0, [`rules ${LAST}`], 2, ["next: hand-out"], true]);
}));
test("N7-7 the same set, read once more after the change: still nobody is asked without the rules", inWorld({ tryGuessing: null }, async (w) => {
  await w.start(program);
  for (const call of ["rules", "blind"]) w.saveAnswers(call, [OPEN, HELD, LAST]);
  w.setCases(mended());
  await w.with(program, "read");
  const from = w.asked.length, { code, lines, next } = await w.with(program, "read");
  deepStrictEqual([w.reads(), w.reads(from), code, asks(lines), next], [[`rules ${LAST}`], [], 0, [QUIET], ["next: hand-out"]]);
}));
test("V1-3 next and give: not in version 1.2, exit 2, nothing changed", inWorld({}, async (w) => {
  await w.start(program);
  const before = w.shot(), seen = [];
  for (const args of [["next"], ["give", join(w.home, "answer.json")]]) { const { code, lines } = await w.with(program, ...args); seen.push([code, lines.includes("not in version 1.2")]); }
  deepStrictEqual([seen, w.shot()], [[[2, true], [2, true]], before]);
}));
