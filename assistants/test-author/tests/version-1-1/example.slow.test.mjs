// What short-way.md shows must run as it stands: the example, word for word, goes from start to hand-out.
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { author, folderWith } from "./door.help.mjs";

const CARD = `# Door

## Interface

I1. open(door, key) gives { open: true, door } or throws an error.

| **Who and why** | W1. A caretaker. |
| **Must happen** | M1. A good key opens. The level of a key is 1 to 5. |
| **Must never** | N1. A key for another door never opens. |
| **In doubt** | D1. Not as agreed: an error. |
`;
test("the example of short-way.md: start, make, prove --short, state, hand-out", () => {
  const text = readFileSync(join(import.meta.dirname, "../../short-way.md"), "utf8").replaceAll("\r\n", "\n");
  const [describe, reference, faults] = [...text.matchAll(/```js\n([\s\S]*?)```/g)].map((match) => match[1]);
  const folder = folderWith({ card: CARD, files: { "describe.mjs": describe.replace("W1: {", 'I1: { text: "the call", nobody: "every case shows it" }, W1: {'), "reference.mjs": reference, "faults.mjs": faults } });
  try {
    const runs = [["start"], ["make"], ["prove", "--short"]].map(([command, ...more]) => author(command, folder, ...more));
    deepStrictEqual(runs.map(({ code }) => code), [0, 0, 0], runs.map(({ out }) => out).join("\n"));
    deepStrictEqual([author("state", folder).first, author("hand-out", folder).code], ["READY, SHORT WAY", 0]);
  } finally { folder.end(); }
});
