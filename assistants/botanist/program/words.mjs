// What a number is, for all units of the Botanist: a number and every sign that belongs to it are one piece, as "-5", "< 5",
// "$500", "50 %", "3.5", "24/7".
const RUN = "[\\p{L}\\p{N}\\p{M}]+(?:['’][\\p{L}\\p{N}\\p{M}]+)*";
const AMOUNT = "<>≤≥=≠≈~±#§\\p{Sc}"; // may stand before a number with a blank between
const BEFORE = `(?:(?:[${AMOUNT}]{1,3}\\s{1,3})?[-−+${AMOUNT}]{0,4}\\.?(?=\\p{N}))?`;
const DASH = "-\\u2010\\u2011–−";
const JOINED = `(?:(?<=\\p{N})(?:[.,:](?=\\p{N})|[${DASH}+/×^](?=[\\p{L}\\p{N}])|\\s{1,3}[${DASH}+/×]\\s{1,3}(?=\\p{N}))|(?<=[\\p{L}\\p{M}])[${DASH}+/×^](?=\\p{N}))`;
const AFTER = "(?:(?<=\\p{N})(?:\\s{0,3}(?:[%‰]|°(?:\\p{L}(?!\\p{L}))?|\\p{Sc}(?!\\s{0,3}\\p{N}))|\\+(?![\\p{L}\\p{N}])))?";
const PIECE = new RegExp(`${BEFORE}${RUN}(?:${JOINED}${RUN})*${AFTER}`, "gu");

// At the beginning of a sentence or a line "A" is only the article. Elsewhere, also after a colon, a capital "A" is a name ("group A").
const BEGINS = /(?:(?:^|\n)\s*(?:[-*•]\s+)?|[.!?…]["'”’»)\]]*\s+)["'“„«([]*$/u;

// Every word and number of a text, without blanks and capitals for comparing, with its place.
export const piecesOf = (text) => [...text.matchAll(PIECE)].map(({ 0: piece, index }) => ({
  piece: piece === "A" ? "A" : piece.replace(/\s+/g, "").toLowerCase(),
  isArticle: piece === "A" && BEGINS.test(text.slice(0, index)),
  from: index,
  to: index + piece.length,
}));

// The pieces of a text that hold a digit, with their places.
export const numbersIn = (text) => [...text.matchAll(PIECE)].filter(([piece]) => /\p{N}/u.test(piece)).map(({ 0: piece, index }) => ({ text: piece, from: index, to: index + piece.length }));

const WORD = new RegExp(RUN, "gu");
// Does the quote stand there letter for letter, with neither a word nor a number cut at its ends?
export function standsWhole(quote, text) {
  const whole = [...[...text.matchAll(WORD)].map(({ 0: word, index }) => ({ from: index, to: index + word.length })), ...numbersIn(text)];
  const isCut = (place) => whole.some(({ from, to }) => from < place && place < to);
  for (let at = text.indexOf(quote); at >= 0; at = text.indexOf(quote, at + 1)) {
    if (!isCut(at) && !isCut(at + quote.length)) return true;
  }
  return false;
}
