// The start of a clean helper: tokens are a signal and never a stop. Every way it can end, played by a stand-in for the model; costs no tokens.
import { after, test } from "node:test";
import { deepStrictEqual, match, ok } from "node:assert";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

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
const model = join(top, "model.mjs");
writeFileSync(model, `import { readFileSync } from "node:fs"; import { setTimeout as wait } from "node:timers/promises";
const say = (o) => console.log(JSON.stringify(o)); let n = 0;
for (const message of JSON.parse(readFileSync("play.json", "utf8"))) {
  if (message === "wait") { await wait(20000); continue; }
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
let number = 0;
function play(messages, more = {}) {
  const work = plainPath(`work-${number += 1}`);
  mkdirSync(work);
  writeFileSync(join(work, "play.json"), JSON.stringify(messages));
  const order = { work, task: plainPath("task.md"), record: `${work}/record.json`, commands: COMMANDS, model: "stand-in", effort: "medium", estimateTokens: 1000, signals: `${work}/signals.md`, step: "one", object: "trial", limitMinutes: 1, standIn: model.replaceAll("\\", "/"), ...more };
  for (const name of Object.keys(order)) if (order[name] === undefined) delete order[name];
  writeFileSync(join(work, "order.json"), JSON.stringify(order));
  const run = spawnSync(process.execPath, [START, join(work, "order.json")], { encoding: "utf8" });
  const text = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
  return { code: run.status, errors: run.stderr, record: JSON.parse(text(join(work, "record.json")) || "null"), signals: text(join(work, "signals.md")).split("\n").filter(Boolean) };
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
for (const [name, [messages, word, readings]] of Object.entries(ends)) test(`end, ${name}: ${word}`, () => { const { record } = play(messages); deepStrictEqual([record?.word, record?.refusedReadings.length], [word, readings]); });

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
