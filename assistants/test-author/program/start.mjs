// Reads a card and makes the empty places: what needs a case, before anybody writes one. Forms: interface.md of version 1.
import { createHash } from "node:crypto";
import { existsSync, linkSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { WORDS } from "./classes.mjs";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isFilled = (value) => typeof value === "string" && value.trim() !== "";
const need = (right, message) => { if (!right) throw new Error(message); };
const sumOf = (content) => createHash("sha256").update(content).digest("hex");

// ---------- the card ----------

const VAGUE = ["suitable", "appropriate", "if needed", "as needed", "if necessary", "some", "several", "usually", "normally", "reasonable", "relevant", "incomplete", "damaged", "invalid", "correct", "properly", "quickly", "soon", "recent", "too many", "too long", "etc", "and so on", "similar"];
// The number of a line: one to three capital letters and one or two digits, if needed a point and one or two more: M1, HN1, C2.1.
// A number with a point needs no full stop behind it: "W3.1 the card exists".
export const ID = String.raw`[A-Z]{1,3}\d{1,2}(?:\.\d{1,2})?`;
const LINE_ID = new RegExp(String.raw`(?<![\w-])(?:(${ID})[.:]|([A-Z]{1,3}\d{1,2}\.\d{1,2}))(?=\s|$)`, "g");
const NAMED = new RegExp(String.raw`(?<![\w-])${ID}(?![\w-])`, "g");
const isPlain = (id) => /^[A-Z]\d{1,2}$/.test(id);
// "It plays MP3. Then" holds no line: a number with several letters or a point counts only where a sentence begins.
const BEGINS = /(?:^[\s>*_+-]*(?:\d{1,9}[.)]\s+)?|[.!?;:)\]"'*_]\s+)$/;
export const idsIn = (part) => [...part.matchAll(LINE_ID)].map((match) => ({ id: match[1] ?? match[2], words: match[0], index: match.index })).filter(({ id, index }) => isPlain(id) || BEGINS.test(part.slice(0, index)));
// Written like the number of a line, but not as agreed: M123., C2.1.3. Nobody would notice that this line has no test.
const ALMOST = /^[\s>*_+-]*([A-Z]{1,3}(?:\d{3,}(?:\.\d+)*\.|\d+(?:\.\d+)+[.:]?))(?=\s|$)/;
function almostLine(part, isCell) {
  const words = ALMOST.exec(part)?.[1] ?? (isCell ? /^\s*([A-Z]{1,3}(?:\d{3,}|\d+(?:\.\d+)+))\s*$/.exec(part)?.[1] : undefined);
  return words && !new RegExp(`^${ID}[.:]?$`).test(words) ? words : undefined;
}
const FORM = "```json form";
const LIST_POINT = /^\s*(?:[-*+]|\d{1,9}[.)])\s+/;
const HEADING = /^\s*#+\s/;

// The first line of a block, also in a quotation or a list point, that names json and form, but not as agreed.
function namesForm(line) {
  const names = /^(?:\s|>|[-*+]\s|\d{1,9}[.)]\s)*[`~]{2,}([^`]*)$/.exec(line)?.[1] ?? "";
  return line !== FORM && /json/i.test(names) && /form/i.test(names);
}
const notAsAgreed = (number) => `fixed form: not as agreed, line ${number}`;

// The lines of the card, each with "code": the number of its fenced block, or 0 outside of one.
function withCode(text) {
  let sign = "";
  let block = 0;
  let begin = 0;
  const notClosed = () => new Error(`fenced code not closed: line ${begin}`);
  const rows = text.split(/\r?\n/).map((line, index) => {
    const words = line.trim();
    const fence = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (sign) {
      if (fence?.startsWith(sign)) {
        // A block that begins inside a block: the first one was never closed, and all between them would be lost.
        if (words !== fence) throw notClosed();
        sign = "";
      }
      return { line, code: block };
    }
    need(!namesForm(line), notAsAgreed(index + 1));
    // "```code``` and more" is code inside of a sentence, not a block.
    if (!fence || (fence[0] === "`" && words.slice(fence.length).includes("`"))) return { line, code: 0 };
    sign = fence;
    begin = index + 1;
    block += 1;
    return { line, code: block };
  });
  if (sign) throw notClosed();
  return rows;
}

const cellsOf = (line) => line.split(/(?<!\\)\|/);

