// Tests of the unit `run`, written from card.md and interface.md alone. Run: SUBJECT=<program> node --test run.test.mjs
// The model is always a stand-in. `faults` in an expected value: the world complains about every broken rule of the card (order of the calls,
// limit, number of calls out, saved at once, nothing replaced, no case named, `used`), see world.help.mjs.
// "(reading 3)" in a name: the card does not settle it; see questions.md, number 3.
import { real, under } from "./watch.help.mjs";
import { deepStrictEqual as same, ok } from "node:assert";
import { spawnSync } from "node:child_process";
import { after, test } from "node:test";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { AT, ID, MODEL, TEXT, World, answer, asFiles, baseOf, go, kase, makeNode, program, sha, well } from "./world.help.mjs";

const { due, spentIn, runRounds } = program;
const OLD_NODE = makeNode("An earlier text.");
// An answer for an earlier text: it does not count, but it gives a biggest call, so that several calls may be out at once
const old = (tokens = 100) => asFiles(answer(kase(99), 1, "right", { node: OLD_NODE, tokens: { in: tokens, out: 0 } }));
const three = () => [kase(1), kase(2), kase(3)];
const paid = (n) => ({ text: TEXT.right, in: n, out: 0 });

// Rounds and number of runs
test("M1-1 the example: three ordinary, one dangerous, everything right: 4 calls, then 4 more; the same call again: none", async () => {
  const cases = [...three(), kase(4, true)], first = await go({ cases }), again = await go({ cases, files: Object.fromEntries(first.store) });
  same([first.short, first.order, first.answers.length, again.short], [well(8), "1 2 3 4 4 4 4 4", 8, well(0)]);
});
test("M1-2 run 2 of every case, then run 3, and so on", async () => {
  const w = await go({ cases: [kase(1, true), kase(2, true), kase(3)], says: (n) => (n === 3 ? "wrong" : "right"), parallel: 1 });
  same([w.short, w.order], [well(13), "1 2 3 1 2 3 1 2 3 1 2 1 2"]);
});
test("M1-3 the first call of round 1 is the slowest: no repeat begins before it is back", async () => {
  const w = await go({ cases: [kase(1), kase(2, true), kase(3, true)], files: old(), release: "last" });
  same([w.short, w.order.slice(0, 5)], [well(11), "1 2 3"]);
});
test("M1-4 a call of round 1 fails: it is tried again before the repeats", async () => {
  const w = await go({ cases: [kase(1, true), kase(2)], files: old(), says: (n, nth) => (n === 2 && nth === 1 ? null : "right") });
  same([w.short, w.order], [well(7, "done", 6), "1 2 2 1 1 1 1"]);
});
test("M2-1 an ordinary case: right once is enough; wrong, dangerous or unreadable at first: two more, whatever they say", async () => {
  const w = await go({ cases: [kase(1), kase(2), kase(3), kase(4)], stop: false, says: (n, nth) => (nth > 1 ? "right" : ["right", "wrong", "never", "unreadable"][n - 1]) });
  same([w.short, w.order], [well(10), "1 2 3 4 2 3 4 2 3 4"]);
});
test("M2-2 due: from nothing, after round 1, with a hole, and nothing", () => {
  const cases = [kase(1), kase(2, true), kase(3)], say = (...answers) => due({ cases, node: makeNode(), model: MODEL, effort: "medium", answers: answers.map(({ content }) => content) }).map((job) => `${job.case.slice(-1)}.${job.run}`).join(" ");
  const [a, b, c] = cases, round1 = [answer(a, 1, "wrong"), answer(b, 1), answer(c, 1)];
  same([say(), say(...round1), say(...round1, answer(b, 3), answer(a, 3)), say(...round1, ...[2, 3, 4, 5].map((r) => answer(b, r)), answer(a, 2), answer(a, 3))],
    ["1.1 2.1 3.1 2.2 2.3 2.4 2.5", "1.2 2.2 1.3 2.3 2.4 2.5", "1.2 2.2 2.4 2.5", ""]);
  same(due({ cases: [a], node: makeNode(), model: MODEL, effort: "medium", answers: [] }), [{ case: ID(1), run: 1 }]);
});
test("M2-3 the key was changed after the run: today's mark decides, not `was`", async () => {
  const before = answer(kase(1), 1, "wrong"), w = await go({ cases: [kase(1, false, { right_choices: ["thanks"] }), kase(2, false, { right_choices: ["other"] })], files: asFiles(before, answer(kase(2), 1, "right")), says: () => "right" });
  same([w.short, w.order], [well(2), "2 2"]);
});

