// Which sentences of the brief became no rule? A program cannot tell a dropped demand from a mere explanation, so all are named,
// too many rather than one too few. A note for the Gardener; it changes no state.
const NOTE = {
  "not-ordered": (words) => `Said by somebody else and only noted, not ordered: ${words}`,
  context: (words) => `Taken for explanation, no rule was made of it: ${words}`,
};
const ONE_WORD = /^[^\p{L}\p{N}]*[\p{L}\p{N}'’-]+[^\p{L}\p{N}:]*:[^\p{L}\p{N}]*$/u;

// "split" keeps a heading without its "#", so the brief itself is looked at.
function isHeading({ at, start }, messages) {
  // "start" counts bytes, not signs.
  const before = Buffer.from(messages[at - 1].text).subarray(0, start).toString("utf8");
  return /^\s*#+(?:\s+|$)/.test(before.slice(Math.max(before.lastIndexOf("\n"), before.lastIndexOf("\r")) + 1));
}

export function noRule({ passages, checked, messages }) {
  const byRef = new Map(passages.map((passage) => [passage.ref, passage]));
  // "Never:" before a list stands with each of its items. A whole sentence before a list may be a demand of its own.
  const above = new Set(passages.flatMap(({ under }) => under));
  const isTitle = (passage) => isHeading(passage, messages) || (above.has(passage.ref) && ONE_WORD.test(passage.text));
  return checked.reading.flatMap(({ ref, kind, words }) => {
    const passage = byRef.get(ref);
    const isOther = passage.by === "other";
    if (!(kind === "context" || (kind === "example" && isOther)) || isTitle(passage)) return [];
    const type = isOther ? "not-ordered" : "context";
    return [{ type, for: [ref], text: NOTE[type](words) }];
  });
}
