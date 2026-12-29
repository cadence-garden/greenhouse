// A small set about a door, and the program of the Test Author as a command.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const AUTHOR = join(import.meta.dirname, "../../author.mjs");
export const CARD = "# Door\n\n## Interface\n\nI1. open(door, key) gives \"open\" or throws an error.\n\n| **Must happen** | M1. A good key opens. |\n| **Must never** | N1. A key for another door opens. |\n| **In doubt** | D1. Error. |\n";
export const sumOf = (text) => createHash("sha256").update(text).digest("hex");

export function folderWith({ card, reader, files = {} }) {
  const path = mkdtempSync(join(tmpdir(), "author-1-1-"));
  const put = (name, text) => writeFileSync(join(path, name), text);
  const order = (more = {}) => put("order.json", JSON.stringify({ sha256: sumOf(card), orderedBy: "a", answerTo: "b", ...more }));
  put("card.md", card);
  order(reader === undefined ? {} : { reader });
  for (const [name, text] of Object.entries(files)) put(name, text);
  return { path, put, order, end: () => rmSync(path, { recursive: true, force: true }), toString: () => path };
}
export function author(command, folder, ...more) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [AUTHOR, command, String(folder), ...more], { encoding: "utf8", env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
  return { code: status, out: stdout + stderr, first: (stdout + stderr).split(/\r?\n/)[0] };
}
