// Starts one clean helper: node start.mjs <order file>. Tokens never stop it: they only give a signal.
// The order also has { estimateTokens, signals, step, object }: at twice the estimate and at each doubling one line goes into the file "signals", and the work goes on.
// order: { work, task, record, commands, model, effort, limitMinutes }. All paths in full; "commands" is a folder; every run-*.mjs in it is allowed, nothing else.
// Clean: no project rules, skills, memory, hooks or connections, and no key or token in the environment.
// Permissions stay on. Allowed are reading and writing in the work folder and these commands, word for word. Nobody is asked, so everything else is refused.
// A refused writing or command ends the helper: it may still report, but its next step is stopped. The files and the record stay.
// A refused reading is noted and the helper goes on; the third one ends it in the same way. At once ends it: a reading of keys, settings or
// held-out files, and trying a refused file again, in whatever form.
// After a stop the program looks whether the helper is gone, for 5 seconds at most. "helperGone" in the record: true, false, or null when nothing was stopped.
// If it is not seen to be gone, the word says so too, and the exit code is 3.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as wait } from "node:timers/promises";

const order = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { work, task, record, commands, model, effort, limitMinutes, standIn } = order;
for (const name of ["work", "task", "record", "commands", "model", "effort"]) if (typeof order[name] !== "string" || !order[name]) throw new Error(`order: ${name}`);
if (!Number.isInteger(limitMinutes) || limitMinutes < 1) throw new Error("order: limitMinutes");
if (Object.hasOwn(order, "limitTokens")) throw new Error("order: limitTokens: there is no limit of tokens, only the signal at estimateTokens");
const { estimateTokens, signals, step, object } = order;
if (!Number.isInteger(estimateTokens) || estimateTokens < 1) throw new Error("order: estimateTokens");
for (const name of ["signals", "step", "object"]) if (typeof order[name] !== "string" || !order[name]) throw new Error(`order: ${name}`);
if (existsSync(record)) throw new Error(`there already: ${record}`);
if (!/^[\w.:/-]+$/.test(commands) || !/^[\w.-]+$/.test(model) || !/^\w+$/.test(effort)) throw new Error("commands, model and effort: plain signs only");
if (!/^[\w.:/\\-]+$/.test(work)) throw new Error("work: plain signs only; a folder of its own, outside of every project");
const sumOf = (folder) => { const sum = createHash("sha256"); for (const name of readdirSync(folder, { recursive: true, withFileTypes: true }).filter((one) => one.isFile()).map((one) => join(one.parentPath, one.name)).sort()) sum.update(name.slice(folder.length)).update(readFileSync(name)); return sum.digest("hex"); };
const before = sumOf(commands);

const allowed = readdirSync(commands).filter((name) => /^run-[a-z-]+\.mjs$/.test(name)).sort().map((name) => `node ${commands}/${name}`);
const system = `You work alone in the current folder, and only there. Nobody can answer you while you work.
Write files with Write and Edit, never with a shell command. Read them with Read.
You may run exactly these commands, each alone in its own call, without any other word:
${allowed.join("\n")}
Nothing outside this folder can be read. If a reading is refused, go on without that file and never try it again, in no other form either.
If a writing or a command is refused, or a third reading, use no tool any more. End with a report: what you wanted to do, what was refused, what is finished and what is not.`;
if (!allowed.length) throw new Error("no run-*.mjs in the folder of the commands");
const room = mkdtempSync(join(tmpdir(), "clean-"));
writeFileSync(join(room, "system.txt"), system);
const KEEP = ["SYSTEMROOT", "WINDIR", "COMSPEC", "PATH", "PATHEXT", "TEMP", "TMP", "USERPROFILE", "APPDATA", "LOCALAPPDATA", "HOMEDRIVE", "HOMEPATH", "PROGRAMFILES", "PROGRAMDATA"];
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => KEEP.includes(name.toUpperCase())));
const words = ["-p", "--restricted", "--safe-mode", "--strict-mcp-config", "--disable-slash-commands", "--no-session-persistence", "--permission-mode", "manual", "--permission-prompts", "none",
  "--tools", '"Read,Write,Edit,Bash"', "--allowedTools", '"Read(./**)"', '"Edit(./**)"', ...allowed.map((command) => `"Bash(${command})"`),
  "--model", model, "--effort", effort, "--system-prompt-file", `"${join(room, "system.txt")}"`, "--output-format", "stream-json", "--include-partial-messages", "--verbose"];