// The card outside of fenced code, piece by piece: a heading, a table row, or a list point or paragraph with all its lines.
function piecesOf(rows) {
  const isRow = (row) => row !== undefined && !row.code && row.line.trim().startsWith("|");
  const isDashes = (row) => isRow(row) && /^[|\s:-]*-[|\s:-]*$/.test(row.line);
  const pieces = [];
  let open;
  rows.forEach((row, index) => {
    const isHeading = HEADING.test(row.line);
    if (row.code || /^[\s\-=*_]*$/.test(row.line)) open = undefined;
    else if (isRow(row) || isHeading) {
      open = undefined;
      pieces.push({ line: row.line, isPoint: !isHeading && !(!isRow(rows[index - 1]) && isDashes(rows[index + 1])) });
    } else if (open && !LIST_POINT.test(row.line)) open.line += ` ${row.line.trim()}`;
    else pieces.push(open = { line: row.line.trimEnd(), isPoint: true });
  });
  return pieces;
}
const wordsOf = ({ line }) => {
  const words = line.trim();
  const bare = words.startsWith("|") ? words.slice(1).replace(/\|$/, "") : words.replace(LIST_POINT, "");
  return [...bare.replaceAll(/\s+/g, " ").trim()].slice(0, 60).join("").trim();
};

function linesOf(pieces) {
  const found = [];
  for (const { line } of pieces) {
    const isRow = line.trim().startsWith("|");
    const parts = isRow ? cellsOf(line).slice(1) : [line];
    parts.forEach((part, number) => {
      const words = almostLine(part, isRow && number === 0);
      need(!words, `a line whose number cannot be read: ${words}: write one to three capital letters, one or two digits, if needed a point and one or two more, then a full stop`);
    });
    if (isRow && new RegExp(`^${ID}$`).test(parts[0]?.trim())) found.push({ id: parts[0].trim(), text: (parts[1] ?? "").trim() });
    for (const part of parts) {
      const ids = idsIn(part);
      ids.forEach(({ id, words, index }, number) => found.push({ id, text: part.slice(index + words.length, ids[number + 1]?.index).trim() }));
    }
  }
  return found;
}

