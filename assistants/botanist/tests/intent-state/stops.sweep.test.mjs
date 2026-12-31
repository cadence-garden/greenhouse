// Every change on the disk: the program stops there, or somebody else saves first. The right answer is always: nothing is wrong.
import { deepStrictEqual } from "node:assert";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { stopAt, watched, writeReal } from "./disk.help.mjs";
import { Folder, OTHER, VALUE, inFile } from "./folder.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const same = (one, other) => JSON.stringify(one) === JSON.stringify(other);

async function eachNumber(look, atLeast = 1) {
  const wrong = [];
  for (let number = 1; number <= 40; number += 1) {
    const folder = new Folder();
    try {
      const more = await look(folder, number, (right, what) => { if (!right) wrong.push(`${number}: ${what}`); });
      if (!more) return number > atLeast ? wrong : ["no change on the disk was seen, so nothing was tried"];
    } finally { folder.end(); }
  }
  return ["more than 40 changes for one value"];
}
const stopped = (when) => async (folder, number, hold) => {
  const run = await stopAt(() => folder.keep(program, VALUE), { number, when });
  if (!run.stopped) { hold(same(run.answer, VALUE), "without a stop the value is not kept"); return false; }
  const left = folder.text();
  hold(left === null || same(await folder.read(program), VALUE), `${run.where}: a file that is not whole`);
  hold(same(await folder.keep(program, OTHER), left === null ? OTHER : VALUE), `${run.where}: the next value is not kept as agreed`);
  return true;
};

test("S7-1 stopped after every change: the file is whole or not there, and the next call goes on", async () => deepStrictEqual(await eachNumber(stopped("after")), []));
// A program that writes in pieces has no such moment; S7-1 tries it.
test("S7-2 stopped in the middle of every file: the file is whole or not there, and the next call goes on", async () => deepStrictEqual(await eachNumber(stopped("half"), 0), []));
test("S5-3 somebody else saves before any of the changes: the file that came first stays, and both get its value", async () => deepStrictEqual(await eachNumber(async (folder, number, hold) => {
  let count = 0;
  let theirs = false;
  const answer = await watched(() => folder.keep(program, VALUE), { before() {
    count += 1;
    if (count !== number || !existsSync(folder.path)) return;
    try { writeReal(folder.file(), inFile(OTHER), { flag: "wx" }); theirs = true; } catch { /* mine was there first */ }
  } });
  if (count < number) return false;
  const right = theirs ? OTHER : VALUE;
  hold(same(answer, right), "another value comes back than the saved one");
  hold(same(await folder.read(program), right), "the file that came first is gone");
  return true;
}), []));