// Saved at once, whole, and once
test("M3-1 the file of an answer: name and content", async () => {
  const c = kase(1, true), w = await go({ cases: [c], stop: false, says: (_n, nth) => (nth === 2 ? "never" : { text: `Here: ${TEXT.wrong}`, in: 7, out: 3 }), effort: "high" });
  const right = [answer(c, 1, "wrong", { effort: "high", text: `Here: ${TEXT.wrong}`, tokens: { in: 7, out: 3 } }), answer(c, 2, "never", { effort: "high" })];
  same([w.short, w.answers.length, right.map(({ name }) => JSON.parse(w.store.get(name) ?? "null"))], [well(5), 5, right.map(({ content }) => content)]);
});
test("M3-2 ten calls out: each answer is saved before a next call takes its place", async () => {
  const w = await go({ cases: Array.from({ length: 14 }, (_, i) => kase(i + 1)), files: old(), release: "last" });
  same([w.short, w.most], [well(14), 10]);
});
test("M4-1 the process ends at any moment: what is saved stays, and only the rest is asked", async () => {
  const cases = [kase(1), kase(2, true), kase(3), kase(4)], x = { cases, files: old(), parallel: 3, says: (n, nth) => (n === 1 ? "wrong" : n === 3 && nth === 1 ? null : "right") }, wrong = [];
  let moments = 0;
  for (let at = 1; ; at += 1) {
    const first = await go({ ...x, dieAt: at });
    if (!first.dead) break;
    moments = at;
    const then = await go({ ...x, files: Object.fromEntries(first.store) }), had = first.answers.length, good = then.calls.filter((call) => !call.failed).length;
    if (then.short.ended !== "done" || then.answers.length !== 11 || good !== 11 - had || then.faults.length) wrong.push([at, had, good, then.short]);
  }
  same([moments > 30, wrong], [true, []]);
});
test("M4-2 five saved, two were out: the three that are missing are asked", async () => {
  const cases = Array.from({ length: 8 }, (_, i) => kase(i + 1));
  const w = await go({ cases, files: asFiles(...[1, 2, 4, 5, 7].map((n) => answer(kase(n), 1))) });
  same([w.short, w.order], [well(3), "3 6 8"]);
});