function interfaceOf(rows) {
  const levelOf = ({ line, code }) => (code ? 0 : /^(#+)\s/.exec(line)?.[1].length ?? 0);
  const sections = [];
  rows.forEach((row, index) => {
    const level = levelOf(row);
    if (!level || !/^#+\s+Interface\b/i.test(row.line)) return;
    const length = rows.slice(index + 1).findIndex((other) => levelOf(other) > 0 && levelOf(other) <= level);
    sections.push(rows.slice(index + 1, length < 0 ? undefined : index + 1 + length).map((one) => one.line).join("\n").trim());
  });
  return sections.length ? sections.join("\n\n") : null;
}

const vagueOf = (text) => VAGUE.flatMap((word) => [...text.matchAll(new RegExp(`(?<!\\w)${word}(?!\\w)`, "gi"))]
  .map(({ index }) => ({ word, around: text.slice(Math.max(0, index - 40), index + word.length + 30).replaceAll(/\s+/g, " ").trim() })));

// ---------- the fixed form ----------

const OBJECT = ["fields", "states", "conditions", "actions", "errors"];
const ACTION = ["variants", "writes", "key"];
const FIELD = ["type", "optional", "orNull", "compared", "also"];
const isYesNo = (value) => typeof value === "boolean";
const isCount = (value) => Number.isInteger(value);
const VALUES = { min: isCount, max: isCount, prefix: isFilled, values: (value) => Array.isArray(value) && value.length > 0, also: (value) => Array.isArray(value) && value.every(isFilled) };

const wrong = (what, path) => `fixed form: ${what} ${path}`;
const isName = (name) => name.length <= 80 && /^\p{L}/u.test(name) && !/[/\r\n]/.test(name) && name.trim() === name;

function checkWords(record, known, path) {
  need(isRecord(record), wrong("wrong type", path));
  for (const word of Object.keys(record)) need(known.includes(word), wrong("unknown word", `${path}.${word}`));
}
// Names that are keys; they stand in ids with a full stop between them, so they hold none.
function checkKeys(record, path) {
  need(isRecord(record), wrong("wrong type", path));
  for (const name of Object.keys(record)) need(isName(name) && !/[.[\]]/.test(name), wrong("name not allowed", `${path}.${name}`));
}
function checkList(list, path, allowed = isName) {
  need(Array.isArray(list), wrong("wrong type", path));
  list.forEach((entry, index) => {
    const here = `${path}[${index}]`;
    need(typeof entry === "string", wrong("wrong type", here));
    need(allowed(entry), wrong("name not allowed", here));
    need(list.indexOf(entry) === index, wrong("stands twice", here));
  });
}
const isErrorText = (text) => isFilled(text) && !/[\r\n]/.test(text);

function checkField(field, path) {
  need(isRecord(field), wrong("wrong type", path));
  need(typeof field.type === "string" && Object.hasOwn(WORDS, field.type), wrong("wrong type", `${path}.type`));
  checkWords(field, [...FIELD, ...WORDS[field.type]], path);
  for (const [word, value] of Object.entries(field)) {
    const here = `${path}.${word}`;
    if (word === "of") checkField(value, here);
    else if (word === "fields") checkFields(value, here);
    else if (word !== "type") need((VALUES[word] ?? isYesNo)(value), wrong("wrong type", here));
  }
  if (field.type === "record") need(field.fields, wrong("wrong type", `${path}.fields`));
  if (field.type === "list") need(field.of, wrong("wrong type", `${path}.of`));
  if (field.type === "oneOf") need(field.values, wrong("wrong type", `${path}.values`));
}
function checkFields(fields, path) {
  checkKeys(fields, path);
  for (const [name, field] of Object.entries(fields)) checkField(field, `${path}.${name}`);
}

const CHECKS = {
  fields: checkFields,
  states: checkList,
  conditions: checkList,
  actions: (actions, path) => {
    checkKeys(actions, path);
    for (const [name, action] of Object.entries(actions)) {
      checkWords(action, ACTION, `${path}.${name}`);
      for (const [word, list] of Object.entries(action)) if (!isNone(list)) checkList(list, `${path}.${name}.${word}`);
    }
  },
  errors: (errors, path) => checkList(errors, path, isErrorText),
};

// "[]" and "{}" both say "there is none".
const isNone = (value) => value !== null && typeof value === "object" && Object.keys(value).length === 0;

const keysIn = (value) => (value === null || typeof value !== "object" ? 0 : Object.values(value).reduce((sum, inner) => sum + keysIn(inner), Array.isArray(value) ? 0 : Object.keys(value).length));

// A block that is meant as the fixed form but not written as agreed would be taken as an ordinary one, and its places would be lost.
function looksLikeForm(block) {
  const text = block.join("\n");
  try {
    const value = JSON.parse(text);
    return isRecord(value) && Object.keys(value).some((word) => word.toLowerCase() === "objects");
  } catch { return /^\s*\{\s*["']?objects["']?\s*:/i.test(text); }
}

function formOf(rows) {
  const starts = [];
  rows.forEach((row, index) => {
    const { line, code } = row;
    if (!code || rows[index - 1]?.code === code) return;
    if (line === FORM) starts.push(row);
    else need(!looksLikeForm(rows.filter((other) => other.code === code).map((other) => other.line).slice(1, -1)), notAsAgreed(index + 1));
  });
  if (!starts.length) return null;
  need(starts.length === 1, "fixed form: more than one");
  const block = rows.filter(({ code }) => code === starts[0].code).map(({ line }) => line).slice(1, -1);
  const text = block.join("\n");
  let form;
  try { form = JSON.parse(text); } catch { throw new Error("fixed form: no JSON"); }
  // JSON.parse keeps the last of two equal names, and the first would be lost without a word.
  const written = [...text.matchAll(/"(?:\\.|[^"\\])*"(\s*:)?/g)].filter((match) => match[1]).length;
  need(written === keysIn(form), "fixed form: a name stands twice");
  need(isRecord(form), wrong("wrong type", "objects"));
  for (const word of Object.keys(form)) need(word === "objects", wrong("unknown word", word));
  need(isRecord(form.objects) && Object.keys(form.objects).length > 0, wrong("wrong type", "objects"));
  for (const [name, object] of Object.entries(form.objects)) {
    need(isName(name) && !/[.[\]]/.test(name), wrong("name not allowed", name));
    checkWords(object, OBJECT, name);
    for (const [word, value] of Object.entries(object)) if (!isNone(value)) CHECKS[word](value, `${name}.${word}`);
    // Without "fields" there is a gap already, and nothing to compare with.
    const known = object.fields && pathsOf(object.fields);
    for (const [action, { key = [] }] of Object.entries(object.actions ?? {})) for (const field of Object.values(key)) need(!known || known.includes(field), wrong("unknown word", `${name}.actions.${action}.key.${field}`));
  }
  return form;
}

// What the form leaves out. Each one becomes a red place.
const gapsIn = (form) => Object.entries(form?.objects ?? {}).flatMap(([name, object]) => OBJECT.flatMap((word) => {
  if (!object[word]) return [`${name}: ${word} not named`];
  if (word !== "actions") return [];
  return Object.entries(object.actions).flatMap(([action, { writes, key }]) => [
    ...(writes ? [] : [`${name}.${action}: writes not named`]),
    ...(writes?.length && !key ? [`${name}.${action}: key not named`] : []),
  ]);
}));

export function readCard(text) {
  const rows = withCode(text);
  // "because of M7." at the end of a sentence only mentions the line, if the line itself stands somewhere else.
  const pieces = piecesOf(rows);
  const found = linesOf(pieces);
  const isLine = ({ id, text: words }) => words || !found.some((other) => other.id === id && other.text);
  const all = found.filter(isLine);
  const ids = all.map(({ id }) => id);
  const lines = all.filter(({ id }, index) => ids.indexOf(id) === index);
  const twice = lines.map(({ id }) => id).filter((id) => ids.indexOf(id) !== ids.lastIndexOf(id));
  // With several letters or a point only what looks like the other lines of this card is meant as one: not "MP3", not "version A1.2".
  const letters = new Set(ids.filter((id) => !id.includes(".")).map((id) => id.replace(/\d.*/, "")));
  const meant = (id) => { const [whole, part] = id.split("."); return part && !ids.some((one) => one.startsWith(`${whole}.`)) ? whole : id; };
  const named = new Set(rows.filter(({ code }) => !code).flatMap(({ line }) => line.match(NAMED) ?? []).map(meant).filter((id) => /^[A-Z]\d/.test(id) || letters.has(id.replace(/\d.*/, ""))));
  const unnumbered = pieces.filter((piece) => piece.isPoint && !linesOf([piece]).some(isLine) && /[\p{L}\p{N}]/u.test(piece.line)).map(wordsOf);
  const section = interfaceOf(rows);
  const form = formOf(rows);
  const gaps = [
    ...(lines.length ? [] : ["no numbered line"]),
    ...twice.map((id) => `line ${id} stands twice`),
    ...[...named].filter((id) => !ids.includes(id)).map((id) => `line ${id} named but not read`),
    ...unnumbered.map((words) => `point without a number: ${words}`),
    ...(section === null ? ["no interface"] : []),
    ...(form ? gapsIn(form) : ["no fixed form: states, stops and repeats have no places"]),
  ];
  return { sha256: sumOf(text), lines, interface: section, form, gaps, vague: vagueOf(text) };
}

// ---------- the places ----------

// Every field with its path: "a.b" inside a record, "a[].b" inside a list of records.
const pathsOf = (fields, before = "") => Object.entries(fields ?? {}).flatMap(([name, field]) => {
  let path = `${before}${name}`;
  const paths = [path];
  let inner = field;
  while (inner.type === "list") { inner = inner.of; path += "[]"; }
  return [...paths, ...pathsOf(inner.fields, `${path}.`)];
});

function placesOfObject(name, { fields, states = [], conditions = [], actions = {}, errors = [] }) {
  const calls = Object.entries(actions).flatMap(([action, { variants = [] }]) => (variants.length ? variants.map((variant) => `${action}/${variant}`) : [action]));
  const said = (call) => call.replace("/", ", ");
  const writing = Object.entries(actions).filter(([, { writes = [] }]) => writes.length);
  const place = (kind, id, what) => ({ id: `${kind}/${name}${id}`, kind, what });
  return [
    ...pathsOf(fields).map((path) => place("field", `.${path}`, `${name}: every kind of wrong input for "${path}"`)),
    ...(states.length ? states : ["any"]).flatMap((state) => calls.map((call) => place("cell", `/${state}/${call}`, `${name}, ${state}: what does ${said(call)} give?`))),
    ...Object.values(conditions).flatMap((condition) => calls.map((call) => place("condition", `/${condition}/${call}`, `${name}, while this is true: ${condition}. What does ${said(call)} give?`))),
    ...writing.flatMap(([action, { writes }]) => writes.flatMap((write) => [
      place("stop", `/${action}/${write}/half`, `${name}: ${action} is stopped in the middle of writing "${write}"; then the same call again`),
      place("stop", `/${action}/${write}/after`, `${name}: ${action} is stopped right after writing "${write}"; then the same call again`),
    ])),
    ...writing.map(([action]) => place("repeat", `/${action}`, `${name}: the same ${action} again`)),
    ...writing.filter(([, { key = [] }]) => key.length).map(([action, { key }]) => place("other", `/${action}`, `${name}: ${action} with the same ${key.join(", ")} and other content`)),
    ...Object.values(errors).map((text) => place("error", `/${text}`, `${name}: the error "${text}"`)),
  ];
}

// Another block whose answer is an input here: { name: { answer: "<name>.real.json" } }, or { name: { none: "why there is no real answer" } }.
export const neighboursOf = (order) => (isRecord(order?.neighbours) ? order.neighbours : {});

export function placesOf({ lines, form }, order) {
  return [
    ...lines.map(({ id, text }) => ({ id: `line/${id}`, kind: "line", what: text })),
    ...Object.entries(form?.objects ?? {}).flatMap(([name, object]) => placesOfObject(name, object)),
    ...gapsIn(form).map((gap) => ({ id: `gap/${gap}`, kind: "gap", what: `the card leaves this out: ${gap}` })),
    ...Object.entries(neighboursOf(order)).filter(([, { answer }]) => answer).map(([name, { answer }]) => ({ id: `neighbour/${name}`, kind: "neighbour", what: `a case that takes the real answer of ${name} as it is, from ${answer}` })),
  ];
}

// ---------- how the places are filled ----------

export function statusOf(places, { lines = {}, caseIds = [], fields = [], places: named = {}, cannot = {}, asked = {}, signed = {} } = {}) {
  const known = new Map(places.map((place) => [place.id, place]));
  const isGap = (id) => known.get(id)?.kind === "gap";
  const real = Object.entries(named).filter(([id]) => caseIds.includes(id));
  // A line is filled only by a case with its own id, not by the case of another line that names it.
  const inCases = new Set(real.flatMap(([, ids]) => ids).filter((id) => known.get(id)?.kind !== "line"));
  const books = [["cannot", cannot], ["asked", asked], ["signed", signed]];

  const statusesOf = ({ id, kind }) => {
    const own = kind === "line" ? id.slice("line/".length) : undefined;
    const line = own && Object.hasOwn(lines, own) ? lines[own] : undefined;
    const hasCase = caseIds.some((one) => one.startsWith(`${own}-`) || one.startsWith(`${own} `));
    const filled = inCases.has(id) || (own && !isFilled(line?.open) && (hasCase || isFilled(line?.nobody) || isFilled(line?.caseAuthor))) || (kind === "field" && fields.includes(id.slice("field/".length)));
    return [...(filled ? ["filled"] : []), ...(isFilled(line?.open) ? ["asked"] : []), ...books.filter(([book, entries]) => Object.hasOwn(entries, id) && !(book === "asked" && isFilled(line?.open))).map(([book]) => book)];
  };

  const all = [...new Set([...Object.values(named).flat(), ...books.flatMap(([, entries]) => Object.keys(entries))])];
  const byProblem = [
    ["two statuses", places.filter((place) => statusesOf(place).length > 1).map(({ id }) => id)],
    ["unknown place", all.filter((id) => !known.has(id))],
    ["unknown case", Object.keys(named).filter((id) => !caseIds.includes(id))],
    ["no reason", books.flatMap(([, entries]) => Object.keys(entries).filter((id) => !isFilled(entries[id])))],
    ["only the second reader can sign a gap", all.filter((id) => isGap(id) && (Object.values(named).flat().includes(id) || Object.hasOwn(cannot, id) || Object.hasOwn(asked, id)))],
    ["only a gap can be signed", Object.keys(signed).filter((id) => known.has(id) && !isGap(id))],
  ];
  const troubled = new Set(byProblem.filter(([what]) => what !== "unknown case").flatMap(([, ids]) => ids));
  const result = { filled: [], cannot: [], asked: [], signed: [], empty: [] };
  for (const place of places) result[troubled.has(place.id) ? "empty" : statusesOf(place)[0] ?? "empty"].push(place.id);
  return { ...result, problems: byProblem.flatMap(([what, ids]) => [...new Set(ids)].map((id) => `${what}: ${id}`)) };
}

// ---------- start ----------

const ORDER = ["sha256", "orderedBy", "answerTo"];
// Who reads the right answers a second time. Named: the full way. Left out: the short way, the usual one.
const READER = "reader";
const NEIGHBOURS = "neighbours";
export const isShortWay = (order) => isRecord(order) && !Object.hasOwn(order, READER);

function readOrder(file) {
  let order;
  try { order = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, "")); } catch { /* told below */ }
  need(isRecord(order), "order not as agreed: no JSON");
  for (const field of [...ORDER, ...(isShortWay(order) ? [] : [READER])]) need(isFilled(order[field]), `order not as agreed: ${field}`);
  need(/^[0-9a-f]{64}$/.test(order.sha256) && order.sha256.length === 64, "order not as agreed: sha256");
  for (const field of Object.keys(order)) need([...ORDER, READER, NEIGHBOURS].includes(field), `order not as agreed: ${field}`);
  if (Object.hasOwn(order, NEIGHBOURS)) need(isRecord(order.neighbours) && Object.entries(order.neighbours).every(([name, one]) => /^[A-Za-z][\w-]{0,40}$/.test(name) && isRecord(one) && Object.keys(one).length === 1 && (one.answer === `${name}.real.json` || isFilled(one.none))), `order not as agreed: ${NEIGHBOURS}: { "<name>": { "answer": "<name>.real.json" } } or { "<name>": { "none": "<why>" } }`);
  return order;
}
// The answer itself is not looked at, only that there is one.
function checkAnswers(folder, order) {
  for (const [name, { answer }] of Object.entries(neighboursOf(order))) {
    if (!answer) continue;
    need(existsSync(join(folder, answer)), `neighbour ${name}: ${answer} is missing; put a real answer of that block there`);
    let value;
    try { value = JSON.parse(readFileSync(join(folder, answer), "utf8")); } catch { need(false, `neighbour ${name}: ${answer} is no JSON`); }
    need(value !== null && value !== "", `neighbour ${name}: ${answer} is empty`);
  }
}

export function start(folder) {
  const cardFile = join(folder, "card.md");
  const orderFile = join(folder, "order.json");
  need(existsSync(cardFile), `no card: ${folder}`);
  need(existsSync(orderFile), `no order: ${folder}`);
  const order = readOrder(orderFile);
  const bytes = readFileSync(cardFile);
  const card = readCard(bytes.toString("utf8"));
  need(sumOf(bytes) === order.sha256 && card.sha256 === order.sha256, "card does not match the order");
  checkAnswers(folder, order);
  const places = placesOf(card, order);
  const files = {
    "card.json": Buffer.from(`${JSON.stringify(card, null, 2)}\n`),
    "places.json": Buffer.from(`${JSON.stringify({ card: card.sha256, places }, null, 2)}\n`),
    "kit.mjs": readFileSync(join(import.meta.dirname, "kit.mjs")),
    "watch.help.mjs": readFileSync(join(import.meta.dirname, "watch.help.mjs")),
  };
  const isThere = (name) => {
    if (!existsSync(join(folder, name))) return false;
    need(readFileSync(join(folder, name)).equals(files[name]), `already there with other content: ${name}`);
    return true;
  };
  const missing = Object.keys(files).filter((name) => !isThere(name));
  const isDraft = (name) => Object.keys(files).some((file) => name.startsWith(`${file}.`) && /^\d+\.draft$/.test(name.slice(file.length + 1)));
  for (const left of readdirSync(folder).filter(isDraft)) rmSync(join(folder, left), { force: true });
  const made = [];
  try {
    for (const name of missing) {
      const draft = join(folder, `${name}.${process.pid}.draft`);
      try {
        writeFileSync(draft, files[name], { flush: true });
        // A link never replaces a file that came in the meantime.
        try { linkSync(draft, join(folder, name)); made.push(name); } catch (error) { if (error.code !== "EEXIST") throw error; isThere(name); }
      } finally { rmSync(draft, { force: true }); }
    }
  } catch (error) {
    for (const name of made) rmSync(join(folder, name), { force: true });
    throw error;
  }
  return { places: places.length, gaps: card.gaps };
}
