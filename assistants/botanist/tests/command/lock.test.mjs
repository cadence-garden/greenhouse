// The lock (M8, N7, F4, R5, I6), alone in this file: another word of the Gardener changes only lock.*.mjs.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { REFUSED, WORKED, inProject } from "./lock.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const ON_WINDOWS = process.platform === "win32";
const refused = { reached: true, second: REFUSED, first: WORKED };
const works = { reached: true, second: WORKED, first: WORKED };
const CONTINUE = ["continue", "job-1"];
const START = ["start", "order.json"];
const READ = ["read", "job-1", "readings.json"];

test("M8-90 normal run: continue alone", inProject(program, async ({ begin }) => deepStrictEqual(await begin(CONTINUE, { held: false }).end(), WORKED)));

test("N7-1 continue while continue runs: refused, with time and process", inProject(program, async ({ both }) => deepStrictEqual(await both(CONTINUE, CONTINUE), refused)));
test("N7-2 continue while start runs: refused", inProject(program, async ({ both }) => deepStrictEqual(await both(START, CONTINUE), refused)));
test("N7-3 start while continue runs: refused", inProject(program, async ({ both }) => deepStrictEqual(await both(CONTINUE, START), refused)));
test("N7-4 readings while continue runs: refused", inProject(program, async ({ both }) => deepStrictEqual(await both(CONTINUE, READ), refused)));
test("N7-5 continue while readings are taken: refused", inProject(program, async ({ both }) => deepStrictEqual(await both(READ, CONTINUE), refused)));
test("N7-6 the ID in capitals: the same request on Windows, another one elsewhere", inProject(program, async ({ both }) => {
  const { second } = await both(CONTINUE, ["continue", "JOB-1"]);
  deepStrictEqual([second.code, second.calls], ON_WINDOWS ? [2, 0] : [0, 1]);
}));
test("N7-7 the same folder written otherwise: refused", inProject(program, async ({ both, root }) => deepStrictEqual(await both(CONTINUE, CONTINUE, { root: ON_WINDOWS ? root.toUpperCase() : `${root}/.` }), refused)));
test("N7-8 a refused call does not take the lock away: the third is refused too", inProject(program, async ({ begin, both }) => {
  const one = begin(CONTINUE);
  deepStrictEqual([await one.reached(), (await begin(CONTINUE, { held: false }).end()).code, await begin(CONTINUE, { held: false }).end()], [true, 2, REFUSED]);
  one.go();
  deepStrictEqual([await one.end(), typeof both], [WORKED, "function"]);
}));

test("M8-1 after the answer the next one works", inProject(program, async ({ begin }) => {
  const codes = [await begin(CONTINUE, { held: false }).end(), await begin(START, { held: false }).end(), await begin(READ, { held: false }).end()];
  deepStrictEqual(codes, [WORKED, WORKED, WORKED]);
}));
test("M8-2 after an error of chain the next one works", inProject(program, async ({ begin }) => {
  deepStrictEqual((await begin(CONTINUE, { held: false, throws: true }).end()).code, 2);
  deepStrictEqual(await begin(CONTINUE, { held: false }).end(), WORKED);
}));
test("F4-1 status while continue runs: works", inProject(program, async ({ both }) => deepStrictEqual(await both(CONTINUE, ["status", "job-1"]), works)));
test("F4-2 read without a file while continue runs: works", inProject(program, async ({ both }) => deepStrictEqual(await both(CONTINUE, ["read", "job-1"]), works)));
test("F4-3 continue while status runs: works", inProject(program, async ({ both }) => deepStrictEqual(await both(["status", "job-1"], CONTINUE), works)));
test("F4-4 another request of the same project: works", inProject(program, async ({ both }) => deepStrictEqual(await both(CONTINUE, ["continue", "job-2"]), works)));
test("F4-5 IDs that differ only in one sign: both work", inProject(program, async ({ both }) => deepStrictEqual(await both(["continue", "job.1"], ["continue", "job_1"]), works)));
test("F4-6 the same ID in another project: works", inProject(program, async ({ both, project }) => deepStrictEqual(await both(CONTINUE, CONTINUE, { root: project() }), works)));