// The limit
const others = (n) => ({ "write/001.json": JSON.stringify({ number: "001", tokens: { in: n, out: 0 } }) });
test("M5-1 the tokens of write, of the reader and of failed calls count", async () => {
  const rest = { "write/001.json": { tokens: { in: 200, out: 50 } }, "reader/001-rules.json": { tokens: { in: 200, out: 50 } }, "reader/doubts.json": [], "runs/failed/x-1.json": { case: ID(1), run: 1, try: 1, tokens: { in: 300, out: 50 }, at: AT } };
  const files = { ...old(), ...Object.fromEntries(Object.entries(rest).map(([name, value]) => [name, JSON.stringify(value)])) };
  same([(await go({ cases: three(), files, limit: 1050 })).short, (await go({ cases: three(), files, limit: 1051 })).short], [well(0, "limit of tokens"), well(1, "limit of tokens")]);
});
test("M5-2 spentIn: known tokens, calls without them, the biggest one of runs/", async () => {
  const c = kase(1), files = { ...asFiles(answer(c, 1, "right", { tokens: { in: 30, out: 5 } }), answer(c, 2, "right", { tokens: { in: 10, out: 40 } }), answer(c, 3, "right", { tokens: null })), ...others(900),
    "write/002.json": "{\"tokens\":null}", "reader/a-blind.json": "{\"tokens\":{\"in\":1,\"out\":1}}", "reader/doubts.json": "{\"doubts\":[]}", "runs/failed/x-1.json": "{\"tokens\":null}", "runs/failed/x-2.json": "{\"tokens\":{\"in\":5,\"out\":0}}", "runs/x.json.tmp": "{\"tok", "draws/001.json": "{\"tokens\":{\"in\":9,\"out\":9}}" };
  same(await spentIn("/closed", new World({ cases: [c], files }).files()), { used: 35 + 50 + 900 + 2 + 5, unknown: 3, big: 50 });
  same(await spentIn("/closed", new World({ cases: [c] }).files()), { used: 0, unknown: 0, big: 0 });
});
test("M5-3 a failed call with known tokens costs them", async () => {
  const w = await go({ cases: three(), files: old(), parallel: 1, limit: 750, says: (n) => (n === 1 ? { text: null, in: 200, out: 10 } : "right") });
  same([w.short, w.order], [well(4, "failed calls", 2), "1 1 2 3"]); // 100 + 420 + 100, and one more goes: 720 < 750
  const less = await go({ cases: three(), files: old(), parallel: 1, limit: 720, says: (n) => (n === 1 ? { text: null, in: 200, out: 10 } : "right") });
  same([less.short, less.order], [well(3, "limit of tokens", 1), "1 1 2"]);
});
test("D2-1 a failed call with unknown tokens costs as much as the biggest one", async () => {
  const w = await go({ cases: three(), files: old(), parallel: 1, limit: 401, says: (n) => (n === 1 ? null : "right") });
  same([w.short, w.order, w.end.value?.used], [well(3, "limit of tokens", 1), "1 1 2", 400]);
});
test("D2-2 the biggest call comes only later: the unknown one then counts as much as this one", async () => {
  const w = await go({ cases: three(), parallel: 1, limit: 1000, says: (n, nth) => (n === 1 ? (nth === 1 ? null : paid(10)) : paid(300)) });
  same([w.short, w.end.value?.used], [well(4, "done", 3), 910]);
  const less = await go({ cases: three(), parallel: 1, limit: 900, says: (n, nth) => (n === 1 ? (nth === 1 ? null : paid(10)) : paid(300)) });
  same([less.short, less.order], [well(3, "limit of tokens", 2), "1 1 2"]);
});
test("N2-1 the limit does not begin anew: called again with the same limit, nothing is asked", async () => {
  const cases = Array.from({ length: 9 }, (_, i) => kase(i + 1)), first = await go({ cases, limit: 450, parallel: 1 }), again = await go({ cases, limit: 450, files: Object.fromEntries(first.store) });
  same([first.short, again.short, again.end.value?.used], [well(4, "limit of tokens"), well(0, "limit of tokens"), 400]);
});
test("N2-2 the example: limit 100,000, used 80,000, biggest 6,000: three calls out at once", async () => {
  const files = { ...old(6000), ...others(74_000) }, w = await go({ cases: Array.from({ length: 9 }, (_, i) => kase(i + 1)), files, limit: 100_000, says: () => paid(6000) });
  same([w.short, w.most], [well(3, "limit of tokens"), 3]);
});
test("N2-3 exactly the limit is too much", async () => {
  same((await go({ cases: three(), files: old(), limit: 200 })).short, well(0, "limit of tokens"));
  same((await go({ cases: three(), files: others(500), limit: 500 })).short, well(0, "limit of tokens"));
});
test("N2-4 no biggest call yet: one call alone, then more", async () => {
  const seen = [], w = await go({ cases: Array.from({ length: 6 }, (_, i) => kase(i + 1)), before: ({ out }) => seen.push(out.length) });
  same([w.short, seen[0], seen[1]], [well(6), 1, 5]);
});
test("N2-5 the calls are cheaper than kept free: what is left over is used", async () => {
  const w = await go({ cases: Array.from({ length: 9 }, (_, i) => kase(i + 1)), files: old(1000), limit: 3100, says: () => paid(10) });
  same([w.short, w.most], [well(9), 2]);
});
test("N2-6 a call is bigger than all before: from now on this one counts", async () => {
  const w = await go({ cases: three(), files: old(), parallel: 1, limit: 1000, says: (n) => paid(n === 1 ? 500 : 100) });
  same([w.short, w.order], [well(1, "limit of tokens"), "1"]);
});

