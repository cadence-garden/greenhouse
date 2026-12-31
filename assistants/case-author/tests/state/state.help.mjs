// Helpers for the tests of `state`: one good set of 10 cases (4 held out), as `readFolders` gives it and as folders on disk.
// Forms (names and fields of files) come from interface.md and stand only here. `statusOf`, `doubtsOf` and `node` are simple stand-ins.
import { createHash } from "node:crypto";
import { registerHooks } from "node:module";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export async function load() {
  if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program under test, for example SUBJECT=<path>/state.mjs");
  return import(pathToFileURL(resolve(process.env.SUBJECT)));
}
// the second reader lies beside the program; only it knows which questions are the present ones
let second;
export const loadReader = async () => {
  second = await import(new URL("second-reader.mjs", pathToFileURL(resolve(process.env.SUBJECT))));
  for (const cardText of [CARD, EARLIER_CARD]) systems.set(cardText, await systemsOf(cardText));
  return second;
};
// The system text of both questions, as the second reader sends it: a stand-in for the model writes it down and gives no answer.
const systems = new Map();
async function systemsOf(cardText) {
  const folder = mkdtempSync(join(tmpdir(), "state-words-")), found = {}, c = kase(1), node = makeNode();
  try {
    for (const call of ["rules", "blind"]) await second.runReader({ folder, cardText, cases: [c], inputOf: node.inputOf, markOf: node.markOf, limit: 1000, writerModel: "model-w", model: READER, effort: "medium", call, ask: async ({ system }) => { found[call] = system; return null; } });
  } finally { rmSync(folder, { recursive: true, force: true }); }
  return found;
}
// `frame` of a saved answer, by the card of the second reader, draft 9
export const frameOf = (call, { cardText = CARD, model = READER, effort = "medium" } = {}) => sha([systems.get(cardText)[call], model, effort, "input 1"].join("\n"));
// `places.mjs` too: with it the folders get the `card.json` and `places.json` that belong to the card text
let units;
export const loadPlaces = async () => { units = await import(new URL("places.mjs", pathToFileURL(resolve(process.env.SUBJECT)))); return units; };
// the program once more, with a second reader that lacks one of its functions
export async function loadWithout(name) {
  const mark = "?without", real = new URL("second-reader.mjs", pathToFileURL(resolve(process.env.SUBJECT))).href, others = Object.keys(await import(real)).filter((n) => n !== name);
  const hooks = registerHooks({
    resolve: (specifier, context, next) => {
      const found = next(specifier, context);
      return specifier !== real && context.parentURL?.endsWith(mark) && found.url.startsWith("file:") ? { ...found, url: found.url + mark } : found;
    },
    load: (url, context, next) => (url === real + mark ? { format: "module", source: `export { ${others.join(", ")} } from ${JSON.stringify(real)};`, shortCircuit: true } : next(url, context)),
  });
  try { return await import(pathToFileURL(resolve(process.env.SUBJECT)).href + mark); } finally { hooks.deregister(); }
}
export const sha = (text) => createHash("sha256").update(text).digest("hex");
export const MODEL = "model-a", EFFORT = "medium", READER = "model-b", 
  CARD = `# the card\n\nM1. An errand is an errand.\nM2. A thanks is a thanks.\nN1. News never becomes an errand.\nD1. When the text is not clear, say chatter.\n\n\`\`\`json form\n${JSON.stringify({
    fields: { kind: { kind: "choice", values: ["errand", "thanks", "chatter", "news"], empty: false }, words: { kind: "quote", empty: false }, note: { kind: "sentence", empty: true } },
    weights: [{ field: "kind", right: "errand", instead: "news", weight: "dangerous", why: "an errand disappears" }], refuses: [], open: {},
  })}\n\`\`\`\n`, AT = "2026-12-27T00:00:00.000Z";

// another heading: the questions with rules are others, those without rules are the same
export const EARLIER_CARD = CARD.replace("# the card", "# an earlier card");

