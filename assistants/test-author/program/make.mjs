// Makes the common cases, the list for reading and the questions from describe.mjs, and checks every line of the card.
import { createHash, randomUUID } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { almostEqual, fieldCases } from "./classes.mjs";
import { ABSENT, copy, get, put } from "./kit.mjs";
import { Finding, finding, isFilled, lookAtPlaces, namesIn, releasedIn } from "./places.mjs";
import { ID, idsIn, readCard } from "./start.mjs";

const VAGUE = ["suitable", "appropriate", "if needed", "as needed", "if necessary", "some", "several", "usually", "normally", "reasonable", "relevant", "incomplete", "damaged", "invalid", "correct", "properly", "quickly", "soon", "recent", "too many", "too long", "etc", "and so on", "similar"];
// Everything the tests consist of: the made files, all *.test.mjs, helpers named *.help.mjs, and the real answers of the neighbours.
export const testFiles = (folder) => readdirSync(folder).filter((name) => ["cases.json", "describe.mjs", "kit.mjs"].includes(name) || /\.(?:(?:test|help)\.mjs|real\.json)$/.test(name)).sort();
export const ownFiles = (folder) => testFiles(folder).filter((name) => name.endsWith(".test.mjs") && name !== "block.test.mjs");
const SITUATION = ["start", "run", "right", "accepted", "look", "refused", "end", "fields", "lines", "open", "leave", "keeps", "twice"];

export const load = (file) => import(pathToFileURL(resolve(file)));
export const sums = (folder) => Object.fromEntries(testFiles(folder).map((name) => [name, createHash("sha256").update(readFileSync(join(folder, name))).digest("hex")]));

// JSON knows no endless number and writes null for it. Here it stands as itself, without quotation marks, so that nobody takes it for a text or for nothing.
const MARK = randomUUID();
export const show = (value) => JSON.stringify(value, (_key, one) => (typeof one === "number" && !Number.isFinite(one) ? `${MARK}${one}` : one))?.replaceAll(new RegExp(`"${MARK}(-?Infinity|NaN)"`, "g"), "$1");
const short = (value, longest = 60) => {
  const text = show(value) ?? "absent";
  return (text.length > longest ? `${text.slice(0, longest - 20)}... (${text.length} signs)` : text).replaceAll("|", "\\|");
};
const cell = (text) => String(text).replaceAll("|", "\\|").replaceAll("\n", " ");

