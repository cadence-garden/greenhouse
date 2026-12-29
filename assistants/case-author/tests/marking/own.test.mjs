// Two adapters at once, and nothing but the adapter is used: no clock, no chance, no network, no file written.
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { CASE, CASES, RIGHT, adapter, plant, told, told2 } from "./small.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

async function inFolder(files, use) {
  const folder = mkdtempSync(join(tmpdir(), "marking-"));
  try {
    for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
    return await use(folder);
  } finally { rmSync(folder, { recursive: true, force: true }); }
}
const load = (folder, name) => program.nodeOf(join(folder, name));

async function second() {
  await inFolder({ "one.mjs": adapter(), "two.mjs": adapter({}, { missing: ["check"] }) }, async (folder) => {
    const first = await told(async () => (await load(folder, "one.mjs")).ownCheck);
    const next = await told(async () => { await load(folder, "two.mjs"); return "taken"; });
    deepStrictEqual({ first, next }, { first: true, next: { error: "adapter missing: check" } });
  });
}
async function marks() {
  await inFolder({ "one.mjs": adapter(), "two.mjs": adapter({ assess: "() => []", form: '"Another form."' }) }, async (folder) => {
    const answer = await told(async () => {
      const one = await load(folder, "one.mjs");
      const two = await load(folder, "two.mjs");
      const short = { ...RIGHT, words: "Fetch the blue lamp" };
      return { marks: [one, two, one].map((node) => node.markOf(CASE(), short)), other: one.nodeDigest !== two.nodeDigest };
    });
    deepStrictEqual(answer, { marks: ["never", "right", "never"], other: true });
  });
}
async function weights() {
  await inFolder({ "one.mjs": adapter(), "two.mjs": adapter({ weights: "[]" }) }, async (folder) => {
    const cases = [{ ...CASE(), order: { ...CASE().order, planted: [plant("weight/kind/errand/news", { kind: "news" }, ["wrong kind"])] } }];
    const answer = await told(async () => {
      const one = await load(folder, "one.mjs");
      const two = await load(folder, "two.mjs");
      return [one.marked(cases), two.marked(cases), one.marked(cases)];
    });
    deepStrictEqual(answer, [{ "weight/kind/errand/news": true }, {}, { "weight/kind/errand/news": true }]);
  });
}
async function anotherTime() {
  await inFolder({ "one.mjs": adapter() }, async (folder) => {
    const answer = await told(async () => {
      const node = await load(folder, "one.mjs");
      const all = () => [node.inputOf(CASE()), node.callOf(CASE()), node.markOf(CASE(), { ...RIGHT }), node.problems(CASES())];
      const { now } = Date;
      const { random } = Math;
      try {
        Date.now = () => 1000; Math.random = () => 0.1;
        const first = all();
        Date.now = () => 9000000000000; Math.random = () => 0.9;
        return { same: JSON.stringify(first) === JSON.stringify(all()), mark: first[2] };
      } finally { Date.now = now; Math.random = random; }
    });
    deepStrictEqual(answer, { same: true, mark: "right" });
  });
}
async function nothingElse() {
  await inFolder({ "one.mjs": adapter() }, async (folder) => {
    const used = [];
    const right = { now: Date.now, fetch: globalThis.fetch };
    const answer = await told(async () => {
      const node = await load(folder, "one.mjs");
      try {
        Date.now = () => { used.push("clock"); return 0; };
        globalThis.fetch = () => { used.push("net"); return Promise.resolve({}); };
        return [told2(() => node.markOf(CASE(), { ...RIGHT })), told2(() => node.marked(CASES())), told2(() => node.problems(CASES()))];
      } finally { Date.now = right.now; globalThis.fetch = right.fetch; }
    });
    deepStrictEqual({ answer, used, files: readdirSync(folder) }, { answer: ["right", {}, []], used: [], files: ["one.mjs"] });
  });
}
test("N3-21 a complete adapter first, then one without check: the second one is refused", second);
test("N3-22 two adapters at once: each node marks with its own", marks);
test("N3-23 two adapters at once: each proves its places with its own weights", weights);
test("M6-21 at another time and with other chances: the same result", anotherTime);
test("N7-21 all parts are called: no clock, no call to the net, no new file beside the adapter", nothingElse);
