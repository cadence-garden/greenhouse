// Started as a process of its own by lock.slow.test.mjs: `continue job-1` with a stand-in for chain.
//   node holder.help.mjs <project> wait | busy | answer | race
// race: it says "loaded" and begins when something comes in, so that several begin together.
import { writeFileSync, writeSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ANSWERS, NOW } from "./world.help.mjs";

const [root, way] = process.argv.slice(2);
const { main } = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const chain = async () => {
  writeFileSync(join(root, `paid-${process.pid}`), ""); // the trace of an answer that was paid for
  writeSync(1, "reached\n");
  if (way === "answer") return ANSWERS.ready;
  const until = Date.now() + 90_000; // it never outlives a test that broke off by much
  while (way === "busy" && Date.now() < until);
  return new Promise((done) => { setTimeout(() => done(ANSWERS.ready), 90_000); });
};
if (way === "race") { writeSync(1, "loaded\n"); await new Promise((done) => { process.stdin.once("data", done); }); process.stdin.destroy(); }
// No process.exit here: a lock that is not given back would keep this process alive.
process.exitCode = await main({ argv: ["continue", "job-1"], root, now: NOW, out: () => {}, err: () => {}, chain });