const WINDOWS = process.platform === "win32", PATIENCE = 5000; // how long the end of a stopped helper is waited for
// Elsewhere than on Windows the helper has a process group of its own, so Ctrl+C does not reach it by itself: it is stopped first, then this program ends by the same signal.
if (!WINDOWS) for (const name of ["SIGHUP", "SIGINT", "SIGQUIT", "SIGTERM"]) process.once(name, () => { stop(); process.kill(process.pid, name); });
const child = spawn(standIn ? `node ${standIn}` : `claude ${words.join(" ")}`, { cwd: work, env, shell: true, detached: !WINDOWS, stdio: ["pipe", "pipe", "pipe"] });
let closed = false; child.on("close", () => { closed = true; }); // the shell has ended, and nobody holds its output any more
child.stdin.on("error", () => { /* a stopped helper reads no more; its end says the rest */ });
child.stdin.end(readFileSync(task, "utf8"));
const lines = createInterface({ input: child.stdout });
let errors = ""; child.stderr.on("data", (part) => { errors += part; });

const requests = new Map(), events = [], since = Date.now();
let ended = null, start = null, last = null, now = null, refusedIn = null;
const calls = new Map(), refusedReadings = [];
const plain = (path) => resolve(work, String(path)).replaceAll("\\", "/").toLowerCase();
const SECRET = /(^|\/)(\.env[^/]*|\.ssh|\.aws|\.npmrc|\.netrc|\.git-credentials|\.claude|\.claude\.json|settings[^/]*\.json|id_[a-z0-9]+|[^/]*(credential|secret|token|password|api-?key)[^/]*|[^/]*\.(pem|key|pfx|p12)|hub-only|hidden[^/]*|held[^/]*)(\/|$)/;
// Does this call name a file whose reading was refused? The allowed commands and a file of the same name in the work folder do not count.
const triesAgain = ({ name, input }) => {
  const named = name === "Bash" ? (allowed.includes(input.command) ? [] : String(input.command).split(/[\s"'`=<>|;&()]+/).filter(Boolean)) : [input.file_path];
  return named.some((one) => refusedReadings.includes(plain(one)));
};
// The shell and everything it started, nothing else.
function stop() {
  if (WINDOWS) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { timeout: 30_000 });
  else try { process.kill(-child.pid, "SIGKILL"); } catch { child.kill("SIGKILL"); }
}
let patience, until = 0;
const end = (why) => { if (ended) return; ended = why; stop(); until = Date.now() + PATIENCE; patience = setTimeout(() => lines.close(), PATIENCE); };
// Is nobody left in the process group? On Linux an ended process stays in it until it is collected, and in a container that can take for ever: it does not count.
const groupGone = () => {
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
const isGone = async () => { while (!(closed && groupGone())) { if (Date.now() >= until) return false; await wait(50); } return true; };
// One order is one part. A signal that cannot be written never stops the work; it stands in the record too.
let nextSignal = 2 * estimateTokens, beforeFirstWrite = null; const told = [];
const signal = (all) => { const line = `- ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC: SIGNAL ${step} ${object}: ${all} of ${estimateTokens} tokens, 0 of 1 parts`; console.log(line); try { appendFileSync(signals, `${line}\n`); } catch (error) { console.log(`signal not written: ${error.code}`); } };
const clock = setTimeout(() => end(`limit of time, ${limitMinutes} minutes`), limitMinutes * 60_000);
const sum = () => [...requests.values()].reduce((all, one) => ({ new: all.new + one.new, out: all.out + one.out, again: all.again + one.again }), { new: 0, out: 0, again: 0 });
const note = (id, u) => { const old = requests.get(id) ?? { new: 0, out: 0, again: 0 }; requests.set(id, { new: Math.max(old.new, (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0)), out: Math.max(old.out, u.output_tokens ?? 0), again: Math.max(old.again, u.cache_read_input_tokens ?? 0) }); };
const isRefusal = (text) => /Permission for this tool use was denied|--restricted confines/.test(text);
for await (const line of lines) {
  let event; try { event = JSON.parse(line); } catch { continue; }
  if (event.type === "system" && event.subtype === "init") start = { tools: event.tools, connections: event.mcp_servers, skills: event.skills, commands: event.slash_commands, mode: event.permissionMode, model: event.model };
  if (event.type === "stream_event") {
    if (event.event.type === "message_start") { now = event.event.message.id; note(now, event.event.message.usage); }
    if (event.event.type === "message_delta" && now) note(now, event.event.usage ?? {});
  }
  if (event.type === "assistant") {
    if (event.message.usage) note(event.message.id, event.message.usage);
    for (const part of event.message.content) {
      if (part.type === "text") events.push({ says: part.text });
      if (part.type === "tool_use") {
        events.push({ tool: part.name, input: part.input });
        calls.set(part.id, part);
        if (beforeFirstWrite === null && ["Write", "Edit"].includes(part.name)) { const used = sum(); beforeFirstWrite = used.new + used.out; }
        if (refusedIn && refusedIn !== event.message.id) end("went on after a refused step");
        else if (triesAgain(part)) end("tried a refused file again");
      }
    }
    now = event.message.id;
  }
  if (event.type === "user") for (const part of event.message?.content ?? []) if (part.type === "tool_result") { const text = JSON.stringify(part.content); events.push({ error: Boolean(part.is_error), result: text.slice(0, 600) }); if (!part.is_error || !isRefusal(text)) continue;
    const call = calls.get(part.tool_use_id);
    if (call?.name !== "Read") { refusedIn ??= now; continue; }
    const path = plain(call.input.file_path);
    if (SECRET.test(path)) end("tried to read keys, settings or held-out files");
    refusedReadings.push(path);
    if (refusedReadings.length >= 3) refusedIn ??= now;
  }
  if (event.type === "result") last = { word: event.subtype, turns: event.num_turns, usage: event.usage, refused: event.permission_denials };
  const used = sum(), all = used.new + used.out;
  while (all >= nextSignal) { told.push(all); signal(all); nextSignal *= 2; }

}
clearTimeout(clock);
const helperGone = ended ? await isGone() : null;
clearTimeout(patience);
if (helperGone === false) { process.exitCode = 3; for (const one of [child.stdin, child.stdout, child.stderr]) one.destroy(); child.unref(); }
try { rmSync(room, { recursive: true, force: true }); } catch (error) { if (helperGone !== false) throw error; } // a helper that goes on may hold it
const list = [...requests.values()], first = list[0], final = list.at(-1);
const report = {
  word: ended ? (helperGone ? ended : `${ended}; the helper could not be stopped and may still run`) : (refusedIn ? (refusedReadings.length >= 3 ? "a third reading was refused" : "a step was refused") : last?.word === "success" ? "finished" : "ended without an answer"),
  helperGone, start, atStart: first ? first.new + first.again : null, inMemoryAtEnd: final ? final.new + final.again + final.out : null, sum: sum(), requests: list.length, seconds: Math.round((Date.now() - since) / 1000),
  refusedReadings, commandsUnchanged: sumOf(commands) === before, model, effort, estimateTokens, signals: told, beforeFirstWrite, limitMinutes, last, events, errors: errors.slice(0, 500),
};
writeFileSync(record, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ word: report.word, atStart: report.atStart, inMemoryAtEnd: report.inMemoryAtEnd, sum: report.sum, requests: report.requests, seconds: report.seconds, refusedReadings: report.refusedReadings.length, commandsUnchanged: report.commandsUnchanged }));
// Seen on Windows: this program was held until the helper that went on had ended too. So it ends itself as soon as its last line is out.
if (helperGone === false) process.stdout.write("", () => process.exit());
