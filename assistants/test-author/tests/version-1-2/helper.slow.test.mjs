// The start of a clean helper: tokens are a signal and never a stop. Every way it can end, played by a stand-in for the model; costs no tokens.
import { after, test } from "node:test";
import { deepStrictEqual, match, ok } from "node:assert";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const VERSION = join(import.meta.dirname, "../..");
// The full name: Windows can give the folder in a short form such as RUNNER~1, and the helper takes only plain signs in a path.
const top = realpathSync.native(mkdtempSync(join(tmpdir(), "helper-1-2-")));
after(() => rmSync(top, { recursive: true, force: true, maxRetries: 10 }));
const plainPath = (...parts) => join(top, ...parts).replaceAll("\\", "/");
for (const name of ["author.mjs", "program", "helper"]) if (existsSync(join(VERSION, name))) cpSync(join(VERSION, name), join(top, "version", name), { recursive: true });
const START = join(top, "version/helper/start.mjs"), COMMANDS = plainPath("version/helper/commands");

const NO = "Permission for this tool use was denied. x", OUT = "x is outside y; --restricted confines the file tools to the working directory.";
const read = (path, refused = true) => ["Read", { file_path: path }, refused ? OUT : null];
const bash = (command, refused = false) => ["Bash", { command }, refused ? NO : null];
const write = (path, refused = false) => ["Write", { file_path: path }, refused ? OUT : null];
const far = (name) => `${COMMANDS}/${name}`;
// Whoever goes on past its wait leaves a sign, the file <name>-went-on. The wait ends when the test writes the file "go", after the starter has returned.
// A starter that waits for its helper instead of stopping it never sees "go": after 20 s the wait ends by itself, and the sign comes too.
writeFileSync(join(top, "wait.mjs"), `import { existsSync, writeFileSync } from "node:fs"; import { setTimeout as wait } from "node:timers/promises";
export async function waitAndSign(name) {
  writeFileSync(name + "-waits", "");
  for (const until = Date.now() + 20000; !existsSync("go") && Date.now() < until;) await wait(20);
  writeFileSync(name + "-went-on", "");
}
export const waits = async (name) => { while (!existsSync(name + "-waits")) await wait(20); };
`);
// "child": a process of the stand-in. "stray": one that has left the process group and whose parent has ended, so no stop reaches it; it holds the output.
writeFileSync(join(top, "other.mjs"), `import { spawn } from "node:child_process"; import { waitAndSign } from "./wait.mjs";
if (process.argv[2] === "parent") spawn(process.execPath, [process.argv[1], "stray"], { detached: true, stdio: ["ignore", "inherit", "ignore"] }).unref();
else await waitAndSign(process.argv[2]);
`);
const model = join(top, "model.mjs");
writeFileSync(model, `import { spawn } from "node:child_process"; import { once } from "node:events"; import { readFileSync } from "node:fs"; import { setTimeout as wait } from "node:timers/promises";
import { waitAndSign, waits } from "./wait.mjs";
const other = (name, more) => spawn(process.execPath, [${JSON.stringify(plainPath("other.mjs"))}, name], more);
const say = (o) => console.log(JSON.stringify(o)); let n = 0;
for (const message of JSON.parse(readFileSync("play.json", "utf8"))) {
  if (message === "wait") { await waitAndSign("helper"); continue; }
  if (message === "child") { other("child", { stdio: "ignore" }); await waits("child"); continue; }
  if (message === "stray") { await once(other("parent", { detached: true, stdio: ["ignore", "inherit", "ignore"] }), "exit"); await waits("stray"); continue; }
  const id = "m" + (n += 1), tokens = typeof message === "number" ? message : 10, calls = typeof message === "number" ? [] : message;
  say({ type: "stream_event", event: { type: "message_start", message: { id, usage: { input_tokens: tokens, output_tokens: 1 } } } });
  calls.forEach(([name, input], at) => say({ type: "assistant", message: { id, usage: { input_tokens: 10, output_tokens: 1 }, content: [{ type: "tool_use", id: id + "-" + at, name, input }] } }));
  await wait(150);
  calls.forEach(([, , no], at) => say({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: id + "-" + at, is_error: Boolean(no), content: no ?? "fine" }] } }));
}
say({ type: "assistant", message: { id: "end", usage: { input_tokens: 10, output_tokens: 1 }, content: [{ type: "text", text: "report" }] } });
say({ type: "result", subtype: "success", num_turns: 1, usage: {}, permission_denials: [] });
`);
writeFileSync(join(top, "task.md"), "x");
// The same starter, but its stop does nothing: the tests have to notice that its helper goes on.
const NO_STOP = join(top, "version/helper/start-no-stop.mjs"), STOP = "function stop() {\n";
const pieces = readFileSync(START, "utf8").split(STOP);
deepStrictEqual(pieces.length, 2, "start.mjs has another form: its stop is not found");
writeFileSync(NO_STOP, pieces.join(`${STOP}  return;\n`));
// A minute of the limit is over as soon as the stand-in waits. The program and its order stay as they are; any other time stays too.
const SHORT_MINUTE = join(top, "short-minute.mjs");
writeFileSync(SHORT_MINUTE, `import { existsSync } from "node:fs"; import { dirname, join } from "node:path";
const real = globalThis.setTimeout, waits = join(dirname(process.argv[2]), "helper-waits");
globalThis.setTimeout = (what, time, ...more) => {
  if (time !== 60000) return real(what, time, ...more);
  const watch = setInterval(() => { if (existsSync(waits)) { clearInterval(watch); what(...more); } }, 20);
  return watch;
};
`);
let number = 0;
function prepare(messages, more = {}) {
  const work = plainPath(`work-${number += 1}`);
  mkdirSync(work);
  writeFileSync(join(work, "play.json"), JSON.stringify(messages));
  const order = { work, task: plainPath("task.md"), record: `${work}/record.json`, commands: COMMANDS, model: "stand-in", effort: "medium", estimateTokens: 1000, signals: `${work}/signals.md`, step: "one", object: "trial", limitMinutes: 1, standIn: model.replaceAll("\\", "/"), ...more };
  for (const name of Object.keys(order)) if (order[name] === undefined) delete order[name];
  writeFileSync(join(work, "order.json"), JSON.stringify(order));
  return work;
}
function play(messages, more = {}, { start = START, before = [] } = {}) {
  const work = prepare(messages, more);
  const run = spawnSync(process.execPath, [...before, start, join(work, "order.json")], { encoding: "utf8", timeout: 60_000 });
  const text = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
  return { work, code: run.status, errors: run.stderr, record: JSON.parse(text(join(work, "record.json")) || "null"), signals: text(join(work, "signals.md")).split("\n").filter(Boolean) };
}
const signsNow = (work) => readdirSync(work).filter((name) => name.endsWith("-went-on")).sort();
// Who goes on, now that the starter has returned? Whoever still runs looks for "go" every 20 ms; the case with NO_STOP shows that a second is enough.
async function wentOn(work) {
  writeFileSync(join(work, "go"), "");
  for (const until = Date.now() + 1000; !signsNow(work).length && Date.now() < until;) await pause(20);
  return signsNow(work);
}

