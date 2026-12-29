// Under each question: the passages of the sources on the same object, so that whoever answers sees whether it is already said.
// It judges nothing and changes nothing. No file, no model.
import { countedIn as wordsIn, countedWords as setOf } from "../counted.mjs";

const SHOWN = 3;
const LONGEST = 300;
// These names in "waitsFor" are fields of the act and name no thing. Then the act itself is the object.
const FIELDS = ["effect", "target", "actor", "trigger", "recipient", "node"];
const LABELS = [/"([^"]+)"/g, /“([^”]+)”/g, /„([^“”]+)[“”]/g, /^\s{0,3}#{1,6}\s+(.+)$/g];

const letters = (text) => Array.from(text);

// The texts to look for, each for itself. None: the question is about the brief as a whole, or it names no object.
function objectsOf({ for: concerns, from, question, texts }, rows) {
  if (!concerns.length) return [];
  if (texts.length) return texts;
  if (from !== "evidence") return [];
  return rows.filter(({ serves }) => concerns.includes(serves)).flatMap(({ effect, waitsFor }) => waitsFor
    .filter((point) => point.question === question)
    .map(({ name }) => (FIELDS.includes(name) ? effect.map(({ text }) => text).join(" ") : name)));
}

// Where the shortest stretch begins that holds all words of the object; the first one if several are equally short. Null if there is none.
function shortestWith(object, words) {
  const last = new Map(); // each word of the object -> its last place so far
  let best = null;
  for (const { word, at } of words) {
    if (!object.has(word)) continue;
    last.set(word, at);
    if (last.size < object.size) continue;
    const from = Math.min(...last.values());
    if (!best || at - from < best.length) best = { from, length: at - from };
  }
  return best?.from ?? null;
}

// How a line belongs to an object, and where in the line that begins. Otherwise null.
function hitOf(line, object) {
  for (const pattern of LABELS) for (const found of line.matchAll(pattern)) {
    const label = setOf(found[1]);
    if (label.size >= 2 && [...label].every((word) => object.has(word))) return { by: "label", at: found.index };
  }
  const at = shortestWith(object, wordsIn(line));
  return at === null ? null : { by: "words", at };
}

// A long passage is cut around what was found, at a blank if one is near, and "…" stands wherever something is missing.
function shorten(line, at) {
  const all = letters(line);
  if (all.length <= LONGEST) return line;
  const hit = letters(line.slice(0, at)).length;
  let from = Math.max(0, Math.min(hit - 100, all.length - LONGEST));
  let to = from + LONGEST;
  const isBlank = (place) => /\s/.test(all[place]);
  const near = 60;
  if (from > 0) for (let place = from - 1; place < Math.min(from + near, hit); place += 1) if (isBlank(place)) { from = place + 1; break; }
  if (to < all.length) for (let place = to; place > to - near; place -= 1) if (isBlank(place)) { to = place; break; }
  return `${from > 0 ? "…" : ""}${all.slice(from, to).join("")}${to < all.length ? "…" : ""}`;
}

function passagesOn(objects, sources) {
  const found = sources.flatMap(({ id, text }) => text.split(/\r\n|\r|\n/).flatMap((line, index) => {
    if (line.trim() === "") return [];
    const hits = objects.map((object) => hitOf(line, object)).filter(Boolean);
    const hit = hits.find(({ by }) => by === "label") ?? hits[0];
    return hit ? [{ source: id, line: index + 1, text: shorten(line, hit.at), by: hit.by }] : [];
  }));
  return ["label", "words"].flatMap((kind) => found.filter(({ by }) => by === kind));
}

export function near({ questions, rows, sources }) {
  return questions.map((question) => {
    const objects = objectsOf(question, rows).map(setOf).filter(({ size }) => size > 0);
    if (!objects.length) return { ...question, near: null, nearMore: 0 };
    const all = passagesOn(objects, sources);
    return { ...question, near: all.slice(0, SHOWN), nearMore: Math.max(0, all.length - SHOWN) };
  });
}