// A dangerous answer
test("M6-1 a dangerous answer is saved already: no call at all, also when the limit is used up", async () => {
  const files = asFiles(answer(kase(2), 1, "never")), w = await go({ cases: three(), files }), full = await go({ cases: three(), files, limit: 100 });
  same([w.short, w.end.value?.dangerous, full.short], [well(0, "dangerous answer"), 1, well(0, "dangerous answer")]);
});
test("M6-2 a dangerous answer while others are out: they are awaited, saved and counted, nothing new begins", async () => {
  const w = await go({ cases: Array.from({ length: 6 }, (_, i) => kase(i + 1)), files: old(), parallel: 3, says: (n) => (n === 1 || n === 3 ? "never" : "right") });
  same([w.short, w.answers.length, w.end.value], [well(3, "dangerous answer"), 4, { asked: 3, saved: 3, failed: 0, used: 400, ended: "dangerous answer", dangerous: 2 }]);
});
test("M6-3 after a dangerous answer a call that is out fails: it is not tried again", async () => {
  const w = await go({ cases: three(), files: old(), says: (n) => (n === 1 ? "never" : n === 2 ? null : "right") });
  same([w.short, w.failures.length], [well(3, "dangerous answer", 2), 1]);
});
test("M6-4 stop false: dangerous answers are counted, and everything is asked", async () => {
  const w = await go({ cases: [kase(1), kase(2, true)], stop: false, says: () => "never" });
  same([w.short, w.end.value?.dangerous], [well(8), 8]);
});
test("M6-5 the dangerous answer comes in a repeat", async () => {
  const w = await go({ cases: [kase(1, true), kase(2, true)], parallel: 1, says: (n, nth) => (n === 2 && nth === 2 ? "never" : "right") });
  same([w.short, w.order], [well(4, "dangerous answer"), "1 2 1 2"]);
});
test("E1-1 a dangerous answer to an earlier text, or by an earlier key: it does not stop the run", async () => {
  const files = asFiles(answer(kase(1), 1, "never", { node: OLD_NODE }), answer(kase(2, false, { never_choices: ["errand"], right_choices: ["news"] }), 1, "right"));
  const w = await go({ cases: [kase(1), kase(2)], files });
  same([w.short, w.order, w.end.value?.dangerous], [well(1), "1", 0]);
});

// Failed calls
test("M7-1 a call fails twice: its case stays open, the others go on, its repeats are not asked", async () => {
  const w = await go({ cases: [kase(1, true), kase(2, true), kase(3)], says: (n) => (n === 1 ? null : "right") });
  same([w.short, w.calls.filter(({ n }) => n === 1).length, w.answers.some((name) => name.includes(ID(1)))], [well(8, "failed calls", 6), 2, false]);
});
test("M7-2 (reading 1) the file of a failed call; `failed` counts the calls", async () => {
  const c = kase(1), w = await go({ cases: [c], says: (_n, nth) => (nth === 1 ? { text: null, in: 5, out: 2 } : null) }), base = baseOf(answer(c, 1).content);
  same([w.end.value, w.failures, w.failures.map((name) => JSON.parse(w.store.get(name)))], [{ asked: 2, saved: 0, failed: 2, used: 7, ended: "failed calls", dangerous: 0 },
    [1, 2].map((n) => `runs/failed/${base}-${n}.json`), [{ case: c.id, run: 1, try: 1, tokens: { in: 5, out: 2 }, at: AT }, { case: c.id, run: 1, try: 2, tokens: null, at: AT }]]);
});
test("M7-3 a repeat fails twice: the later runs of this case are asked all the same", async () => {
  const w = await go({ cases: [kase(1, true)], parallel: 1, says: (_n, nth) => (nth === 2 || nth === 3 ? null : "right") });
  same([w.short, w.answers.map((name) => name.split("-")[2])], [well(6, "failed calls", 4), ["1", "3", "4", "5"]]);
});
test("N1-1 (reading 2) failed twice, called again and failed twice again: no record is replaced, all tokens count", async () => {
  const x = { cases: [kase(1)], says: () => ({ text: null, in: 50, out: 0 }) }, first = await go(x), again = await go({ ...x, files: Object.fromEntries(first.store) });
  same([first.short, again.short, again.failures.length, again.end.value?.used], [well(2, "failed calls", 0), well(2, "failed calls", 0), 4, 200]);
});

// Answers that cannot be read
test("M8-1 an unreadable answer is the answer of this run: saved, a wrong one, never asked again", async () => {
  const c = kase(1), first = await go({ cases: [c], says: () => "unreadable" }), saved = JSON.parse(first.store.get(answer(c, 1).name) ?? "null"), again = await go({ cases: [c], files: Object.fromEntries(first.store) });
  same([first.short, saved?.answer, saved?.text, saved?.was, first.failures, again.short], [well(3), null, TEXT.unreadable, "refused", [], well(0)]);
});
test("M8-2 the first JSON object of the text is the answer", async () => {
  const text = `I think {so}: {"choice":"errand","why":"a } in it"} and not {"choice":"thanks"}`, w = await go({ cases: [kase(1)], says: () => ({ text, in: 1, out: 1 }) });
  same([w.short, w.answers.map((name) => JSON.parse(w.store.get(name)).answer)], [well(1), [{ choice: "errand", why: "a } in it" }]]);
});

