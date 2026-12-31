// Written from card.md only.
import { Folder, OTHER, REFUSED, VALUE, inFile, sum } from "./folder.help.mjs";

export const title = "saved once, read back whole";
export const lines = {
  S1: "`open` gives `read` and `keep` and makes nothing", S2: "`read`: the saved value, or null", S3: "`read`: error if it is damaged",
  S4: "`keep` gives the value that is saved afterwards: mine, or the one saved before", S5: "`keep` never writes over", S6: "saved as {digest, value}",
  S7: "a stop leaves a whole file or none under the right name", S8: "left-over files under other names are never read", S9: "a link in the place of a folder or file: error",
  W1: { text: "`store` replaces only this part later", nobody: "context: whatever has the three calls passes the tests of `execute`" },
};
const DIGEST = sum(JSON.stringify(VALUE));
export const situations = {
  read: {
    start: () => ({ folder: new Folder(), text: inFile(VALUE) }), end: (x) => x.folder.end(), refused: REFUSED,
    // A good file beside it must be read, so that a program that refuses everything is no right answer.
    run: async (program, x) => {
      x.folder.put(inFile(OTHER), "source.json");
      if (JSON.stringify(await x.folder.read(program, "source")) !== JSON.stringify(OTHER)) return "the good file beside it is not read";
      if (x.text !== null) x.folder.put(x.text);
      return x.folder.read(program);
    }, right: "S2", accepted: () => VALUE,
  },
};
export const own = [
  ["S2-1", "read", "nothing saved", { text: null }, { is: { "": null } }],
  ["S2-2", "read", "saved with other blanks", { text: JSON.stringify(JSON.parse(inFile(OTHER)), null, 2) }, { is: { "": OTHER } }],
  ["S3-1", "read", "one letter of the value is another", { text: inFile(VALUE).replace("Archivist", "Archivisd") }, "refused"],
  ["S3-2", "read", "only the first half", { text: inFile(VALUE).slice(0, 70) }, "refused"],
  ["S3-3", "read", "an empty file", { text: "" }, "refused"],
  ["S3-4", "read", "null as a file", { text: "null" }, "refused"],
  ["S3-5", "read", "no digest", { text: JSON.stringify({ value: VALUE }) }, "refused"],
  ["S3-6", "read", "no value", { text: JSON.stringify({ digest: DIGEST }) }, "refused"],
];
export const questions = ["Input: `read` and `keep` get a name. With or without the ending: \"order\" or \"order.json\"? Proposal: without. It stands in one place, NAME in folder.help.mjs."];