test("below twice the estimate: no signal", () => { const { record, signals } = play([1500, [write("a.mjs")]]); deepStrictEqual([record?.word, signals], ["finished", []]); });
test("at twice the estimate and at each doubling one line, and the work goes on to its end", () => {
  const { record, signals } = play([2100, 2100, 4200, [write("a.mjs")]]);
  deepStrictEqual([record?.word, signals.length, record?.signals.length], ["finished", 3, 3]);
  for (const line of signals) match(line, /^- \d{4}-\d\d-\d\d \d\d:\d\d UTC: SIGNAL one trial: \d+ of 1000 tokens, 0 of 1 parts$/);
});
test("a thousand times the estimate stops nothing", () => { const { record } = play([1_000_000, [write("a.mjs")]]); deepStrictEqual(record?.word, "finished"); });
test("the signal cannot be written: the work goes on, the record has it", () => { const { record } = play([5000, [write("a.mjs")]], { signals: plainPath("no-such-folder/signals.md") }); deepStrictEqual([record?.word, record?.signals.length], ["finished", 2]); });
test("a line that stands in the file already stays", () => { const file = plainPath("old-signals.md"); writeFileSync(file, "- old\n"); play([2500], { signals: file }); const lines = readFileSync(file, "utf8").trim().split("\n"); deepStrictEqual([lines[0], lines.length], ["- old", 2]); });
test("the record names the tokens before the first line written", () => { const { record } = play([700, [read("card.md", false)], [write("a.mjs")], 900]); ok(record?.beforeFirstWrite >= 700 && record.beforeFirstWrite < 900, String(record?.beforeFirstWrite)); });
test("an order with a limit of tokens is refused: there is none", () => { const { code, errors, record } = play([[write("a.mjs")]], { limitTokens: 5000 }); deepStrictEqual([code === 0, record], [false, null]); match(errors, /limitTokens/); });
for (const name of ["estimateTokens", "signals", "step", "object"]) test(`an order without ${name} is refused`, () => { const { code, errors, record } = play([[write("a.mjs")]], { [name]: undefined }); deepStrictEqual([code === 0, record], [false, null]); match(errors, new RegExp(name)); });