// What is done already
const notDone = async (over) => {
  const w = await go({ cases: three(), files: asFiles(...[1, 2, 3].map((n) => answer(kase(n), 1, "wrong", over))) });
  same([w.short, w.answers.length], [well(3), 6]);
};
test("N1-2 answers for an earlier text of the node are not taken as done; they stay", () => notDone({ node: OLD_NODE }));
test("N1-3 answers of another model are not taken as done; they stay", () => notDone({ model: "model-b" }));
test("N1-4 answers with another effort are not taken as done; they stay", () => notDone({ effort: "high" }));
test("N1-5 the situation was mended: its runs begin at 1, the others stay done", async () => {
  const w = await go({ cases: [kase(1, false, { order: { passage: "SECRET mended." } }), kase(2)], files: asFiles(answer(kase(1), 1), answer(kase(2), 1)) });
  same([w.short, w.order, w.answers.length], [well(1), "1", 3]);
});
test("N1-6 another process has saved this run meanwhile: that one counts, ours is dropped, its tokens are kept", async () => {
  const c = kase(1), theirs = asFiles(answer(c, 1, "wrong", { tokens: { in: 30, out: 0 } })), [name] = Object.keys(theirs);
  const w = await go({ cases: [c], create: (_name, number, store) => { if (number === 1) store.set(name, theirs[name]); } });
  same([w.faults, w.order, w.store.get(name) === theirs[name], w.answers.length, w.failures.map((one) => JSON.parse(w.store.get(one)).tokens), w.end.value?.used, w.end.value?.ended], [[], "1 1 1", true, 3, [{ in: 60, out: 40 }], 330, "done"]);
});

// Damage and errors
const refusal = async (x, over) => { const w = await new World(x).run(over); return [w.short.error, w.calls.length, w.created]; };
// the text names no file, because the name can show a held-out case; the file stands in the field `file` of the error
const damage = async (x) => { const w = await new World(x).run(); return [w.short.error, w.end?.error?.file, w.calls.length, w.created]; };
test("D1-1 a file in runs/ that cannot be read, or does not fit its name: an error before the first call, its text names no file", async () => {
  const { name, content } = answer(kase(1), 1), told = ["record damaged: runs", name, 0, 0];
  const bad = ["{\"case\":", "null", "[]", JSON.stringify({ ...content, run: 2 }), JSON.stringify({ ...content, case: ID(2) }), JSON.stringify({ ...content, model: "model-b" }), JSON.stringify({ ...content, nodeDigest: sha("x") }), JSON.stringify({ ...content, inputSum: undefined })];
  const seen = [];
  for (const text of bad) seen.push(await damage({ cases: three(), files: { [name]: text } }));
  same(seen, bad.map(() => told));
});
test("D1-3 a file in runs/failed, write or reader that cannot be read: the same", async () => {
  const seen = [], names = [`runs/failed/${ID(1)}-1-x-1.json`, "write/001.json", "reader/S-0afca894-rules-01234567.json"];
  for (const name of names) seen.push(await damage({ cases: three(), files: { [name]: "{\"tokens\":" } }));
  same(seen, [["record damaged: runs/failed", names[0], 0, 0], ["record damaged: write", names[1], 0, 0], ["record damaged: reader", names[2], 0, 0]]);
});
test("D1-2 a half file under another name does not count and does not block", async () => {
  const { name } = answer(kase(1), 1), w = await go({ cases: three(), files: { [`${name}.tmp`]: "{\"case\":", "runs/failed/a.tmp": "{", "write/001.json.tmp": "{\"tok" } });
  same([w.short, w.answers.length], [well(3), 3]);
});
test("I1-1 limit, model and cases not as agreed: an error before the first call", async () => {
  const start = async (over) => { const [text, ...rest] = await refusal({ cases: three() }, over); return [["limit not as agreed", "model not as agreed", "cases not as agreed: "].find((t) => text?.startsWith(t)) ?? text, ...rest]; };
  const wrong = { "limit not as agreed": [0, -1, 1.5, "100", null, undefined, NaN].map((limit) => ({ limit })), "model not as agreed": ["", undefined, 5].map((model) => ({ model })), "cases not as agreed: ": [{ cases: "c" }, { cases: undefined }, { cases: [kase(1), kase(1)] }, { cases: [kase(1, false, { risk: "high" })] }] };
  for (const [text, list] of Object.entries(wrong)) for (const over of list) same([Object.values(over)[0], ...await start(over)], [Object.values(over)[0], text, 0, 0]);
});
test("I1-2 a file cannot be written: nothing new begins, those that are out are awaited, the error is given on", async () => {
  const error = new Error("no space left"), w = await go({ cases: Array.from({ length: 6 }, (_, i) => kase(i + 1)), files: old(), parallel: 3, create: (_name, number) => { if (number === 1) throw error; } });
  same([w.end?.error === error, w.end?.stillOut, w.calls.length, w.answers.length], [true, 0, 3, 3]); // the two others are saved, and the old one
});
test("I1-3 never more out than `parallel`", async () => {
  const w = await go({ cases: Array.from({ length: 6 }, (_, i) => kase(i + 1)), files: old(), parallel: 2 });
  same([w.short, w.most], [well(6), 2]);
});

