// Watches every change a program makes on the disk, so that a test can stop it there or let somebody else come first. Known pattern: fault injection.
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";

const SYNC = ["writeFileSync", "appendFileSync", "mkdirSync", "renameSync", "copyFileSync", "linkSync", "writeSync", "openSync", "rmSync", "unlinkSync"];
const LATER = ["writeFile", "appendFile", "mkdir", "rename", "copyFile", "link", "open", "rm", "unlink"];
const real = Object.fromEntries([...SYNC, "closeSync"].map((name) => [name, fs[name]]));
const realLater = Object.fromEntries(LATER.map((name) => [name, fs.promises[name]]));
const onlyReads = (name, flags) => name.startsWith("open") && (flags === undefined || flags === "r" || typeof flags === "number" && (flags & 3) === 0);
export const wholeFile = (name) => name.startsWith("writeFile");
export const writeReal = (file, text, options) => real.writeFileSync(file, text, options);

// hook: { before(name, input), after(name, input) }; what they throw reaches the program.
export async function watched(run, hook) {
  const open = new Set();
  const close = [];
  for (const name of SYNC) {
    fs[name] = (...input) => {
      const watch = !onlyReads(name, input[1]);
      if (watch) hook.before?.(name, input);
      const result = real[name](...input);
      if (name === "openSync") open.add(result);
      if (watch) hook.after?.(name, input);
      return result;
    };
  }
  fs.closeSync = (number) => { open.delete(number); return real.closeSync(number); };
  for (const name of LATER) {
    fs.promises[name] = async (...input) => {
      const watch = !onlyReads(name, input[1]);
      if (watch) hook.before?.(name, input);
      const result = await realLater[name](...input);
      if (name === "open") close.push(result);
      if (watch) hook.after?.(name, input);
      return result;
    };
  }
  syncBuiltinESMExports();
  try { return await run(); } finally {
    Object.assign(fs, real);
    Object.assign(fs.promises, realLater);
    syncBuiltinESMExports();
    for (const number of open) try { real.closeSync(number); } catch { /* closed already */ }
    for (const handle of close) try { await handle.close(); } catch { /* closed already */ }
  }
}

// The process stops at the change with this number: "half" in the middle of a file, "after" when it is done. From then on nothing reaches the disk.
// Gives { stopped, where, answer }. "alive" is false after the stop; a stand-in for the call can end the process too, with die().
export async function stopAt(run, { number = Infinity, when = "after" } = {}) {
  let count = 0;
  const process = { alive: true, where: "", die(where) { process.alive = false; process.where = where; throw new Error("the process stops here"); } };
  const is = (name) => when !== "half" || wholeFile(name);
  const hook = {
    before(name, input) {
      if (!process.alive) throw new Error("the process has stopped");
      if (!is(name)) return;
      count += 1;
      if (count !== number || when !== "half") return;
      const text = Buffer.from(input[1]);
      real.writeFileSync(input[0], text.subarray(0, Math.floor(text.length / 2)));
      process.die(`in the middle of file ${number}`);
    },
    after(name) { if (when === "after" && count === number) process.die(`after change ${number}, ${name}`); },
  };
  let answer;
  try { answer = await watched(() => run(process), hook); } catch { answer = undefined; }
  return { stopped: !process.alive, where: process.where, answer: process.alive ? answer : undefined, count };
}
