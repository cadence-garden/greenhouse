// Compares an answer with its question. It is accepted as a whole, with named repairs of the one allowed kind,
// or all its faults come back with their places. Only a damaged question throws.
import { isRecord, isText, refuse } from "./common.mjs";
import { ask } from "./ask.mjs";

const KINDS = ["duty", "limit", "withdrawal", "example", "open", "context"];
const CANNOT_REPLACE = ["example", "open", "context"];
const ENTRY_FIELDS = ["ref", "kind", "words", "replaces", "actor", "trigger", "effect", "note"];
const ANSWER_FIELDS = ["inputDigest", "reading", "beneficiary", "goal"];
const MAY_REPLACE = { owner: ["owner", "gardener", "other"], gardener: ["gardener", "other"], other: [] };

const same = (one, other) => JSON.stringify(one) === JSON.stringify(other);
const hasOnly = (record, fields) => Object.keys(record).every((field) => fields.includes(field));

// Reads the answer once into plain records and lists. What cannot be read counts as missing, so the check names its place.
function plain(value, known = new Map()) {
  if (value === null || typeof value !== "object") return value;
  if (known.has(value)) return known.get(value);
  const isList = Array.isArray(value);
  const copy = isList ? new Array(value.length) : {};
  known.set(value, copy);
  for (const key of isList ? copy.keys() : Object.keys(value)) {
    let read;
    try { read = plain(value[key], known); } catch { read = undefined; }
    // Not "copy[key] = read": a field named "__proto__" would disappear.
    Object.defineProperty(copy, key, { value: read, enumerable: true, writable: true, configurable: true });
  }
  return copy;
}

function readable(answer) {
  try { return plain(answer); } catch { return undefined; }
}

function questionOf(question) {
  if (!isRecord(question)) refuse("the question is damaged");
  const { inputDigest, ...content } = question;
  const made = ask(content);
  if (inputDigest !== made.inputDigest) refuse("the digest of the question does not fit its content");
  return made;
}

// Does the quote stand there letter for letter, with whole words at both ends?
function stands(quote, text) {
  const inWord = (sign) => sign !== undefined && /[\p{L}\p{N}]/u.test(sign);
  for (let at = text.indexOf(quote); at >= 0; at = text.indexOf(quote, at + 1)) {
    const cutBefore = inWord([...text.slice(0, at)].at(-1)) && inWord([...quote][0]);
    const cutAfter = inWord([...quote].at(-1)) && inWord([...text.slice(at + quote.length)][0]);
    if (!cutBefore && !cutAfter) return true;
  }
  return false;
}

const isEmptyPair = (value) => isRecord(value) && same(Object.keys(value).sort(), ["ref", "text"]) && value.text === "" && value.ref === "";