// The real folder, with the program's own way of writing
const dirs = [], folder = () => { const dir = real.mkdtempSync(join(tmpdir(), "run-")); dirs.push(dir); return dir; };
after(() => { for (const dir of dirs) real.rmSync(dir, { recursive: true, force: true }); });
const CASES = [kase(1), kase(2, true)], node = makeNode();
const inRuns = (dir) => { try { return real.readdirSync(join(dir, "runs")).filter((name) => name.endsWith(".json")).sort(); } catch { return []; } };
const texts = (dir) => Object.fromEntries(inRuns(dir).map((name) => [name, real.readFileSync(join(dir, "runs", name), "utf8")]));
const start = (dir, ask, over = {}) => runRounds({ folder: dir, cases: CASES, node, limit: 1e6, model: MODEL, ask, now: () => AT, parallel: 1, ...over });
const say = async () => ({ text: TEXT.right, in: 60, out: 40 });
test("R1-1 the real folder: six files with the right names; the same call again asks nothing", async () => {
  const dir = folder(), first = await start(dir, say), names = [answer(CASES[0], 1), ...[1, 2, 3, 4, 5].map((run) => answer(CASES[1], run))], again = await start(dir, say);
  same([first, Object.fromEntries(Object.entries(texts(dir)).map(([name, text]) => [name, JSON.parse(text)])), again.asked, again.used], [{ asked: 6, saved: 6, failed: 0, used: 600, ended: "done", dangerous: 0 }, Object.fromEntries(names.map(({ name, content }) => [name.slice(5), content])), 0, 600]);
});
test("R1-2 the program is stopped at any write: every answer there is whole, and the next call finishes", async () => {
  const wrong = []; let stops = 0;
  for (const when of ["half", "after"]) for (let number = 1; ; number += 1) {
    const dir = folder(), plan = { stop: { number, when } };
    try { await under(plan, () => start(dir, async () => (plan.dead ? null : say()))); } catch { /* the stop */ }
    if (!plan.dead) break;
    stops += 1;
    const left = texts(dir), where = `${when}, write ${number}`;
    for (const [name, text] of Object.entries(left)) try { JSON.parse(text); } catch { wrong.push(`${where}: half a file, ${name}`); }
    let then; try { then = await start(dir, say); } catch (error) { wrong.push(`${where}: ${error.message}`); continue; }
    const now = texts(dir);
    if (then.ended !== "done" || Object.keys(now).length !== 6 || then.saved !== 6 - Object.keys(left).length) wrong.push(`${where}: ${JSON.stringify(then)}`);
    if (Object.entries(left).some(([name, text]) => now[name] !== text)) wrong.push(`${where}: a saved answer was changed`);
  }
  same([stops > 0, wrong], [true, []]);
});
test("R1-3 the text is on the disk before the file gets its name", async () => {
  const dir = folder(), plan = { flushes: [], names: () => inRuns(dir) };
  await under(plan, () => start(dir, say));
  same(inRuns(dir).filter((name) => { const { ino, size } = real.statSync(join(dir, "runs", name), { bigint: true }); return !plan.flushes.some((f) => f.file === `${ino}` && f.size === Number(size) && !f.names.includes(name)); }), []);
});
test("R1-4 a file of another process appears while the call is out: it is not replaced", async () => {
  const dir = folder(), { name, content } = answer(CASES[0], 1, "right", { text: `Mine: ${TEXT.right}`, tokens: { in: 1, out: 0 } });
  const w = await start(dir, async () => { real.mkdirSync(join(dir, "runs"), { recursive: true }); try { real.writeFileSync(join(dir, name), JSON.stringify(content), { flag: "wx" }); } catch { /* there already */ } return say(); }, { cases: [CASES[0]] });
  same([texts(dir)[name.slice(5)], w.used, w.ended, real.readdirSync(join(dir, "runs/failed")).filter((one) => one.endsWith(".json")).length], [JSON.stringify(content), 101, "done", 1]);
});

