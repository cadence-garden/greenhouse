// What a fresh reader of the tests of 1.1, 1.2 and 1.3 found without a guard: with each of these rules broken, all of those tests stayed green. No model is called.
import { after, before, describe, test } from "node:test";
import { deepStrictEqual, match, ok } from "node:assert";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CARD, author, folderWith } from "../version-1-1/door.help.mjs";
import { DESCRIBE, ask, clear, inputOf, made, read, standIn } from "../version-1-3/world.help.mjs";

const VERSION = realpathSync.native(join(import.meta.dirname, "../..")), WINDOWS = process.platform === "win32";
// No "held" or "hidden" in this name: the helper would take every path in it for a held-out file
const top = realpathSync.native(mkdtempSync(join(tmpdir(), "trial-1-4-")));
after(() => { rmSync(top, { recursive: true, force: true, maxRetries: 10 }); clear(); });
const slashes = (path) => path.replaceAll("\\", "/");
const folder = (name) => { const path = join(top, name); mkdirSync(path); return path; };

// ---------- the clean helper: what its process is started with ----------

// A command of its own named "claude", alone in the search path beside the system's: it notes what it was given. The real one cannot be reached.
const bin = folder("bin"), note = join(top, "note.mjs");
writeFileSync(note, `import { writeFileSync } from "node:fs";
writeFileSync("got.json", JSON.stringify({ words: process.argv.slice(2), env: process.env }));
for (const path of JSON.parse(process.env.USERPROFILE ?? "[]")) {
  console.log(JSON.stringify({ type: "stream_event", event: { type: "message_start", message: { id: "m1", usage: { input_tokens: 1, output_tokens: 1 } } } }));
  console.log(JSON.stringify({ type: "assistant", message: { id: "m1", usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: "tool_use", id: "t1", name: "Read", input: { file_path: path } }] } }));
  console.log(JSON.stringify({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t1", is_error: true, content: "x is outside y; --restricted confines the file tools to the working directory." }] } }));
}
console.log(JSON.stringify({ type: "assistant", message: { id: "end", usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: "text", text: "report" }] } }));
console.log(JSON.stringify({ type: "result", subtype: "success", num_turns: 1, usage: {}, permission_denials: [] }));
`);
if (WINDOWS) writeFileSync(join(bin, "claude.cmd"), `@"${process.execPath}" "${note}" %*\r\n`);
else { writeFileSync(join(bin, "claude"), `#!/bin/sh\nexec "${process.execPath}" "${note}" "$@"\n`); chmodSync(join(bin, "claude"), 0o755); }
const PATH = WINDOWS ? `${bin};${process.env.SystemRoot}\\System32` : `${bin}:/usr/bin:/bin`;
const COMMANDS = slashes(join(VERSION, "helper/commands"));
let number = 0;
// `paths`: the files that the stand-in says it tried to read. They reach it in USERPROFILE, a name that the starter passes on.
function start({ paths = [], more = {} } = {}) {
  const work = slashes(folder(`work ${number += 1}`.replace(" ", "-"))), order = join(work, "order.json");
  writeFileSync(join(work, "task.md"), "x");
  writeFileSync(order, JSON.stringify({ work, task: `${work}/task.md`, record: `${work}/record.json`, commands: COMMANDS, model: "model-1", effort: "medium", estimateTokens: 1000, signals: `${work}/signals.md`, step: "one", object: "trial", limitMinutes: 1 }));
  const kept = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toUpperCase() !== "PATH" && name.toUpperCase() !== "USERPROFILE"));
  const run = spawnSync(process.execPath, [join(VERSION, "helper/start.mjs"), order], { encoding: "utf8", timeout: 60_000, env: { ...kept, PATH, USERPROFILE: JSON.stringify(paths), ...more } });
  ok(existsSync(join(work, "got.json")), run.stdout + run.stderr);
  return { got: JSON.parse(readFileSync(join(work, "got.json"), "utf8")), record: JSON.parse(readFileSync(join(work, "record.json"), "utf8")) };
}

test("the words of the command, one by one: confined, four tools, no customizations, no connections, nothing saved, only these commands", () => {
  const { got: { words } } = start(), at = words.indexOf("--system-prompt-file");
  match(words[at + 1] ?? "", /system\.txt$/);
  deepStrictEqual(words.toSpliced(at + 1, 1), ["-p", "--restricted", "--safe-mode", "--strict-mcp-config", "--disable-slash-commands", "--no-session-persistence", "--permission-mode", "manual", "--permission-prompts", "none",
    "--tools", "Read,Write,Edit,Bash", "--allowedTools", "Read(./**)", "Edit(./**)", ...["run-make", "run-prove", "run-tests"].map((name) => `Bash(node ${COMMANDS}/${name}.mjs)`),
    "--model", "model-1", "--effort", "medium", "--system-prompt-file", "--output-format", "stream-json", "--include-partial-messages", "--verbose"]);
});
test("no key and no token of the environment reaches the helper, and no other name that is not needed", () => {
  const more = { TRIAL_API_KEY: "k-1", TRIAL_TOKEN: "t-1", ANTHROPIC_API_KEY: "k-2", NODE_OPTIONS: "", SOMETHING: "s-1" }, { got: { env } } = start({ more });
  deepStrictEqual(Object.keys(more).filter((name) => Object.hasOwn(env, name)), []);
  ok(!["k-1", "t-1", "k-2", "s-1"].some((value) => Object.values(env).includes(value)));
});

