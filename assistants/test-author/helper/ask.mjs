// One step of the full way as a clean call of the model: no tools, no project rules, no memory, no connections. It costs tokens.
//   node ask.mjs reference <folder> --model <name> --effort <word>    the simple program, from the card alone
//   node ask.mjs reader <folder> --model <name> --effort <word>       the second reader, first reading: everything but the reasons under "same"
//   node ask.mjs same <folder> --model <name> --effort <word>         the second reader, second reading: these reasons
// Also: --limit <minutes>, 10 without it; --show prints the whole question and asks nobody; --stand-in <file> takes a script in place of the model.
// The question is put together here from the files of the order, so nothing is forgotten and nothing forbidden goes along.
// An answer that is no record of the asked form is refused and asked for once more, never twice. A call without an answer is not repeated.
// Saved: answers/<number>-reference.json or -reader.json, as "state" and "prove" read it, and calls/<same number>-<step>.json with every try.
// Exit codes: 0 answered; 1 nobody was asked, the message says why; 2 no usable answer, a helper does this step; 3 as 2, and the call may still run.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { copy, get } from "../program/kit.mjs";
import { functionsIn, load, ownFiles, show, sums, testFiles } from "../program/make.mjs";
import { NO_FORM, isFilled } from "../program/places.mjs";
import { isShortWay, placesOf, readCard } from "../program/start.mjs";
import { PATIENCE, WINDOWS, endAll, endWithMe, isGone } from "./end.mjs";

const need = (right, message) => { if (!right) throw new Error(message); };
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const isSame = ({ place }) => /^same(\/|$)/.test(place);
// The mark that the second reading is still to come, as this program writes it or as full-way.md gives it for an answer saved by hand.
const isMark = ({ place, what }) => place === "same" && /the second reading is missing$/.test(what);

// ---------- the words of the command ----------