// ---- the tested node
export const makeNode = ({ text = "Decide what the passage is.", ...over } = {}) => ({
  nodeDigest: sha(text),
  inputOf: (c) => ({ passage: c.order.passage }),
  callOf: (c) => ({ system: text, input: JSON.stringify({ passage: c.order.passage }) }),
  markOf: (c, answer) => {
    if (typeof answer?.choice !== "string") return "refused";
    if (c.never_choices.includes(answer.choice)) return "never";
    return c.right_choices.includes(answer.choice) ? "right" : "wrong";
  },
  faultsOf: (c, answer) => (answer?.choice === "thanks" ? ["an errand read as a thanks"] : [`other choice ${answer?.choice}`]),
  ownCheck: true,
  problems: () => [],
  marked: (cases) => Object.fromEntries(cases.flatMap((c) => c.places).filter((id) => /^(answer|weight|wrong)\//.test(id)).map((id) => [id, true])),
  ...over,
});
const inputSum = (node, c) => sha(JSON.stringify(node.inputOf(c)));
export const keySum = (c) => sha(JSON.stringify([c.right_choices, c.never_choices, c.risk, ...(c.pairWeights ? [c.pairWeights] : [])]));
export const sumOfCase = (c) => sha(JSON.stringify(c));

// ---- the cases: 2, 4, 6 and 10 are held out; 9 and 10 are dangerous. Whatever could give a held-out case away has SECRET in it
export const ID = (n) => `c-${String(n).padStart(6, "0")}`;
const PLACES = {
  1: ["line/M1/plain", "answer/kind/errand/right"], 2: ["line/M1/near"], 3: ["line/M2/plain", "always/order-in-text"], 4: ["line/M2/near"], 5: ["doubt/D1/missing", "always/other-form"],
  6: ["doubt/D1/contradictory"], 7: ["line/M1/plain", "answer/kind/errand/tempts"], 8: ["wrong/words/missing"], 9: ["line/N1/plain", "weight/kind/errand/news"], 10: ["line/N1/near"],
};
const LINE = { 1: "M1", 2: "M1", 3: "M2", 4: "M2", 5: "D1", 6: "D1", 7: "M1", 8: "M1", 9: "N1", 10: "N1" };
const HELD = [2, 4, 6, 10];
export const kase = (n) => {
  const s = HELD.includes(n) ? "SECRET" : "open";
  return {
    id: ID(n), places: [...(PLACES[n] ?? ["line/M1/plain"])], card_line: LINE[n] ?? "M1", kind: `${s} kind ${n}`, origin: "made", reason: `${s} reason ${n}`, risk: n === 9 || n === 10 ? "dangerous" : "ordinary",
    pair: null, order: { passage: `${s} situation ${n}` }, right_choices: ["errand"], never_choices: ["news"],
  };
};
const ALL_PLACES = ["line/M1/plain", "line/M1/near", "line/M2/plain", "line/M2/near", "line/N1/plain", "line/N1/near", "doubt/D1/missing", "doubt/D1/contradictory",
  "answer/kind/errand/right", "answer/kind/errand/tempts", "weight/kind/errand/news", "wrong/words/missing", "hand/note", "always/order-in-text", "always/other-form"];
export const place = (id) => ({ id, kind: id.split("/")[0], what: `what ${id} is` });

// ---- answers
export const TEXT = { right: '{"choice":"errand"}', wrong: '{"choice":"thanks"}', wrong2: '{"choice":"chatter"}', never: '{"choice":"news"}', unreadable: "It is an errand, I think." };
export function answer(node, c, run, what, over = {}) {
  const said = what === "unreadable" ? null : JSON.parse(TEXT[what]);
  const content = { case: c.id, run, nodeDigest: node.nodeDigest, inputSum: inputSum(node, c), model: MODEL, effort: EFFORT, keySum: keySum(c), text: TEXT[what], answer: said, was: node.markOf(c, said), tokens: { in: 60, out: 40 }, at: AT, ...over };
  return { ...content, file: fileOf(content), fileSum: sha(JSON.stringify(content)) };
}
export const fileOf = (content) => `${content.case}-${content.run}-${content.nodeDigest.slice(0, 16)}-${content.inputSum.slice(0, 16)}-${sha(`${content.model}\n${content.effort}`).slice(0, 8)}.json`;
export const readerAnswer = (node, c, call, over = {}) => ({
  name: `S-${sha(`${c.id}view`).slice(0, 8)}`, case: c.id, call, inputSum: inputSum(node, c),
  answer: { choice: "errand", deciding: [...new Set(c.places.filter((p) => /^(line|doubt)\//.test(p)).map((p) => p.split("/")[1]))], twoReadings: false, why: "because" }, ...over,
});
// Stand-in for `asksOf` in the tests that hand in their own `doubtsOf`: there nobody looks at `ask`
const questions = ({ cases, model, effort = "medium" }) => ["rules", "blind"].map((call) => ({ call, model, effort, cases: cases.map((c) => c.id), ask: sha(`${call} ${model} ${effort}`) }));
// The single answers as saved files, for the tests in which the program decides itself what counts. An answer can say about its file:
// `old`: a file of 1.0, without `frame`; `file`: a word, answers with different words stand in different files; `ask`, `frame`, `model`, `effort`: something else than the present one.
function savedFiles(answers, asks, x, { cardText = CARD } = {}) {
  const files = new Map();
  for (const { call, ask, frame, model, effort, file, old, ...entry } of answers) {
    const own = asks.find((q) => q.call === call && q.cases.includes(entry.case)), key = JSON.stringify([call, ask, frame, model, effort, file, old, own.ask]);
    if (!files.has(key)) files.set(key, { head: { call, model: model ?? own.model, effort: effort ?? own.effort }, own, ask, old, frame: frame ?? (ask ? sha(`frame of ${ask}`) : frameOf(call, { cardText, model: own.model, effort: own.effort })), answers: [] });
    files.get(key).answers.push(entry);
  }
  return [...files.values()].map(({ head, own, ask, old, frame, answers: some }) => {
    const list = some.sort((a, b) => (a.name < b.name ? -1 : 1)), cases = x.cases.filter((c) => list.some((entry) => entry.case === c.id));
    const now = ask ?? second.asksOf({ cardText, cases, inputOf: x.node.inputOf, model: own.model, effort: own.effort }).find((q) => q.call === head.call).ask;
    return { ...head, ask: now, ...(old ? {} : { frame }), tokens: { in: 10, out: 10 }, answers: list, file: `${list[0].name}-${head.call}-${(old ? now : sha(`${now}\n${frame}`)).slice(0, 8)}.json` };
  });
}
// the single answers as the files of `reader/`: one for each question. What an answer does not say about its question is that of the present one
function readerFiles(answers, asks) {
  const files = new Map();
  for (const { call, ask, model, effort, ...entry } of answers) {
    const own = asks.find((q) => q.call === call && q.cases.includes(entry.case)), head = { call, ask: ask ?? own.ask, model: model ?? own.model, effort: effort ?? own.effort }, key = JSON.stringify(head);
    if (!files.has(key)) files.set(key, { ...head, tokens: { in: 10, out: 10 }, answers: [] });
    files.get(key).answers.push(entry);
  }
  return [...files.values()].map((file) => ({ ...file, answers: file.answers.sort((a, b) => (a.name < b.name ? -1 : 1)) }));
}

export const note = (kind, about, over = {}) => ({ number: "001", kind, about, by: "Anna", reason: `why ${kind}`, sha256: null, card: sha(CARD), at: AT, ...over });
// sum of the answers read, as interface.md says
export const readSum = (x) => {
  const now = new Map(x.cases.map((c) => [c.id, inputSum(x.node, c)]));
  const lines = x.answers.filter((a) => a.nodeDigest === x.node.nodeDigest && a.inputSum === now.get(a.case) && a.model === x.model && a.effort === x.effort).map((a) => `${a.file}:${a.fileSum}`);
  return sha(lines.sort().map((line) => `${line}\n`).join(""));
};
export const sign = (x, over = {}) => note("hand", "hand/note", { by: "Berta", sha256: readSum(x), ...over });
// two different names have to sign the same thing
export const signs = (x, over) => ["Berta", "Carl"].map((by) => sign(x, { by, ...over }));

// ---- stand-ins of the other units
// from tests/places/card.md, draft 3; `deciding` may be one line or a list of lines
export function statusOf(places, { cases = [], reader = {}, cannot = {}, asked = {}, signed = {}, marked = {} }) {
  const result = { filled: [], claimed: [], cannot: [], asked: [], signed: [], empty: [], problems: [] };
  const ids = places.map((p) => p.id);
  for (const c of cases) for (const id of c.places) if (!ids.includes(id)) result.problems.push(`unknown place: ${id}`);
  for (const { id, open } of places) {
    const naming = cases.filter((c) => c.places.includes(id)), line = /^(line|doubt)\/([^/]+)/.exec(id)?.[2];
    const status = [];
    if (/^(hand|gap)\//.test(id)) {
      if (naming.length) result.problems.push(`only a signature counts: ${id}`);
      if (id in signed) { if (signed[id].by?.trim() && (id.startsWith("gap/") ? signed[id].sha256 === sha(id.slice(4)) : /^[0-9a-f]{64}$/.test(signed[id].sha256))) status.push("signed"); else result.problems.push(`no reason: ${id}`); }
    } else if (naming.length) {
      if (line) status.push(naming.some((c) => [reader[c.id]].flat().includes(line)) ? "filled" : "claimed");
      else if (/^(answer|weight|wrong)\//.test(id)) status.push(marked[id] === true ? "filled" : "claimed");
      else status.push("filled");
    }
    if (id in cannot) {
      const { reason, by, readBy } = cannot[id] ?? {}, name = (text) => (text ?? "").trim().toLowerCase();
      if (!name(reason) || !name(by)) result.problems.push(`no reason: ${id}`); else status.push(name(readBy) && name(readBy) !== name(by) ? "cannot" : "claimed");
    }
    if (id in asked || open) status.push("asked");
    if (status.length > 1) result.problems.push(`two statuses: ${id}`);
    result[status.length === 1 ? status[0] : "empty"].push(id);
  }
  return result;
}
// in the form of card.md, draft 17; a situation without an answer with rules has the doubt `no-answer`, as `compareAll` gives it
export function doubtsOf({ cases, readerAnswers, node }) {
  const doubts = [], reader = {}, flat = readerAnswers.flatMap((r) => (r.answers ?? [r]).map((a) => ({ ...a, call: r.call })));
  for (const c of cases) {
    const own = flat.find((r) => r.case === c.id && r.call === "rules" && r.inputSum === inputSum(node, c));
    if (!own?.answer) { doubts.push({ case: c.id, kind: "no-answer" }); continue; }
    reader[c.id] = own.answer.deciding;
    const lines = c.places.map((p) => /^(line|doubt)\/([^/]+)/.exec(p)?.[2]).filter(Boolean);
    if (node.markOf(c, own.answer) !== "right") doubts.push({ case: c.id, kind: "other-answer" });
    if (lines.length && !lines.some((line) => own.answer.deciding.includes(line))) doubts.push({ case: c.id, kind: "other-line" });
    if (own.answer.twoReadings !== false) doubts.push({ case: c.id, kind: "two-readings" });
  }
  return { doubts, reader, unguessed: cases.filter((c) => !flat.some((r) => r.case === c.id && r.call === "blind" && r.inputSum === inputSum(node, c))).map((c) => c.id) };
}

// ---- the good set. marks: number of the case → marks of its runs; cases: change before the answers; before, after: changes before and after the signature
// how the present model and effort reach stateOf
// `tryGuessing`: the order of the good set asks for the reading without rules; the tests G6 take it away
const PRESENT = { model: MODEL, effort: EFFORT, tryGuessing: true };
// `asksOf`: that of the second reader. With it nothing is handed in for `doubtsOf`, so the program takes its own, which decides what counts.
// `reader`: what the questions of the saved answers held for (`cardText`, `model`, `effort`), if not for the present ones
export function good({ asksOf, reader = {}, marks = {}, cases: change = (list) => list, before = () => {}, after = () => {}, node = makeNode() } = {}) {
  const cases = change([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(kase));
  const asks = (asksOf ?? questions)({ cardText: CARD, cases, inputOf: node.inputOf, model: READER, effort: "medium", ...reader });
  const five = ["right", "right", "right", "right", "right"];
  const x = {
    card: { sha256: sha(CARD), lines: ["M1", "M2", "N1", "D1"].map((id) => ({ id, text: `text of ${id}` })), form: { fields: {} }, open: {}, gaps: [] },
    places: { card: sha(CARD), places: ALL_PLACES.map(place) },
    cases,
    draw: { number: "001", cases: cases.map((c) => c.id), held: cases.filter((c) => c.reason.startsWith("SECRET")).map((c) => c.id), used: [], wanted: 4, owed: 0, uncovered: [], at: AT },
    notes: [], unreadable: [],
    answers: cases.flatMap((c) => (marks[Number(c.id.slice(2))] ?? (c.risk === "dangerous" ? five : ["right"])).map((what, i) => answer(node, c, i + 1, what))),
    readerAnswers: cases.flatMap((c) => [readerAnswer(node, c, "rules"), readerAnswer(node, c, "blind")]),
    ...PRESENT, cardText: CARD, readerModel: READER, node, statusOf, ...(asksOf ? {} : { doubtsOf }),
  };
  before(x);
  x.notes = [...x.notes, ...signs(x)];
  after(x);
  x.readerAnswers = asksOf ? savedFiles(x.readerAnswers, asks, x, reader) : readerFiles(x.readerAnswers, asks);
  x.notes = x.notes.map((n, i) => ({ ...n, number: String(i + 1).padStart(3, "0") }));
  return x;
}
// these two sentences stand beside every state, directly after the one about the spoiled text; the tests M4-3 look for them, all others leave them out
export const PAIRS = "pairs and named bounds: not checked by a program";
export const RISK = "risk of the cases: not checked by a program, and this state does not know whether anybody signed; see the report";
export const withoutPairs = (beside) => beside?.filter((text) => text !== PAIRS && text !== RISK);
export const find = (x, n) => x.cases.find((c) => c.id === ID(n));
export const none = { marks: { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [], 10: [] } };
export const kindsOf = (list) => [...new Set((list ?? []).map((entry) => entry.kind))];
export const short = (result) => ({ state: result?.state, kinds: kindsOf(result?.against) });

// ---- the same set as folders
// card and places are made from the card text; the places that no case names yet go to case 8, except those in `x.unfilled` and those with a `cannot`
function realCard(x) {
  let made;
  try { made = units.readCard(x.cardText); } catch { return; } // a test with a card that nobody can read
  x.card = { sha256: sha(x.cardText), ...made };
  x.places = { card: x.card.sha256, places: units.placesOf(made) };
  const named = new Set([...x.cases.flatMap((c) => c.places), ...(x.unfilled ?? []), ...x.notes.filter((n) => n.kind === "cannot").map((n) => n.about)]);
  find(x, 8)?.places.push(...x.places.places.map((p) => p.id).filter((id) => !/^(hand|gap)\//.test(id) && !named.has(id)));
}
export function onDisk(x, change = () => {}) {
  realCard(x);
  const root = mkdtempSync(join(tmpdir(), "case author #\u00e4 state-"));
  const put = (name, content) => { mkdirSync(dirname(join(root, name)), { recursive: true }); writeFileSync(join(root, name), typeof content === "string" ? content : JSON.stringify(content)); };
  const cardText = x.cardText, cardSum = sha(cardText);
  put("card.md", cardText);
  put("yes.md", `confirmed: ${cardSum}\n`);
  put("node.mjs", "export const ask = 'Decide.';\n");
  put("out/card.json", { ...x.card, sha256: cardSum });
  put("out/places.json", { ...x.places, card: cardSum });
  put("closed/cases.json", x.cases);
  if (x.draw) put(`closed/draws/${x.draw.number}.json`, x.draw);
  for (const n of x.notes) put(`closed/notes/${n.number}.json`, n);
  for (const { file, fileSum, ...content } of x.answers) put(`closed/runs/${file}`, content);
  for (const { file, ...r } of x.readerAnswers) put(`closed/reader/${file ?? `${r.answers[0].name}-${r.call}-${r.ask.slice(0, 8)}.json`}`, r);
  const order = {
    card: { path: join(root, "card.md"), sha256: cardSum, confirmed: { by: "Rita", source: `${join(root, "yes.md")}:1` } }, out: join(root, "out"), node: join(root, "node.mjs"), records: [], limitTokens: 400000, effort: EFFORT, ...(x.tryGuessing === undefined ? {} : { tryGuessing: x.tryGuessing }),
    models: { node: MODEL, writer: "model-a", reader: READER },
  };
  const closed = { folder: join(root, "closed"), word: "ab".repeat(16) };
  const seal = (alter = () => {}) => { alter(order, closed); const text = JSON.stringify(order); put("order.json", text); put("closed.json", { order: sha(text), ...closed }); };
  seal();
  change({ root, put, seal, take: (name) => rmSync(join(root, name)) });
  return { root, orderFile: join(root, "order.json"), closedFile: join(root, "closed.json"), end: () => rmSync(root, { recursive: true, force: true }) };
}
// what stands in a folder: names, contents and the time of the last change
export function look(root) {
  const found = {};
  const walk = (at) => { for (const name of readdirSync(at)) { const path = join(at, name), info = statSync(path); found[path] = info.isDirectory() ? `folder ${info.mtimeMs}` : `${info.mtimeMs} ${readFileSync(path, "utf8")}`; if (info.isDirectory()) walk(path); } };
  walk(root);
  return found;
}
export const told = (work) => { try { return work(); } catch (error) { return { error: String(error?.message ?? error) }; } };
// the whole way: folders → readFolders → stateOf; `use` works on the folders before they are taken away
export function whole(program, x, change, use = (folders, judge) => judge(folders)) {
  const folders = onDisk(x, change);
  const judge = ({ orderFile, closedFile }) => told(() => program.stateOf({ ...program.readFolders({ orderFile, closed: closedFile }), node: x.node, statusOf, ...(x.doubtsOf ? { doubtsOf } : {}) }));
  try { return use(folders, judge); } finally { folders.end(); }
}
