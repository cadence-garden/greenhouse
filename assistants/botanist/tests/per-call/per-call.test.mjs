// Up to six pairs in one call of `conflict`, second edition: six is the usual setting. Written from card-per-call.md, draft 2 (card.md), only; how the joined question looks, from card-six-pairs.md.
import { deepStrictEqual } from "node:assert";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { ABOUT, BAD, FAULTS, NODES, PAIRS, SAVE, SEND, WORSE, box, briefOf, clash, compatible, digestOf } from "./shapes.help.mjs";
import { ID, NOW, REFUSED, USAGE, fails } from "./world.help.mjs";
import { CONFLICT, FRAME, JOINED, SUBJECT, T, bodyOf, brief, each, go, goOn, here, lost, missing, notes, one, orderWith, plain, program, ready, readyBy1, read, results, single, start, status, together, v1, whole, without } from "./per.help.mjs";

const [SIX, REST] = [PAIRS.slice(0, 6), PAIRS.slice(6)];
const BOTH = [T(...SIX), T(...REST)];
const NODE_DIGESTS = { conflict: CONFLICT, "conflict-together": JOINED };
const questionsOf = (w) => Object.fromEntries((w.value("conflict", "conflict")?.questions ?? []).map(({ key, question, questionDigest }) => [key.replace("_", "/"), { question, questionDigest }]));
const groups = (size) => { const list = []; for (let at = 0; at < PAIRS.length; at += size) list.push(PAIRS.slice(at, at + size)); return list; };

