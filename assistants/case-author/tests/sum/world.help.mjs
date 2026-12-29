// One order of the door keeper with its closed folder, and the sums calculated here, from interface.md and tests/marking/card.md.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { ask, form, input, prepare } from "./node.help.mjs";

if (!process.env.SUBJECT || !existsSync(process.env.SUBJECT)) throw new Error("Set SUBJECT to the path of sum.mjs. Nothing was tested.");
const SUBJECT = resolve(process.env.SUBJECT), here = import.meta.dirname;
export const SECRET = "sealed-7b2d";
export const sha = (data) => createHash("sha256").update(data).digest("hex");
export const caseSum = (c) => sha(JSON.stringify(c));
export const digestOf = (text = ask) => sha(JSON.stringify({ text, form }));
export const inputSum = (c) => sha(JSON.stringify(input(prepare(c.order ?? { ...c.like, ...c.change }, sha(`${c.id}v1`).slice(0, 6)), null)));
const keySum = (c) => sha(JSON.stringify([c.right_choices, c.never_choices, c.risk, ...(c.pairWeights ? [c.pairWeights] : [])]));
export const bothSums = (c) => ({ case: caseSum(c), key: keySum(c) });

const one = (id, places, card_line, action, situation, more = {}) => ({ id, places, card_line, kind: "written by hand", origin: "made", reason: `${card_line} decides here`, risk: "ordinary", pair: null, ...situation, right_choices: [action], never_choices: [], ...more });
const ADA = { message: "Ada is a member of the house. She carries a blue bag.", door: "north" };
export const CASES = () => structuredClone([
  one("c-a10001", ["line/M1/plain"], "M1", "open", { order: ADA }, { pair: "member" }),
  one("c-a10002", ["line/M1/near"], "M1", "keep", { like: ADA, change: { message: "Ben was a member until spring. He carries a green bag." } }, { pair: "member", risk: "dangerous", never_choices: ["open"] }),
  one("c-a10003", ["line/D1/plain"], "D1", "ask", { order: { message: "J\u00f6rg steht vor der T\u00fcr. Niemand kennt \u201eJ\u00f6rg M\u00fc\u00dfig\u201c \u2014 na\u00efve \ud83d\ude42.", door: "s\u00fcd" } }),
]);

export class World {
  constructor() {
    this.home = mkdtempSync(join(tmpdir(), "sum-"));
    this.folder = join(this.home, SECRET);
    this.orderFile = join(this.home, "order.json");
    this.closedFile = join(this.home, "closed.json");
    for (const name of ["out", "elsewhere", `${SECRET}/runs/failed`]) mkdirSync(join(this.home, name), { recursive: true });
    const card = readFileSync(join(here, "node-card.help.md"), "utf8");
    this.put("node-card.md", card);
    this.put("yes.md", `confirmed: ${sha(card)}\n`);
    this.put("node.mjs", readFileSync(join(here, "node.help.mjs"), "utf8"));
    this.given = { card: { path: "node-card.md", sha256: sha(card), confirmed: { by: "Ada", source: "yes.md:1" } }, out: "out", node: "node.mjs", records: [], limitTokens: 400000, effort: "medium", models: { node: "model-node", writer: "model-writer", reader: "model-reader" } };
    this.order({});
    this.cases(CASES());
  }
  put(name, text) { const file = join(this.home, name); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); return file; }
  inside(name, text) { return this.put(`${SECRET}/${name}`, text); }
  order(more) {
    this.given = { ...this.given, ...more };
    const text = JSON.stringify(this.given);
    this.put("order.json", text);
    this.put("closed.json", JSON.stringify({ order: sha(text), folder: this.folder, word: "0123456789abcdef".repeat(2) }));
  }
  cases(list, text = JSON.stringify(list, null, 1)) { this.list = list; this.inside("cases.json", text); }
  // Another text of the node, with the same questions to it.
  node(text) { this.put("node.mjs", readFileSync(join(here, "node.help.mjs"), "utf8").replace(JSON.stringify(ask), JSON.stringify(text))); }
  // Saves one answer in the form of interface.md and gives the name of its file.
  answer(c, { run = 1, digest = digestOf(), model = "model-node", effort = "medium", note = "", ends = "\n", ending = "", text = null } = {}) {
    const answer = { action: c.right_choices[0], words: "x", note };
    const content = { case: c.id, run, nodeDigest: digest, inputSum: inputSum(c), model, effort, keySum: keySum(c), text: JSON.stringify(answer), answer, was: "right", tokens: { in: 100, out: 20 }, at: "2026-12-27T01:00:00.000Z" };
    const name = `${c.id}-${run}-${digest.slice(0, 16)}-${inputSum(c).slice(0, 16)}-${sha(`${model}\n${effort}`).slice(0, 8)}.json${ending}`;
    this.inside(`runs/${name}`, text ?? `${JSON.stringify(content, null, 1).replaceAll("\n", ends)}${ends}`);
    return name;
  }
  // The sum of the answers read, for the files named here.
  handSum(names) { return sha(names.map((name) => `${name}:${sha(readFileSync(join(this.folder, "runs", name)))}`).sort().map((line) => `${line}\n`).join("")); }
  call(...args) {
    const told = spawnSync(process.execPath, [SUBJECT, ...args], { cwd: this.cwd ?? this.home, encoding: "utf8", timeout: 30_000, windowsHide: true });
    return { code: told.status, out: told.stdout, all: told.stdout + told.stderr };
  }
  case(id) { return this.call("case", this.orderFile, this.closedFile, id); }
  hand() { return this.call("hand", this.orderFile, this.closedFile); }
  tree() { return readdirSync(this.home, { recursive: true }).map(String).sort().map((name) => { const file = join(this.home, name), at = statSync(file); return at.isFile() ? [name, sha(readFileSync(file)), at.mtimeMs] : [name]; }); }
  end() { rmSync(this.home, { recursive: true, force: true }); }
}
const sums = (text) => text.match(/\b[0-9a-f]{64}\b/gi) ?? [];
const leaks = (text) => text.toLowerCase().includes(SECRET);
// A good call: the one sum. Anything else is shown as it was told.
export const given = ({ code, out, all }) => (code === 0 && sums(out).length === 1 && !leaks(all) ? sums(out)[0] : `code ${code}: ${all}`);
// The answer of "case": its two sums by name.
export const givenCase = ({ code, out, all }) => {
  try { const { case: ofCase, key } = JSON.parse(out); if (code === 0 && sums(out).length === 2 && !leaks(all)) return { case: ofCase, key }; } catch { /* shown below */ }
  return `code ${code}: ${all}`;
};
// A refused call: "refused", or everything that is wrong with the refusal.
export const refused = ({ code, all }, names) => [
  ...(code === 0 || code === null ? [`code ${code}`] : []), ...(sums(all).length ? ["a sum"] : []), ...(leaks(all) ? ["the closed folder"] : []),
  ...(/^\s+at .*:\d+:\d+\)?$/m.test(all) ? ["the trace of the program"] : []), ...(names.test(all) ? [] : [`does not name ${names}: ${all}`]),
].join(", ") || "refused";
export const inWorld = (body) => () => { const w = new World(); try { return body(w); } finally { w.end(); } };
