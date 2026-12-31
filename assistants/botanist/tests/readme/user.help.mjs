// Somebody who has only the README: takes its examples, its lists of fields and its commands word for word, and has the command read them.
// SUBJECT is the README. The programs lie in program/ beside it; PROGRAM names another folder. No model is reached: `main` gets the real
// chain with a stand-in for the call.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ACTS, GOOD, NODES, act, entry, sum } from "./shapes.help.mjs";
import { inFirstOrder } from "../first-order.help.mjs";

export const README = readFileSync(resolve(process.env.SUBJECT), "utf8").replaceAll("\r\n", "\n");
const PROGRAM = resolve(process.env.PROGRAM ?? join(dirname(resolve(process.env.SUBJECT)), "program"));
const load = (path) => import(pathToFileURL(path));
const { main } = await load(join(PROGRAM, "botanist.mjs"));
const { chain } = await load(join(PROGRAM, "chain", "index.mjs"));

// ---------- reading the README ----------
// A block of code belongs to the last file named in backticks in the text before it: { name, text }.
export const blocks = [];
{
  let before = "";
  let open = null;
  for (const line of README.split("\n")) {
    const fence = /^(\s*)```/.exec(line);
    if (open && fence) {
      blocks.push({ name: open.name, text: open.lines.join("\n") });
      open = null;
      before = "";
    } else if (open) open.lines.push(line.slice(Math.min(open.indent, /^\s*/.exec(line)[0].length)));
    else if (fence) open = { indent: fence[1].length, lines: [], name: [...before.matchAll(/`([\w./-]+\.(?:json|md))`/g)].at(-1)?.[1] };
    else before += `\n${line}`;
  }
}
export const example = (name) => blocks.find((one) => one.name && basename(one.name) === name);
export function exampleValue(name) {
  const found = example(name);
  if (!found) throw new Error(`the README has no example ${name}`);
  return JSON.parse(found.text);
}
// The second cell of the table row that begins with this name.
export function cell(name) {
  const row = README.split("\n").map((line) => line.trim().split("|")).find((cells) => cells[1]?.includes(`\`${name}\``));
  if (!row) throw new Error(`the README has no row for ${name}`);
  return row[2];
}
export const inTicks = (text) => /`([^`]+)`/.exec(text)?.[1];
export function namesIn(text) {
  const found = /`\{([\w, ]+)\}`/.exec(text)?.[1];
  if (!found) throw new Error("the README names no fields here");
  return found.split(",").map((name) => name.trim());
}
// The record with exactly the fields that the README names; a name nobody knows is a fault of the README.
export const only = (names, values) => Object.fromEntries(names.map((name) => {
  if (!Object.hasOwn(values, name)) throw new Error(`the README names the unknown field ${name}`);
  return [name, values[name]];
}));
export function lineWith(words) {
  const found = README.split("\n").find((line) => line.includes(words));
  if (!found) throw new Error(`the README does not say: ${words}`);
  return found;
}

// ---------- the stand-in for the model ----------
const SAVE_IN = /^(When (.+) (\w+)), (\w+) (the [\w ]+) in ([\w/.-]+)$/;
const acts = GOOD.acts;
GOOD.acts = (question) => {
  const { words } = question.duty;
  const found = SAVE_IN.exec(words);
  if (found) {
    const [, trigger, thing, happens, does, what, where] = found;
    ACTS[words] = [act([trigger], `${does} ${what} in ${where}`, "write", [thing, what, where], [where], [happens, does])];
  }
  return acts(question);
};
const intent = GOOD.intent;
GOOD.intent = (question) => {
  const answer = intent(question);
  const textOf = new Map(question.passages.map(({ ref, text }) => [ref, text]));
  return { ...answer, reading: answer.reading.map((one) => (/ is withdrawn\.$/.test(textOf.get(one.ref)) ? entry(one.ref, "context", one.words) : one)) };
};

// ---------- the project of the user ----------
export class User {
  constructor() { this.root = mkdtempSync(join(tmpdir(), "botanist-readme-")); }
  end() { rmSync(this.root, { recursive: true, force: true, maxRetries: 5 }); }
  put(name, value) {
    const text = typeof value === "string" ? value : JSON.stringify(value);
    mkdirSync(dirname(join(this.root, name)), { recursive: true });
    writeFileSync(join(this.root, name), text);
    return { path: name, sha256: sum(text) };
  }
  read(name) { return readFileSync(join(this.root, name), "utf8"); }
  has(name) { return existsSync(join(this.root, name)); }
  // silent: the first call of the model ends without an answer.
  async run(silent, ...argv) {
    const out = [];
    const err = [];
    let asked = 0;
    const call = async (given) => {
      asked += 1;
      if (silent) throw new Error("usage limit reached");
      const { ask, ...question } = JSON.parse(inFirstOrder(given).prompt);
      return { text: JSON.stringify(GOOD[Object.keys(NODES).find((name) => NODES[name].text === ask)](question)), usage: { input_tokens: 1, output_tokens: 1 } };
    };
    const code = await main({ argv, root: this.root, now: "2026-12-28T09:30:00.000Z", out: (line) => out.push(line), err: (line) => err.push(line), chain: (given) => chain({ ...given, call }) });
    return { code, out, err, asked };
  }
}
export const asUser = (run) => async () => { const user = new User(); try { return await run(user); } finally { user.end(); } };

// The whole ticket for an order, field for field as the block `request` writes it. The README shows only the fields that the Botanist reads.
export function ticketOf({ requestId, goalId, original, source, revision, outcome, criteria, exclusions, authority, scope, returnRoute, maxHandoffs, options, ...more }, route) {
  // The block refuses a grant or a deny with a field missing or too many, so a README that lists them wrongly is noticed here too.
  for (const entry of [...(more.grants ?? []), ...(more.denies ?? [])]) if (Object.keys(entry).sort().join(" ") !== "action id source target") throw new Error("a grant or a deny has other fields than id, action, target and source");
  const from = `${source}@${revision}`;
  const chosen = options.find((option) => option.route === route);
  const intent = {
    originalReference: { ref: from, sha256: sum(original) }, objective: outcome, constraintsVerbatim: criteria, nonGoals: exclusions, verificationRequired: criteria,
    authorityEnvelope: [{ item: authority, source: from }], decisionLevel: { level: "strict" }, notGranted: exclusions, ambiguities: [],
  };
  return { requestId, correlationId: goalId, recipient: chosen.recipient, scope, outcome, criteria, authority, returnRoute, intent, workOrder: { revision, sourceDigest: "3".repeat(64), maxHandoffs, ...chosen, ...more } };
}