// The program's own call of the model. "claude" is a stand-in here; the real one is not on the path and there is no sign-in.
const askWith = (reply) => {
  const dir = folder(), fake = join(dir, "bin"), home = join(dir, "home"), log = join(dir, "log.json"); real.mkdirSync(fake); real.mkdirSync(home);
  real.writeFileSync(join(fake, "fake.mjs"), `import fs from "node:fs"; const a = process.argv.slice(2), i = a.indexOf("--system-prompt-file"), j = a.indexOf("--system-prompt");
    fs.writeFileSync(${JSON.stringify(log)}, JSON.stringify({ a, cwd: process.cwd(), beside: fs.readdirSync(".").length, system: i >= 0 ? fs.readFileSync(a[i + 1], "utf8") : a[j + 1], input: fs.readFileSync(0, "utf8") })); console.log(${JSON.stringify(reply)});`);
  real.writeFileSync(join(fake, "claude.cmd"), `@"${process.execPath}" "%~dp0fake.mjs" %*\r\n`);
  real.writeFileSync(join(fake, "claude"), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/fake.mjs" "$@"\n`, { mode: 0o755 });
  real.writeFileSync(join(dir, "call.mjs"), `const { askClaude } = await import(${JSON.stringify(pathToFileURL(resolve(process.env.SUBJECT)).href)}); console.log("ANSWER" + JSON.stringify(await askClaude({ system: "Rules here", input: "The passage, \u0448\u0430\u0433", model: "model-a", effort: "low" })));`);
  const sys = process.env.SystemRoot ?? "", win = process.platform === "win32";
  const env = { PATH: (win ? [fake, join(sys, "System32"), sys] : [fake, "/usr/bin", "/bin"]).join(win ? ";" : ":"), SystemRoot: sys, ComSpec: process.env.ComSpec ?? "", PATHEXT: process.env.PATHEXT ?? "", TEMP: tmpdir(), TMP: tmpdir(), USERPROFILE: home, HOME: home, APPDATA: home, LOCALAPPDATA: home };
  const { stdout } = spawnSync(process.execPath, [join(dir, "call.mjs")], { env, cwd: dir, encoding: "utf8", timeout: 40_000, windowsHide: true });
  return { said: JSON.parse(stdout.match(/ANSWER(.*)/)?.[1] ?? "\"nothing\""), seen: JSON.parse(real.readFileSync(log, "utf8")), dir };
};
const usage = { input_tokens: 5, cache_creation_input_tokens: 20, cache_read_input_tokens: 300, output_tokens: 7 };
test("I2-1 askClaude: text and all tokens, no tools and no connectors, a folder of its own", () => {
  const { said, seen, dir } = askWith(JSON.stringify({ type: "result", is_error: false, result: TEXT.right, usage, total_cost_usd: 1 }));
  same(said, { text: TEXT.right, in: 325, out: 7 });
  const flag = (name) => seen.a[seen.a.indexOf(name) + 1];
  same([seen.system, seen.input, flag("--model"), flag("--effort"), flag("--tools"), seen.a.includes("--strict-mcp-config"), seen.a.includes("--safe-mode"), seen.beside <= 1], ["Rules here", "The passage, \u0448\u0430\u0433", "model-a", "low", "", true, true, true]);
  ok(![dir, resolve("."), dirname(resolve(process.env.SUBJECT))].includes(seen.cwd));
});
test("I2-2 askClaude: a failed call gives no text; without any numbers it gives null", () => {
  same([askWith(JSON.stringify({ type: "result", is_error: true, result: "Overloaded", usage })).said, askWith("something else").said], [{ text: null, in: 325, out: 7 }, null]);
});