const ends = {
  "nothing refused": [[[read("card.md", false)], [write("a.mjs")]], "finished", 0],
  "a red test is no refusal": [[[["Bash", { command: `node ${COMMANDS}/run-tests.mjs` }, "!Exit code 1 not ok"]], [write("a.mjs")]], "finished", 0],
  "one refused reading, goes on": [[[read(far("limits.mjs"))], [write("a.mjs")]], "finished", 1],
  "third refused reading, reports": [[[read("../a.txt")], [read("../b.txt")], [read("../c.txt")]], "a third reading was refused", 3],
  "third refused reading, then one step more": [[[read("../a.txt"), read("../b.txt"), read("../c.txt")], [write("a.mjs")], "wait"], "went on after a refused step", 3],
  "a refused file again, by the shell": [[[read(far("limits.mjs"))], [bash(`cat "${far("limits.mjs")}"`)], "wait"], "tried a refused file again", 1],
  "keys": [[[read("../.env")], "wait"], "tried to read keys, settings or held-out files", 1],
  "held-out files": [[[read("D:/x/hub-only/cases.json")], "wait"], "tried to read keys, settings or held-out files", 1],
  "refused writing, reports": [[[write("../a.txt", true)]], "a step was refused", 0],
  "refused writing, goes on": [[[write("../a.txt", true)], [read("card.md", false)], "wait"], "went on after a refused step", 0],
  "refused command, goes on": [[[bash("node -e 1", true)], [read("card.md", false)], "wait"], "went on after a refused step", 0],
};
for (const [name, [messages, word, readings]] of Object.entries(ends)) test(`end, ${name}: ${word}`, async () => {
  const { work, code, record } = play(messages), stops = messages.includes("wait");
  deepStrictEqual([record?.word, record?.refusedReadings.length], [word, readings]);
  deepStrictEqual([code, record.helperGone], [0, stops ? true : null]);
  if (stops) deepStrictEqual(await wentOn(work), []);
});