// Walks the fields of one situation and gives its cases, what was left out, the open questions and the problems.
export function casesOf(name, situation, x) {
  const found = { cases: [], left: [], questions: [], problems: [] };
  const problem = (text) => found.problems.push(`${name}: ${text}`);
  const unknown = Object.keys(situation).filter((word) => !SITUATION.includes(word));
  if (unknown.length) problem(`unknown word ${unknown.join(", ")}; known: ${SITUATION.join(", ")}`);
  const ids = new Set();
  const add = (kind, field, path, what, changes, expect) => {
    const say = (book) => [field[book]?.[what], field[book]?.[kind], situation[book]?.[what], situation[book]?.[kind]].find(isFilled);
    if (say("open")) return found.questions.push({ question: say("open"), path, what });
    if (say("leave")) return found.left.push({ reason: say("leave"), path, what });
    const line = field.lines?.[what] ?? field.lines?.[kind] ?? situation.lines?.[what] ?? situation.lines?.[kind];
    if (!line) return problem(`${path}, "${what}" (kind "${kind}"): name its card line in "lines", or put it under "open" with a question or under "leave" with a reason`);
    const id = `${line} ${name}: ${path} ${what}`;
    if (ids.has(id)) return problem(`the case "${id}" exists twice`);
    ids.add(id);
    return found.cases.push({ id, line, situation: name, path, what, expect, ...changes });
  };
  const everywhere = (paths, value) => ({ set: Object.fromEntries(paths.map((path) => [path, value])) });

  const walk = (field, path) => {
    const value = get(x, path);
    if (value === undefined) return problem(`the good example has no "${path}"`);
    const paths = [path, ...(field.also ?? [])];
    for (const other of paths.slice(1)) if (JSON.stringify(get(x, other)) !== JSON.stringify(value)) problem(`"${path}" and "${other}" must hold the same value in the good example`);
    let made;
    try { made = fieldCases(field, value); } catch (error) { return problem(`${path}: ${error.message}`); }
    for (const c of made) add(c.kind, field, path, c.name, c.missing ? { drop: paths } : everywhere(paths, c.value), c.accepted ? "accepted" : "refused");
    if (paths.length > 1 || field.compared) {
      try {
        for (const c of almostEqual(field, value)) for (const side of paths) add("almost", field, side, `${c.name}, ${paths.length > 1 ? "on this side only" : "compared with the rest"}`, everywhere([side], c.value), "refused");
      } catch (error) { if (!isFilled(field.leave?.almost) && !isFilled(situation.leave?.almost)) problem(`${path}: ${error.message}`); }
    }
    const inner = field.type === "record" ? [field, path] : field.type === "list" && field.of.type === "record" ? [field.of, `${path}.${value.length - 1}`] : undefined;
    if (!inner) return undefined;
    const [record, at] = inner;
    const fields = Object.entries(record.fields ?? {});
    const present = get(x, at);
    const strange = Object.keys(present ?? {}).filter((key) => !Object.hasOwn(record.fields ?? {}, key));
    if (strange.length) problem(`"${at}" of the good example has fields that are not described: ${strange.join(", ")}`);
    if (!record.orMore) {
      if (field.type === "list") add("unknown", record, at, "unknown field", everywhere([`${at}.unknownField`], "extra"), "refused");
      const exchanged = fields.find(([, f]) => !f.optional);
      if (exchanged) add("unknown", record, at, `unknown field in place of ${exchanged[0]}`, { drop: [`${at}.${exchanged[0]}`], ...everywhere([`${at}.unknownField`], "extra") }, "refused");
    }
    for (const [key, f] of fields) walk(f, `${at}.${key}`);
    return undefined;
  };

  if (situation.right) add("right", { lines: { right: situation.right } }, "", "the good example", {}, "accepted");
  else problem('"right" must name the card line that the good example shows');
  if (situation.keeps) add("keeps", { lines: { keeps: situation.keeps } }, "", "the input stays as it was", {}, "keeps");
  if (situation.twice) add("twice", { lines: { twice: situation.twice } }, "", "the same again gives the same answer", {}, "twice");
  for (const [path, field] of Object.entries(situation.fields ?? {})) walk(field, path);
  return found;
}

// Compares the lines of the card with the lines of the description and with the cases.
const LINES_BEFORE = (card) => card.split(/\r?\n|\|/).flatMap((part) => idsIn(part)).filter(({ words }) => !words.endsWith(":")).map(({ id }) => id);
const OWN_ID = new RegExp(`^${ID}-\\d+$`);
export function checkLines(card, lines, cases, ids = LINES_BEFORE(card)) {
  const problems = [];
  const onCard = new Set(ids);
  for (const id of onCard) if (!Object.hasOwn(lines, id)) problems.push(`card line ${id} is not in "lines"`);
  for (const id of new Set(cases.map((c) => c.line))) if (!Object.hasOwn(lines, id)) problems.push(`cases name the line ${id}, which is not in "lines"`);
  for (const [id, line] of Object.entries(lines)) {
    const free = typeof line === "object" && (isFilled(line.nobody) || isFilled(line.caseAuthor) || isFilled(line.open) || isFilled(line.elsewhere));
    const count = cases.filter((c) => c.line === id).length;
    if (!free && !count) problems.push(`card line ${id} has no case; add one, or give it {nobody: reason}, {caseAuthor: reason} or {open: question}`);
    if (free && !isFilled(line.open) && count) problems.push(`card line ${id} belongs to somebody else, but has ${count} cases`);
  }
  return problems;
}

