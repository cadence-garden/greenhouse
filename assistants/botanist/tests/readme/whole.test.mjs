// Wanted for 1.1: the first and the second example order stand in the README as whole files. Red on version 1.0, rightly: it holds only
// brief.json and readings.json. How a file is found: a block of code belongs to the last file name in backticks before it.
//   first order:  `order.json`, and every file it leads to
//   second order: `order-2.json`, and every file it leads to
// A sum may be written as "<sha256 of docs/brief.json>", the digest of a record as "<value.digest of .local/.../record.json>".
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { asUser, example } from "./user.help.mjs";
import { sum } from "./shapes.help.mjs";

const PATH = /"([\w./-]+\.(?:json|md))"/g;
// Writes a file of the README with its sums filled in, after every file it leads to.
function lay(user, path, open = []) {
  const block = example(path.split("/").at(-1));
  if (!block || open.includes(path)) return;
  for (const [, name] of block.text.matchAll(PATH)) lay(user, name, [...open, path]);
  const fill = (name, make) => (user.has(name) ? make(user.read(name)) : `no file ${name}`);
  user.put(path, block.text.replace(/<sha256 of ([^>]+)>/g, (_all, name) => fill(name, sum)).replace(/<value\.digest of ([^>]+)>/g, (_all, name) => fill(name, (text) => JSON.parse(text).value.digest)));
}
const ARRIVED = { code: 4, err: [], asked: 1 };
async function start(user, silent, name) {
  lay(user, name);
  const { code, err, asked } = await user.run(silent, "start", name);
  return { code, err, asked };
}

test("W1-1 the first order stands there whole and is read up to the first call of the model", asUser(async (user) => {
  deepStrictEqual(Boolean(example("order.json")), true, "the README holds no order.json");
  deepStrictEqual(await start(user, true, "order.json"), ARRIVED);
}));
test("W2-1 the second order stands there whole and is read up to the first call of the model", asUser(async (user) => {
  deepStrictEqual([Boolean(example("order.json")), Boolean(example("order-2.json"))], [true, true], "the README holds no order-2.json");
  const { err } = await start(user, false, "order.json");
  deepStrictEqual([err, await start(user, true, "order-2.json")], [[], ARRIVED]);
}));
