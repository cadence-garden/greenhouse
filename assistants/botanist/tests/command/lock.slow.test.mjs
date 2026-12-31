// The lock between real processes. No model: chain is a stand-in in both.
import { deepStrictEqual, fail } from "node:assert";
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { RUNNING, WORKED, evened } from "./lock.help.mjs";
import { ANSWERS, NOW, clear, newFolder } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const limited = (promise, what) => {
  let clock;
  return Promise.race([promise, new Promise((_done, no) => { clock = setTimeout(() => no(new Error(what)), 60_000); })]).finally(() => clearTimeout(clock)).catch((error) => fail(error.message));
};
const withHolder = (way, body) => async () => {
  const root = newFolder();
  const child = spawn(process.execPath, ["--no-warnings", join(import.meta.dirname, "holder.help.mjs"), root, way], { env: { ...process.env }, stdio: ["ignore", "pipe", "ignore"], windowsHide: true });
  const closed = new Promise((done) => { child.on("close", done); });
  const reached = new Promise((done) => { child.stdout.on("data", () => done(true)); closed.then(() => done(false)); });
  const again = async () => {
    const err = [];
    let calls = 0;
    const code = await limited(program.main({ argv: ["continue", "job-1"], root, now: NOW, out: () => {}, err: (line) => { err.push(evened(line, child.pid)); }, chain: async () => { calls += 1; return ANSWERS.ready; } }), "the second continue did not end within 60 seconds");
    return { code, err, calls };
  };
  try {
    deepStrictEqual(await limited(reached, "the first process did not reach chain within 60 seconds"), true);
    await body({ child, closed, again });
  } finally { child.kill("SIGKILL"); await closed; clear(root); }
};

test("N7-21 another process holds the lock: refused, with its number; after its death the next one works", withHolder("wait", async ({ child, closed, again }) => {
  deepStrictEqual(await again(), { code: 2, err: [RUNNING], calls: 0 });
  child.kill("SIGKILL");
  await closed;
  deepStrictEqual(await again(), WORKED);
}));
// Six processes begin together. Each one ends by itself, or stands in chain until it is killed here.
test("N7-22 six processes begin together: one reaches chain, five are refused and have paid nothing", async () => {
  const root = newFolder();
  const all = Array.from({ length: 6 }, () => {
    const child = spawn(process.execPath, ["--no-warnings", join(import.meta.dirname, "holder.help.mjs"), root, "race"], { env: { ...process.env }, stdio: ["pipe", "pipe", "ignore"], windowsHide: true });
    child.stdin.on("error", () => {});
    let said = "";
    const closed = new Promise((done) => { child.on("close", (code) => done(`ended with ${code}`)); });
    const says = (word) => new Promise((done) => { const look = () => { if (said.includes(word)) done(word); }; child.stdout.on("data", (part) => { said += said.includes(word) ? "" : part; look(); }); });
    return { child, closed, loaded: Promise.race([says("loaded"), closed]), outcome: Promise.race([says("reached"), closed]) };
  });
  try {
    deepStrictEqual(await limited(Promise.all(all.map(({ loaded }) => loaded)), "not all processes were loaded within 60 seconds"), Array(6).fill("loaded"));
    for (const { child } of all) child.stdin.write("go\n");
    const outcomes = await limited(Promise.all(all.map(({ outcome }) => outcome)), "not all processes came to an end within 60 seconds");
    deepStrictEqual([outcomes.sort(), readdirSync(root).length], [[...Array(5).fill("ended with 2"), "reached"], 1]);
  } finally { for (const { child } of all) child.kill("SIGKILL"); await Promise.all(all.map(({ closed }) => closed)); clear(root); }
});
test("I6-1 the holder is too busy to answer: exit code 2, chain is not called", withHolder("busy", async ({ again }) => {
  const { code, err, calls } = await again();
  deepStrictEqual([code, err.length, calls], [2, 1, 0]);
}));
test("M8-21 after its answer the process ends by itself: the lock does not hold it", withHolder("answer", async ({ closed }) => {
  deepStrictEqual(await limited(closed, "the process did not end within 60 seconds"), 0);
}));