const ownExpect = (expect) => (typeof expect === "string" ? expect : [
  ...Object.entries(expect.is ?? {}).map(([path, value]) => `${path || "answer"} is ${typeof value === "function" ? value.toString().replace(/^\(.*?\)\s*=>\s*/, "") : short(value, 400)}`),
  ...(expect.notEmpty ?? []).map((path) => `${path} is a text that is not empty`),
  ...Object.entries(expect.only ?? {}).map(([path, fields]) => `${path || "answer"} has exactly ${fields.join(", ")}`),
  ...(expect.keeps ? ["input unchanged"] : []),
  ...(expect.absent ?? []).map((path) => `no ${path}`),
  ...Object.entries(expect.anyOrder ?? {}).map(([path, value]) => `${path || "answer"} is ${short(value)} in any order`),
].join("; "));

// Expected values that are functions: they can take the right answer from the program itself.
export const functionsIn = (own) => own.flatMap(([id, , , , expect]) => Object.entries(expect?.is ?? {}).filter(([, value]) => typeof value === "function").map(([path, value]) => [id, path || "answer", value.toString()]));

function listFor({ title, lines, own = [], situations }, cases, left, extra) {
  const rows = new Map();
  for (const c of cases) {
    const key = [c.line, c.situation, c.what, c.expect].join("\u0000");
    rows.set(key, [...(rows.get(key) ?? []), c.path || "-"]);
  }
  const text = (id) => (typeof lines[id] === "string" ? lines[id] : lines[id]?.text ?? "");
  const owner = (line) => (typeof line === "string" ? "tests" : isFilled(line.nobody) ? `nobody: ${line.nobody}` : isFilled(line.caseAuthor) ? `Case Author: ${line.caseAuthor}` : isFilled(line.open) ? `open: ${line.open}` : isFilled(line.elsewhere) ? `elsewhere: ${line.elsewhere}` : "tests");
  const count = (id) => [cases.filter((c) => c.line === id).length, own.filter((c) => c[0].startsWith(`${id}-`)).length + extra.filter((e) => e.startsWith(`${id}-`)).length];
  return `# Test list: ${title}

${cases.length + own.length + extra.length} cases: ${cases.length} made by the program from the field description, ${own.length + extra.length} by the Test Author. Made by \`author.mjs make\`; do not change by hand.

## Lines of the card

| Line | Content, short | Owner | From the program | By the Test Author |
|---|---|---|---|---|
${Object.entries(lines).map(([id, line]) => `| ${id} | ${cell(text(id))} | ${cell(owner(line))} | ${count(id).join(" | ")} |`).join("\n")}

## By the Test Author

| Id | Situation | What is different | Input | Expected |
|---|---|---|---|---|
${own.map(([id, situation, what, changes, expect]) => `| ${id} | ${situation} | ${cell(what)} | ${cell(Object.entries(changes).map(([path, value]) => `${path} = ${typeof value === "function" ? value.toString().replace(/^\(.*?\)\s*=>\s*/, "") : value === ABSENT ? "absent" : short(value)}`).join("; ") || "the good example")} | ${cell(ownExpect(expect))} |`).join("\n")}
${extra.map((name) => `| ${cell(name.split(" ")[0])} | written as a test | ${cell(name.split(" ").slice(1).join(" "))} | see the file | see the name |`).join("\n")}

${functionsIn(own).length ? `## Expected values that are functions

For the second reader: does each one follow from the card, or does it take the answer from the program?

| Id | Place | Function |
|---|---|---|
${functionsIn(own).map((row) => `| ${row.map(cell).join(" | ")} |`).join("\n")}

` : ""}## From the program

| Line | Situation | What is wrong or different | Fields | Expected |
|---|---|---|---|---|
${[...rows].sort(([a], [b]) => a.localeCompare(b)).map(([key, paths]) => { const [line, situation, what, expect] = key.split("\u0000"); return `| ${line} | ${situation} | ${cell(what)} | ${cell(paths.join(", "))} | ${expect === "keeps" ? "input unchanged" : expect === "twice" ? "same answer" : expect} |`; }).join("\n")}

## Left out

${left.length ? [...Map.groupBy(left, (entry) => entry.reason)].map(([reason, entries]) => `- ${reason} (${[...new Set(entries.map((entry) => `${entry.path} ${entry.what}`))].join("; ")})`).join("\n") : "Nothing was left out."}
`;
}