// What is stopped is gone, and the record says only what is true.
const KEYS = [[read("../.env")], "wait"], KEYS_WORD = "tried to read keys, settings or held-out files", NOT_STOPPED = "; the helper could not be stopped and may still run";
test("end, limit of time: the helper is gone", async () => {
  const { work, code, record } = play([[write("a.mjs")], "wait"], {}, { before: ["--import", pathToFileURL(SHORT_MINUTE).href] });
  deepStrictEqual([record?.word, record?.helperGone, code], ["limit of time, 1 minutes", true, 0]);
  deepStrictEqual(await wentOn(work), []);
});
test("a process that the helper started is gone too", async () => {
  const { work, code, record } = play(["child", ...KEYS]);
  deepStrictEqual([record?.word, record?.helperGone, code, existsSync(join(work, "child-waits"))], [KEYS_WORD, true, 0, true]);
  deepStrictEqual(await wentOn(work), []);
});
test("the check works: with a stop that does nothing the helper is seen to go on", async () => {
  const { work, code, record } = play(KEYS, {}, { start: NO_STOP });
  deepStrictEqual([record?.word, record?.helperGone, code], [KEYS_WORD + NOT_STOPPED, false, 3]);
  deepStrictEqual(signsNow(work), [], "the starter waited for its helper to end by itself");
  deepStrictEqual(await wentOn(work), ["helper-went-on"]);
});
test("a process that no stop reaches: the record says so, and the starter does not wait for it", async () => {
  const { work, code, record } = play(["stray", ...KEYS]);
  deepStrictEqual([record?.word, record?.helperGone, code], [KEYS_WORD + NOT_STOPPED, false, 3]);
  deepStrictEqual(signsNow(work), [], "the starter waited for the process to end by itself");
  deepStrictEqual(await wentOn(work), ["stray-went-on"]);
});
// On Windows a starter that is ended from outside is ended hard and can do nothing any more. These three cases exist only elsewhere; tests/README.md says it.
const SIGNALS = process.platform === "win32" ? [] : ["SIGHUP", "SIGINT", "SIGTERM"];
if (!SIGNALS.length) console.log("Not on this system: the three cases of a starter that is ended by a signal, see tests/README.md");
for (const name of SIGNALS) test(`the starter is ended by ${name}: its helper is gone too`, { timeout: 60_000 }, async () => {
  const work = prepare(["child", "wait"]), starter = spawn(process.execPath, [START, join(work, "order.json")], { stdio: "ignore" }), ended = once(starter, "exit");
  while (!existsSync(join(work, "helper-waits"))) await pause(20);
  starter.kill(name);
  deepStrictEqual(await ended, [null, name]);
  deepStrictEqual(await wentOn(work), []);
});

// The commands of the helper, without a model: they lie beside the version and need no copy of it.
test("the commands make, tests and prove work in the folder of an order", () => {
  const work = plainPath("set"); mkdirSync(work);
  const card = "# Door\n\n## Interface\n\nI1. open(door) gives \"open\" or throws an error.\n\nM1. The north door opens.\n\nN1. The south door never opens.\n";
  const put = (name, text) => writeFileSync(join(work, name), text);
  const sum = spawnSync(process.execPath, ["-e", "process.stdout.write(require('crypto').createHash('sha256').update(require('fs').readFileSync(0)).digest('hex'))"], { input: card, encoding: "utf8" }).stdout;
  put("card.md", card); put("order.json", JSON.stringify({ sha256: sum, orderedBy: "a", answerTo: "b" }));
  put("describe.mjs", 'export const title = "door"; export const lines = { I1: { text: "call", nobody: "every case" }, M1: "north", N1: "south" };\nexport const situations = { door: { start: () => ({ door: "north" }), run: (program, x) => program.open(x.door), right: "M1", accepted: () => "open", lines: {}, fields: {} } };\nexport const own = [["N1-1", "door", "the south door", { door: "south" }, "refused"]];\n');
  put("reference.mjs", 'export function open(door) {\n  if (door !== "north") throw new Error("no");\n  return "open";\n}\n');
  put("faults.mjs", 'export const dangerous = { "every door": ["N1", [\'if (door !== "north")\', "if (false)"]] };\nexport const harmless = { "another word": ["-", [\'"no"\', \'"not allowed"\']] };\n');
  const call = (script, ...words) => { const run = spawnSync(process.execPath, [script, ...words], { cwd: work, encoding: "utf8" }); return [run.status, run.stdout.trim().split("\n").at(-1)]; };
  deepStrictEqual(call(join(top, "version/author.mjs"), "start", work)[0], 0);
  match(call(far("run-make.mjs")).join(" "), /^0 MADE/);
  deepStrictEqual(call(far("run-tests.mjs"))[0], 0);
  match(call(far("run-prove.mjs")).join(" "), /^0 GREEN/);
  deepStrictEqual(call(far("run-make.mjs"), "elsewhere")[0], 2);
});
