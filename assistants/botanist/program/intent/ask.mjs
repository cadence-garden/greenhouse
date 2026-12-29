// Makes the question for the AI node from the name, the passages and the base, with a digest over exactly these three.
import { createHash } from "node:crypto";
import { isRecord, isText, refuse, onlyFields, SPEAKERS } from "./common.mjs";

function passageOf(passage, index, known) {
  const place = `passages[${index}]`;
  if (!isRecord(passage)) refuse(`${place}: not a record`);
  // The answer of split may be given as it is: start and end are known, but do not go into the question.
  onlyFields(passage, ["ref", "at", "by", "under", "text"], place, ["start", "end"]);
  const { ref, at, by, under, text } = passage;
  if (!isText(ref)) refuse(`${place}: no ref`);
  if (known.has(ref)) refuse(`${place}: "${ref}" stands twice`);
  if (!Number.isInteger(at) || at < 1) refuse(`${place}: "at" is not a place`);
  if (!SPEAKERS.includes(by)) refuse(`${place}: unknown speaker`);
  if (!Array.isArray(under) || !under.every((above) => known.has(above))) refuse(`${place}: "under" names no earlier passage`);
  if (!isText(text)) refuse(`${place}: no text`);
  known.add(ref);
  return { ref, at, by, under: [...under], text };
}

function statementOf(statement, index, known) {
  const place = `base[${index}]`;
  if (!isRecord(statement)) refuse(`${place}: not a record`);
  onlyFields(statement, ["ref", "by", "kind", "under", "text"], place);
  const { ref, by, kind, under, text } = statement;
  if (!isText(ref)) refuse(`${place}: no ref`);
  if (known.has(ref)) refuse(`${place}: "${ref}" stands twice`);
  if (!isText(by)) refuse(`${place}: no speaker`);
  if (kind !== "duty" && kind !== "limit") refuse(`${place}: neither duty nor limit`);
  if (!Array.isArray(under) || !under.every(isText)) refuse(`${place}: "under" holds no texts`);
  if (!isText(text)) refuse(`${place}: no text`);
  known.add(ref);
  return { ref, by, kind, under: [...under], text };
}

export function ask(input) {
  if (!isRecord(input)) refuse("the question needs about, passages and base");
  onlyFields(input, ["about", "passages", "base"], "question");
  if (!isText(input.about)) refuse("about: no text");
  if (!Array.isArray(input.passages) || input.passages.length === 0) refuse("passages: at least one is needed");
  if (!Array.isArray(input.base)) refuse("base: not a list");
  // A statement of the base may have the ref of a passage: `words` in the answer tells which one is meant.
  const known = new Set();
  const inBase = new Set();
  const content = {
    about: input.about,
    passages: Array.from(input.passages, (passage, index) => passageOf(passage, index, known)),
    base: Array.from(input.base, (statement, index) => statementOf(statement, index, inBase)),
  };
  return { ...content, inputDigest: createHash("sha256").update(JSON.stringify(content)).digest("hex") };
}
