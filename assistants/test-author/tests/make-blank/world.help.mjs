// A made folder of a door: its card has the lines M1, N1 and M7. What describe.mjs says about M7 and about the kind "blank" is given.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program (program/make.mjs)");
// Asked for at each call: the proof tries several programs in one process, and a helper is loaded there only once.
const program = () => import(pathToFileURL(resolve(process.env.SUBJECT)));

const CARD = "# Door\n\n- M1. A good key opens the door.\n- N1. Another key opens it.\n- M7. The door is quiet.\n\n## Interface\n\n- M1. again: open(key)\n".replace("- M1. again: open(key)\n", "```js\nopen(key)\n```\n");
// The same card, but M7 is only mentioned in a sentence.
export const ONLY_MENTIONED = CARD.replace("- M7. The door is quiet.", "The door is quiet because of M7 of the hall.");
const RIGHT = "export const open = (key) => { if (key !== \"north-7\") throw new Error(\"wrong key\"); return { open: true }; };\n";
const REASON = "a blank key is just another key";
const describe = ({ line, leave, open, fieldLeave, fieldOpen, own }) => `export const title = "door";
export const lines = { M1: "a good key opens", N1: "another key does not", M7: ${JSON.stringify(line)} };
export const situations = { door: {
  start: () => ({ key: "north-7" }), run: (program, x) => program.open(x.key), right: "M1", accepted: () => ({ open: true }),
  lines: { missing: "N1", null: "N1", type: "N1", empty: "N1", almost: "N1" },
  leave: ${JSON.stringify({ form: "any text is a key", edge: "no edge", value: "no value", repeat: "no list", unknown: "no record", ...leave })}, open: ${JSON.stringify(open ?? {})},
  fields: { key: { type: "text", compared: true, leave: ${JSON.stringify(fieldLeave ?? {})}, open: ${JSON.stringify(fieldOpen ?? {})} } },
} };
export const own = [["N1-1", "door", "the key of another door", { key: "south-2" }, "refused"]${own ? ", [\"M7-1\", \"door\", \"quiet\", {}, \"accepted\"]" : ""}];
`;
export const GOOD = { line: { text: "the door is quiet", nobody: "context" }, leave: { blank: REASON } };
// The problems that make tells; an error that breaks it off counts as one.
export const problems = async (change = {}) => {
  const folder = mkdtempSync(join(tmpdir(), "make-blank-"));
  try {
    writeFileSync(join(folder, "card.md"), change.card ?? CARD);
    writeFileSync(join(folder, "describe.mjs"), describe({ ...GOOD, ...change }));
    writeFileSync(join(folder, ["reference", "mjs"].join(".")), RIGHT);
    writeFileSync(join(folder, ["faults", "mjs"].join(".")), "export const dangerous = {};\n");
    try { return (await (await program()).make(folder))?.problems ?? ["no list of problems"]; } catch (error) { return [String(error?.message)]; }
  } finally { rmSync(folder, { recursive: true, force: true }); }
};
export const NOT_GIVEN = ["", "  ", "\t", "\n", null, 7, true, ["context"], { text: "context" }];
// For which of these values does no problem name the word?
export const silent = async (word, changeFor) => {
  const found = [];
  for (const value of NOT_GIVEN) if (!(await problems(changeFor(value))).some((text) => new RegExp(`\\b${word}\\b`).test(text))) found.push(value);
  return found;
};