// The ids of all cases, as they stand before the ": <expected>" of a name.
export function idsOf(folder, own, cases) {
  const byFile = Object.fromEntries(ownFiles(folder).map((name) => [name, namesIn(readFileSync(join(folder, name), "utf8")).map((one) => one.split(" ")[0])]));
  const normal = Object.fromEntries(ownFiles(folder).map((name) => [name, namesIn(readFileSync(join(folder, name), "utf8")).filter((one) => /^\S+ normal run\b/.test(one)).map((one) => one.split(" ")[0])]));
  return { normal, ids: [...cases.map(({ id }) => id), ...own.map(([id]) => id), ...Object.values(byFile).flat()], byFile };
}

const placesFor = ({ status, named }, { cannot = {}, asked = {} }) => {
  if (!status) return "";
  const by = (id) => Object.keys(named).filter((one) => named[one].includes(id)).join(", ");
  const rows = [
    ...status.empty.map((id) => [id, "EMPTY", ""]),
    ...status.filled.filter((id) => !/^(line|field)\//.test(id)).map((id) => [id, "filled", by(id)]),
    ...status.asked.map((id) => [id, "asked", asked[id] ?? "the question of its line"]),
    ...status.signed.map((id) => [id, "signed", "see the last answer of the second reader"]),
  ];
  return `
## Places

${Object.entries(status).filter(([word]) => word !== "problems").map(([word, ids]) => `${ids.length} ${word}`).join(", ")}. A filled line or field is not listed here.

| Place | Status | Cases, or question |
|---|---|---|
${rows.map((row) => `| ${row.map(cell).join(" | ")} |`).join("\n")}

## Cannot happen

For the second reader: is each reason true for every input?

${status.cannot.length ? `| Place | Because |\n|---|---|\n${status.cannot.map((id) => `| ${cell(id)} | ${cell(cannot[id])} |`).join("\n")}` : "No place."}
`;
};

const releasedFor = (released) => (released.length ? `
## Lines of the reference that may go out

For the second reader: does one of them show the builder a right answer?

| Line | Reason |
|---|---|
${released.map(({ line, reason }) => `| ${cell(line)} | ${cell(reason)} |`).join("\n")}
` : "");

export async function make(folder) {
  const problems = [];
  copyFileSync(join(import.meta.dirname, "kit.mjs"), join(folder, "kit.mjs"));
  if (!existsSync(join(folder, "describe.mjs"))) throw new Finding("describe.mjs is missing");
  const description = await finding("describe.mjs", () => load(join(folder, "describe.mjs")));
  const { title, lines, situations, own = [], questions = [] } = description;
  for (const [name, value] of Object.entries({ title, lines, situations })) if (!value) throw new Finding(`describe.mjs must export "${name}"`);
  const released = releasedIn(description);
  const card = readFileSync(join(folder, "card.md"), "utf8");
  if (!existsSync(join(folder, "reference.mjs"))) throw new Finding("reference.mjs is missing: a simple program written from the card alone");
  const reference = await finding("reference.mjs", () => load(join(folder, "reference.mjs")));
  const cases = [];
  const left = [];
  const open = new Map(questions.map((question) => [question, []]));
  for (const [name, situation] of Object.entries(situations)) {
    const x = await finding(`describe.mjs, situation "${name}", start`, async () => copy(await situation.start(reference)));
    try {
      const found = await finding(`describe.mjs, situation "${name}"`, () => casesOf(name, situation, x));
      cases.push(...found.cases);
      left.push(...found.left);
      problems.push(...found.problems);
      for (const { question, path, what } of found.questions) open.set(question, [...(open.get(question) ?? []), `${path} ${what}`]);
    } finally { situation.end?.(x); }
  }
  for (const [id, question] of Object.entries(description.asked ?? {})) open.set(question, [...(open.get(question) ?? []), `place ${id}`]);
  for (const [id, line] of Object.entries(lines)) if (isFilled(line?.open)) open.set(line.open, [...(open.get(line.open) ?? []), `card line ${id}`]);
  const texts = ownFiles(folder).map((name) => [name, readFileSync(join(folder, name), "utf8")]);
  const extra = texts.flatMap(([, text]) => namesIn(text));
  const ownIds = [...own.map((entry) => entry[0]), ...extra.map((name) => name.split(" ")[0])];
  for (const id of ownIds) {
    if (!OWN_ID.test(id)) problems.push(`own case "${id}": the id must be the card line and a number, such as N1-2`);
    if (ownIds.indexOf(id) !== ownIds.lastIndexOf(id)) problems.push(`own case "${id}" exists twice`);
  }
  for (const [id, situation, , changes, expect] of await finding('describe.mjs, "own"', () => own.map((entry) => { if (!Array.isArray(entry)) throw new Finding(`describe.mjs, "own": each case is a list, not ${short(entry)}`); return entry; }))) {
    if (!Object.hasOwn(situations, situation)) problems.push(`own case ${id}: there is no situation "${situation}"`);
    const words = typeof expect === "string" ? (["refused", "accepted"].includes(expect) ? [] : [expect]) : Object.keys(expect ?? { nothing: 1 }).filter((word) => !["is", "absent", "anyOrder", "notEmpty", "only", "keeps"].includes(word));
    if (words.length) problems.push(`own case ${id}: unknown expectation ${words.join(", ")}; use "refused", "accepted" or { is, absent, anyOrder, notEmpty, only, keeps }`);
    if (!changes || typeof changes !== "object") problems.push(`own case ${id}: the changes must be a record { path: value }`);
  }
  const all = [...cases, ...ownIds.map((id) => ({ line: id.split("-")[0] }))];
  problems.push(...checkLines(card, lines, all, existsSync(join(folder, "places.json")) ? (await finding("card.md", () => readCard(card))).lines.map(({ id }) => id) : undefined));
  const look = await lookAtPlaces(folder, description, idsOf(folder, own, cases));
  for (const name of Object.keys(situations)) {
    const expects = [...cases.filter((c) => c.situation === name).map((c) => c.expect), ...own.filter((c) => c[1] === name).map((c) => c[4])];
    if (!expects.includes("refused") && Object.keys(situations[name].fields ?? {}).length) problems.push(`situation ${name}: no case expects "refused"`);
  }
  for (const [name, text] of texts) if (/\btest\.(?:skip|only|todo)\b|\{\s*(?:skip|only|todo)\s*:|\bmock\b/.test(text)) problems.push(`${name}: skip, only, todo or mock`);
  const vague = VAGUE.flatMap((word) => [...card.matchAll(new RegExp(`(?<!\\w)${word}(?!\\w)`, "gi"))].map((match) => `"${word}": ...${card.slice(Math.max(0, match.index - 40), match.index + word.length + 30).replaceAll("\n", " ")}...`));
  writeFileSync(join(folder, "cases.json"), `[\n${cases.map((c) => JSON.stringify({ id: c.id, situation: c.situation, set: c.set, drop: c.drop, expect: c.expect })).join(",\n")}\n]\n`);
  writeFileSync(join(folder, "block.test.mjs"), `// Tests of: ${title.replaceAll("\n", " ")}. Written from card.md only; the list for reading is list.md.
// Run in this folder: SUBJECT=<path of the program> node --test
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import * as description from "./describe.mjs";
import { register } from "./kit.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
register(description, JSON.parse(readFileSync(new URL("cases.json", import.meta.url), "utf8")), program);
`);
  writeFileSync(join(folder, "list.md"), listFor(description, cases, left, extra) + placesFor(look, description) + releasedFor(released));
  writeFileSync(join(folder, "questions.md"), `# Questions to the card\n\n${open.size ? [...open].map(([question, places], index) => `${index + 1}. ${question}${places.length ? ` (Not tested until then: ${places.join("; ")}.)` : ""}`).join("\n") : "No question is open."}\n`);
  writeFileSync(join(folder, "sums.json"), `${JSON.stringify(sums(folder), null, 2)}\n`);
  return { cases, own, extra, open, left, vague, problems, look, functions: functionsIn(own) };
}
