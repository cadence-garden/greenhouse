// Which words of the brief did nobody take over? A note for the Gardener; it changes no state.
import { piecesOf } from "../words.mjs";

// A closed list. No verb, and no word that limits or turns the sense.
const NOT_SHOWN = ["a", "an", "the", "and", "of", "also", "please", "it", "you"];

// The places of a passage where the quote stands with whole words.
function coveredBy(quote, text, pieces) {
  const places = [];
  const isCut = (at) => pieces.some(({ from, to }) => from < at && at < to);
  for (let at = text.indexOf(quote); at >= 0; at = text.indexOf(quote, at + 1)) if (!isCut(at) && !isCut(at + quote.length)) places.push([at, at + quote.length]);
  return places;
}

export function leftOut({ passages, checked }) {
  const quotes = new Map(passages.map(({ ref }) => [ref, new Set()]));
  const add = (ref, text) => quotes.get(ref)?.add(text);
  for (const entry of checked.reading) {
    add(entry.ref, entry.words);
    // The record does not keep the effect of a limit, so its words count as left out.
    for (const quote of [...entry.actor, ...entry.trigger, ...(entry.kind === "limit" ? [] : entry.effect)]) add(quote.ref, quote.text);
  }
  for (const quote of [...checked.beneficiary, ...checked.goal]) add(quote.ref, quote.text);

  return passages.flatMap(({ ref, text }) => {
    const pieces = piecesOf(text);
    const covered = [...quotes.get(ref)].flatMap((quote) => coveredBy(quote, text, pieces));
    const found = [];
    let isOpen = false;
    for (const { piece, isArticle, from, to } of pieces) {
      if (covered.some(([start, end]) => start <= from && to <= end)) { isOpen = false; continue; }
      if (isArticle || NOT_SHOWN.includes(piece)) continue;
      if (isOpen) found.at(-1)[1] = to;
      else found.push([from, to]);
      isOpen = true;
    }
    return found.length ? [{ type: "left-out", for: [ref], text: `Not taken over: ${found.map(([from, to]) => text.slice(from, to)).join("; ")}. The sentence: ${text}` }] : [];
  });
}
