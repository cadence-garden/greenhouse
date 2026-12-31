// What version 1.0 did, as plain values. The program of 1.0 is not in this repository; version-1.json holds a record of each call that
// these tests make to it: which questions it asked, which files it left behind and what it answered. Nothing here is computed anew.
// A record belongs to exactly one situation: the same files, the same input, the same answers of the stand-in. Any other one is an error, never a guess.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const { texts, records } = JSON.parse(readFileSync(new URL("./version-1.json", import.meta.url), "utf8"));
export const sumOf = (value) => createHash("sha256").update(JSON.stringify(value) ?? "nothing").digest("hex");
export const filesOf = (root) => readdirSync(root, { recursive: true, withFileTypes: true }).filter((one) => one.isFile())
  .map((one) => join(one.parentPath, one.name)).map((path) => [path.slice(root.length + 1).replaceAll("\\", "/"), readFileSync(path, "utf8")]).sort(([one], [other]) => (one < other ? -1 : 1));
export const situationOf = (unit, { root, op, input, now }) => sumOf([unit, op, input, now, filesOf(root)]);
// What the stand-in for the model said to a question, or that it gave no answer.
export const saidBy = async (call, given) => { try { return [await call(given)]; } catch (error) { return [null, String(error?.message ?? error)]; } };

// One situation can have several records, because the stand-in answered otherwise in another test. They ask the same until its answers differ.
const recorded = (unit) => async (given) => {
  let open = records[situationOf(unit, given)];
  if (!open) throw new Error(`version-1.json has no record of version 1.0 for this call of "${unit}": the files or the input are not those of the record`);
  for (let index = 0; open.some(({ calls }) => calls.length > index); index += 1) {
    const { system, prompt, ...rest } = open.find(({ calls }) => calls.length > index).calls[index].asked;
    const said = sumOf(await saidBy(given.call, { system: texts[system], prompt: texts[prompt], ...rest }));
    open = open.filter(({ calls }) => calls[index]?.said === said);
    if (!open.length) throw new Error("the stand-in for the model answers otherwise than when version 1.0 was recorded");
  }
  const [found] = open;
  for (const [name, text] of Object.entries(found.files)) {
    const path = join(given.root, name);
    if (!existsSync(dirname(path))) mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, texts[text]);
  }
  if (found.error !== undefined) throw new Error(found.error);
  return JSON.parse(texts[found.answer]);
};
export const v1 = { run: recorded("run"), chain: recorded("chain") };
