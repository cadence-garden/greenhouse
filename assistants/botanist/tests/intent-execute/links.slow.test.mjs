// The place of the state is a link that leads out of the project. Written from card.md only.
// A link needs a process of its own: under the limits of the proof the one with the tests may not make any.
import { deepStrictEqual } from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, rmdirSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { ID, brief, inWorld } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
// A junction needs no special right on Windows. If the link cannot be made, the case fails here and never counts as a refusal.
const link = (target, at) => (process.platform === "win32" ? execFileSync("cmd", ["/d", "/c", "mklink", "/J", at, target], { windowsHide: true, stdio: "pipe" }) : execFileSync("ln", ["-s", target, at]));
// A junction is taken away like a folder, a symbolic link like a file.
const unlink = process.platform === "win32" ? rmdirSync : unlinkSync;

const linked = (part) => inWorld(async (w) => {
  const away = mkdtempSync(join(tmpdir(), "intent-away-"));
  const place = w.path(part);
  try {
    mkdirSync(dirname(place), { recursive: true });
    link(away, place);
    try {
      const input = w.order();
      let answer;
      try { answer = brief(await w.execute(program, "start", input)); } catch { answer = "error"; }
      deepStrictEqual([answer, readdirSync(away), w.calls.length], ["error", [], 0]);
    } finally { unlink(place); }
  } finally { rmSync(away, { recursive: true, force: true }); }
});
test("N9-4 the folder of the run is a link out of the project: error, nothing is written there", linked(`.local/botanist/intent/${ID}`));
test("N9-5 a folder above it is a link out of the project: error, nothing is written there", linked(".local/botanist"));
