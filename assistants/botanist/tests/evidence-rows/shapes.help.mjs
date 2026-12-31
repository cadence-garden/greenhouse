// Short ways to write an act and the expected rows. The texts and answers are those of the table on the card.
const FREE = ["task", "source", "nobody", "duty"];
const CLOSED = ["source", "nobody"];
const TABLE = {
  actor: ["who does it", CLOSED],
  occasion: ["when it happens", CLOSED],
  place: ["the exact place or thing it takes hold of", FREE],
  recipient: ["who gets it, or where it goes", FREE],
  kept: ["a passage that says the earlier version is kept", CLOSED],
  thing: ["which one, or what exactly", FREE],
  words: ["where exactly the line is", FREE],
};

// rows(["place", "the hall"], ["words", "early"]): the full rows with ids P1, P2 ...
export const rows = (...list) => list.map(([kind, words = ""], at) => ({ id: `P${at + 1}`, kind, asks: TABLE[kind][0], words, answers: [...TABLE[kind][1]] }));

// An act with an actor, without an occasion, that only reads. Everything can be replaced.
export const act = (changes) => ({ actor: ["The Doorman"], trigger: [], effect: ["look"], does: ["look"], things: [], action: "read", replaces: "no", target: [], ...changes });

// The act of example 1 on the card.
export const GUEST = {
  actor: ["The Doorman"], trigger: ["When a guest leaves"], effect: ["put the key back into the grey cabinet"], does: ["leaves", "put"],
  things: ["a guest", "the key", "the grey cabinet"], action: "write", replaces: "no", target: ["the grey cabinet"],
};

// The card leaves the form of `words` open: a text, or a list with at most one text. Both count as the same; null, a missing field and a list of two do not.
const oneForm = (words) => (Array.isArray(words) && words.length < 2 && words.every((one) => typeof one === "string" && one !== "") ? words.join("") : words);
export const plain = (answer) => (Array.isArray(answer) ? answer.map((row) => (row && Object.hasOwn(row, "words") ? { ...row, words: oneForm(row.words) } : row)) : answer);
