// Compares an answer with its question. It is accepted as it is, or all its faults come back with their places: first those inside
// the acts and "rest", from top to bottom, then what is lost. A fault that only follows from another is not named.
import { hasOnly, isRecord, isText, readable } from "../conflict/common.mjs";
import { piecesOf } from "../words.mjs";
import { dutyOf, refuse, stands, wordsOf } from "./common.mjs";

// How many texts a field may hold: from, to. In the order of the answer.
const LISTS = { actor: [0, 1], trigger: [0, 1], effect: [1, Infinity], does: [0, Infinity], things: [0, Infinity], target: [0, 1] };
const CHOICES = { action: ["answer", "read", "write", "run", "send", "publish", "delete", "pay", "other"], replaces: ["yes", "no"] };
const FIELDS = ["actor", "trigger", "effect", "does", "things", "action", "replaces", "target"];
const NOT_LOOKED_FOR = ["a", "an", "the", "and", "of"];

function questionOf(question) {
  if (!isRecord(question) || !hasOnly(question, ["about", "duty"])) refuse("the question is damaged");
  return dutyOf(question.about, question.duty);
}

// Every place where the words of "part" stand in one of the texts: the number of the text, of the first and of the last word.
function placesOf(part, texts) {
  return texts.flatMap((words, text) => words.flatMap((_word, first) => (part.every((word, index) => words[first + index]?.word === word) ? [{ text, first, last: first + part.length - 1 }] : [])));
}

// The things that stand twice, or only inside another one. "a parcel" also stands alone in "When a parcel arrives, fill in the
// parcel list", so there it is a thing of its own. "entries" are [number in the list, thing].
function doubled(entries, texts) {
  const words = texts.map(wordsOf);
  const things = entries.map(([index, thing]) => ({ index, part: wordsOf(thing).map(({ word }) => word) }))
    .filter(({ part }) => part.length > 0) // a thing without a letter or digit is never inside another one
    .map((thing) => ({ ...thing, name: thing.part.join(" "), places: placesOf(thing.part, words) }));
  const isWithin = (one, other) => one.text === other.text && other.first <= one.first && one.last <= other.last;
  return things.filter((thing, at) => things.some((other, otherAt) => (other.name === thing.name
    ? otherAt < at
    : thing.places.length > 0 && thing.places.every((place) => other.places.some((outer) => isWithin(place, outer)))))).map(({ index }) => index);
}

export function check(question, given) {
  const duty = questionOf(question);
  const said = [duty.words, ...duty.actor, ...duty.trigger, ...duty.effect];
  const answer = readable(given);
  const faults = [];
  const fault = (code, place) => { faults.push({ code, place }); };
  if (!isRecord(answer)) return { ok: false, faults: [{ code: "shape", place: "answer" }] };

  function unknownFields(record, fields, place) {
    for (const field of Object.keys(record)) if (!fields.includes(field)) fault("shape", `${place}${field}`);
  }

  // Looks at a list of quotes. Gives back whether its form is right.
  function quotes(list, place, [from, to], sources, moreFaults = () => []) {
    if (!Array.isArray(list) || list.length < from || list.length > to) { fault("shape", place); return false; }
    const entries = Array.from(list);
    const isQuote = entries.map((text) => isText(text) && sources.some((source) => stands(text, source)));
    const others = moreFaults([...entries.entries()].filter(([index]) => isQuote[index]));
    entries.forEach((text, index) => {
      if (!isText(text)) fault("shape", `${place}[${index}]`);
      else if (!isQuote[index]) fault("quote", `${place}[${index}]`);
      else if (others.includes(index)) fault("things", `${place}[${index}]`);
    });
    return entries.every(isText);
  }

  function actAt(act, place) {
    if (!isRecord(act)) { fault("shape", place); return; }
    const isRight = {};
    for (const field of FIELDS) {
      const at = `${place}.${field}`;
      if (Object.hasOwn(CHOICES, field)) { if (!CHOICES[field].includes(act[field])) fault("shape", at); continue; }
      // Without a sound occasion and effect nobody can say what stands in them. Then the whole duty is the measure.
      const hasStep = isRight.trigger && isRight.effect;
      const step = hasStep ? [...act.trigger, ...act.effect] : [];
      if (field === "does" || field === "things") quotes(act[field], at, LISTS[field], hasStep ? step : said, field === "things" && hasStep ? (entries) => doubled(entries, step) : undefined);
      else isRight[field] = quotes(act[field], at, LISTS[field], said);
    }
    unknownFields(act, FIELDS, `${place}.`);
  }

  const { acts, rest } = answer;
  if (!Array.isArray(acts) || acts.length === 0) fault("shape", "acts");
  else Array.from(acts).forEach((act, index) => actAt(act, `acts[${index}]`));
  quotes(rest, "rest", [0, Infinity], said);
  unknownFields(answer, ["acts", "rest"], "");

  if (!faults.some(({ code }) => code === "shape")) {
    const nameOf = ({ piece, isArticle }) => (isArticle ? "a" : piece);
    // In a quote nobody can tell the name "A" from the article at its beginning. There it counts as both.
    const wordsIn = (texts) => new Set(texts.flatMap(piecesOf).flatMap(({ piece }) => (piece === "A" ? ["A", "a"] : [piece])));
    const isLost = (texts, found, mayBeMissing) => texts.flatMap(piecesOf).map(nameOf).some((word) => !found.has(word) && !mayBeMissing.includes(word));
    for (const field of ["actor", "trigger"]) if (isLost(duty[field], wordsIn(acts.flatMap((act) => act[field])), ["and"])) fault("kept", "acts");
    const quoted = acts.flatMap((act) => Object.keys(LISTS).flatMap((field) => act[field]));
    if (isLost([duty.words], wordsIn([...quoted, ...rest]), NOT_LOOKED_FOR)) fault("rest", "rest");
  }
  if (faults.length) return { ok: false, faults };
  return { ok: true, acts: acts.map((act, index) => ({ id: `A${index + 1}`, ...Object.fromEntries(FIELDS.map((field) => [field, act[field]])) })), rest };
}
