// The end of a process with everything it started: for the clean helper (start.mjs) and the clean call (ask.mjs).
// The process is started with "shell: true" and "detached: !WINDOWS": elsewhere than on Windows it then has a process group of its own.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";

export const WINDOWS = process.platform === "win32";
export const PATIENCE = 5000; // how long the end of a stopped process is waited for

// The shell and everything it started, nothing else.
export function endAll(child) {
  if (WINDOWS) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { timeout: 30_000 });
  else try { process.kill(-child.pid, "SIGKILL"); } catch { child.kill("SIGKILL"); }
}

// Because of its own group, Ctrl+C does not reach the process by itself: it is stopped first, then this program ends by the same signal.
export function endWithMe(stop) {
  if (!WINDOWS) for (const name of ["SIGHUP", "SIGINT", "SIGQUIT", "SIGTERM"]) process.once(name, () => { stop(); process.kill(process.pid, name); });
}

// Is nobody left in the process group? On Linux an ended process stays in it until it is collected, and in a container that can take for ever: it does not count.
const groupGone = (child) => {
  if (WINDOWS) return true;
  try { process.kill(-child.pid, 0); } catch (error) { if (error.code === "ESRCH") return true; }
  if (process.platform !== "linux") return false;
  const states = [];
  for (const id of readdirSync("/proc").filter((name) => /^\d+$/.test(name))) try {
    const stat = readFileSync(`/proc/${id}/stat`, "utf8"), [state, , group] = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
    if (Number(group) === child.pid) states.push(state);
  } catch { /* ended in this moment */ }
  return states.length > 0 && states.every((state) => state === "Z" || state === "X");
};
// "closed" says whether the shell has ended and nobody holds its output any more; "until" is the time at which the waiting ends.
export const isGone = async (child, closed, until) => { while (!(closed() && groupGone(child))) { if (Date.now() >= until) return false; await wait(50); } return true; };