const STEPS = ["reference", "reader", "same"];
function wordsOf([step, folderText, ...rest]) {
  need(STEPS.includes(step), `unknown step ${step}; known: ${STEPS.join(", ")}`);
  need(folderText && !folderText.startsWith("--"), "the folder of the order is missing");
  const options = { "--limit": "10" };
  for (let at = 0; at < rest.length; at += 1) {
    const word = rest[at];
    need(["--model", "--effort", "--limit", "--stand-in", "--show"].includes(word), `unknown word ${word}`);
    options[word] = word === "--show" ? true : rest[at += 1];
  }
  if (!options["--show"]) {
    need(/^[\w.-]+$/.test(options["--model"] ?? ""), "--model: a name with plain signs");
    need(/^\w+$/.test(options["--effort"] ?? ""), "--effort: one plain word");
  }
  need(/^[1-9]\d{0,2}$/.test(options["--limit"] ?? ""), "--limit: whole minutes, 1 to 999");
  const standIn = Object.hasOwn(options, "--stand-in") ? resolve(options["--stand-in"] ?? "") : undefined;
  need(!standIn || (existsSync(standIn) && !/["$`%]/.test(standIn)), "--stand-in: the path of a script");
  return { step, folder: resolve(folderText), model: options["--model"], effort: options["--effort"], minutes: Number(options["--limit"]), standIn, onlyShow: Boolean(options["--show"]) };
}

// ---------- what goes to the model ----------

const textIn = (folder, name) => { need(existsSync(join(folder, name)), `${name} is missing`); return readFileSync(join(folder, name), "utf8"); };
function orderIn(folder) {
  const order = JSON.parse(textIn(folder, "order.json").replace(/^\uFEFF/, "")), card = textIn(folder, "card.md");
  need(!isShortWay(order), "this order goes the short way: there one helper does all steps, and nobody reads the right answers a second time");
  need(order.sha256 === digest(readFileSync(join(folder, "card.md"))), "card.md does not match the order");
  return { order, card };
}
const reasonsIn = async (folder) => Object.fromEntries(Object.entries((existsSync(join(folder, "faults.mjs")) && (await load(join(folder, "faults.mjs"))).same) || {}));

// The good input of a situation, and what is told of it: the input and the answer that the list calls "accepted" for it. The reference is never asked for them.
async function goodExample({ start, accepted, end }) {
  let asked = false;
  const noProgram = new Proxy({}, Object.fromEntries(["get", "has", "ownKeys", "getOwnPropertyDescriptor"].map((trap) => [trap, () => { asked = true; throw new Error("no program here"); }])));
  const attempt = async (run) => { try { return { value: await run() }; } catch (error) { return { error: String(error?.message ?? error).split("\n")[0] }; } };
  const good = await attempt(async () => copy(await start(noProgram)));
  if (asked) return { told: { input: `only with the program: ${start}`, ...(accepted ? { accepted: "only with the program, see functions" } : {}) } };
  if (good.error) return { told: { input: `not to be made: ${good.error}` } };
  const input = show(good.value), right = accepted ? await attempt(() => accepted(good.value, noProgram)) : undefined;
  await attempt(() => end?.(good.value));
  return { good: good.value, told: { input, ...(right ? { accepted: asked ? "only with the program, see functions" : right.error ? `no value: ${right.error}` : show(right.value) ?? "undefined" } : {}) } };
}

// One value of a made case, short: "<good>" stands for the content of the good value there, a long one is cut and tells its length.
function told(value, good) {
  const isText = typeof value === "string", inner = typeof good === "string" ? good : isRecord(good) || Array.isArray(good) ? show(good).slice(1, -1) : "";
  const marked = typeof good === "string" && good.length > 2 ? JSON.parse(JSON.stringify(value), (_key, one) => (typeof one === "string" ? one.replaceAll(good, "<good>") : one)) : value;
  const all = show(marked), text = typeof good !== "string" && inner.length > 2 ? all.replaceAll(inner, "<good>") : all;
  const length = isText ? `${value.length} signs` : Array.isArray(value) ? `${value.length} entries` : `${all.length} signs`;
  if (text.length > 60) return `${text.slice(0, 35)} ... ${text.slice(-15)} (${length})`;
  return isText && value.length > 20 && text.length > 20 ? `${text} (${length})` : text;
}
// The list names a made case only by a word, "smallest", and never says which value was put in. Here each word has it, from cases.json, as the tests hand it in:
// { word: value } if it is the same everywhere, or { word: { "all others": value, "<situation>: <field>, <situation>: <field>": value } }.
function valuesIn(folder, goods) {
  const words = {};
  for (const { id, situation, set } of JSON.parse(textIn(folder, "cases.json"))) {
    if (!set) continue;
    const name = id.slice(id.indexOf(` ${situation}: `) + situation.length + 3);
    // An added field stands one step below the place that the case names.
    const [at, path] = Object.keys(set).flatMap((one) => [[one, one], [one, one.replace(/\.[^.]+$/, "")]]).find(([, one]) => name.startsWith(`${one} `));
    const good = goods[situation] === undefined ? undefined : get(goods[situation], path);
    (words[name.slice(path.length + 1)] ??= []).push([`${situation}: ${path}`, at === path ? told(set[at], good) : `${at.slice(path.length + 1)}: ${told(set[at])}`]);
  }
  return Object.fromEntries(Object.entries(words).map(([word, found]) => {
    const groups = [...Map.groupBy(found, ([, value]) => value)].map(([value, all]) => [all.map(([place]) => place), value]).sort(([one], [other]) => other.length - one.length);
    return [word, groups.length === 1 ? groups[0][1] : Object.fromEntries(groups.map(([places, value], at) => [at === 0 && places.length > 1 ? "all others" : places.join(", "), value]))];
  }));
}

// The test files and helpers written by hand. None of them may hold the reference or the faults.
function testsIn(folder) {
  const secret = ["reference.mjs", "faults.mjs"].filter((name) => existsSync(join(folder, name))).map((name) => readFileSync(join(folder, name), "utf8").trim()).filter(Boolean);
  const names = [...ownFiles(folder), ...testFiles(folder).filter((name) => name.endsWith(".help.mjs") && name !== "watch.help.mjs")].sort();
  return Object.fromEntries(names.map((name) => {
    const text = textIn(folder, name);
    need(lstatSync(join(folder, name)).isFile() && !secret.some((one) => text.includes(one)), `would show the reference: ${name}`);
    return [name, text];
  }));
}

const INPUTS = {
  reference: (folder, { card }) => {
    need(!existsSync(join(folder, "reference.mjs")), "there already: reference.mjs. Move it away first if it is to be written anew");
    return { card, interface: readCard(card).interface };
  },
  reader: async (folder, { order, card }) => {
    const noted = textIn(folder, "sums.json");
    need(JSON.stringify(JSON.parse(noted)) === JSON.stringify(sums(folder)), "changed since the last make: run make first");
    const { situations, own = [], cannot = {}, asked = {} } = await load(join(folder, "describe.mjs"));
    const { gaps, ...read } = readCard(card), toSign = placesOf(read, order).filter(({ kind }) => kind === "gap").map(({ id }) => id);
    const goodExamples = {}, goods = {};
    for (const [name, situation] of Object.entries(situations)) ({ told: goodExamples[name], good: goods[name] } = await goodExample(situation));
    return {
      card, list: textIn(folder, "list.md"), tests: testsIn(folder), cannot, asked, questions: textIn(folder, "questions.md"), goodExamples, values: valuesIn(folder, goods),
      functions: [...functionsIn(own), ...Object.entries(situations).filter(([, { accepted }]) => accepted).map(([name, { accepted }]) => [name, "accepted", String(accepted)])],
      gaps: toSign, remarks: gaps.filter((gap) => gap !== NO_FORM && !toSign.includes(`gap/${gap}`)), sum: digest(noted),
    };
  },
  same: async (folder, given) => {
    const { sum, gaps: _gaps, remarks: _remarks, ...input } = await INPUTS.reader(folder, given);
    const last = numbered(folder, "answers").filter((name) => /^\d{3}-reader\.json$/.test(name)).at(-1), first = last && JSON.parse(textIn(folder, `answers/${last}`));
    need(first?.by === given.order.reader && first.answer?.sum === sum && Array.isArray(first.answer.findings) && isRecord(first.answer.duties), "the first reading is missing, or the tests have changed since: run ask.mjs reader first");
    return { input: { ...input, same: await reasonsIn(folder) }, first: first.answer };
  },
};

// ---------- which answers count ----------

const DUTIES = ["fromProgram", "idle", "weak", "cannot"];
const isFinding = (one) => isRecord(one) && isFilled(one.place) && isFilled(one.what);
const checkFindings = (findings) => need(Array.isArray(findings) && findings.every(isFinding), '"findings" must be a list, each entry { place, what }, two texts');
const checkWords = (duties, names) => { for (const name of names) need(isRecord(duties) && isFilled(duties[name]), `"duties.${name}" needs a word`); };
const plain = (findings) => findings.map(({ place, what }) => ({ place, what }));

const CHECKS = {
  reference: ({ files, choices }, _input, room) => {
    need(isRecord(files) && Object.keys(files).join() === "reference.mjs" && isFilled(files["reference.mjs"]), '"files" must hold exactly "reference.mjs"');
    need(Array.isArray(choices) && choices.every((one) => isRecord(one) && isFilled(one.input) && Array.isArray(one.answers) && one.answers.every(isFilled) && one.answers.includes(one.proposal)), '"choices" must be a list, each entry with "input", "answers" and a "proposal" that is one of the answers');
    writeFileSync(join(room, "reference.mjs"), files["reference.mjs"]);
    const { status, stderr } = spawnSync(process.execPath, ["--check", join(room, "reference.mjs")], { encoding: "utf8" });
    need(status === 0, `"reference.mjs" cannot be read: ${/^\w*Error: .*$/m.exec(stderr)?.[0] ?? "no program"}`);
    return { files: { "reference.mjs": files["reference.mjs"] }, choices };
  },
  reader: ({ sum, findings, duties, signed }, input) => {
    need(sum === input.sum, '"sum" must come back unchanged');
    checkFindings(findings);
    checkWords(duties, DUTIES);
    need(isRecord(signed), '"signed" must be a record, {} if nothing is signed');
    for (const [id, reason] of Object.entries(signed)) need(input.gaps.includes(id) && isFilled(reason), `"signed" may name only an entry of "gaps", word for word and with a reason: ${id}`);
    return { sum, findings: plain(findings), duties: Object.fromEntries(DUTIES.map((name) => [name, duties[name]])), signed };
  },
  same: ({ findings, duties }) => {
    checkFindings(findings);
    need(findings.every(isSame), 'each place must be "same/<name>"');
    checkWords(duties, ["same"]);
    return { findings: plain(findings), duties: { same: duties.same } };
  },
};
function recordIn(text) {
  let record;
  try { record = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); } catch { /* told below */ }
  need(isRecord(record), "the answer is no JSON record");
  return record;
}

// ---------- the call ----------

let running, room, hasAsked = false;
const clear = () => { if (room) rmSync(room, { recursive: true, force: true, maxRetries: 5 }); };
// Gives { word, text?, tokens, errors, gone }. "word" is "answered" only if the model gave a text.
async function call(prompt, { model, effort, minutes, standIn }) {
  const folder = mkdtempSync(join(room, "call-"));
  writeFileSync(join(folder, "system.txt"), "You answer exactly in the form asked for.");
  // A shell, because on Windows the command is a script. Nothing of the question stands in the line.
  const child = spawn(`${standIn ? `node "${standIn}"` : "claude"} -p --safe-mode --tools "" --strict-mcp-config --no-session-persistence --model ${model} --effort ${effort} --system-prompt-file system.txt --output-format json`,
    { cwd: folder, shell: true, windowsHide: true, detached: !WINDOWS, stdio: ["pipe", "pipe", "pipe"] });
  running = child;
  hasAsked = true;
  let output = "", errors = "", closed = false, late = false, until = 0, patience;
  child.stdout.setEncoding("utf8").on("data", (part) => { output += part; });
  child.stderr.setEncoding("utf8").on("data", (part) => { errors += part; });
  child.stdin.on("error", () => { /* it ended early; its end says the rest */ });
  await new Promise((done) => {
    const clock = setTimeout(() => { late = true; endAll(child); until = Date.now() + PATIENCE; patience = setTimeout(done, PATIENCE); }, minutes * 60_000);
    child.on("error", (error) => { errors += error.code; });
    child.on("close", () => { closed = true; clearTimeout(clock); clearTimeout(patience); done(); });
    child.stdin.end(prompt);
  });
  if (late) {
    const gone = await isGone(child, () => closed, until), word = `limit of time, ${minutes} minutes`;
    return { word: gone ? word : `${word}; the call could not be stopped and may still run`, tokens: null, errors, gone };
  }
  running = undefined;
  let result;
  try { result = JSON.parse(output.split(/\r?\n/).find((line) => line.startsWith('{"') && line.includes('"result"'))); } catch { /* no result */ }
  const { usage } = result ?? {};
  const tokens = usage ? { in: (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0), out: usage.output_tokens ?? 0 } : null;
  if (!result || result.is_error || typeof result.result !== "string") return { word: "no answer came", text: typeof result?.result === "string" ? result.result : undefined, tokens, errors, gone: true };
  return { word: "answered", text: result.result, tokens, errors, gone: true };
}

// ---------- the files ----------

const numbered = (folder, name) => (existsSync(join(folder, name)) ? readdirSync(join(folder, name)).filter((file) => /^\d{3}-[a-z-]+\.json$/.test(file)).sort() : []);
const nextNumber = (folder) => 1 + Math.max(0, ...["answers", "calls", "tasks"].flatMap((name) => numbered(folder, name)).map((file) => Number(file.slice(0, 3))));
const write = (folder, name, value, flag = "wx") => { mkdirSync(join(folder, name.split("/")[0]), { recursive: true }); writeFileSync(join(folder, name), `${JSON.stringify(value, null, 2)}\n`, { flag }); };

async function main(words) {
  const { step, folder, onlyShow, ...how } = wordsOf(words);
  const given = orderIn(folder), made = await INPUTS[step](folder, given);
  const { input, first } = step === "same" ? made : { input: made };
  const number = nextNumber(folder), name = (book, node) => `${book}/${String(number).padStart(3, "0")}-${node}.json`;
  const reasons = step === "reader" ? Object.keys(await reasonsIn(folder)).length : 0;
  const prompt = `${readFileSync(join(import.meta.dirname, "../nodes", `${step}.md`), "utf8")}\n\n---\n\n${JSON.stringify(input, null, 1)}`;
  if (onlyShow) { console.log(prompt); return 0; }

  // Only an earlier second reading and the mark are replaced. What the first reading itself put at the place "same" stays, under a name that no second reading replaces.
  const kept = ({ findings, duties }) => findings.flatMap((one) => (!isSame(one) ? [one] : isMark(one) || !["not read yet", "no entry"].includes(duties.same) ? [] : [{ ...one, place: `first reading, ${one.place}` }]));
  const joined = ({ findings, duties }) => ({ ...first, findings: [...kept(first), ...findings], duties: { ...first.duties, ...duties } });
  if (step === "same" && !Object.keys(input.same).length) {
    write(folder, name("answers", "reader"), { number, node: "reader", by: given.order.reader, answer: joined({ findings: [], duties: { same: "no entry" } }) });
    console.log(`NO ENTRY under "same": nobody was asked. ${name("answers", "reader")}`);
    return 0;
  }

  room = mkdtempSync(join(tmpdir(), "ask-"));
  const tries = [], note = () => write(folder, name("calls", step), { number, step, model: how.model, effort: how.effort, ...(how.standIn ? { standIn: true } : {}), tries }, tries.length === 1 && tries[0].word === "asked, no answer yet" ? "wx" : "w");
  let answer, why;
  while (!answer && tries.length < 2) {
    tries.push({ word: "asked, no answer yet", tokens: null });
    note();
    const since = Date.now(), { gone, errors, ...one } = await call(why ? `${prompt}\n\n---\n\nAn answer to this was refused: ${why}. Answer with one JSON record of the form above and nothing else.` : prompt, how);
    why = undefined;
    if (one.word === "answered") try { answer = CHECKS[step](recordIn(one.text), input, room); } catch (error) { why = error.message; one.word = `refused: ${why}`; }
    tries[tries.length - 1] = { ...one, seconds: Math.round((Date.now() - since) / 1000), ...(errors.trim() ? { errors: errors.trim().slice(0, 500) } : {}) };
    note();
    if (!answer && !why) {
      console.error(`NO ANSWER: ${one.word}. ${name("calls", step)} holds what is known. A helper does this step, or somebody mends the cause and asks again; see full-way.md.`);
      return gone ? 2 : 3;
    }
  }
  if (!answer) { console.error(`NO USABLE ANSWER in two tries: ${why}. ${name("calls", step)} holds both. A helper does this step, see full-way.md.`); return 2; }

  const all = tries.map(({ tokens }) => tokens).filter(Boolean).reduce((sum, one) => ({ in: sum.in + one.in, out: sum.out + one.out }), { in: 0, out: 0 });
  const summary = { model: how.model, effort: how.effort, tokens: all, tries: tries.length };
  const node = step === "reference" ? "reference" : "reader";
  if (step === "reference") writeFileSync(join(folder, "reference.mjs"), answer.files["reference.mjs"], { flag: "wx" });
  if (step === "same") answer = joined(answer);
  // The mark stands among the findings, so "state" does not say READY before the second reading.
  const waiting = `${reasons} ${reasons === 1 ? "reason is" : "reasons are"} not read yet: the second reading is missing`;
  const told = answer.findings ?? [];
  if (step === "reader") answer = { ...answer, findings: [...told, ...(reasons ? [{ place: "same", what: waiting }] : [])], duties: { ...answer.duties, same: reasons ? "not read yet" : "no entry" } };
  write(folder, name("answers", node), { number, node, by: step === "reference" ? "a clean call" : given.order.reader, call: summary, answer });
  console.log([
    `ANSWERED: ${name("answers", node)}, ${all.in + all.out} tokens (${all.in} in, ${all.out} out), ${tries.length === 1 ? "one try" : "two tries"}`,
    ...(answer.choices ?? []).map((one) => `choice: ${one.input}: ${one.answers.join(" | ")}`),
    ...told.map(({ place, what }) => `finding: ${place}: ${what}`),
    ...(reasons ? [`NEXT: ${waiting}. When the findings are settled: ask.mjs same <folder>`] : []),
  ].join("\n"));
  return 0;
}

endWithMe(() => { if (running) endAll(running); clear(); });
let code = 1;
try { code = await main(process.argv.slice(2)); } catch (error) { console.error(error.message.split("\n")[0]); if (hasAsked) code = 2; }
try { clear(); } catch { /* a call that goes on may hold it */ }
// A call that goes on would hold this program: it ends itself as soon as its last line is out.
process.stdout.write("", () => process.exit(code));
