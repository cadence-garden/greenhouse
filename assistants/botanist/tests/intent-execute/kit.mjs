// Small helpers for the tests of one block. Copied next to the tests, so that they need nothing else. Do not change the copy.
import { test } from "node:test";
import { deepStrictEqual, fail, ok } from "node:assert";

export const ERROR = "the program throws an error";
export const ABSENT = Symbol("field is taken out");

export const get = (record, path) => (path === "" ? record : path.split(".").reduce((value, key) => value?.[key], record));
export const pick = (record, paths) => Object.fromEntries(paths.map((path) => [path, get(record, path)]));

export function copy(value) {
  if (Array.isArray(value)) return value.map(copy);
  if (value && Object.getPrototypeOf(value) === Object.prototype) return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, copy(inner)]));
  return value;
}

export function put(record, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  const holder = keys.length ? get(record, keys.join(".")) : record;
  if (!holder || typeof holder !== "object") throw new Error(`the situation has no "${path}"`);
  if (value !== ABSENT) holder[last] = value;
  else if (Array.isArray(holder)) holder.splice(Number(last), 1);
  else delete holder[last];
}

const valueFor = (value, x, program, answer) => (typeof value === "function" ? value(x, program, answer) : copy(value));

// Builds the situation, changes it, runs the program. An error of the program becomes an answer; an error of the test does not.
async function play(situation, program, changes) {
  let x;
  try { x = copy(await situation.start(program)); } catch (error) { return { broken: `the start of the situation failed: ${error.message}` }; }
  try {
    for (const [path, value] of changes) put(x, path, valueFor(value, x, program));
    const before = copy(x);
    const run = async () => {
      try { return await situation.run(program, x); } catch (error) {
        if (["TypeError", "ReferenceError", "RangeError"].includes(error?.name) && !error.code) globalThis.testAuthorCrash = `${error.name}: ${error.message}`;
        return ERROR;
      }
    };
    return { answer: await run(), x, before, run };
  } catch (error) { return { broken: `the change of the situation failed: ${error.message}`, x }; }
}

async function check(situation, program, changes, expect) {
  const played = await play(situation, program, changes);
  try {
    ok(!played.broken, played.broken);
    const { answer, x, before, run } = played;
    // A look into an answer that is not there is a wrong answer, not a broken test.
    const into = (look) => { try { return look(); } catch (error) { return fail(`the answer cannot be read: ${error.message}`); } };
    if (expect === "refused") return deepStrictEqual(answer, Object.hasOwn(situation, "refused") ? situation.refused : ERROR);
    if (expect === "accepted") return deepStrictEqual(situation.look && answer !== ERROR ? into(() => situation.look(answer)) : answer, await into(() => situation.accepted(before, program)));
    if (expect === "keeps") return deepStrictEqual({ refused: answer === ERROR, input: x }, { refused: false, input: before });
    if (expect === "twice") return deepStrictEqual({ refused: answer === ERROR, answer: await run() }, { refused: false, answer });
    ok(answer !== ERROR, "the program refuses what the card accepts");
    for (const [path, value] of Object.entries(expect.is ?? {})) deepStrictEqual(get(answer, path), into(() => valueFor(value, before, program, answer)), path);
    for (const path of expect.notEmpty ?? []) deepStrictEqual([path, typeof get(answer, path) === "string" && get(answer, path).trim() !== ""], [path, true]);
    for (const [path, fields] of Object.entries(expect.only ?? {})) deepStrictEqual(into(() => Object.keys(get(answer, path)).sort()), [...fields].sort(), path);
    if (expect.keeps) deepStrictEqual(x, before);
    for (const path of expect.absent ?? []) {
      const [, holder, key] = /^(?:(.*)\.)?([^.]+)$/.exec(path);
      deepStrictEqual([path, Object.hasOwn(get(answer, holder ?? "") ?? {}, key)], [path, false]);
    };
    for (const [path, value] of Object.entries(expect.anyOrder ?? {})) {
      const found = get(answer, path);
      deepStrictEqual(Array.isArray(found) ? [...found].sort() : found, [...value].sort(), path);
    }
    return undefined;
  } finally { if (situation.end && played.x) await situation.end(played.x); }
}

export function register({ situations, own = [] }, cases, program) {
  for (const { id, situation, set = {}, drop = [], expect } of cases) {
    const changes = [...drop.map((path) => [path, ABSENT]), ...Object.entries(set)];
    test(`${id}: ${expect}`, () => check(situations[situation], program, changes, expect));
  }
  for (const [id, situation, what, changes, expect] of own) {
    test(`${id} ${what}: ${typeof expect === "string" ? expect : "answer as listed"}`, () => check(situations[situation], program, Object.entries(changes), expect));
  }
}
