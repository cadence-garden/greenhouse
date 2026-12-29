// The program of the Test Author. No packages, only Node 22.15 or newer.
//   node author.mjs start <folder>                    checks order.json and card.md and writes the empty places
//   node author.mjs make  <folder>                    common cases, list, questions, check of the card lines
//   node author.mjs prove <folder>                    make, then the proof with reference.mjs and planted faults; --all tries the excused faults too,
//                                                     --short only the dangerous ones (the first look after a change). One run with --all before the hand-over:
//                                                     without it a reason under "same" that no longer fits can stay unseen in a large set
//   node author.mjs prove <folder> --program <file>   the same usual faults in the real program; add --blind to hide its code
//                                                     without a "reader" in order.json (the short way) this run is enough for "hand-out"
//   node author.mjs state <folder>                    where the work stands; changes nothing
//   node author.mjs hand-out <folder>                 the folder for the builder, only when "state" says READY
//   node author.mjs check <folder>                    are the tests still the ones of the last make?
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { make, sums } from "./program/make.mjs";
import { handOut, state } from "./program/hand-out.mjs";
import { NO_FORM } from "./program/places.mjs";
import { prove, stateOf } from "./program/prove.mjs";
import { isShortWay, start } from "./program/start.mjs";

const [command, folderText, ...rest] = process.argv.slice(2);
const option = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
const stop = (text) => { console.error(text); process.exit(2); };
if (!["start", "make", "prove", "check", "state", "hand-out"].includes(command) || !folderText) stop(readFileSync(import.meta.filename, "utf8").split("\nimport")[0]);
const folder = resolve(folderText);
if (!existsSync(join(folder, "card.md")) && command !== "state") stop(`${folder} has no card.md`);

if (command === "start") {
  try {
    const { places, gaps } = start(folder);
    console.log([`STARTED: ${places} empty places`, ...gaps.map((gap) => `gap: ${gap}`)].join("\n"));
    process.exit(0);
  } catch (error) { stop(error.message.split("\n")[0]); }
}

if (command === "state") {
  try {
    console.log((await state(folder)).join("\n"));
    process.exit(0);
  } catch (error) { stop(error.message.split("\n")[0]); }
}
if (command === "hand-out") {
  try {
    const { files, target } = await handOut(folder);
    console.log(`HANDED OUT: ${files} files in ${target}`);
    process.exit(0);
  } catch (error) {
    console.error(error.message.split("\n")[0]);
    process.exit(1);
  }
}

const isShort = rest.includes("--short");
// The whole proof: neither the quick look nor the look at a real program.
const isWhole = command === "prove" && !isShort && !rest.includes("--program");
// On the short way the quick look is noted too: "state" and "hand-out" take it, and say what was not tried.
const shortWay = () => { try { return isShortWay(JSON.parse(readFileSync(join(folder, "order.json"), "utf8").replace(/^\uFEFF/, ""))); } catch { return false; } };
const isNoted = isWhole || (command === "prove" && isShort && !rest.includes("--program") && shortWay());
// Whatever happens to this run, no older PROVED stands beside it.
if (isNoted) for (const name of ["proof.json", "proof.txt"]) rmSync(join(folder, name), { force: true });

let whole;
const lines = [];
const print = (text) => { lines.push(text); console.log(text); };
const problems = [];
const noVerdict = []; // the run itself broke, so nothing is said about the tests
try {
  if (command === "check") {
    const same = JSON.stringify(sums(folder)) === readFileSync(join(folder, "sums.json"), "utf8").replace(/\s+/g, "");
    print(same ? "The tests are unchanged." : "The tests CHANGED since the last make: this run does not count.");
    process.exit(same ? 0 : 1);
  }
  const program = option("--program");
  if (rest.includes("--program") && !program) stop("--program needs the path of a program");
  const before = program ? undefined : stateOf(folder, { beforeMake: true });
  if (!program) {
    const made = await make(folder);
    const own = made.own.length + made.extra.length;
    print(`${made.cases.length} cases made by the program, ${own} by the Test Author, ${made.open.size} open questions, ${made.left.length} left out. Read list.md.`);
    if (made.functions.length) print(`${made.functions.length} expected values are functions and may come from the program; the second reader checks each: ${[...new Set(made.functions.map(([id]) => id))].join(", ")}`);
    if (made.vague.length) print(`Vague words on the card (each one: clear by the rest of the card, or a question):\n  ${made.vague.join("\n  ")}`);
    problems.push(...made.problems);
    if (command === "make" || problems.length) problems.push(...made.look.problems);
    if (made.look.status) print(`Places: ${["filled", "cannot", "asked", "signed", "empty"].map((word) => `${made.look.status[word].length} ${word}`).join(", ")}`);
  }
  if (command === "prove" && !problems.length) {
    const proof = await prove(folder, { program: program && resolve(program), blind: rest.includes("--blind"), all: rest.includes("--all"), short: isShort, before });
    whole = proof;
    print(proof.head);
    proof.out.forEach(print);
    problems.push(...proof.problems);
    noVerdict.push(...proof.noVerdict);
  }
} catch (error) { noVerdict.push(error.message + (process.env.DEBUG ? `\n${error.stack}` : "")); }
if (problems.length) print(`PROBLEMS (${problems.length}):\n- ${problems.join("\n- ")}`);
print(noVerdict.length ? `NO VERDICT, the run broke off: ${noVerdict.join("; ")}` : problems.length ? (command === "make" ? "NOT MADE" : "NOT PROVED") : command === "make" ? "MADE: every line of the card has a case or a reason" : isShort ? "GREEN, all dangerous faults noticed; the whole proof is the run without --short" : `PROVED${whole.noForm ? `, ${NO_FORM}` : ""}`);
if (isNoted && !noVerdict.length) {
  // Stopped before the runs, by a problem of "make": nothing was tried.
  if (!whole) {
    const { "card.md": card, "order.json": _order, "disagree.json": _disagree, ...used } = stateOf(folder);
    whole = { proof: { card, sums: used, faults: { dangerous: 0, usual: 0, noticed: 0, reason: 0, question: 0, missed: 0 }, places: {} } };
  }
  // Written under another name first: a half file is never taken for a proof.
  const draft = join(folder, `proof.json.${process.pid}.draft`);
  writeFileSync(draft, `${JSON.stringify({ card: whole.proof.card, sums: whole.proof.sums, faults: whole.proof.faults, places: whole.proof.places, problems, verdict: problems.length ? "NOT PROVED" : isShort ? "GREEN" : "PROVED" }, null, 2)}\n`, { flush: true });
  renameSync(draft, join(folder, "proof.json"));
}
if (command === "prove" && (!isShort || isNoted)) writeFileSync(join(folder, option("--program") ? "proof-program.txt" : "proof.txt"), `${lines.join("\n")}\n`);
process.exitCode = noVerdict.length ? 2 : problems.length ? 1 : 0;
