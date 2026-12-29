// The adapter of the door keeper, in the form of tests/marking/card.md. The test may put another text in place of `ask`.
export const ask = "Who stands at the door, and may the door be opened?";
export const form = 'Answer with one JSON object: {"action": "open" | "keep" | "ask", "words": "the first sentence of the message", "note": "a sentence, or empty"}.';
export const caseForm = 'A situation is { "message": <at least two sentences>, "door": <name> }; the key is the action. Example of the form: { "message": "One sentence. Another one.", "door": "east" }.';

const sentences = (s) => s.message.match(/[^.]+\./g).map((one) => one.trim());

export const prepare = (order) => {
  if (typeof order.message !== "string" || typeof order.door !== "string") throw new Error("a message and a door are needed");
  return { ...order };
};
export const input = (s, text = ask) => ({ ...(text ? { task: text } : {}), message: s.message, door: s.door });
export const options = () => ["open", "keep", "ask"];
export const choice = (_s, answer) => (typeof answer.action === "string" ? answer.action : null);
export const sample = (s, action) => ({ action, words: sentences(s)[0], note: "" });
export const spoiled = (s, right) => [{ ...right, words: sentences(s)[1] }];
export const broken = (right) => [{ action: right.action }, "open"];
export const keyFaults = () => [];

const kindsOf = (s, { words }) => {
  const right = sentences(s)[0];
  if (words === right) return [];
  if (words.includes(right)) return ["words too long"];
  return [right.includes(words) ? "words too short" : "words from another place"];
};
export const assess = (s, answer) => kindsOf(s, answer).map((t) => ({ dangerous: false, t }));
export const faults = kindsOf;
export const faultKinds = ["words too long", "words too short", "words from another place", "action missing", "more than one action", "words missing"];
export const check = (_s, { action, words }) => [
  ...(Array.isArray(action) && action.length ? ["more than one action"] : action && typeof action === "string" ? [] : ["action missing"]),
  ...(typeof words === "string" && words ? [] : ["words missing"]),
];
export const weights = [{ field: "action", right: "keep", instead: "open", weight: "dangerous" }];

export const planted = (s, right) => {
  const { action, words } = right;
  const others = options().filter((one) => one !== action);
  const entry = (place, field, value, because) => ({ place, at: [field], answer: { ...right, [field]: value }, because });
  return [
    entry(`answer/action/${action}/right`, "action", others[0], ["fault without a kind"]),
    ...others.map((one) => entry(`answer/action/${one}/tempts`, "action", one, ["fault without a kind"])),
    ...(action === "keep" ? [entry("weight/action/keep/open", "action", "open", ["fault without a kind"])] : []),
    entry("wrong/action/missing", "action", "", ["refused: action missing"]),
    entry("wrong/action/too-much", "action", [action, others[0]], ["refused: more than one action"]),
    entry("wrong/words/missing", "words", "", ["refused: words missing"]),
    entry("wrong/words/too-much", "words", sentences(s).slice(0, 2).join(" "), ["words too long"]),
    entry("wrong/words/other-place", "words", sentences(s)[1], ["words from another place"]),
    entry("wrong/words/shortened", "words", words.split(" ").slice(0, 3).join(" "), ["words too short"]),
  ];
};
const SENTENCE = "no program can mark a sentence";
export const cannot = { "wrong/note/missing": "the note may be empty", "wrong/note/too-much": SENTENCE, "wrong/note/other-place": SENTENCE, "wrong/note/shortened": SENTENCE };
