// Loads a program of this edition: SUBJECT is the file with `near`, chain/near.mjs; the entry and the command stand at their places beside it.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const PLACES = { SUBJECT: ".", CHAIN: "../index.mjs", COMMAND: "../../botanist.mjs" };
export async function programOf(name, what) {
  if (!process.env.SUBJECT) throw new Error(`Set SUBJECT to the path of chain/near.mjs; ${what} is found from there`);
  return import(pathToFileURL(resolve(process.env.SUBJECT, PLACES[name])));
}
export const freeze = (value) => { if (value && typeof value === "object") { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };

// Runs the command with a stand-in for `chain`, in an empty folder, and gives what a caller sees.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
export async function commandWith(program, answer, ...more) {
  const root = mkdtempSync(join(tmpdir(), "botanist-line-"));
  const [out, err] = [[], []];
  try {
    const code = await program.main({ argv: ["status", "job-1", ...more], root, now: "2026-12-27T08:00:00.000Z", out: (text) => out.push(text), err: (text) => err.push(text), chain: async () => structuredClone(answer) });
    return { code, out: out.join("\n").split("\n"), err };
  } finally { rmSync(root, { recursive: true, force: true }); }
}
