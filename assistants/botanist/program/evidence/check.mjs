// Compares an answer with its question. It is accepted as it is, or all its faults come back with their places, from top to
// bottom. A fault that only follows from another is not named. The only repair: a list of only empty readings counts as [].
import { hasOnly, isRecord, isText, isTexts, readable } from "../conflict/common.mjs";
import { standsWhole } from "../words.mjs";
import { refuse, sourcesOf } from "./common.mjs";

const FIELDS = ["id", "by", "proofs", "provider", "readings"];
// How many proofs each answer has.
const PROOFS = { task: (number) => number === 0, nobody: (number) => number === 0, duty: (number) => number === 1, source: (number) => number >= 1 };

export function rowsOf(points) {
  const isRow = (row) => isRecord(row) && isText(row.id) && isText(row.asks) && isTexts(row.words) && row.words.length <= 1
    && isTexts(row.answers) && row.answers.length > 0 && row.answers.every((by) => Object.hasOwn(PROOFS, by));
  if (!Array.isArray(points) || !Array.from(points).every(isRow) || new Set(points.map(({ id }) => id)).size !== points.length) refuse("points: not as laid out");
  return points;
}

function questionOf(question) {
  if (!isRecord(question) || !hasOnly(question, ["about", "step", "points", "sources"]) || !isText(question.about) || !isRecord(question.step)) refuse("the question is damaged");
  const { words, action, under, actor, trigger, effect, target } = question.step;
  const lists = [under, actor, trigger, effect, target];
  if (!isText(words) || !isText(action) || !lists.every(isTexts)) refuse("the question is damaged: step");
  return { rows: rowsOf(question.points), said: [words, ...actor, ...trigger, ...effect, ...target], sources: new Map(sourcesOf(question.sources).map(({ id, text }) => [id, text])) };
}

// Compares the answers with the rows. "isQuote" says whether a proof stands where it says.
// Gives {faults, points}: the points with their fields in order, empty readings taken away.
export function compare(rows, given, isQuote) {
  const faults = [];
  const fault = (code, place) => { faults.push({ code, place }); };
  if (!Array.isArray(given)) return { faults: [{ code: "shape", place: "points" }], points: [] };
  const entries = Array.from(given);
  // An entry whose id is no text has a fault of form; every other id has to be that of its row.
  const fits = entries.length === rows.length && entries.every((entry, index) => !isText(entry?.id) || entry.id === rows[index].id);
  if (!fits) return { faults: [{ code: "points", place: "points" }], points: [] };

  function proofsAt(proofs, place, by) {
    if (!Array.isArray(proofs)) { fault("shape", place); return; }
    if (by && !PROOFS[by](proofs.length)) { fault("shape", place); return; }
    const seen = new Set();
    Array.from(proofs).forEach((proof, index) => {
      const at = `${place}[${index}]`;
      if (!isRecord(proof)) { fault("shape", at); return; }
      const key = JSON.stringify([proof.text, proof.ref]);
      if (!isText(proof.text) || !isText(proof.ref) || seen.has(key)) fault("shape", at);
      else if (by && ((by === "duty") !== (proof.ref === "duty") || !isQuote(proof))) fault("quote", at);
      seen.add(key);
      for (const field of Object.keys(proof)) if (field !== "text" && field !== "ref") fault("shape", `${at}.${field}`);
    });
  }

  function readingsAt(readings, place, by, needsTwo) {
    if (!Array.isArray(readings)) { fault("shape", place); return []; }
    const texts = Array.from(readings);
    const isBlank = (text) => typeof text === "string" && text.trim() === "";
    const counted = texts.every(isBlank) ? [] : texts;
    const before = faults.length;
    counted.forEach((text, index) => { if (!isText(text)) fault("shape", `${place}[${index}]`); });
    if (!by || faults.length > before) return counted;
    const isRight = needsTwo ? counted.length === 2 && counted[0].trim() !== counted[1].trim() : counted.length === 0;
    if (!isRight) fault("readings", place);
    return counted;
  }

  const points = entries.map((entry, index) => {
    const place = `points[${index}]`;
    if (!isRecord(entry)) { fault("shape", place); return null; }
    const { answers } = rows[index];
    if (!isText(entry.id)) fault("shape", `${place}.id`);
    if (!isText(entry.by)) fault("shape", `${place}.by`);
    else if (!answers.includes(entry.by)) fault("points", `${place}.by`);
    // Without a sound "by" only the form of the other fields can be judged.
    const by = answers.includes(entry.by) ? entry.by : null;
    proofsAt(entry.proofs, `${place}.proofs`, by);
    if (typeof entry.provider !== "string" || (by && (by === "task" ? !isText(entry.provider) : entry.provider !== ""))) fault("shape", `${place}.provider`);
    const readings = readingsAt(entry.readings, `${place}.readings`, by, by === "nobody" && answers.includes("duty"));
    for (const field of Object.keys(entry)) if (!FIELDS.includes(field)) fault("shape", `${place}.${field}`);
    return { id: entry.id, by: entry.by, proofs: entry.proofs, provider: entry.provider, readings };
  });
  return { faults, points };
}

export function check(question, given) {
  const { rows, said, sources } = questionOf(question);
  const answer = readable(given);
  if (!isRecord(answer)) return { ok: false, faults: [{ code: "shape", place: "answer" }] };
  // A proof is taken over into the build as it is, so "5 degrees" is no proof where the source says "-5 degrees".
  const isQuote = ({ text, ref }) => (ref === "duty" ? said : [sources.get(ref) ?? ""]).some((source) => standsWhole(text, source));
  const { faults, points } = compare(rows, answer.points, isQuote);
  for (const field of Object.keys(answer)) if (field !== "points") faults.push({ code: "shape", place: field });
  if (faults.length) return { ok: false, faults };
  return { ok: true, points: points.map(({ proofs, ...point }) => ({ id: point.id, by: point.by, proofs: proofs.map(({ text, ref }) => ({ text, ref })), provider: point.provider, readings: point.readings })) };
}
