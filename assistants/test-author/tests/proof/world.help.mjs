// The made door folder, started but not yet made, in every variant the tests need; and the call of `prove`.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { FILES } from "./fixture.help.mjs";

export const REF = ["reference", "mjs"].join(".");
export const FAULTS = ["faults", "mjs"].join(".");
export const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const NO_FORM = "no fixed form: states, stops and repeats have no places";
export const PROVES = { "error/door/wrong key": "the key is not compared", "cell/door/closed/open": "the spare key is not known" };
export const COUNTS = { dangerous: 2, usual: 10, noticed: 12, reason: 0, question: 0, missed: 0 };
export const FENCE = "```";
const FORM_TEXT = "{ \"objects\": { \"door\": { \"fields\": { \"key\": { \"type\": \"text\" } }, \"states\": [\"open\", \"closed\"], \"conditions\": [], \"actions\": { \"open\": { \"writes\": [] } }, \"errors\": [\"wrong key\", \"no key\"] } } }";
const FORM = JSON.parse(FORM_TEXT);
const PLACES = [["line/M1", "line"], ["line/N1", "line"], ["field/door.key", "field"], ["cell/door/open/open", "cell"], ["cell/door/closed/open", "cell"], ["error/door/wrong key", "error"], ["error/door/no key", "error"]];
const textOf = (name) => FILES[name === REF ? "REF" : name === FAULTS ? "FAULTS" : name];

export const put = (folder, name, value) => {
  const file = join(folder, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value, null, 2) + "\n");
};
export const text = (folder, name) => readFileSync(join(folder, name), "utf8");
export const json = (folder, name) => JSON.parse(text(folder, name));
export const there = (folder, name) => existsSync(join(folder, name));
export const remove = (folder, name) => rmSync(join(folder, name), { recursive: true, force: true });
export const edit = (folder, name, from, to) => {
  const now = text(folder, name);
  if (now.split(from).length !== 2) throw new Error(`not once in ${name}: ${from}`);
  writeFileSync(join(folder, name), now.replace(from, () => to));
};

// The folder as `start` and the writers left it: no cases, no sums, no proof yet.
// form: "door" (the example), "gap" (the word errors left out), "writes" (open writes a log), or "none".
export const started = ({ form = "door" } = {}) => {
  const folder = mkdtempSync(join(tmpdir(), "proof-"));
  for (const name of ["describe.mjs", "door.help.mjs", REF, FAULTS, "kit.mjs", "watch.help.mjs"]) put(folder, name, textOf(name));
  let card = textOf("card.md"), places = PLACES.map(([id, kind]) => ({ id, kind, what: `a case for ${id}` })), cardForm = FORM, gaps = [];
  if (form === "gap") {
    card = card.replace(", \"errors\": [\"wrong key\", \"no key\"] } } }", " } } }");
    cardForm = structuredClone(FORM); delete cardForm.objects.door.errors;
    gaps = ["door: errors not named"];
    places = places.filter((p) => p.kind !== "error").concat([{ id: "gap/door: errors not named", kind: "gap", what: "the errors of door are not named" }]);
    edit(folder, "describe.mjs", "export const places = { \"M1-1\": [\"cell/door/closed/open\"], \"N1-1\": [\"error/door/wrong key\"] };", "export const places = { \"M1-1\": [\"cell/door/closed/open\"] };");
    edit(folder, "describe.mjs", "export const asked = {", "export const notAsked = {");
    edit(folder, FAULTS, "export const proves = { \"error/door/wrong key\": [\"the key is not compared\"], ", "export const proves = { ");
  }
  if (form === "writes") {
    // The action open writes a log: places for stops and the repeat come on top, and all of them are cannot.
    // An action that writes names its key too, else start adds a gap.
    card = card.replace("\"actions\": { \"open\": { \"writes\": [] } }", "\"actions\": { \"open\": { \"writes\": [\"log\"], \"key\": [] } }");
    cardForm = structuredClone(FORM); cardForm.objects.door.actions.open.writes = ["log"]; cardForm.objects.door.actions.open.key = [];
    const at = places.findIndex((p) => p.kind === "error");
    places.splice(at, 0, ...["stop/door/open/log/half", "stop/door/open/log/after"].map((id) => ({ id, kind: "stop", what: `a case for ${id}` })), { id: "repeat/door/open", kind: "repeat", what: "a case for repeat/door/open" });
    edit(folder, "describe.mjs", "export const cannot = {", "export const cannot = { \"stop/door/open/log/half\": \"the door keeps no log\", \"stop/door/open/log/after\": \"the door keeps no log\", \"repeat/door/open\": \"opening twice is the same call\",");
    // The door really writes its log: one write for each call that opens.
    edit(folder, REF, "const need = ", "import { writeFileSync } from \"node:fs\";\nimport { tmpdir } from \"node:os\";\nimport { join } from \"node:path\";\nconst need = ");
    edit(folder, REF, "  return { open: true };", "  writeFileSync(join(tmpdir(), \"door-log-\" + process.pid), key);\n  return { open: true };");
  }
  if (form === "none") {
    // The card of the fixture has CRLF line ends, so the form is found by its fences.
    card = card.replace(new RegExp(`${FENCE}json form[^]*?${FENCE}`), "None.");
    cardForm = null;
    places = places.filter((p) => p.kind === "line");
    for (const word of ["places", "cannot", "asked"]) edit(folder, "describe.mjs", `export const ${word} = {`, `export const no${word} = {`);
    edit(folder, FAULTS, /export const proves = .*\n/.exec(textOf(FAULTS))[0], "");
  }
  put(folder, "card.md", card);
  put(folder, "order.json", { sha256: sha(card), orderedBy: "the planner", answerTo: "the builder", reader: "reader-b" });
  put(folder, "card.json", { sha256: sha(card), lines: [{ id: "M1", text: "A good key opens a closed door." }, { id: "N1", text: "A key for another door opens it." }],
    interface: "`import { open } from \"<SUBJECT>\"`. `open(state, key)` gives `{ open: true }` or throws `wrong key` or `no key`.", form: cardForm, gaps, vague: [] });
  put(folder, "places.json", { card: sha(card), places });
  return folder;
};
export const inStarted = (look, given) => { const folder = started(given); try { return look(folder); } finally { rmSync(folder, { recursive: true, force: true }); } };

// The command is called as from a shell: the test runner of these tests is not its parent.
const SHELL_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== "NODE_TEST_CONTEXT"));
// node <SUBJECT> prove <folder> [--short]
export const prove = (folder, ...more) => {
  const run = spawnSync(process.execPath, [resolve(process.env.SUBJECT), "prove", folder, ...more], { encoding: "utf8", timeout: 900000, env: SHELL_ENV });
  const out = (run.stdout ?? "").trimEnd(), lines = out.split(/\r?\n/);
  return { code: run.status, out, lines, word: lines[lines.length - 1]?.trim(), err: (run.stderr ?? "").trim() };
};
// The answer in short: the word, the code, the verdict of proof.json (or "none"), and whether a problem begins with the text.
export const verdict = (folder) => (there(folder, "proof.json") ? json(folder, "proof.json").verdict : "none");
export const problem = (folder, begins) => (there(folder, "proof.json") ? json(folder, "proof.json").problems.some((p) => p.startsWith(begins)) : false);
export const shown = (run, begins) => run.lines.some((line) => line.replace(/^- /, "").startsWith(begins));
export const files = (folder) => readdirSync(folder).sort();
