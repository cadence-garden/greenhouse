// Runs the tests of a folder against several programs, one after the other, in one process. Prints one line of JSON for each.
// Input: a JSON file { tests, jobs: [{ number, subject, spoiled?, short?, only? }] }; "spoiled" is a file whose text takes the place of the program,
// "short" stops at the first red case and tries first the cases of the same card line ("line"), then those that noticed most so far, "only" names the cases to run,
// "reach" notes for each case which parts of the program it reaches,
// "drop" leaves out the cases that were red before in this process, "goods" are the cases of the good examples; they run first,
// "needs" names for an own case the good examples that must be green before its red counts.
import fs, { readFileSync } from "node:fs";
import { Session } from "node:inspector";
import { registerHooks, syncBuiltinESMExports } from "node:module";
import { basename, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const { tests: folder, files, jobs } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const COLLECTOR = `data:text/javascript,${encodeURIComponent(`
export const test = (name, ...rest) => { globalThis.testAuthor.push([name, rest.at(-1)]); };
export default test;
`)}`;
let current;
// A helper may hold the program, so each job gets its own copy of every script of the folder too. "watch.help.mjs" holds no program, and it may
// change Node only once. With "require" Node gives the copy of the job before, and so it does for scripts that are no .mjs: these are refused.
const inFolder = `${pathToFileURL(resolve(folder)).href}/`;
function isFresh(address, conditions) {
  const isProgram = address === current?.url;
  if (!isProgram && !(address.startsWith(inFolder) && /\.[cm]?js$/.test(address))) return false;
  if (conditions?.includes("require") || !(isProgram || address.endsWith(".mjs"))) {
    const text = `${decodeURIComponent(basename(address))} is loaded with "require" or is no .mjs file: the proof cannot load it afresh for each program. Use "import" and .mjs`;
    throw Object.assign(new Error(text), { stack: text }); // the proof shows only the last lines
  }
  return !address.endsWith("/watch.help.mjs");
}
const noticed = new Map();
const gone = new Set();
const isSubject = (url) => url === `${current.url}?job=${current.number}` || url.startsWith(`${current.url}?job=${current.number}&`);
registerHooks({
  resolve: (specifier, context, next) => {
    if (specifier === "node:test") return { url: COLLECTOR, shortCircuit: true };
    const found = next(specifier, context);
    // Each job gets its own fresh copy of the program, also when a test loads it anew with an addition such as "?start=2".
    const [address, addition] = found.url.split(/[?#](.*)/s);
    return isFresh(address, context.conditions) && !addition?.startsWith("job=") ? { ...found, url: `${address}?job=${current.number}${addition ? `&${addition}` : ""}` } : found;
  },
  load: (url, context, next) => (current?.spoiled && isSubject(url) ? { format: "module", source: readFileSync(current.spoiled, "utf8"), shortCircuit: true } : next(url, context)),
});

// A test that reads or copies the file of the program gets the right one, whatever is planted. The proof has to know it.
let running; // the case, or the file while it is being loaded
let past;
const noteRead = (books, names) => {
  for (const name of names) {
    const before = books[name];
    books[name] = Object.assign((...input) => {
      const [file] = input;
      if (current?.spoiled && past && (typeof file === "string" || file instanceof URL)) {
        try { if (pathToFileURL(resolve(file instanceof URL ? fileURLToPath(file) : file)).href === current.url) past.add(running); } catch { /* no file of this computer */ }
      }
      return before.apply(books, input);
    }, before);
  }
};
noteRead(fs, ["readFileSync", "readFile", "openSync", "open", "copyFileSync", "copyFile", "cpSync", "createReadStream"]);
noteRead(fs.promises, ["readFile", "open", "copyFile"]);
syncBuiltinESMExports();
// The processes that a test starts get the spoiled program too.
process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ""} --import ${pathToFileURL(join(import.meta.dirname, "child-swap.mjs")).href}`.trim();

// Which parts of the program were reached since the last call: [from, to] in the text. A part of an unknown function counts as reached.
let session;
function reached() {
  let answer;
  session.post("Profiler.takePreciseCoverage", (error, value) => { if (error) throw new Error(error.message); answer = value; });
  const scripts = answer.result.filter(({ url }) => isSubject(url));
  if (!scripts.length) return [];
  const length = readFileSync(new URL(current.url), "utf8").length;
  const hit = new Uint8Array(length + 1);
  for (const script of scripts) {
    const one = new Uint8Array(length + 1);
    const ranges = script.functions.flatMap((part) => part.ranges).sort((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset);
    for (const { startOffset, endOffset, count } of ranges) one.fill(count ? 1 : 0, startOffset, endOffset);
    one.forEach((value, at) => { if (value) hit[at] = 1; });
  }
  const parts = [];
  for (let at = 0; at <= length; at += 1) if (hit[at] && !hit[at - 1]) { let end = at; while (hit[end]) end += 1; parts.push([at, end]); }
  return parts;
}
function watch() {
  session = new Session();
  session.connect();
  session.post("Profiler.enable");
  session.post("Profiler.startPreciseCoverage", { callCount: true, detailed: true });
}

async function run() {
  if (current.reach) watch();
  try { await import(current.url); } catch (error) { return { doesNotLoad: String(error?.message ?? error).split("\n")[0] }; }
  globalThis.testAuthor = [];
  past = new Set();
  const loading = [];
  for (const name of files) {
    running = name;
    const first = globalThis.testAuthor.length;
    await import(`${pathToFileURL(join(folder, name)).href}?job=${current.number}`);
    if (past.delete(name)) loading.push(first);
  }
  const result = { total: 0, failed: [], notByOwnCheck: [], crashed: [], names: [], stops: {} };
  const reach = current.reach ? { load: reached(), cases: {} } : undefined;
  const started = Date.now();
  let cases = globalThis.testAuthor.map(([name, body]) => [/^[A-Z]{1,3}\d+(?:\.\d+)?-\d+ /.test(name) ? name.split(" ")[0] : name.slice(0, name.lastIndexOf(": ")), name, body]);
  // Read while a file was being loaded: its first case stands for the file.
  for (const first of loading) if (cases[first]) past.add(cases[first][0]);
  if (current.only) cases = cases.filter(([id]) => current.only.includes(id));
  if (current.drop) cases = cases.filter(([id]) => !gone.has(id));
  const isGood = (id) => current.goods?.includes(id) ?? false;
  if (current.short) {
    const rank = (id) => (isGood(id) ? 1e9 : 0) + (current.line && id.startsWith(`${current.line}-`) ? 1000 : 0) + (noticed.get(id) ?? 0);
    cases.sort((one, other) => rank(other[0]) - rank(one[0]));
  }
  if (current.drop) cases.sort((one, other) => isGood(other[0]) - isGood(one[0]));
  for (const [id, name, body] of cases) {
    if (current.needs?.[id]?.some((good) => result.failed.includes(good))) continue;
    result.total += 1;
    result.names.push(id);
    globalThis.testAuthorCrash = undefined;
    globalThis.testAuthorStops = undefined;
    running = id;
    process.stdout.write("\n"); // a sign of life: the longest time without output counts for one test, not for all
    const cleaners = [];
    try { await body({ name, signal: undefined, after: (clean) => cleaners.push(clean) }); } catch (error) {
      result.failed.push(id);
      if (current.drop && !isGood(id)) gone.add(id);
      if (current.short) noticed.set(id, (noticed.get(id) ?? 0) + 1);
      if (error?.code !== "ERR_ASSERTION") result.notByOwnCheck.push(`${id} (${String(error?.message ?? error).split("\n")[0]})`);
    }
    for (const clean of cleaners) await clean();
    if (globalThis.testAuthorStops) result.stops[id] = [...globalThis.testAuthorStops];
    if (reach) reach.cases[id] = reached();
    if (current.short && result.failed.length) break;
    if (globalThis.testAuthorCrash) result.crashed.push(`${id} (${globalThis.testAuthorCrash})`);
  }
  return { ...result, past: [...past], time: Date.now() - started, reach };
}

for (const job of jobs) {
  current = { ...job, url: pathToFileURL(resolve(job.subject)).href };
  process.env.SUBJECT = resolve(job.subject);
  process.env.SPOILED = job.spoiled ?? "";
  const result = await run();
  process.stdout.write(`\n@@${JSON.stringify({ number: job.number, ...result })}\n`);
}