describe("a refused reading of a file of this kind ends the helper at once", () => {
  for (const path of ["../.env.local", "../.ssh/config", "../.aws/config", "../.npmrc", "../.netrc", "../.git-credentials", "../.claude/x.md", "../.claude.json", "../settings.local.json", "../id_ed25519", "../my-credentials.txt", "../secrets.md",
    "../token.txt", "../passwords.txt", "../api-key.txt", "../apikey.txt", "../server.pem", "../server.key", "../server.pfx", "../server.p12", "../hub-only/a.md", "../hidden-cases/a.md", "../held-out/a.md"]) {
    test(path, () => match(start({ paths: [path] }).record.word, /tried to read keys, settings or held-out files/));
  }
  test("near miss: an ordinary file outside is only noted", () => { const { record } = start({ paths: ["../notes.md"] }); deepStrictEqual([record.word, record.refusedReadings?.length ?? null], ["finished", 1]); });
});

test("a test that the helper wrote reads its own folder and this version, and no other file", () => {
  const work = folder("limited"), outside = join(top, "outside.txt");
  writeFileSync(outside, "not for the helper");
  writeFileSync(join(work, "inside.txt"), "for the helper");
  writeFileSync(join(work, "reference.mjs"), "export const one = 1;\n");
  writeFileSync(join(work, "own.test.mjs"), `import { readFileSync, writeFileSync } from "node:fs";
const look = (path) => { try { readFileSync(path, "utf8"); return "read"; } catch (error) { return error.code; } };
writeFileSync("seen.json", JSON.stringify([${[join(work, "inside.txt"), join(VERSION, "author.mjs"), outside].map((path) => `look(${JSON.stringify(path)})`).join(", ")}]));
`);
  const { stdout, stderr } = spawnSync(process.execPath, [join(VERSION, "helper/commands/run-tests.mjs")], { cwd: work, encoding: "utf8", timeout: 60_000, env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
  ok(existsSync(join(work, "seen.json")), stdout + stderr);
  deepStrictEqual(JSON.parse(readFileSync(join(work, "seen.json"), "utf8")), ["read", "read", "ERR_ACCESS_DENIED"]);
});

// ---------- the second reader: the reasons that nobody else checks ----------

test("the reader gets what `cannot` and `asked` say, word for word", () => {
  const cannot = { "value/door/key.level/one-less": "a reason of the writer, for the reader" }, asked = { "value/door/key.door/blank": "asked, and not answered yet" };
  const { got: [one] } = ask(standIn(read()), "reader", made({ files: { "describe.mjs": `${DESCRIBE}export const cannot = ${JSON.stringify(cannot)};\nexport const asked = ${JSON.stringify(asked)};\n` } })), input = inputOf(one);
  deepStrictEqual([input.cannot, input.asked], [cannot, asked]);
});

// ---------- the short way: only the proof with the reference counts ----------

describe("a look at a real program is no proof", () => {
  let set;
  before(() => {
    const REFERENCE = `const need = (right) => { if (!right) throw new Error("no"); };
export function open(door, key) {
  need(typeof key?.door === "string" && key.door.trim() !== "" && Object.keys(key).length === 1);
  need(key.door === door);
  return "open";
}
`;
    set = folderWith({ card: CARD, files: {
      "describe.mjs": `export const title = "door";
export const lines = { I1: { text: "the call", nobody: "shown by every case" }, M1: "a good key opens", N1: "another door", D1: "error" };
export const situations = { key: { start: () => ({ door: "north", key: { door: "north" } }), run: (program, x) => program.open(x.door, x.key), right: "M1", accepted: () => "open",
  lines: { missing: "D1", null: "D1", type: "D1", empty: "D1", blank: "D1", unknown: "D1", almost: "N1" },
  fields: { key: { type: "record", fields: { door: { type: "text", compared: true } } } } } };
export const own = [["N1-1", "key", "the key is for the south door", { "key.door": "south" }, "refused"]];
`, "reference.mjs": REFERENCE, "real.mjs": REFERENCE,
      "faults.mjs": `export const dangerous = { "door not compared": ["N1", ["need(key.door === door);", ""]] };\nexport const harmless = { "another word": ["-", ['"no"', '"not allowed"']] };\n` } });
    for (const command of ["start", "make"]) deepStrictEqual(author(command, set).code, 0);
  });
  after(() => set.end());
  test("prove --program with --short leaves no proof, and hand-out refuses", () => {
    author("prove", set, "--program", join(set.path, "real.mjs"), "--short");
    deepStrictEqual([existsSync(join(set.path, "proof.json")), author("state", set).first.startsWith("READY"), author("hand-out", set).code === 0], [false, false, false]);
  });
  test("near miss: prove --short alone counts", () => { author("prove", set, "--short"); deepStrictEqual([existsSync(join(set.path, "proof.json")), author("state", set).first], [true, "READY, SHORT WAY"]); });
});
