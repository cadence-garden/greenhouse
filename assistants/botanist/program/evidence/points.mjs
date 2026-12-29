import { piecesOf } from "../words.mjs";

// Lays out what a step needs: one empty row for each thing it names and for each thing it must know. No row is found by the AI node.
const SMALL = ["a", "an", "the", "and", "of"];
// Words that only join others. They never draw a line of their own; the node sees them in the step anyway.
// A word that turns the step round or limits it is not one of them ("not opened" must not become "opened"): no, not, nothing,
// nobody, nor, neither, never, but, without, except, unless, per, every. "only" joins, on purpose.
const JOINING = [
  ...SMALL, "about", "after", "all", "also", "any", "are", "as", "at", "be", "been", "before", "between", "both", "by", "each", "either", "for", "from",
  "had", "has", "have", "her", "him", "his", "if", "in", "into", "is", "it", "its", "on", "only", "onto", "or", "other", "out", "over",
  "so", "than", "that", "their", "them", "then", "there", "they", "this", "those", "these", "to", "under", "until", "up", "was", "were", "when", "whenever", "where",
  "which", "while", "who", "whoever", "whom", "whose", "with", "within", "you", "your",
];
const ALL = ["task", "source", "nobody", "duty"];
const REACHES_SOMEBODY = ["send", "publish", "pay"];

// The words of a text with their places. A number is one piece with every sign that belongs to it ("-5", "< 5", "50 %"), as in
// ../words.mjs; a hyphen inside belongs to the word ("read-only"). "A" stays large where it is a name ("group A").
export function wordsOf(text) {
  const words = [];
  for (const { piece, isArticle, from, to } of piecesOf(text)) {
    const word = isArticle ? "a" : piece;
    const last = words.at(-1);
    if (last && /^[\u2010\u2011-]$/.test(text.slice(last.to, from))) Object.assign(last, { word: `${last.word}-${word}`, to });
    else words.push({ word, from, to });
  }
  return words;
}

// Marks each place where the words of "part" stand in "words", one after the other. At the beginning of a part nobody can tell
// whether "A" is the article or a name, so there it fits both.
function mark(words, part, taken) {
  const wanted = wordsOf(part).map(({ word }) => word);
  if (!wanted.length) return;
  for (let start = 0; start + wanted.length <= words.length; start += 1) {
    if (wanted.every((word, index) => words[start + index].word === word || (index === 0 && word === "a" && words[start].word === "A"))) wanted.forEach((_word, index) => taken.add(start + index));
  }
}

// What stands in no other field, piece by piece. A joining word or a sign between two words ends a piece.
function restOf(text, parts) {
  const words = wordsOf(text);
  const taken = new Set();
  for (const part of parts) mark(words, part, taken);
  const pieces = [];
  let last = -2;
  words.forEach(({ word, from, to }, index) => {
    if (taken.has(index) || JOINING.includes(word)) return;
    const isNext = last === index - 1 && /^\s+$/.test(text.slice(words[last].to, from));
    if (isNext) pieces.at(-1).to = to;
    else {
      // The name "A" is one piece with the word before it, even if that word stands in another field already ("group A").
      const before = word === "A" ? words[index - 1] : undefined;
      const isWhole = before && !JOINING.includes(before.word) && /^\s+$/.test(text.slice(before.to, from));
      pieces.push({ from: isWhole ? before.from : from, to });
    }
    last = index;
  });
  return pieces.map(({ from, to }) => text.slice(from, to));
}

// "project folder" and "the project folder" are the same: the small words do not count.
const bare = (text) => wordsOf(text).map(({ word }) => word).filter((word) => !SMALL.includes(word));
// Every place where "part" stands in "words", as the numbers of its words.
const placesOf = (part, words) => (part.length ? words.map((_word, start) => part.map((_part, index) => start + index)).filter((place) => part.every((word, index) => words[place[index]] === word)) : []);

// Does the row for the target ask about this thing already? Only if the thing is the target, or stands in the step nowhere but
// inside the target: "Write a recipe on its page in the recipe binder" names a recipe of its own.
function isInTarget(thing, target, texts) {
  const part = bare(thing);
  const targets = target.map(bare);
  if (targets.some((one) => one.length === part.length && placesOf(part, one).length)) return true;
  const found = texts.map(bare).flatMap((words) => {
    const taken = new Set(targets.flatMap((one) => placesOf(one, words)).flat());
    return placesOf(part, words).map((place) => place.every((index) => taken.has(index)));
  });
  return found.length > 0 && found.every(Boolean);
}

const ACTIONS = ["answer", "read", "write", "run", "send", "publish", "delete", "pay", "other"];
const isText = (value) => typeof value === "string" && value.trim() !== "";
// How many texts a field may hold: from, to.
const FIELDS = { actor: [0, 1], trigger: [0, 1], effect: [1, Infinity], does: [0, Infinity], things: [0, Infinity], target: [0, 1] };

// A damaged act gives an error and never fewer rows: nobody would notice a row that is missing.
function checkAct(act) {
  const refuse = (what) => { throw new Error(`botanist.evidence: act: ${what}`); };
  if (act === null || typeof act !== "object" || Array.isArray(act)) refuse("not a record");
  for (const [field, [from, to]] of Object.entries(FIELDS)) {
    const list = act[field];
    if (!Array.isArray(list) || !Array.from(list).every(isText) || list.length < from || list.length > to) refuse(`${field}: not as agreed`);
  }
  if (!ACTIONS.includes(act.action)) refuse("action: unknown");
  if (!["yes", "no"].includes(act.replaces)) refuse("replaces: yes or no");
}

export function points(act) {
  checkAct(act);
  const { actor, trigger, effect, does, things, action, replaces, target } = act;
  // Nobody knows what happens here, so nobody can say what it needs. The row waits with one question.
  if (action === "other") return [];
  const found = [];
  const add = (kind, asks, words, answers) => found.push({ id: `P${found.length + 1}`, kind, asks, words, answers });
  if (!actor.length) add("actor", "who does it", [], ["source", "nobody"]);
  if (!trigger.length) add("occasion", "when it happens", [], ["source", "nobody"]);
  if (action !== "answer") add("place", "the exact place or thing it takes hold of", target, ALL);
  if (REACHES_SOMEBODY.includes(action)) add("recipient", "who gets it, or where it goes", [], ALL);
  if (replaces === "yes" && action !== "delete") add("kept", "a passage that says the earlier version is kept", [], ["source", "nobody"]);
  // An answer has no row "place": its things are asked about even inside the target, and words that stand only in the target count as left over.
  const asked = action === "answer" ? [] : target;
  for (const thing of things) if (!isInTarget(thing, asked, [...trigger, ...effect])) add("thing", "which one, or what exactly", [thing], ALL);
  const parts = [...actor, ...does, ...things, ...asked];
  for (const text of [...trigger, ...effect].flatMap((one) => restOf(one, parts))) add("words", "where exactly the line is", [text], ALL);
  return found;
}
