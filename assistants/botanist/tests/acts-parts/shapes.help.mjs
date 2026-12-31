// Short ways to write a duty and an answer. The example is the one of the card.
export const act = (changes = {}) => ({
  actor: ["The Doorman"], trigger: ["When a guest leaves"], effect: ["put the key back into the grey cabinet"], does: ["leaves", "put"],
  things: ["a guest", "the key", "the grey cabinet"], action: "write", replaces: "no", target: ["the grey cabinet"], ...changes,
});
export const duty = (changes = {}) => ({
  words: "When a guest leaves, put the key back into the grey cabinet.", under: ["House rules"], actor: ["The Doorman"], trigger: ["When a guest leaves"], effect: ["put the key back into the grey cabinet"], ...changes,
});
// A duty as it stands in the record of botanist.intent
export const recorded = (changes = {}) => ({ id: "D2", kind: "duty", from: "s1", ref: "p4", by: "owner", ...duty(), scope: "job", ...changes });

// A step that only does something: no actor, no occasion.
export const plain = (words, changes = {}) => duty({ words, under: [], actor: [], trigger: [], effect: [words.replace(/\.$/, "")], ...changes });
export const step = (effect, changes = {}) => act({ actor: [], trigger: [], effect: [effect].flat(), does: [], things: [], target: [], ...changes });

// One line for each fault, "quote acts[0].target[0]", so that the cases can be read and compared in any order.
export const asLines = (answer) => (answer && Array.isArray(answer.faults) ? { ...answer, faults: answer.faults.map((fault) => `${fault?.code} ${fault?.place}`) } : answer);
