// Watches the calls of node:fs from outside. With no plan every call goes through unchanged.
// A plan can stop the process at one write (in the middle of it or right after), or hold it before every call, reading ones too.
// Load this file before the program, so that every import of node:fs in the program sees the watched calls.
// Seen: all calls ending in Sync, fs.promises, and the handles of fs.promises.open. Not seen: calls with a callback, streams, other programs.
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";

const WRITES = ["writeFileSync", "appendFileSync", "mkdirSync", "mkdtempSync", "renameSync", "copyFileSync", "cpSync", "linkSync", "symlinkSync", "openSync", "writeSync", "writevSync", "fsyncSync", "fdatasyncSync", "truncateSync", "ftruncateSync", "rmSync", "unlinkSync", "rmdirSync"];
const READS = ["readFileSync", "readSync", "readdirSync", "opendirSync", "statSync", "lstatSync", "fstatSync", "existsSync", "accessSync", "realpathSync", "readlinkSync", "closeSync"];
const LATER_WRITES = ["writeFile", "appendFile", "mkdir", "rename", "copyFile", "link", "symlink", "open", "truncate", "rm", "unlink", "rmdir"];
const LATER_READS = ["readFile", "readdir", "stat", "lstat", "access", "realpath", "readlink"];
const HANDLE_WRITES = ["writeFile", "appendFile", "write", "sync", "datasync", "truncate"];
export const real = Object.fromEntries([...WRITES, ...READS].map((name) => [name, fs[name]]));
const later = Object.fromEntries([...LATER_WRITES, ...LATER_READS].map((name) => [name, fs.promises[name]]));

// Node refuses fsync while it runs with limits (--permission), as the proof does. There a flush is only noted, not done.
const limited = Boolean(process.permission);
const withoutFlush = (input) => input.map((value) => (limited && value && Object.getPrototypeOf(value) === Object.prototype && value.flush ? { ...value, flush: false } : value));
const isFlush = (name) => name === "fsyncSync" || name === "fdatasyncSync";
const effect = (name, input) => (limited && isFlush(name) ? undefined : real[name](...(name.endsWith("FileSync") ? withoutFlush(input) : input)));

let plan;
let inside = false; // a call made by Node itself within a watched call
const onlyReads = (name, flags) => /^open(Sync)?$/.test(name) && (flags === undefined || flags === "r" || flags === 0);
const halfOf = (data) => { const bytes = Buffer.from(data); return bytes.subarray(0, Math.floor(bytes.length / 2)); };
const TWO_PLACES = /^(rename|copyFile|cp|link|symlink)(Sync)?$/;

function end(now) {
  now.dead = true;
  // For the proof: at which writes was there really a stop? Each number counts once.
  (globalThis.testAuthorStops ??= new Set()).add(now.stop.number);
  if (now.kill) { process.kill(process.pid, "SIGKILL"); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 60_000); }
  throw new Error("the process stops here");
}
// Before a call: hold, or count towards the stop. Says whether this call is the one.
function enter(now, name, input, reads) {
  if (now.dead) throw new Error("the process has stopped");
  if (now.hold) {
    now.held = (now.held ?? 0) + 1;
    const mine = process.pid;
    plan = undefined;
    try { now.hold(now.held, name); } finally { plan = now; setPid(mine); }
  }
  if (reads) return false;
  for (const place of input.slice(0, TWO_PLACES.test(name) ? 2 : 1)) if (typeof place === "string") now.places?.push(place);
  if (!now.stop || (now.stop.when === "half" && !/^(write|append)/.test(name))) return false;
  now.writes = (now.writes ?? 0) + 1;
  return now.writes === now.stop.number;
}
// What was flushed, and which files had a name at that moment.
function noteFlush(now, name, input) {
  if (!now.flushes || !(isFlush(name) || input.some((value) => value?.flush === true))) return;
  const { ino, size } = typeof input[0] === "number" ? real.fstatSync(input[0], { bigint: true }) : real.statSync(input[0], { bigint: true });
  now.flushes.push({ file: `${ino}`, size: Number(size), names: now.names() });
}
for (const name of [...WRITES, ...READS]) {
  fs[name] = Object.assign((...input) => {
    const now = plan;
    if (!now || inside) return effect(name, input);
    if (name === "closeSync") { now.open?.delete(input[0]); return effect(name, input); }
    const chosen = enter(now, name, input, READS.includes(name) || onlyReads(name, input[1]));
    inside = true;
    try {
      if (chosen && now.stop.when === "half") {
        try { effect(name, [input[0], halfOf(input[1]), ...(name === "writeSync" ? [] : input.slice(2))]); } catch { /* the stop comes all the same */ }
      } else {
        const answer = effect(name, input);
        if (name === "openSync") now.open?.add(answer);
        noteFlush(now, name, input);
        if (!chosen) return answer;
      }
    } catch (error) { if (!chosen) throw error; /* a call that failed is a place for the stop too */ } finally { inside = false; }
    return end(now);
  }, real[name]);
}
const watchLater = (name, reads, run) => async (...input) => {
  const now = plan;
  if (!now) return run(...input);
  const chosen = enter(now, name, input, reads || onlyReads(name, input[1]));
  if (chosen && now.stop.when === "half") {
    const byName = typeof input[0] === "string" && /^(write|append)File$/.test(name) && input.length > 1 && typeof input[1] !== "object";
    try { await run(...(byName ? [input[0], halfOf(input[1]), ...input.slice(2)] : [halfOf(input[0])])); } catch { /* as above */ }
    return end(now);
  }
  let answer;
  try { answer = await run(...input); } catch (error) { if (!chosen) throw error; return end(now); }
  if (name === "open") for (const word of HANDLE_WRITES) { const own = answer[word].bind(answer); answer[word] = watchLater(`handle ${word}`, false, own); }
  return chosen ? end(now) : answer;
};
for (const name of [...LATER_WRITES, ...LATER_READS]) fs.promises[name] = watchLater(name, LATER_READS.includes(name), later[name]);
syncBuiltinESMExports();

const OWN = process.pid;
export function setPid(pid) {
  if (process.pid === pid) return;
  Object.defineProperty(process, "pid", { value: pid, configurable: true, enumerable: true, writable: false });
  syncBuiltinESMExports();
}
const clear = (now) => {
  plan = undefined;
  setPid(OWN);
  for (const number of now.open) try { real.closeSync(number); } catch { /* closed already */ }
};
// Runs one call under a plan; "pid" is the number under which it runs. What was seen stands in the plan afterwards.
export function under(now, run) {
  now.open = new Set();
  if (now.pid) setPid(now.pid);
  plan = now;
  let answer;
  try { answer = run(); } catch (error) { clear(now); throw error; }
  if (typeof answer?.then !== "function") { clear(now); return answer; }
  return answer.then((value) => { clear(now); return value; }, (error) => { clear(now); throw error; });
}
