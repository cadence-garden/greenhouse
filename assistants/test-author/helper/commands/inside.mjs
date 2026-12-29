// Loaded first in every Node process of a clean helper's commands.
// 1. Node refuses to flush while it runs within limits. Here a flush is left out. Known issue "fsync" of version 1.1.
// 2. "prove" may start processes, for slow tests. Node hands its limits on only to Node, so no other program may be started; taskkill only as "prove" uses it.
import fs from "node:fs";
import child from "node:child_process";
import { basename } from "node:path";
import { syncBuiltinESMExports } from "node:module";
const write = fs.writeFileSync;
fs.writeFileSync = (file, data, options) => write(file, data, options && typeof options === "object" ? { ...options, flush: false } : options);
fs.fsyncSync = () => {};
fs.fdatasyncSync = () => {};
const stop = (what) => { throw Object.assign(new Error(`only node may be started here, not ${what}`), { code: "ERR_ACCESS_DENIED" }); };
const isNode = (file) => file === process.execPath || /^node(\.exe)?$/i.test(String(file));
const isKill = (file, words) => /^taskkill(\.exe)?$/i.test(basename(String(file))) && Array.isArray(words) && words.some((word) => /^\/pid$/i.test(word));
for (const name of ["spawn", "spawnSync", "execFile", "execFileSync"]) {
  const real = child[name];
  child[name] = (file, words, ...rest) => {
    const options = [words, ...rest].find((one) => one && typeof one === "object" && !Array.isArray(one));
    if ((isNode(file) || isKill(file, words)) && !options?.shell) return real(file, words, ...rest);
    const answer = [words, ...rest].find((one) => typeof one === "function");
    try { return stop(options?.shell ? "a shell" : file); } catch (error) { if (!answer) throw error; return setImmediate(answer, error, "", ""); } // "prove" only asks here which processes are left
  };
}
child.exec = child.execSync = (line) => stop(line);
syncBuiltinESMExports();
