// A link needs a process of its own: the one with the tests may not make any.
import { deepStrictEqual } from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { REFUSED, VALUE, inFile, inFolder } from "./folder.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const link = (target, at) => (process.platform === "win32" ? execFileSync("cmd", ["/d", "/c", "mklink", "/J", at, target], { windowsHide: true, stdio: "pipe" }) : execFileSync("ln", ["-s", target, at]));
// A junction is taken away like a folder, a symbolic link like a file.
const unlink = process.platform === "win32" ? rmdirSync : unlinkSync;

// "place" is the link, "inside" the folder of the request behind it.
const behind = (up) => inFolder(async (f) => {
  const target = join(f.root, "elsewhere");
  const inside = up ? join(target, f.path.slice(dirname(f.path).length + 1)) : target;
  const place = up ? dirname(f.path) : f.path;
  mkdirSync(inside, { recursive: true });
  writeFileSync(join(inside, "source.json"), inFile(VALUE));
  mkdirSync(dirname(place), { recursive: true });
  link(target, place);
  try { deepStrictEqual([await f.read(program, "source"), await f.keep(program, VALUE), readdirSync(inside)], [REFUSED, REFUSED, ["source.json"]]); } finally { unlink(place); }
});
test("S9-1 the folder of the request is a link: error, and nothing is written behind it", behind(false));
test("S9-2 the folder above is a link: error, and nothing is written behind it", behind(true));
