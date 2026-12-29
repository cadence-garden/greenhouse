// prove: a "must never" line without a dangerous fault, and what stands beside it in describe.mjs.
import { deepStrictEqual } from "node:assert";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { FILES, LINE } from "./door.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program (program/prove.mjs)");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const NAMES = { REF: ["reference", "mjs"].join("."), FAULTS: ["faults", "mjs"].join(".") };
// Is the missing fault of N1 told, with this owner beside the line?
const told = async (owner) => {
  const folder = mkdtempSync(join(tmpdir(), "prove-blank-"));
  try {
    for (const [name, text] of Object.entries(FILES)) writeFileSync(join(folder, NAMES[name] ?? name), name === "describe.mjs" ? text.replace(JSON.stringify(LINE), () => JSON.stringify({ text: LINE, ...owner })) : text);
    const problems = (await program.prove(folder, { short: true }))?.problems ?? [];
    return problems.some((text) => text.startsWith('"must never" line N1 has no dangerous fault'));
  } finally { rmSync(folder, { recursive: true, force: true }); }
};
test("M1-1 nobody blank or not a text: the missing fault is told", async () => deepStrictEqual([await told({ nobody: "  " }), await told({ nobody: "\n" }), await told({ nobody: 7 })], [true, true, true]));
test("M1-2 caseAuthor blank or not a text: the missing fault is told", async () => deepStrictEqual([await told({ caseAuthor: "  " }), await told({ caseAuthor: true })], [true, true]));
test("M1-3 open blank or not a text: the missing fault is told", async () => deepStrictEqual([await told({ open: "  " }), await told({ open: ["a question"] })], [true, true]));
test("M1-4 no owner at all: the missing fault is told", async () => deepStrictEqual(await told({}), true));
test("M2-1 an open question that is not blank: not told", async () => deepStrictEqual(await told({ open: "Input: … Proposal: …" }), false));