export function check(question, given) {
  const { about, passages, base, inputDigest } = questionOf(question);
  const answer = readable(given);
  const places = new Map(passages.map((passage, index) => [passage.ref, { ...passage, index }]));
  const statements = new Map(base.map((statement) => [statement.ref, statement]));
  const faults = [];
  const repairs = [];
  const fault = (code, place) => { faults.push({ code, place }); };

  // A list of {text, ref}. Returns the list as it counts.
  function quotes(list, place, most, aboutAllowed) {
    if (!Array.isArray(list)) { fault("shape", place); return []; }
    if (list.length === 1 && isEmptyPair(list[0])) { repairs.push(place); return []; }
    if (list.length > most) fault("shape", place);
    return Array.from(list, (quote, index) => {
      const at = `${place}[${index}]`;
      if (!isRecord(quote) || !hasOnly(quote, ["text", "ref"]) || !isText(quote.text) || !isText(quote.ref)) { fault("shape", at); return null; }
      const source = quote.ref === "about" && aboutAllowed ? about : places.get(quote.ref)?.text;
      if (source === undefined || !stands(quote.text, source)) fault("quote", at);
      return { text: quote.text, ref: quote.ref };
    });
  }

  function targets(entry, place, speaker, earlier) {
    const list = entry.replaces;
    if (!Array.isArray(list)) { fault("shape", `${place}.replaces`); return []; }
    if (entry.kind === "withdrawal" ? list.length === 0 : CANNOT_REPLACE.includes(entry.kind) && list.length > 0) fault("replaces", `${place}.replaces`);
    return Array.from(list, (target, index) => {
      const at = `${place}.replaces[${index}]`;
      const wellFormed = isRecord(target) && hasOnly(target, ["ref", "words"]) && isText(target.ref)
        && Array.isArray(target.words) && target.words.length <= 1 && Array.from(target.words).every(isText);
      if (!wellFormed) { fault("shape", at); return null; }
      const { ref, words } = target;
      // Without words a statement of the base is meant, with words an earlier entry; the refs may be the same.
      const statement = words.length === 0 ? statements.get(ref) : undefined;
      const found = statement !== undefined || (words.length === 1 && earlier.some((entry) => entry.ref === ref && entry.words === words[0]));
      const said = statement ? statement.by : places.get(ref)?.by;
      if (!found) fault("replaces", at);
      // Whoever is unknown counts as the owner.
      else if (speaker && !MAY_REPLACE[speaker].includes(Object.hasOwn(MAY_REPLACE, said) ? said : "owner")) fault("authority", at);
      return { ref, words: [...words] };
    });
  }

  function readingOf(list) {
    const entries = [];
    const covered = new Set();
    const seen = new Set();
    let furthest = -1;
    Array.from(list).forEach((entry, index) => {
      const place = `reading[${index}]`;
      const before = faults.length;
      if (!isRecord(entry)) { fault("shape", place); return; }
      if (!hasOnly(entry, ENTRY_FIELDS)) fault("shape", place);
      const passage = isText(entry.ref) ? places.get(entry.ref) : undefined;
      if (!isText(entry.ref)) fault("shape", `${place}.ref`);
      else if (!passage) fault("coverage", `${place}.ref`);
      else {
        covered.add(entry.ref);
        if (passage.index < furthest) fault("order", place);
        furthest = Math.max(furthest, passage.index);
      }
      if (!KINDS.includes(entry.kind)) fault("shape", `${place}.kind`);
      if (entry.kind === "duty" && passage?.by === "other") fault("authority", place);
      if (!isText(entry.words)) fault("shape", `${place}.words`);
      else if (passage && !stands(entry.words, passage.text)) fault("quote", `${place}.words`);
      const { note } = entry;
      const read = {
        ref: entry.ref,
        kind: entry.kind,
        words: entry.words,
        replaces: targets(entry, place, passage?.by, entries),
        actor: quotes(entry.actor, `${place}.actor`, 1, true),
        trigger: quotes(entry.trigger, `${place}.trigger`, 1, false),
        effect: quotes(entry.effect, `${place}.effect`, 1, false),
        note: Array.isArray(note) ? [...note] : [],
      };
      if (!Array.isArray(note) || note.length > 1 || (entry.kind === "open" && note.length === 0)) fault("shape", `${place}.note`);
      if (Array.isArray(note)) Array.from(note).forEach((text, number) => { if (!isText(text)) fault("shape", `${place}.note[${number}]`); });
      // Only entries whose form is right can be equal.
      const key = faults.slice(before).some(({ code }) => code === "shape") ? null : JSON.stringify(read);
      if (key !== null && seen.has(key)) fault("double", place);
      seen.add(key);
      entries.push(read);
    });
    return { entries, covered };
  }

  if (!isRecord(answer)) return { ok: false, faults: [{ code: "shape", place: "answer" }] };
  if (!hasOnly(answer, ANSWER_FIELDS)) fault("shape", "answer");
  if (answer.inputDigest !== inputDigest) fault("shape", "inputDigest");
  const isList = Array.isArray(answer.reading);
  if (!isList) fault("shape", "reading");
  const { entries, covered } = readingOf(isList ? answer.reading : []);
  const beneficiary = quotes(answer.beneficiary, "beneficiary", Infinity, false);
  const goal = quotes(answer.goal, "goal", Infinity, false);
  if (isList) for (const { ref } of passages) if (!covered.has(ref)) fault("coverage", ref);
  return faults.length ? { ok: false, faults } : { ok: true, reading: entries, beneficiary, goal, repairs };
}