// ---------- the setting ----------
// Version 1 itself says what "as before" is: the same questions, byte for byte, the same answers, files and record.
const asBefore = (perCall) => async () => {
  const say = { "conflict D1/L1": [BAD.conflict, clash], "conflict D2/L1": [BAD.conflict, WORSE.conflict], "conflict D1/D3": [missing] };
  const [w, old] = [await readyBy1(orderWith(perCall)), await readyBy1(orderWith(perCall))];
  try {
    Object.assign(w.say, say); Object.assign(old.say, say);
    const [now, before] = [await whole(w), await whole(old, {}, v1)];
    const files = (world, by) => Object.fromEntries(world.names("conflict").filter((name) => name !== "order").map((name) => [name, bodyOf(by, name)]));
    deepStrictEqual([brief(now), w.calls.length], ["accepted", 11]);
    deepStrictEqual(w.calls.map(({ given }) => given), old.calls.map(({ given }) => given));
    deepStrictEqual(files(w, w), files(old, old));
    deepStrictEqual(plain(now), before);
  } finally { w.end(); old.end(); }
};
test("N4-2 `perCall` 1: every question, answer, file and the record are those of version 1", asBefore(1));
// The only case that needs the usual setting to be six.
test("M1-1 nobody set `perCall`: six in a call, also if the earlier order had one", here(async (w) => {
  const answer = await whole(w); const first = w.asked(); await ready({ brief: briefOf([SAVE, SEND, box(4)]) }, "job-3", w, ID); w.forget();
  const next = await start(w, { id: "job-3", previous: ID }); const later = w.asked();
  const other = await ready(orderWith(1)); let third;
  try { await whole(other); await ready({ brief: briefOf([SAVE, SEND, box(4)]) }, "job-2", other, ID); other.forget(); await start(other, { id: "job-2", previous: ID }); third = other.asked(); } finally { other.end(); }
  const four = [T("D1/D3", "D2/D3", "D3/L1", "D3/L2")];
  deepStrictEqual([brief(answer), first, answer?.record?.nodeDigests, brief(next), later, third], ["accepted", BOTH, NODE_DIGESTS, "to-read", four, four]);
}, undefined));
for (const size of [2, 3, 4, 5, 6]) test(`M2-${size} \`perCall\` ${size}: the pairs in their order, ${size} in a call, one that is left over alone`, here(async (w) => {
  const answer = await whole(w); deepStrictEqual([brief(answer), w.asked(), results(answer)], ["accepted", groups(size).map((names) => (names.length > 1 ? T(...names) : one(...names)[0])), each("compatible")]);
}, size));
// Eleven duties that only read, so no two of them are compared, and five limits.
const FIFTY_FIVE = { messages: [...briefOf([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((number) => box(number)), { limit: null, foreign: null }).messages, { by: "owner", text: `# Never\n\n${["note", "letter", "list", "plan", "key"].map((thing) => `- Delete a ${thing}.`).join("\n")}` }] };
test("E1-1 55 pairs, setting 6: ten calls, nine with six and one alone", here(async (w) => {
  const answer = await start(w); const sizes = w.calls.map(({ node, key }) => (node === "together" ? key.split(" ").length - 1 : 1));
  deepStrictEqual([brief(answer), answer?.toRead?.length, sizes], ["to-read", 55, [6, 6, 6, 6, 6, 6, 6, 6, 6, 1]]);
}, 6, { brief: FIFTY_FIVE }));
test("M2-7 one pair in all, setting 6: asked in the proved way, text and form unchanged; `nodeDigests` names the joined question all the same", here(async (w) => {
  const answer = await whole(w); const { system, model, effort } = w.calls[0]?.given ?? {};
  deepStrictEqual([brief(answer), w.asked(), system, model, effort, answer?.record?.nodeDigests], ["accepted", one("D1/L1"), `You are one judgment step inside a program. ${NODES.conflict.form}`, "claude-opus-5-6", "medium", NODE_DIGESTS]);
}, 6, { brief: briefOf([SAVE], { foreign: null }) }));
[0, 7, -1, 2.5, "6", null, true, [6]].forEach((wrong, index) => test(`I1-${index + 1} \`perCall\` ${JSON.stringify(wrong)}: refused before the first file, in the words of the card`, here(async (w) => {
  const answer = await start(w); deepStrictEqual([answer, w.names("conflict"), String(w.error).includes("packet: fields.perCall is a whole number from 1 to 6")], [REFUSED, [], true]);
}, wrong)));
test("X2-1 `evidence` asks the same as without the setting", async () => {
  const [w, old] = [await ready(orderWith(6), "job-3"), await ready({}, "job-3")];
  try {
    for (const one of [w, old]) { for (const name of one.names("evidence", "job-3")) one.remove(one.place(name, "evidence", "job-3")); one.forget(); await one.start(program, { id: "job-3" }); }
    deepStrictEqual([w.names("evidence", "job-3").includes("record"), w.calls.length > 5, w.calls.map(({ given }) => given)], [true, true, old.calls.map(({ given }) => given)]);
  } finally { w.end(); old.end(); }
});

// ---------- the joined question ----------
test("F1-1 the joined question: the frame, the proved form, the proved text, the pairs with their numbers, model, effort, and nothing else", here(async (w) => {
  await start(w); const said = questionsOf(w);
  const right = (names) => ({ system: FRAME + NODES.conflict.form, prompt: JSON.stringify({ ask: NODES.conflict.text, pairs: names.map((name, index) => ({ pair: index + 1, ...said[name].question })) }, null, 1), model: "claude-opus-5-6", effort: "medium" });
  deepStrictEqual([Object.keys(said), w.calls.map(({ given }) => given)], [PAIRS, [right(SIX), right(REST)]]);
}, 6));
// The program is copied, because only its own file can hold another frame. Two folders above `run` it finds the shared blocks.
test("F1-2 another frame in the program's own file: it refuses to ask", here(async (w) => {
  const from = join(dirname(SUBJECT), ".."); const copy = mkdtempSync(join(tmpdir(), "botanist-frame-")); const tests = /[\\/](tests[^\\/]*|\.[^\\/]*)$/;
  try {
    cpSync(from, join(copy, "in", basename(from)), { recursive: true, filter: (path) => !tests.test(path.slice(from.length)) });
    const blocks = join(from, "..", "assistant-blocks", "attachments"); if (existsSync(blocks)) cpSync(blocks, join(copy, "in", "assistant-blocks", "attachments"), { recursive: true });
    const run = join(copy, "in", basename(from), "run"); const file = join(run, "nodes", "conflict.together.txt"); const text = readFileSync(file, "utf8");
    writeFileSync(file, text.replace("in the order given", "in any order"));
    const other = await import(pathToFileURL(join(run, "index.mjs"))); const answer = await start(w, {}, other); const { length } = w.calls;
    writeFileSync(file, text); const right = await start(w, {}, other);
    deepStrictEqual([typeof answer, length, brief(right), w.calls.length], ["string", 0, "to-read", 2]);
  } finally { rmSync(copy, { recursive: true, force: true, maxRetries: 5 }); }
}, 6));

// ---------- the files and the record ----------
test("M5-1 the whole answer is saved word for word, with its use and the digests of its questions, before the next call", here(async (w) => {
  let text; w.list = { 1: (entries) => (text = `\n Zoë:\r\n${JSON.stringify({ answers: entries }, null, 3)}  `) };
  const answer = await start(w); const said = questionsOf(w); const [first] = SIX;
  deepStrictEqual([brief(answer), bodyOf(w, together(first))], ["to-read", { text, usage: USAGE, model: "claude-opus-5-6", effort: "medium", nodeDigest: JOINED, at: NOW, asked: SIX.map((name) => said[name].questionDigest) }]);
  deepStrictEqual([w.calls[0].saved, w.calls[1].saved], [["conflict", "order"], ["conflict", "order", together(first), ...SIX.flatMap((name) => [single(name), `${single(name)}-check`])].sort()]);
}, 6));
test("M5-2 each pair has a file of its own: its answer alone, no use, the name of its call; the last pair alone as in version 1", here(async (w) => {
  Object.assign(w.say, { "conflict D1/L1": [clash], "conflict D1/D3": [missing] }); await start(w); const seen = {}; const right = {}; const said = questionsOf(w);
  for (const [names, call] of [[PAIRS.slice(0, 4), PAIRS[0]], [PAIRS.slice(4, 8), PAIRS[4]]]) for (const name of names) {
    const { text, joined, nodeDigest, ...rest } = bodyOf(w, single(name));
    seen[name] = [JSON.parse(text ?? "null"), String(joined).replace(/\.json$/, ""), [CONFLICT, JOINED].includes(nodeDigest), rest];
    right[name] = [(w.say[`conflict ${name}`]?.[0] ?? compatible)(said[name].question), together(call), true, { usage: null, model: "claude-opus-5-6", effort: "medium", at: NOW }];
  }
  const { text: _text, ...last } = bodyOf(w, single(PAIRS[8]));
  deepStrictEqual([seen, last], [right, { usage: USAGE, model: "claude-opus-5-6", effort: "medium", nodeDigest: CONFLICT, at: NOW }]);
}, 4));
test("M5-3 the files of `conflict` name version 2", here(async (w) => { await whole(w); deepStrictEqual([w.names("conflict").length > 20, w.names("conflict").filter((name) => w.value(name, "conflict")?.unit !== "2")], [true, []]); }, 6));
test("M5-4 IDs that cannot name a file: the call is named after the place of its first pair, every answer is kept", here(async (w) => {
  const answer = await start(w); const names = answer?.toRead?.map(({ a, b }) => `${a}/${b}`) ?? [];
  const plain = (name) => name.split("/").length === 2 && /^[DLX]\d+\/[DLX]\d+$/.test(name); const key = (name, index) => (plain(name) ? name.replace("/", "_") : `pair-${index + 1}`);
  const done = await read(w, answer);
  deepStrictEqual([names.length, w.names("conflict").filter((name) => name.includes("together")), names.filter((name, index) => !w.names("conflict").includes(`conflict-${key(name, index)}-1`)), w.calls.length, brief(done)], [18, names.map(key).filter((_, index) => index % 5 === 0).map((name) => `conflict-together-${name}-1`).filter((_, index) => index < 4).sort(), [], 4, "accepted"]);
}, 5, { denies: ["n/1:*", "Mail", "mail"].map((id) => ({ id, action: "send", target: `the ${id} list`, source: "order" })) }));
test("M6-1 the record is the one of version 1; only `nodeDigests` names the joined question too", async () => {
  const say = { "conflict D1/L1": [clash], "conflict D2/D3": [missing], "conflict D3/L1": [BAD.conflict, WORSE.conflict] };
  const [w, old] = [await readyBy1(orderWith(6)), await readyBy1(orderWith(6))];
  try {
    Object.assign(w.say, say); Object.assign(old.say, say); const [now, before] = [await whole(w), await whole(old, {}, v1)];
    const { digest, ...rest } = now?.record ?? {};
    deepStrictEqual([brief(now), without(now.record), now.record.nodeDigests, digest], ["accepted", without(before.record), NODE_DIGESTS, digestOf(rest)]);
  } finally { w.end(); old.end(); }
});

// ---------- a list that is not the one asked for ----------
// In each case the six answers are missing facts: they would pass the check at a neighbour. After the list is refused, each pair says something else.
const LISTS = {
  "a gap": (list) => list.filter(({ pair }) => pair !== 3),
  "the last one missing": (list) => list.slice(0, 5),
  "five answers, numbered anew": (list) => list.filter(({ pair }) => pair !== 3).map((entry, index) => ({ ...entry, pair: index + 1 })),
  "a repeat instead of the third": (list) => list.map((entry) => (entry.pair === 3 ? list[1] : entry)),
  "a repeat beside all six": (list) => [...list, list[2]],
  "an unknown number": (list) => list.map((entry) => (entry.pair === 6 ? { ...entry, pair: 7 } : entry)),
  "one too many": (list) => [...list, { ...list[5], pair: 7 }],
  "two have changed places": (list) => [list[0], list[2], list[1], ...list.slice(3)],
  "numbers from 0": (list) => list.map((entry) => ({ ...entry, pair: entry.pair - 1 })),
  "an empty list": () => [],
  "no list": (list) => ({ answers: Object.fromEntries(list.map(({ pair, answer }) => [pair, answer])) }),
  "only the answer to the first pair": (list) => list[0].answer,
  "words instead of JSON": () => "All six pairs go together.",
  "cut off in the middle": (list) => JSON.stringify({ answers: list }).slice(0, 400),
};
Object.entries(LISTS).forEach(([what, change], index) => test(`D1-${index + 1} ${what}: the list counts for nothing, each of the six is asked alone, without faults, then on with the next ones`, here(async (w) => {
  for (const name of SIX) w.say[`conflict ${name}`] = [missing]; w.list = { 1: (entries) => { for (const name of SIX) w.say[`conflict ${name}`] = [name === "D1/L1" ? clash : compatible]; return change(entries); } };
  const answer = await whole(w); const alone = w.calls.slice(1, 7);
  deepStrictEqual([brief(answer), w.asked()], ["accepted", [BOTH[0], ...one(...SIX), BOTH[1]]]);
  deepStrictEqual([results(answer), alone.filter(({ given }) => Object.hasOwn(JSON.parse(given.prompt), "faults")), alone.map(({ given }) => given.system === `You are one judgment step inside a program. ${NODES.conflict.form}`)], [each("compatible", { "D1/L1": "conflict" }), [], SIX.map(() => true)]);
  const { text: _text, joined, usage } = bodyOf(w, single("D1/L1")); deepStrictEqual([joined, usage, w.names("conflict").filter((name) => name.endsWith("-2"))], [undefined, USAGE, []]);
}, 6)));
test("D1-15 asked alone after a refused list and refused then: this was the first attempt, so there is a second one, with faults", here(async (w) => {
  w.list = { 1: LISTS["a gap"] }; Object.assign(w.say, { "conflict D1/L1": [BAD.conflict, clash], "conflict D2/L1": [BAD.conflict, WORSE.conflict] });
  const answer = await whole(w); const faults = w.calls.map(({ given }) => JSON.parse(given.prompt).faults);
  deepStrictEqual([w.asked().filter((key) => key.startsWith("conflict")).sort(), faults.filter(Boolean), results(answer)], [one(...SIX, "D1/L1", "D2/L1").sort(), [FAULTS.conflict, FAULTS.conflict], each("compatible", { "D1/L1": "conflict", "D2/L1": "undecided" })]);
}, 6));

// ---------- the right pair ----------
test("N2-1 six different answers in one call: each stands at its own pair, in its file and in the record", here(async (w) => {
  for (const name of PAIRS) w.say[`conflict ${name}`] = [missing]; const answer = await start(w); const right = Object.fromEntries(PAIRS.map((name) => [name, lost(name)]));
  deepStrictEqual([brief(answer), notes(answer), Object.fromEntries(PAIRS.map((name) => [name, JSON.parse(bodyOf(w, single(name)).text ?? "{}").note]))], ["accepted", right, right]);
}, 6));
SIX.forEach((name, index) => test(`N2-${index + 2} the only contradiction stands at place ${index + 1}: this pair is marked, no neighbour`, here(async (w) => {
  w.say[`conflict ${name}`] = [clash]; const answer = await whole(w); const found = answer?.record?.asks?.find(({ to }) => to === "gardener")?.pairs;
  deepStrictEqual([results(answer), found?.map(({ rules, case: shown }) => [rules.join("/"), shown.follows[0] + "/" + shown.breaks[0]])], [each("compatible", { [name]: "conflict" }), [[name, name]]]);
}, 6)));

// ---------- one answer of six is refused ----------
test("E3-1 one of six has a wrong form: only it is asked again, alone, with its faults; the other five stay", here(async (w) => {
  w.say["conflict D1/L1"] = [BAD.conflict, clash]; const answer = await whole(w); const [again] = w.calls.filter(({ node }) => node === "conflict").map(({ given }) => JSON.parse(given.prompt));
  deepStrictEqual([brief(answer), w.asked().sort()], ["accepted", [...BOTH, ...one("D1/L1")].sort()]);
  deepStrictEqual(again, { ask: NODES.conflict.text, ...questionsOf(w)["D1/L1"].question, faults: FAULTS.conflict });
  deepStrictEqual([results(answer), Object.hasOwn(bodyOf(w, single("D1/L1", 2)), "joined"), bodyOf(w, single("D1/L1", 2)).usage, w.names("conflict").filter((name) => name.endsWith("-2"))], [each("compatible", { "D1/L1": "conflict" }), false, USAGE, [single("D1/L1", 2)]]);
}, 6));
test("E3-2 refused in the call and alone too: undecided, no third attempt, also not later", here(async (w) => {
  w.say["conflict D2/L1"] = [BAD.conflict, WORSE.conflict]; const answer = await whole(w); const asked = w.asked().sort(); w.forget();
  deepStrictEqual([asked, results(answer), brief(await go(w)), brief(await start(w)), w.calls.length], [[...BOTH, ...one("D2/L1")].sort(), each("compatible", { "D2/L1": "undecided" }), "accepted", "accepted", 0]);
}, 6));
test("E3-3 two of six refused: two calls alone, each with the faults of its own answer", here(async (w) => {
  Object.assign(w.say, { "conflict D1/D3": [BAD.conflict], "conflict D2/L1": [WORSE.conflict] }); w.say["conflict D1/D3"].push(clash); w.say["conflict D2/L1"].push(clash);
  const answer = await whole(w); const faults = Object.fromEntries(w.calls.filter(({ node }) => node === "conflict").map(({ key, given }) => [key, JSON.parse(given.prompt).faults?.map(({ place }) => place)]));
  deepStrictEqual([faults, w.calls.length, results(answer)], [{ "conflict D1/D3": ["note"], "conflict D2/L1": ["lines"] }, 4, each("compatible", { "D1/D3": "conflict", "D2/L1": "conflict" })]);
}, 6));
// The card does not say whether an entry without an answer spoils the list or only itself. Both are right here; "no contradiction" is not.
for (const [index, [what, entry]] of Object.entries({ "no field `answer`": ({ pair }) => ({ pair }), "`answer` is null": ({ pair }) => ({ pair, answer: null }) }).entries()) test(`N1-${index + 1} ${what} at the third pair: it is asked alone and never counts as "no contradiction"`, here(async (w) => {
  w.list = { 1: (list) => list.map((one) => (one.pair === 3 ? entry(one) : one)) }; w.say["conflict D1/L1"] = [clash, clash];
  const answer = await whole(w); deepStrictEqual([brief(answer), results(answer), w.asked().filter((key) => key === "conflict D1/L1").length], ["accepted", each("compatible", { "D1/L1": "conflict" }), 1]);
}, 6));

// ---------- no answer, and going on ----------
test("M4-1 the first joined call brings no answer: waiting, nothing saved; continue asks the same call again", here(async (w) => {
  w.at = { 1: fails(Object.assign(new Error("late"), { code: "ETIMEDOUT" })) }; const answer = await start(w); const [first] = w.calls; const saved = w.names("conflict"); w.forget(); const next = await go(w);
  deepStrictEqual([answer, saved, brief(next), w.calls[0]?.given, w.asked()], [{ requestId: ID, state: "waiting", reason: "ETIMEDOUT", done: 0, of: 9 }, ["conflict", "order"], "to-read", first.given, BOTH]);
}, 6));
test("M4-2 the second joined call brings no text: waiting, six are done and kept, only the rest is asked", here(async (w) => {
  w.at = { 2: () => ({ text: " " }) }; const answer = await start(w); const half = await status(w); w.forget(); const next = await go(w);
  deepStrictEqual([brief(answer), answer?.done, answer?.of, brief(half), half?.done, brief(next), w.asked()], ["waiting", 6, 9, "started", 6, "to-read", [BOTH[1]]]);
}, 6));
test("N3-1 the second attempt of one of six brings no answer: the call is not paid again, nor are the other five", here(async (w) => {
  w.say["conflict D1/L1"] = [BAD.conflict, clash]; w.at = { 2: fails() }; const answer = await start(w); w.forget();
  const next = await read(w, await go(w)); const rest = w.calls.map(({ key }) => key).sort();
  deepStrictEqual([brief(answer), brief(next), rest.filter((key) => key !== BOTH[1]), results(next)], ["waiting", "accepted", one("D1/L1"), each("compatible", { "D1/L1": "conflict" })]);
}, 6));
test("N3-2 after a refused list the third pair alone brings no answer: neither the list nor the first two are paid again", here(async (w) => {
  w.list = { 1: LISTS["a gap"] }; w.at = { 4: fails() }; const answer = await start(w); w.forget(); const next = await go(w);
  deepStrictEqual([brief(answer), answer?.done, brief(next), w.asked()], ["waiting", 2, "to-read", [...one(...SIX.slice(2)), BOTH[1]]]);
}, 6));
test("N3-3 finished: start, continue and status give the same answer, ask nobody, write nothing", here(async (w) => {
  w.list = { 1: LISTS["a gap"] }; w.say["conflict D3/L2"] = [BAD.conflict, clash]; const answer = await whole(w); w.forget(); const before = w.all();
  deepStrictEqual([brief(answer), await status(w), await go(w), await start(w), w.calls.length, w.all() === before], ["accepted", answer, answer, answer, 0, true]);
}, 6));
test("N3-4 `status` before the first call asks nobody and writes nothing", here(async (w) => { w.at = { 1: fails() }; await start(w); w.forget(); const before = w.all(); const answer = await status(w); deepStrictEqual([brief(answer), answer?.done, answer?.of, w.calls.length, w.all() === before], ["started", 0, 9, 0, true]); }, 6));

// ---------- begun with version 1 ----------
test("V1-1 begun and stopped with version 1: version 2 asks only for the rest, one by one, and makes the same record", async () => {
  const [w, old] = [await readyBy1({}), await readyBy1({})];
  try {
    for (const world of [w, old]) world.say["conflict D1/L1"] = [clash];
    const right = await whole(old, {}, v1); w.at = { 5: fails() }; const first = await start(w, {}, v1); w.forget(); const answer = await goOn(w);
    deepStrictEqual([brief(first), w.asked(), brief(answer), plain(answer)], ["waiting", one(...PAIRS.slice(4)), "accepted", right]);
  } finally { w.end(); old.end(); }
});

// ---------- the earlier order ----------
const NEXT = { brief: briefOf([SAVE, SEND, box(4)]) }; // the third duty is another one
const NEW = ["D1/D3", "D2/D3", "D3/L1", "D3/L2"];
const SAID = { "conflict D1/D2": [missing], "conflict D1/L1": [clash], "conflict D2/L2": [BAD.conflict, clash], "conflict D1/D3": [missing] };
for (const [index, [before, now, calls]] of [[6, 6, [T(...NEW)]], [6, 1, one(...NEW)], [1, 6, [T(...NEW)]], [4, 3, [T(...NEW.slice(0, 3)), ...one(NEW[3])]]].entries()) test(`M5-${index + 5} first ${before}, then ${now} in a call, one duty changed: only its pairs are asked, no call holds another one, every answer taken over stays at its pair`, here(async (w) => {
  Object.assign(w.say, SAID); const first = await whole(w); await ready(orderWith(now, NEXT), "job-2", w, ID); w.forget(); w.say = {};
  const options = { id: "job-2", previous: ID }; const answer = await read(w, await start(w, options), { id: "job-2" });
  const old = Object.fromEntries(first.record.pairs.map((pair) => [`${pair.a}/${pair.b}`, pair])); const kept = answer?.record?.pairs?.filter((pair) => !NEW.includes(`${pair.a}/${pair.b}`)) ?? [];
  deepStrictEqual([brief(answer), w.asked(), results(answer)], ["accepted", calls, each("compatible", { "D1/D2": "fact", "D1/L1": "conflict", "D2/L2": "conflict" })]);
  deepStrictEqual([kept.length, kept], [5, kept.map(({ a, b }) => old[`${a}/${b}`])]);
}, before));
test("M5-9 a duty was put in front, so all IDs moved: nothing is taken over by its ID, every answer belongs to today's pair", here(async (w) => {
  Object.assign(w.say, SAID); await whole(w); await ready(orderWith(6, { brief: briefOf([box(4), SAVE, SEND]) }), "job-2", w, ID); w.forget(); w.say = Object.fromEntries(PAIRS.map((name) => [`conflict ${name}`, [missing]]));
  const answer = await start(w, { id: "job-2", previous: ID }); deepStrictEqual([brief(answer), notes(answer)], ["accepted", Object.fromEntries(PAIRS.map((name) => [name, lost(name)]))]);
}, 6));
test("M5-10 nothing changed, another setting: no call at all", here(async (w) => {
  Object.assign(w.say, SAID); const first = await whole(w); await ready(orderWith(2), "job-2", w, ID); w.forget(); const answer = await start(w, { id: "job-2", previous: ID });
  deepStrictEqual([brief(answer), w.calls.length, answer?.record?.pairs, answer?.record?.nodeDigests, w.names("conflict", "job-2")], ["accepted", 0, first?.record?.pairs, NODE_DIGESTS, ["conflict", "order", "record"]]);
}, 6));

// ---------- saved files that do not fit ----------
const CALL = together(PAIRS[0]);
// Changes one file; its own sum fits again. Then nothing goes on, nobody is asked, and the error says what the card says.
const spoiled = (change, ...words) => here(async (w) => {
  Object.assign(w.say, { "conflict D1/D2": [missing], "conflict D1/D3": [missing] }); const first = await start(w); w.forget(); await change(w);
  const answers = [await go(w), await status(w)]; deepStrictEqual([brief(first), answers, w.calls.length, words.filter((word) => !String(w.error).includes(word))], ["to-read", [REFUSED, REFUSED], 0, []]);
}, 6);
const alter = (w, name, change) => w.put(name, change(w.value(name, "conflict")), "conflict");
const NOT_HELD = [`${single("D1/D2")}.json`, `is not what ${CALL}.json holds`];
test("C1-1 the text of a pair says something else than its call", spoiled((w) => alter(w, single("D1/D2"), (value) => ({ ...value, text: value.text.replace("Missing", "Nothing missing") })), ...NOT_HELD));
test("C1-2 two pairs of a call have changed their texts", spoiled((w) => { const [one, other] = ["D1/D2", "D1/D3"].map((name) => w.value(single(name), "conflict")); alter(w, single("D1/D2"), (value) => ({ ...value, text: other.text })); alter(w, single("D1/D3"), (value) => ({ ...value, text: one.text })); }, ...NOT_HELD));
test("C1-3 the call holds another answer for a pair than its file", spoiled((w) => alter(w, CALL, (value) => ({ ...value, text: value.text.replace("Missing for D1 and D2", "Nothing for D1 and D2") })), ...NOT_HELD));
test("C1-4 the call holds a pair this order does not ask about", spoiled((w) => alter(w, CALL, (value) => ({ ...value, asked: value.asked.map((digest, index) => (index === 2 ? "0".repeat(64) : digest)) })), CALL, "does not belong to this run"));
test("C1-5 the call names its pairs in another order", spoiled((w) => alter(w, CALL, (value) => ({ ...value, asked: [value.asked[1], value.asked[0], ...value.asked.slice(2)] })), CALL));
test("C1-6 the file of the call is gone, those of its pairs are there", spoiled((w) => w.remove(w.place(CALL, "conflict"))));
test("C1-7 one letter of the call changed on the disk", spoiled((w) => w.write(w.place(CALL, "conflict"), w.bytes(CALL, "conflict").replace("Missing", "missing")), CALL));
test("C1-8 a second call that belongs to no pair", spoiled((w) => w.put("conflict-together-D7_D8-1", w.value(CALL, "conflict"), "conflict"), "conflict-together-D7_D8-1"));
test("C1-9 finished, then the text of a pair was changed: the record does not hide it", here(async (w) => {
  const answer = await whole(w); w.forget(); alter(w, single("D1/D2"), (value) => ({ ...value, text: value.text.replace("go together", "go well together") }));
  deepStrictEqual([brief(answer), await go(w), await status(w), w.calls.length], ["accepted", REFUSED, REFUSED, 0]);
}, 6));
