// The words of a text that count when two texts are compared: without small words, capitals and endings.
const SMALL = new Set("a an the and or of on in to is are it its for with by no not when while that this".split(" "));
const ENDINGS = ["ing", "ed", "es", "s"];

const length = (text) => Array.from(text).length;
function stem(word) {
  const ending = ENDINGS.find((one) => word.endsWith(one));
  const isKept = !ending || (ending === "s" && word.endsWith("ss")) || length(word) - ending.length < 2;
  const rest = isKept ? word : word.slice(0, -ending.length);
  return rest.endsWith("e") && length(rest) > 2 ? rest.slice(0, -1) : rest;
}

// Each with its place in the text.
export const countedIn = (text) => [...text.matchAll(/[\p{L}\p{N}]+/gu)]
  .map((found) => ({ word: found[0].toLowerCase(), at: found.index }))
  .filter(({ word }) => !SMALL.has(word))
  .map(({ word, at }) => ({ word: stem(word), at }));
export const countedWords = (text) => new Set(countedIn(text).map(({ word }) => word));
