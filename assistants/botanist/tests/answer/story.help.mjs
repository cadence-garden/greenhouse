// The made-up story of this set: what the stand-in for the model says beside chain.help.mjs, and the fields of the packet. No real brief.
import { ACTS, GOOD, act, entry, extra, say } from "./shapes.help.mjs";

const END = "When a meeting ends";
export const SUMMARY = `${END}, send Dana the summary`;
export const TELL = `${END}, send Zoë the list`;
export const SIGN = `${END}, publish the summary on the board`;
export const NEWS = `${END}, publish the list on the board`;
export const COLOUR = 'Do what the "green" checklist says';
// A block of code is one passage, though it holds two sentences.
export const CODE = "```\nDo box 3. Then do box 4.\n```";
export const GRANTS = [{ id: "g1", action: "write", target: "docs/notes", source: "docs/places.md@1" }, { id: "g7", action: "send", target: "the parcel", source: "docs/people.md@3" }];
export const DENIES = [{ id: "n1", action: "pay", target: "an invoice", source: "docs/people.md@3" }, { id: "n2", action: "send", target: "Zoë", source: "docs/people.md@3" }];
export const FACTS = [{ id: "K7", text: "Dana lives in the house.", source: "decision of 2026-12-20" }, { id: "f2", text: "The hall is dry.", source: "docs/places.md@1" }];

// The released chain reads the withdrawals that "answer" writes. Like the real node the stand-in finds the rule by its words.
export function prepare() {
  if (GOOD.isStory) return;
  Object.assign(ACTS, {
    [SUMMARY]: [act([END], "send Dana the summary", "send", ["a meeting", "Dana", "the summary"], ["Dana"], ["ends", "send"])],
    [TELL]: [act([END], "send Zoë the list", "send", ["a meeting", "Zoë", "the list"], ["Zoë"], ["ends", "send"])],
    [SIGN]: [act([END], "publish the summary on the board", "publish", ["a meeting", "the summary", "the board"], ["the board"], ["ends", "publish"], "yes")],
    [NEWS]: [act([END], "publish the list on the board", "publish", ["a meeting", "the list", "the board"], ["the board"], ["ends", "publish"])],
  });
  extra.push((point, step) => (["the board", "Zoë"].includes(step.target[0]) && (point.asks === "the exact place or thing it takes hold of" || point.asks.startsWith("who gets it")) ? say.duty : undefined));
  const before = GOOD.intent;
  Object.defineProperty(GOOD, "isStory", { value: true });
  GOOD.intent = (question) => {
    const answer = before(question);
    const textOf = new Map(question.passages.map(({ ref, text }) => [ref, text]));
    return { ...answer, reading: answer.reading.map((one) => {
      const text = textOf.get(one.ref);
      const words = /^The (?:duty|limit) ["«](.*)["»] is withdrawn\.$/s.exec(text)?.[1];
      if (words !== undefined) return entry(one.ref, "withdrawal", text, { replaces: [{ ref: question.base.find((base) => base.text === words)?.ref ?? "not found", words: [] }] });
      return one.kind === "duty" && !/^(When |Do |Instead |```)/.test(text) ? entry(one.ref, "context", text) : one;
    }) };
  };
}
