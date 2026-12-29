// Proves the tests of a folder: the right program is green, every spoiled one is noticed.
// Every run is a process of its own that may read, but may write only in a new temporary folder.
import { execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { availableParallelism, tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { plant } from "./faults.mjs";
import { idsOf, load, ownFiles, sums, testFiles } from "./make.mjs";
import { Finding, disagreementsIn, finding, isFilled, lookAtPlaces, provesOf, sumOf } from "./places.mjs";

const RUNS_AT_ONCE = Math.max(2, Math.min(8, Math.floor(availableParallelism() / 2)));
const LONGEST = Number(process.env.TEST_AUTHOR_LONGEST ?? 10_000);
// Slow tests wait for processes of their own, which takes far longer under load.
const LONGEST_SLOW = Number(process.env.TEST_AUTHOR_LONGEST_SLOW ?? 100_000);
const WINDOWS = process.platform === "win32";

// Ends a process with everything it started. Windows would end only the process itself.
const endAll = (child) => new Promise((done) => {
  if (!WINDOWS) { child.kill("SIGKILL"); done(); return; }
  execFile("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true }, () => { child.kill(); done(); });
});
// The processes that name this text in their command line: "number name".
export const running = (text) => new Promise((done) => {
  const [command, words] = WINDOWS
    ? ["powershell", ["-NoProfile", "-Command", `Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -like '*${text}*' } | ForEach-Object { "$($_.ProcessId) $($_.Name)" }`]]
    : ["pgrep", ["-fl", text]];
  execFile(command, words, { windowsHide: true }, (_error, stdout) => done(stdout.split("\n").map((line) => line.trim()).filter(Boolean)));
});
// A folder that cannot be cleared away is a remark, never a verdict. It tries for about five seconds, without holding up the other runs.
const remarks = [];
async function clearAway(folder) {
  let error;
  for (const began = Date.now(); Date.now() - began < 5000;) {
    try { return await rm(folder, { recursive: true, force: true }); } catch (found) { error = found; }
    await new Promise((done) => { setTimeout(done, 200); });
  }
  const left = await running(basename(folder));
  return remarks.push(`Remark, no part of the verdict: this folder could not be cleared away (${error.code}): ${folder}. ${left.length ? `Still running with it: ${left.join(", ")}` : "No process names it any more."}`);
}

const BATCH = 20;
// A set of tests that takes longer than this (milliseconds) is large: a usual fault then stops at the first red case.
const LARGE = 1500;
// The id of an own case, and the number of a "must never" line: the last letter says it, so HN1 is one too.
const OWN = /^[A-Z]{1,3}\d+(?:\.\d+)?-\d+$/;
const NEVER = /^[A-Z]{0,2}N\d/;
// Node stops counting the calls of a small function once it has optimised it. The run that notes the reached places needs every call.
const EVERY_CALL = ["--no-opt", "--no-maglev"];
// Tests that start processes of their own or wait: *.slow.test.mjs. They run only against the right program and the faults under "slow".
const SLOW = /\.slow\.test\.mjs$/;
// Tests that try many moments of one step: *.sweep.test.mjs. A usual fault that the quick tests notice already does not need them.
const SWEEP = /\.sweep\.test\.mjs$/;

// One process for a few jobs. Gives the results that were finished, by number.
function runBatch(folder, files, jobs, room) {
  return new Promise((done) => {
    const began = Date.now();
    const input = join(room, "jobs.json");
    writeFileSync(input, JSON.stringify({ tests: resolve(folder), files, jobs }));
    const env = { ...process.env, TMP: room, TEMP: room, TMPDIR: room };
    delete env.NODE_TEST_CONTEXT;
    let output = "";
    let errors = "";
    let timer;
    let hangs = false;
    const longest = files.some((name) => SLOW.test(name)) ? LONGEST_SLOW : files.some((name) => SWEEP.test(name)) ? LONGEST * 6 : LONGEST;
    let ending;
    const child = spawn(process.execPath, [...(jobs[0].reach ? EVERY_CALL : ["--permission", "--allow-fs-read=*", `--allow-fs-write=${room}`]), ...(!jobs[0].reach && files.some((name) => SLOW.test(name)) ? ["--allow-child-process"] : []), "--no-warnings", join(import.meta.dirname, "one-run.mjs"), input], { env, cwd: room, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    // What comes after the limit does not count: while the processes are being ended, a test that waited for one of them can still turn green.
    const wait = () => { clearTimeout(timer); timer = setTimeout(() => { hangs = true; ending = endAll(child); }, longest); };
    wait();
    child.stdout.setEncoding("utf8").on("data", (text) => { if (hangs) return; output += text; wait(); });
    child.stderr.setEncoding("utf8").on("data", (text) => { errors += text; });
    child.on("close", async () => {
      clearTimeout(timer);
      await ending;
      if (process.env.TEST_AUTHOR_TRACE) process.stderr.write(`${jobs.length} jobs, ${files.length} files, ${((Date.now() - began) / 1000).toFixed(1)} s${hangs ? ", stopped as hanging" : ""}\n`);
      const finished = new Map([...output.matchAll(/\n@@(.*)\n/g)].map((match) => JSON.parse(match[1])).map(({ number, ...result }) => [number, result]));
      if (process.env.TEST_AUTHOR_TRACE === "jobs") for (const [number, run] of finished) process.stderr.write(`  job ${number}: ${run.time} ms, ${run.total} cases, red ${run.failed?.length}, ${jobs.find((job) => job.number === number)?.name ?? ""}\n`);
      done({ finished, hangs, errors: errors.trim().split("\n").slice(-12).join("\n") });
    });
  });
}

// jobs: { subject, text?, short?, only?, drop? }; "right" is the result of the right program if it is known, "together" the number of jobs in one process. Gives the results in the same order. Several spoiled programs share a process, because starting one
// takes most of the time. The first job is the right program: it runs again at the end of every process. If it answers otherwise
// there, a spoiled program left something behind, and the jobs of that process are run again, each in a process of its own.
export async function runAll(folder, jobs, files = [...ownFiles(folder).filter((name) => !SLOW.test(name) && !SWEEP.test(name)), "block.test.mjs"], right, together) {
  const top = mkdtempSync(join(tmpdir(), "test-author-"));
  const results = new Array(jobs.length);
  const tasks = jobs.map(({ subject, text, short, only, drop, reach, name, line, goods, needs }, number) => {
    if (text === undefined) return { number, subject, only, reach };
    const spoiled = join(top, `${number}.mjs`);
    writeFileSync(spoiled, text);
    return { number, subject, spoiled, short, only, drop, name, line, goods, needs };
  });
  let rooms = 0;
  const start = (batch) => {
    const room = join(top, `room-${rooms += 1}`);
    mkdirSync(room);
    return runBatch(folder, files, batch, room);
  };
  const alone = async (task) => {
    const { finished, hangs, errors } = await start([task]);
    results[task.number] = finished.get(task.number) ?? (hangs ? { hangs: true, failed: [], notByOwnCheck: [], crashed: [] } : { broken: errors || "the process ended early", failed: [] });
  };
  try {
    if (right) results[0] = right;
    else await alone(tasks[0]);
    if (results[0].hangs || results[0].broken || results[0].doesNotLoad) return results.fill({ failed: [], notChecked: true }, 1);
    const control = { ...tasks[0], number: -1 };
    const expected = JSON.stringify(results[0].failed);
    const queue = [];
    // A large set is dealt out like cards, one hand for each process: each start and each last run of the right program is dear there.
    const hands = together ? 1 : results[0].time > LARGE ? RUNS_AT_ONCE : Math.ceil((tasks.length - 1) / BATCH);
    const dealt = results[0].time > LARGE || together;
    for (let hand = 0; hand < hands; hand += 1) {
      const batch = tasks.slice(1).filter((_task, index) => (dealt ? index % hands : Math.floor(index / BATCH)) === hand);
      if (batch.length) queue.push(batch);
    }
    const again = [];
    await Promise.all(Array.from({ length: RUNS_AT_ONCE }, async () => {
      while (queue.length || again.length) {
        if (!queue.length) { await alone(again.pop()); continue; }
        const batch = queue.shift();
        const { finished } = await start([...batch, control]);
        if (JSON.stringify(finished.get(-1)?.failed) === expected) for (const task of batch) results[task.number] = finished.get(task.number);
        else if (batch.length === 1) again.push(batch[0]);
        // One of them disturbed the right program. Halves find it in a few steps, without a process for each of the others.
        else if (finished.has(-1) || batch.every((task) => finished.has(task.number))) queue.push(batch.slice(0, batch.length / 2), batch.slice(batch.length / 2));
        else {
          // The process ended in the middle: the finished ones are run again too, the one that stopped it runs alone.
          const stopped = batch.findIndex((task) => !finished.has(task.number));
          again.push(batch[stopped]);
          const rest = batch.filter((_task, index) => index !== stopped);
          if (rest.length) queue.push(rest);
        }
      }
    }));
  } finally { await clearAway(top); }
  return results;
}

const add = (first, then) => (then.names ? { ...first, ...Object.fromEntries(["failed", "notByOwnCheck", "crashed", "names", "past"].map((key) => [key, [...first[key], ...then[key]]])), total: first.total + then.total } : { ...then, names: first.names, notByOwnCheck: first.notByOwnCheck ?? [] });
const isRed = (run) => run.hangs || run.broken || run.doesNotLoad || run.failed?.length > 0;

// A large set: every fault stops at its first red case, and the sweeps run only for what the quick tests did not notice.
// So that this hides no idle case, the own cases are then tried with the faults until each was red once while its good example was green.
async function proveLarge(folder, jobs, once, rightSweeps, sweeps, quickly, { goods, needs, useful }) {
  const kind = (group) => group === "dangerous" || group === "usual";
  const quick = ownFiles(folder).filter((name) => !SLOW.test(name) && !SWEEP.test(name));
  const faults = jobs.filter((job) => job.group === "dangerous").concat(jobs.filter((job) => job.group === "usual"));
  if (rightSweeps && isRed(rightSweeps)) return { results: [rightSweeps.names ? add(once, rightSweeps) : rightSweeps, ...jobs.slice(1).map(() => ({ failed: [], notChecked: true }))], turnedRed: new Set() };
  // Only cases that reach a changed place can notice it. The right program was green under all limits; now it runs once more
  // without them, because Node measures only then. A mistake here can only make a fault look "not noticed", never noticed.
  const watched = { ...jobs[0], reach: true };
  const [quickReach, sweepReach] = (await Promise.all([undefined, ...(sweeps.length ? [sweeps] : [])].map((files) => runAll(folder, [watched], files)))).map(([run]) => run);
  if (!quickReach.reach || (sweeps.length && !sweepReach.reach)) throw new Error(`the run that notes the reached places failed: ${quickReach.broken ?? sweepReach?.broken ?? "unknown"}`);
  const cases = { ...quickReach.reach.cases, ...sweepReach?.reach.cases };
  const touches = (parts, places) => places.some(([from, to]) => parts.some(([start, end]) => start <= to + 1 && end >= from - 1));
  const short = jobs.map((job) => {
    if (!kind(job.group)) return job;
    const all = !job.places || touches(quickReach.reach.load, job.places);
    return { ...job, short: true, goods, only: all ? undefined : Object.keys(cases).filter((id) => goods.includes(id) || touches(cases[id], job.places)) };
  });
  const results = await runAll(folder, short, undefined, once);
  if (sweeps.length) {
    results[0] = add(results[0], rightSweeps);
    const needed = short.map((_job, index) => index).filter((index) => index && !(kind(jobs[index].group) && isRed(results[index])));
    const more = await runAll(folder, [jobs[0], ...needed.map((index) => short[index])], sweeps, rightSweeps);
    needed.forEach((index, place) => { if (results[index].names) results[index] = add(results[index], more[place + 1]); });
  }
  if (quickly) return { results, turnedRed: new Set() };
  const before = new Set(results.filter((_run, index) => kind(jobs[index].group)).flatMap(useful));
  const own = results[0].names.filter((name) => OWN.test(name) && !before.has(name));
  const usable = faults.filter((job) => !(results[jobs.indexOf(job)].hangs || results[jobs.indexOf(job)].doesNotLoad || results[jobs.indexOf(job)].broken));
  // Faults of the same card line come first: they are the likely ones.
  const parts = await Promise.all(Array.from({ length: RUNS_AT_ONCE }, async (_none, part) => {
    const only = own.filter((_name, index) => index % RUNS_AT_ONCE === part);
    if (!only.length) return [];
    const meant = new Set(only.map((name) => name.split("-")[0]));
    const order = [...usable.filter((job) => meant.has(job.line)), ...usable.filter((job) => !meant.has(job.line))];
    const needed = Object.fromEntries(only.map((id) => [id, needs(id)]));
    const reaching = (job, ids) => ids.filter((id) => short[jobs.indexOf(job)].only?.includes(id) ?? true);
    const tries = order.filter((job) => reaching(job, only).length).map((job) => ({ ...short[jobs.indexOf(job)], short: false, drop: true, needs: needed, only: reaching(job, [...goods, ...only]) }));
    const runs = await runAll(folder, [{ ...jobs[0], only }, ...tries], ["block.test.mjs", ...quick, ...sweeps], results[0], usable.length);
    return runs.slice(1).flatMap(useful);
  }));
  return { results, turnedRed: new Set([...before, ...parts.flat()]) };
}

const change = (source, name, changes) => changes.reduce((text, [from, to]) => {
  if (text.split(from).length !== 2) throw new Finding(`faults.mjs, "${name}": this text is not in the program exactly once: ${from}`);
  return text.replace(from, () => to);
}, source);

// The sums of everything the proof rests on. What "make" writes is left out where the state before it counts.
const MADE = ["block.test.mjs", "cases.json", "kit.mjs", "disagree.json"];
export function stateOf(folder, { beforeMake = false } = {}) {
  const more = ["reference.mjs", "faults.mjs", "places.json", "card.md", "order.json", "disagree.json"];
  const names = [...new Set([...testFiles(folder), ...more])].filter((name) => existsSync(join(folder, name)) && !(beforeMake && MADE.includes(name)));
  return Object.fromEntries(names.map((name) => [name, sumOf(join(folder, name))]));
}
const changedIn = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((name) => before[name] !== after[name]);

// faults.mjs is written by hand or by an AI: its form is looked at before anything runs.
function checkBooks({ dangerous, harmless, slow, same, open }) {
  const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  for (const [book, entries] of Object.entries({ dangerous, harmless, slow, same, open })) if (!isRecord(entries)) throw new Finding(`faults.mjs, "${book}": it must be a record`);
  for (const [book, entries] of Object.entries({ dangerous, harmless, slow })) for (const [name, entry] of Object.entries(entries)) {
    const right = Array.isArray(entry) && typeof entry[0] === "string" && entry.length > 1 && entry.slice(1).every((one) => Array.isArray(one) && one.length === 2 && one.every((text) => typeof text === "string") && one[0] !== "" && one[0] !== one[1]);
    if (!right) throw new Finding(`faults.mjs, "${book}", "${name}": it must be [card line, [text in reference.mjs, other text], ...]`);
  }
}

// Each fault that is named for a place runs against all cases of its places and the good examples. A place is proven if one of its own
// cases is red while the good examples of this case stay green.
const isStateKind = (kind) => kind === "cell" || kind === "condition";
async function provePlaces(folder, { todo: wanted, loose, look, proves, normalOf, changes, source, subject, goods, needs, slowFiles, slowIds }) {
  // A case in a file without a normal run can prove nothing; this is said once for the file.
  const todo = wanted.map((place) => ({ ...place, cases: place.cases.filter((id) => !loose.has(id)) })).filter(({ cases }) => cases.length);
  const kindOf = new Map(look.places.map(({ id, kind }) => [id, kind]));
  const statesOf = (id) => look.named[id].filter((one) => isStateKind(kindOf.get(one)));
  const stateCases = Object.keys(look.named).filter((id) => statesOf(id).length);
  const names = [...new Set(todo.flatMap(({ faults }) => faults))];
  if (!names.length) return { places: {}, problems: [], broken: [], past: [] };
  const idsFor = (name) => [...new Set(todo.filter(({ faults }) => faults.includes(name)).flatMap(({ kind, cases }) => [...cases, ...cases.flatMap(normalOf), ...(isStateKind(kind) ? stateCases : [])]))];
  const runs = Object.fromEntries(names.map((name) => [name, []]));
  const tryAll = async (chosen, only, files) => {
    if (!chosen.length) return;
    const jobs = chosen.map((name) => ({ subject, name, text: change(source, name, changes[name]), only: only(name) }));
    const results = await runAll(folder, [{ subject, only: [...new Set(jobs.flatMap((job) => job.only))] }, ...jobs], files);
    chosen.forEach((name, index) => runs[name].push(results[index + 1]));
  };
  const quick = ["block.test.mjs", ...ownFiles(folder).filter((name) => !SLOW.test(name))];
  await Promise.all([
    tryAll(names, (name) => [...goods, ...idsFor(name).filter((id) => !slowIds.has(id))], quick),
    tryAll(names.filter((name) => idsFor(name).some((id) => slowIds.has(id))), (name) => idsFor(name).filter((id) => slowIds.has(id)), slowFiles),
  ]);
  const redOf = Object.fromEntries(names.map((name) => [name, new Set(runs[name].flatMap((run) => run.failed ?? []))]));
  // A run that never ends or does not load says nothing about any single case.
  const whole = (name) => runs[name].every((run) => run.names);
  const proven = ({ cases }, name) => whole(name) && cases.some((id) => redOf[name].has(id) && ![...needs(id), ...normalOf(id)].some((good) => redOf[name].has(good)));
  // The first case of another state that turns red although the fault is not named for it.
  const bluntAt = ({ kind }, name) => (isStateKind(kind) ? stateCases.find((id) => redOf[name].has(id) && !statesOf(id).some((one) => proves[one]?.includes(name))) : undefined);
  const places = {};
  const problems = [];
  for (const place of todo) {
    const found = place.faults.find((name) => proven(place, name) && !bluntAt(place, name));
    if (found) places[place.id] = found;
    else problems.push(...place.faults.map((name) => (proven(place, name) ? `the fault "${name}" is blunt, it also turns red: ${bluntAt(place, name)}` : `the fault "${name}" does not prove the place: ${place.id}`)));
  }
  return { places, problems: [...new Set(problems)], past: names.flatMap((name) => runs[name].flatMap((run) => run.past ?? [])), broken: names.flatMap((name) => runs[name].filter((run) => run.broken).map((run) => `${name}: ${run.broken}`)) };
}

export async function prove(folder, { program, blind = false, all = false, short = false, before } = {}) {
  const started = Date.now();
  const subject = program ?? join(folder, "reference.mjs");
  const atStart = stateOf(folder);
  const source = readFileSync(subject, "utf8");
  const notes = existsSync(join(folder, "faults.mjs")) && !program ? await finding("faults.mjs", () => load(join(folder, "faults.mjs"))) : {};
  const { dangerous = {}, harmless = {}, same = {}, open = {}, slow = {}, proves = {} } = notes;
  checkBooks({ dangerous, harmless, slow, same, open });
  const description = await finding("describe.mjs", () => load(join(folder, "describe.mjs")));
  const { lines, own = [], situations } = description;
  // A fault that refuses everything turns every case red and says nothing about it. An own case is useful only if a fault turns it red
  // that still accepts the good example: the one of its situation, for a case written as a test the ones of all situations.
  const goodOf = Object.fromEntries(Object.entries(situations).map(([name, { right }]) => [name, `${right} ${name}:  the good example`]));
  const goods = Object.values(goodOf);
  const made = JSON.parse(readFileSync(join(folder, "cases.json"), "utf8"));
  const situationOf = new Map([...made.map(({ id, situation }) => [id, situation]), ...own.map(([id, situation]) => [id, situation])]);
  const needs = (id) => (situationOf.has(id) ? [goodOf[situationOf.get(id)]] : goods);
  const useful = (run) => (run.failed ?? []).filter((id) => !goods.includes(id) && !needs(id).some((good) => run.failed.includes(good)));
  const problems = [];
  const noVerdict = [];
  const out = [];

  // The places: what needs no run is known now, and is told after the problems of the proof itself.
  const known = idsOf(folder, own, made);
  const look = program ? undefined : await lookAtPlaces(folder, description, known);
  const wanted = look && provesOf(look, proves, [...Object.keys(dangerous), ...Object.keys(slow)], known);
  const placeProblems = look ? [...look.problems, ...wanted.problems, ...look.sweeps, ...await disagreementsIn(folder)] : [];
  const proof = { faults: { dangerous: Object.keys(dangerous).length, usual: 0, noticed: 0, reason: 0, question: 0, missed: 0 }, places: {} };
  // The last step of every way out: did a file change while the proof was running?
  const end = (result) => {
    const now = stateOf(folder);
    const changed = [...new Set([...changedIn(before ?? {}, before ? stateOf(folder, { beforeMake: true }) : {}), ...changedIn(atStart, now)])];
    const { "card.md": card, "order.json": _order, "disagree.json": _disagree, ...used } = atStart;
    return { ...result, out: [...result.out, ...remarks], problems: [...result.problems, ...placeProblems, ...(program ? [] : changed.map((name) => `files changed during the proof: ${name}`))], noForm: Boolean(look) && !look.form, proof: { card, sums: used, ...proof } };
  };

  const noted = JSON.parse(readFileSync(join(folder, "sums.json"), "utf8"));
  if (JSON.stringify(noted) !== JSON.stringify(sums(folder))) problems.push("the tests changed since the last make: run make again");

  const exported = Object.keys(await finding(basename(subject), () => load(subject)));
  const standIn = (body) => exported.map((name) => (name === "default" ? `export default ${body};` : `export const ${name} = ${body};`)).join("\n");
  const seen = new Map();
  const usual = (short ? [] : plant(source)).map((fault) => {
    const base = `${fault.kind}: ${fault.what}`;
    seen.set(base, (seen.get(base) ?? 0) + 1);
    return { ...fault, group: "usual", name: seen.get(base) > 1 ? `${base} (${seen.get(base)})` : base, text: fault.source };
  });
  const jobs = [
    { group: "right", name: program ? "the program" : "reference" },
    ...[["always an error", "() => { throw new Error('no'); }"], ["always nothing", "() => undefined"], ["always an empty record", "() => ({})"]].map(([name, body]) => ({ group: "stand-in", name, text: standIn(body) })),
    ...Object.entries(dangerous).map(([name, [line, ...changes]]) => ({ group: "dangerous", name, line, text: change(source, name, changes), places: changes.map(([from]) => [source.indexOf(from), source.indexOf(from) + from.length]) })),
    ...usual,
    ...Object.entries(harmless).map(([name, [, ...changes]]) => ({ group: "harmless", name, text: change(source, name, changes) })),
  ].map((job) => ({ ...job, subject }));
  const sweeps = ownFiles(folder).filter((name) => SWEEP.test(name));
  // The slow tests wait more than they work, so they run beside the others.
  const slowFiles = ownFiles(folder).filter((name) => SLOW.test(name));
  const slowJobs = [{ name: program ? "the program" : "reference", subject }, ...Object.entries(slow).map(([name, [, ...changes]]) => ({ name, subject, text: change(source, name, changes) }))];
  const slowRuns = slowFiles.length ? Promise.all(slowJobs.map((job) => runAll(folder, [job], slowFiles).then(([run]) => run))) : undefined;
  const [once, rightSweeps] = await Promise.all([undefined, ...(sweeps.length ? [sweeps] : [])].map((files) => runAll(folder, jobs.slice(0, 1), files).then(([run]) => run)));
  const large = Boolean(sweeps.length) || once.time > LARGE;
  const ready = Boolean(once.names) && !once.failed.length;
  let turnedRed;
  let results;
  if (large && ready) {
    // A fault with a reason or a question is not tried in a large set: it would run every case and change nothing in the proof. --all tries them.
    const excuses = [...Object.keys(same), ...Object.keys(open)];
    const tried = jobs.filter((job) => all || job.group !== "usual" || !excuses.some((part) => job.name.includes(part)));
    const found = await proveLarge(folder, tried, once, rightSweeps, sweeps, short, { goods, needs, useful });
    turnedRed = found.turnedRed;
    results = jobs.map((job) => (tried.includes(job) ? found.results[tried.indexOf(job)] : { failed: [], notTried: true }));
  }
  else results = await runAll(folder, jobs, undefined, once);
  const of = (group) => jobs.map((job, index) => ({ ...job, ...results[index] })).filter((job) => job.group === group);
  const red = (run) => run.hangs || run.failed?.length > 0;

  const [right] = of("right");
  if (program) out.push(right.hangs ? "The program never ends in one of the tests." : `The tests are ${right.total && !right.failed.length ? "GREEN" : "RED"} on the program.`);
  if (right.hangs) problems.push(`${right.name} never ends in one of the tests`);
  else if (right.broken) noVerdict.push(`the tests cannot run: ${right.broken}`);
  else if (right.doesNotLoad) problems.push(`the tests cannot run: ${right.doesNotLoad}`);
  else if (right.failed.length) problems.push(`red on ${right.name}: ${right.failed.join("; ")}`);
  if (right.crashed?.length) out.push(`For information, nothing to do: refused by a crash, not by a check (${right.crashed.length}): ${right.crashed.slice(0, 10).join("; ")}`);

  if (!right.names) await slowRuns;
  if (!right.names) return end({ head: "Nothing could be proved.", out, problems, noVerdict, survivors: [], results: { right, faults: [] } });
  const names = right.names;
  const standIns = of("stand-in");
  const caughtByStandIn = new Set(standIns.flatMap((run) => run.failed ?? []));
  const wired = names.filter((name) => !caughtByStandIn.has(name));
  if (wired.length) problems.push(`green on every stand-in, so the case proves nothing: ${wired.join("; ")}`);

  const faults = [...of("dangerous"), ...of("usual")];
  const broken = faults.filter((run) => run.broken);
  if (broken.length) noVerdict.push(`${broken.length} runs broke, first: ${broken[0].name}: ${broken[0].broken}`);
  for (const run of of("dangerous").filter((r) => r.doesNotLoad)) problems.push(`dangerous fault does not load, change it: ${run.name}: ${run.doesNotLoad}`);
  const counted = faults.filter((run) => !run.doesNotLoad && !run.broken);
  const missed = counted.filter((run) => !red(run));
  const excused = new Set();
  const openNames = new Set();
  if (!short) for (const [book, part, reason] of [...Object.entries(same).map((entry) => ["same", ...entry]), ...Object.entries(open).map((entry) => ["open", ...entry])]) {
    const meant = missed.filter((run) => run.group === "usual" && run.name.includes(part));
    if (part.length < 10 || usual.some((fault) => fault.kind.includes(part))) problems.push(`faults.mjs, "${book}": "${part}" is too general, name the place in the program`);
    else if (!meant.length) problems.push(`faults.mjs, "${book}": this fault does not exist or is noticed, take it out: ${part}`);
    else if (!isFilled(reason)) problems.push(`faults.mjs, "${book}": give the ${book === "same" ? "reason" : "question"}: ${part}`);
    else for (const run of meant) { excused.add(run.name); if (book === "open") openNames.add(run.name); }
  }
  const survivors = missed.filter((run) => run.group === "dangerous" || !excused.has(run.name));
  if (survivors.length) problems.push(`${survivors.length} planted faults not noticed; for each: add a case, or name the open question under "open", or give the reason under "same" why the answer stays the same for every input:\n${survivors.map((run, number) => `  ${blind ? `${run.kind ?? run.group}, number ${number + 1}` : run.name}`).join("\n")}`);
  for (const run of [...counted, ...standIns]) if (run.notByOwnCheck?.length) problems.push(`failed, but not by its own check, on "${run.name}": ${run.notByOwnCheck.slice(0, 3).join("; ")}`);
  for (const run of of("harmless")) if (red(run) || run.broken || run.doesNotLoad) problems.push(`must stay green, but is red: ${run.name}: ${(run.failed ?? []).slice(0, 5).join("; ")}${run.doesNotLoad ?? ""}`);

  if (!program) {
    const caught = turnedRed ?? new Set(counted.flatMap(useful));
    const anyRed = new Set(counted.flatMap((run) => run.failed ?? []));
    const ownNames = names.filter((name) => OWN.test(name));
    // A normal run is there to stay green; the stand-ins show that it is not empty.
    const normal = Object.values(known.normal).flat();
    const idle = ownNames.filter((name) => !caught.has(name) && !normal.includes(name));
    if (idle.length && !short) problems.push(`own cases that no planted fault turned red while the good example was still accepted (strike them out, or plant the fault they are for): ${idle.join(", ")}`);
    const idleMade = names.filter((name) => !ownNames.includes(name) && !anyRed.has(name));
    if (!large) out.push(`Cases of the program that no planted fault turned red: ${idleMade.length} (cheap, they stay)`);
    // A slow fault counts for its line if a case noticed it by its own check, in a run that ended by itself, and the same case is green on the right program.
    const [slowRight, ...slowOthers] = (await slowRuns) ?? [];
    const isNoticed = (run) => (run.names ? run.failed : []).some((id) => slowRight.names?.includes(id) && !slowRight.failed.includes(id) && !run.notByOwnCheck.some((one) => one.startsWith(`${id} (`)));
    const bySlow = new Set(Object.values(slow).filter((_entry, index) => slowOthers[index] && isNoticed(slowOthers[index])).map(([line]) => line));
    for (const id of Object.keys(lines).filter((key) => NEVER.test(key) && !(typeof lines[key] === "object" && [lines[key].nobody, lines[key].caseAuthor, lines[key].open].some(isFilled)))) if (!of("dangerous").some((run) => run.line === id) && !bySlow.has(id)) problems.push(`"must never" line ${id} has no dangerous fault in faults.mjs`);
    if (!Object.keys(harmless).length) problems.push('faults.mjs has no "harmless" change: one rebuild that must stay green');
  }

  const past = [...faults, ...standIns].flatMap((run) => run.past ?? []);
  const endless = faults.filter((run) => run.hangs).map((run) => run.name);
  if (slowFiles.length) {
    const [first, ...others] = await slowRuns;
    const torn = [first, ...others].map((run, index) => ({ ...run, name: slowJobs[index].name })).filter((run) => run.broken);
    if (torn.length) noVerdict.push(`${torn.length} runs of the slow tests broke, first: ${torn[0].name}: ${torn[0].broken}`);
    if (first.doesNotLoad || first.hangs || (!first.broken && first.failed.length)) problems.push(`slow tests, red on ${right.name}: ${first.doesNotLoad ?? (first.hangs ? "never ends" : first.failed.join("; "))}`);
    others.forEach((run, index) => { if (!red(run) && !run.broken && !run.notChecked) problems.push(`slow tests: planted fault not noticed: ${slowJobs[index + 1].name}: ${run.doesNotLoad ?? ""}`);
      past.push(...run.past ?? []);
      if (run.hangs) endless.push(slowJobs[index + 1].name); });
    if (first.notByOwnCheck?.length) problems.push(`slow tests failed, but not by their own check: ${first.notByOwnCheck.slice(0, 3).join("; ")}`);
    if (!program && !others.length) problems.push('there are slow tests, but no fault under "slow" in faults.mjs');
    out.push(`Slow tests: ${first.total ?? 0}; planted faults for them: ${others.length}, noticed ${others.filter(red).length}`);
  }

  if (endless.length) out.push(`Noticed only because the run never ended (${endless.length}): ${blind ? "names hidden" : endless.join("; ")}. An endless loop, or a computer that stood still: if these faults hold no loop, run again.`);

  // Only a right program that is green can show what a fault does to the cases of a place.
  if (wanted?.todo.length && !right.failed.length && !noVerdict.length) {
    const slowIds = new Set(slowFiles.flatMap((name) => known.byFile[name]));
    const changes = Object.fromEntries(Object.entries({ ...slow, ...dangerous }).map(([name, [, ...parts]]) => [name, parts]));
    const normalOf = (id) => Object.keys(known.byFile).filter((name) => known.byFile[name].includes(id)).flatMap((name) => known.normal[name]);
    const found = await provePlaces(folder, { ...wanted, look, proves, normalOf, changes, source, subject, goods, needs, slowFiles, slowIds });
    proof.places = found.places;
    past.push(...found.past);
    placeProblems.splice(look.problems.length + wanted.problems.length, 0, ...found.problems);
    if (found.broken.length) noVerdict.push(`${found.broken.length} runs for the places broke, first: ${found.broken[0]}`);
    out.push(`Places that need a fault of their own: ${wanted.todo.length}, proven ${Object.keys(found.places).length}`);
  }

  // Did the sweeps stop at all? A test may have the right name and stop nowhere.
  for (const { name, writes, ids } of look?.swept ?? []) {
    const moments = new Set(ids.flatMap((id) => rightSweeps?.stops?.[id] ?? [])).size;
    if (moments < writes) placeProblems.push(`too few stops in the sweep: ${name}: ${moments} of ${writes}`);
  }
  if (!program) placeProblems.push(...[...new Set(past)].map((id) => `loads the program past the proof: ${id}`));

  const noticed = counted.length - missed.length;
  const without = missed.filter((run) => run.notTried).length;
  Object.assign(proof.faults, { usual: usual.length, noticed, reason: missed.length - survivors.length - openNames.size, question: openNames.size, missed: survivors.length });
  if (large) out.push(`Large set: a usual fault stops at its first red case.${without ? ` ${without} faults with a reason or a question were not tried, so a reason that no longer fits stays unseen: run prove --all once before the hand-over.` : ""}`);
  const head = `Cases ${names.length} (${names.length - own.length} not from the table of own cases). Planted faults ${counted.length}: noticed ${noticed}, without effect by reason ${missed.length - survivors.length - openNames.size}, waiting for a question ${openNames.size}, not noticed ${survivors.length}. Dangerous ${of("dangerous").length}, usual ${usual.length} (${faults.length - counted.length} did not load). ${((Date.now() - started) / 1000).toFixed(1)} s`;
  return end({ head, out, problems, noVerdict, survivors, results: { right, faults: counted } });
}
