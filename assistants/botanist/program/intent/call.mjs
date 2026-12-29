// Reaches the model as in the proved run: a new process for each question, in an empty folder of its own, without tools.
// Rejected if no answer came. The error carries a code and never the text of the process, which may hold the question.
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The proved runs needed far less for one question. Whoever hangs longer brings no answer any more.
const LIMIT = 10 * 60 * 1000;
const PATIENCE = 5000; // how long the end of a stopped process is waited for

const failed = (code) => Object.assign(new Error("the call of the model failed"), { code });

// The command runs inside a shell, so the shell alone is not enough: everything it started has to end too.
function stop(child) {
  if (process.platform === "win32") spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], { windowsHide: true, stdio: "ignore" }).on("error", () => child.kill());
  else try { process.kill(-child.pid, "SIGKILL"); } catch { child.kill("SIGKILL"); }
}

function run(command, folder, input, limit) {
  return new Promise((done, fail) => {
    // A shell, because on Windows the command is a script. Nothing of the question stands in the line.
    const child = spawn(command, { cwd: folder, shell: true, windowsHide: true, detached: process.platform !== "win32", stdio: ["pipe", "pipe", "ignore"] });
    const late = () => fail(failed("CALL_NO_ANSWER_IN_TIME"));
    let isLate = false;
    let patience;
    // Nothing is asked again here: the caller hears it once, and the next "continue" is a decision of its own.
    const clock = setTimeout(() => {
      isLate = true;
      stop(child);
      patience = setTimeout(() => { child.stdout.destroy(); child.unref(); late(); }, PATIENCE);
    }, limit);
    const parts = [];
    child.stdout.on("data", (part) => parts.push(part));
    child.stdin.on("error", () => { /* the process ended early; its end says the rest */ });
    child.on("error", () => { clearTimeout(clock); fail(failed("CALL_NOT_STARTED")); });
    child.on("close", () => {
      clearTimeout(clock);
      clearTimeout(patience);
      if (isLate) late();
      else done(Buffer.concat(parts).toString("utf8"));
    });
    child.stdin.end(input);
  });
}

// "program" can be another command and "limit" another time in milliseconds, so that this part can be tried without a model.
export const callWith = (program, limit = LIMIT) => async ({ system, prompt, model, effort }) => {
  if (![model, effort].every((word) => /^[\w.-]+$/.test(word))) throw failed("CALL_NOT_STARTED");
  const folder = await mkdtemp(join(tmpdir(), "botanist-intent-"));
  try {
    await writeFile(join(folder, "system.txt"), system);
    const output = await run(`${program} -p --safe-mode --tools "" --strict-mcp-config --no-session-persistence --model ${model} --effort ${effort} --system-prompt-file system.txt --output-format json`, folder, prompt, limit);
    const line = output.split(/\r?\n/).find((one) => one.startsWith("{\"") && one.includes("\"result\""));
    let result;
    try { result = JSON.parse(line); } catch { throw failed("CALL_NO_RESULT"); }
    if (result.is_error || typeof result.result !== "string") throw failed("CALL_NO_RESULT");
    return { text: result.result, usage: result.usage ?? null };
  } finally {
    await rm(folder, { recursive: true, force: true, maxRetries: 5 }).catch(() => { /* an empty question folder left over does no harm */ });
  }
};

export const call = callWith("claude");