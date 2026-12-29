// Small checks that the programs around botanist.evidence share.
import { isRecord, isText, isTexts } from "../conflict/common.mjs";

export function refuse(reason) {
  throw new Error(`botanist.evidence: ${reason}`);
}

// A list of texts, or of records with a text; only the text counts.
export function textsOf(list, place) {
  const texts = Array.isArray(list) ? Array.from(list, (entry) => (isRecord(entry) ? entry.text : entry)) : null;
  if (!isTexts(texts)) refuse(`${place}: not a list of texts`);
  return texts;
}

export function dutyOf(duty) {
  if (!isRecord(duty)) refuse("duty: not a record");
  if (!isText(duty.id) || !isText(duty.words)) refuse("duty: id or words are missing");
  for (const field of ["actor", "trigger", "effect"]) textsOf(duty[field], `duty: ${field}`);
  return { id: duty.id, by: duty.by, words: duty.words, under: textsOf(duty.under, "duty: under") };
}

export function sourcesOf(sources) {
  if (!Array.isArray(sources)) refuse("sources: not a list");
  const list = Array.from(sources, (source, index) => {
    if (!isRecord(source) || !isText(source.id) || typeof source.text !== "string") refuse(`sources[${index}]: id or text is missing`);
    return { id: source.id, text: source.text };
  });
  const ids = list.map(({ id }) => id);
  if (new Set(ids).size !== ids.length) refuse("sources: an id stands twice");
  if (ids.includes("duty")) refuse('sources: no source may be called "duty"');
  return list;
}
