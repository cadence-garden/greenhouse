// Words and small checks that the programs around botanist.acts share.
import { isRecord, isText, isTexts } from "../conflict/common.mjs";

export function refuse(reason) {
  throw new Error(`botanist.acts: ${reason}`);
}

// The words of a text with their places: runs of letters and digits; an apostrophe inside belongs to the word.
export const wordsOf = (text) => [...text.matchAll(/[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*/gu)].map((match) => ({ word: match[0].toLowerCase(), from: match.index, to: match.index + match[0].length }));

// Does the quote stand there letter for letter, and is no word cut at either end?
export function stands(quote, text) {
  const words = wordsOf(text);
  const isInside = (place) => words.some(({ from, to }) => from < place && place < to);
  for (let at = text.indexOf(quote); at >= 0; at = text.indexOf(quote, at + 1)) {
    if (!isInside(at) && !isInside(at + quote.length)) return true;
  }
  return false;
}

const LISTS = ["under", "actor", "trigger", "effect"];

// The duty as the question holds it: plain texts, fields in a fixed order. A damaged one gives an error.
export function dutyOf(about, duty, textOf = (entry) => entry) {
  if (!isText(about)) refuse("about: a text is needed");
  if (!isRecord(duty)) refuse("duty: not a record");
  if (!isText(duty.words)) refuse("duty: words are missing");
  const lists = LISTS.map((field) => {
    const list = Array.isArray(duty[field]) ? Array.from(duty[field], textOf) : null;
    if (!isTexts(list)) refuse(`duty: ${field} is not a list of texts`);
    return [field, list];
  });
  return { words: duty.words, ...Object.fromEntries(lists) };
}
