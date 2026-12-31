// A made-up order for the tests with the real programs: two sentences that are unclear, one that contradicts a limit, and what the sources say about them.
import { ACTS, S1, S2, act, clash, sum } from "./shapes.help.mjs";
import { CARRY, Chain, NO_BOX, PRINT, sentences } from "./chain.help.mjs";

const END = "When a meeting ends";
export const PARK = `${END}, park the folder`;
export const SEND = `${END}, send Dana a summary and print the agenda`;
ACTS[PARK] = [act([END], "park the folder", "other", [], [], ["ends", "park"])];
export const DESK = {
  id: "s4", kind: "decision", place: "docs/desk.md", revision: "2",
  text: "# The desk\n\nFolders are parked on Friday, says Zoë.\n\nStep \"Park the folder\": Put it into the green box, and tell nobody.\nA summary has five lines.\nStep \"Print the list\": Hang it up in the hall.\n",
};
export const ORDER = { brief: { messages: [...sentences(PARK, SEND, PRINT, CARRY).messages, { by: "owner", text: `# Never\n\n- ${NO_BOX}.` }] }, sources: [S1, S2, DESK] };
// What stands under each question. Worked out by hand from the card.
export const LABEL = { source: "s4", line: 5, text: "Step \"Park the folder\": Put it into the green box, and tell nobody.", by: "label" };
export const FRIDAY = { source: "s4", line: 3, text: "Folders are parked on Friday, says Zoë.", by: "words" };
export const FIVE = { source: "s4", line: 6, text: "A summary has five lines.", by: "words" };
export const KITCHEN = { source: "s2", line: 1, text: "Dana sits in the kitchen.", by: "words" };
export const HANG = { source: "s4", line: 7, text: "Step \"Print the list\": Hang it up in the hall.", by: "label" };
export const RIGHT = [
  { asks: /^the usual place: /, near: [HANG] },
  { asks: /^What exactly is to happen here\?$/, near: [LABEL, FRIDAY] },
  { asks: /^a summary: /, near: [FIVE] },
  { asks: /^Which of these may it do\?$/, near: [KITCHEN] },
  { asks: /^Which of these two holds\?$/, near: [] },
];
export function prepared() {
  const world = new Chain();
  world.say["conflict D4/L1"] = [clash];
  return world;
}
// Every question to the model, as a sum: the passages must not change one of them.
export const promptsOf = (world) => world.calls.map(({ key, given }) => `${key} ${sum(given.prompt)}`);
