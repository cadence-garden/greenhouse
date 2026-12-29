// Says where the work stands (state) and makes the folder for the builder (hand-out). Forms: interface.md of version 1.
import { createHash } from "node:crypto";
import { existsSync, linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { idsOf, load, sums, testFiles } from "./make.mjs";
import { disagreementsIn, finding, isFilled, lookAtPlaces, needsFault, releasedIn } from "./places.mjs";
import { stateOf } from "./prove.mjs";
import { isShortWay, neighboursOf, readCard } from "./start.mjs";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const need = (right, message) => { if (!right) throw new Error(message); };
const DUTIES = ["fromProgram", "idle", "weak", "cannot"];
const POINT = "point without a number: ";
const UNCHECKED = "reasons not checked by a program";
const SHORT_WAY = "short way: nobody has read the right answers a second time";
const ONLY_DANGEROUS = "only the dangerous faults were tried";

// ---------- state ----------

// The task that waits for its answer. Only whole names count; a draft beside them is no answer.
function taskOut(folder) {
  const numbered = (name) => (existsSync(join(folder, name)) ? readdirSync(join(folder, name)).filter((file) => /^\d{3}-[a-z-]+\.json$/.test(file)).sort() : []);
  const answers = numbered("answers");
  return numbered("tasks").filter((file) => !answers.includes(file)).at(-1)?.slice(4, -".json".length);
}

const lastReader = (folder) => {
  if (!existsSync(join(folder, "answers"))) return undefined;
  const last = readdirSync(join(folder, "answers")).filter((name) => /^\d{3}-reader\.json$/.test(name)).sort().at(-1);
  return last && finding(`answers/${last}`, () => JSON.parse(readFileSync(join(folder, "answers", last), "utf8")));
};

const questionsIn = ({ questions = [], asked = {}, lines = {}, situations = {} }) => {
  const inFields = (field) => [...Object.values(field?.open ?? {}), ...(field?.of ? inFields(field.of) : []), ...Object.values(field?.fields ?? {}).flatMap(inFields)];
  return [...new Set([...questions, ...Object.values(asked), ...Object.values(lines).map((line) => line?.open), ...Object.values(situations).flatMap(inFields)].filter(isFilled))];
};

// Everything is worked out from the files, and nothing is written. Gives the word, the lines below it and what hand-out needs.
export async function look(folder) {
  if (!["card.md", "order.json", "card.json", "places.json"].every((name) => existsSync(join(folder, name)))) return { word: "NOT STARTED", below: [] };
  const wrong = []; // why it is not proven
  let unread = false; // a file cannot be read: then nobody can say which places are empty
  const attempt = async (run, instead) => { try { return await run(); } catch (error) { unread = true; wrong.push(String(error.message).split("\n")[0]); return instead; } };
  const bytes = readFileSync(join(folder, "card.md"));
  const order = await attempt(() => finding("order.json", () => JSON.parse(readFileSync(join(folder, "order.json"), "utf8"))), {});
  if (order?.sha256 !== digest(bytes)) wrong.push("card.md does not match the order");
  const card = await attempt(() => finding("card.md", () => readCard(bytes.toString("utf8"))), { lines: [], gaps: [] });
  const hasDescription = existsSync(join(folder, "describe.mjs"));
  const description = { lines: {}, situations: {}, ...(hasDescription ? await attempt(() => finding("describe.mjs", () => load(join(folder, "describe.mjs"))), {}) : {}) };
  const made = existsSync(join(folder, "cases.json")) ? await attempt(() => finding("cases.json", () => JSON.parse(readFileSync(join(folder, "cases.json"), "utf8"))), []) : [];
  const known = await attempt(() => finding("describe.mjs", () => idsOf(folder, description.own ?? [], made)), { ids: [], byFile: {}, normal: {} });
  const places = await attempt(() => lookAtPlaces(folder, description, known), { problems: [], status: undefined });
  const status = places.status ?? { filled: [], cannot: [], asked: [], signed: [], empty: [] };
  // The empty places have a word of their own, everything else that is wrong with the places prevents PROVED.
  wrong.push(...places.problems.filter((text) => !text.startsWith("empty place: ")));
  const short = isShortWay(order);
  const later = places.later ?? [];
  const disagreements = await attempt(() => disagreementsIn(folder), []);
  wrong.push(...disagreements);

  const proof = existsSync(join(folder, "proof.json")) ? await attempt(() => finding("proof.json", () => JSON.parse(readFileSync(join(folder, "proof.json"), "utf8"))), undefined) : undefined;
  if (!existsSync(join(folder, "proof.json"))) wrong.push("proof.json is missing: run prove");
  else if (proof !== undefined && !(isRecord(proof) && isRecord(proof.sums) && isRecord(proof.places) && isRecord(proof.faults) && Array.isArray(proof.problems))) wrong.push("proof.json is damaged");
  else if (proof) {
    const { "card.md": cardSum, "order.json": _order, "disagree.json": _disagree, ...now } = await attempt(() => stateOf(folder), {});
    if (proof.verdict === "GREEN" && !short) wrong.push(`${ONLY_DANGEROUS}: run prove`);
    else if (!["PROVED", "GREEN"].includes(proof.verdict)) wrong.push("the last proof says NOT PROVED");
    else if (proof.problems.length || proof.faults.missed !== 0) wrong.push("proof.json is damaged: PROVED with problems");
    if (proof.card !== cardSum) wrong.push("changed since the proof: card.md");
    wrong.push(...[...new Set([...Object.keys(now), ...Object.keys(proof.sums)])].filter((name) => now[name] !== proof.sums[name]).map((name) => `changed since the proof: ${name}`));
    wrong.push(...(places.places ?? []).filter((place) => !short && needsFault(place) && status.filled.includes(place.id) && !isFilled(proof.places[place.id])).map(({ id }) => `not proven: ${id}`));
  }
  const noted = existsSync(join(folder, "sums.json")) ? readFileSync(join(folder, "sums.json")) : undefined;
  if (!noted) wrong.push("sums.json is missing: run make");
  else if (await attempt(() => finding("sums.json", () => JSON.stringify(JSON.parse(noted.toString("utf8"))) !== JSON.stringify(sums(folder))), false)) wrong.push("changed since the last make: sums.json does not fit the files");

  const reader = await attempt(() => lastReader(folder), undefined);
  const findings = Array.isArray(reader?.answer?.findings) ? reader.answer.findings : undefined;
  const hasRead = Boolean(noted) && reader?.by === order?.reader && reader?.answer?.sum === digest(noted) && DUTIES.every((duty) => isFilled(reader.answer.duties?.[duty]));

  // A point of the card without a number is settled when "lines" names it under an id of its own.
  const onCard = [...card.lines.map(({ id }) => id), ...card.gaps.map((gap) => /^line (\S+) named but not read$/.exec(gap)?.[1])];
  const named = Object.entries(description.lines ?? {}).filter(([id]) => !onCard.includes(id)).map(([, line]) => (typeof line === "string" ? line : line?.text ?? "").trim());
  const points = card.gaps.filter((gap) => gap.startsWith(POINT)).map((gap) => gap.slice(POINT.length).trim());
  // One entry names one point. The longest first, so that a short point does not take the entry of a longer one.
  for (const text of [...points].sort((one, other) => other.length - one.length)) {
    const entry = named.findIndex((one) => one.startsWith(text));
    if (entry >= 0) { named.splice(entry, 1); points.splice(points.indexOf(text), 1); }
  }
  const questions = await attempt(() => questionsIn(description), []);
  const task = taskOut(folder);
  const released = await attempt(() => releasedIn(description), []);
  const idle = await attempt(() => idleIn(folder, released), []);
  // No program checks a reason under "same" or answers a question under "open", so with one the work is never plainly READY. The names there quote the reference: only the texts are told.
  const entries = wrong.length ? [] : await attempt(() => finding("faults.mjs", async () => {
    const { same, open } = await load(join(folder, "faults.mjs"));
    return [...Object.values(same ?? {}).map((text) => ["excuse", text]), ...Object.values(open ?? {}).map((text) => ["open question", text])]
      .map(([kind, text], index) => ({ kind, number: index + 1, text: isFilled(text) ? text.replaceAll(/\s+/g, " ").trim() : "" }));
  }), []);
  wrong.push(...entries.filter(({ text }) => !text).map(({ kind, number }) => `faults.mjs: ${kind} ${number} is blank`));
  const proven = !wrong.length;
  const plain = task ? `WAITING FOR ${task}` : status.empty.length && !unread ? `EMPTY PLACES ${status.empty.length}` : !proven ? "NOT PROVED" : short ? "READY, SHORT WAY" : hasRead && findings?.length === 0 ? "READY" : "PROVED, READER OPEN";
  const excused = plain.startsWith("READY") ? entries : [];
  const word = excused.length ? `READY WITH EXCUSES ${excused.length}` : plain;
  const signed = reader?.answer?.signed ?? {};
  const below = [
    ...(excused.length ? [UNCHECKED, ...excused.map(({ kind, number, text }) => `${kind} ${number}: ${text}`)] : []),
    ...(short && proven ? [SHORT_WAY, ...(proof.verdict === "GREEN" ? [ONLY_DANGEROUS] : [])] : []),
    ...Object.entries(neighboursOf(order)).filter(([, one]) => one.none).map(([name, one]) => `no real answer of ${name}: ${one.none}`),
    ...(later.length ? [`not tested, for a later level: ${later.length} stops in the middle of writing`] : []),
    ...card.gaps.filter((gap) => !gap.startsWith(POINT)).map((gap) => `gap: ${gap}${status.signed.includes(`gap/${gap}`) ? ` (signed: ${signed[`gap/${gap}`]})` : ""}`),
    ...(points.length ? [`points without a number: ${points.length}`] : []),
    `places: ${["filled", "cannot", "asked", "signed", "empty"].filter((one) => one === "filled" || status[one].length).map((one) => `${status[one].length} ${one}`).join(", ")}`,
    ...(status.cannot.length && !hasRead ? [`cannot: ${status.cannot.length}, not read yet`] : []),
    ...status.empty.map((id) => `empty place: ${id}`),
    ...Object.entries(description.lines ?? {}).filter(([, line]) => isFilled(line?.elsewhere)).map(([id, line]) => `line ${id} belongs elsewhere: ${line.elsewhere}`),
    ...released.map(({ line, reason }) => `released line: ${line}: ${reason}`),
    ...idle.map((line) => `harmless names a line that stands nowhere: ${line}`),
    ...questions.map((question) => `question: ${question}`),
    ...disagreements,
    ...[...new Set(wrong)].filter((text) => !disagreements.includes(text)).map((text) => `not proved: ${text}`),
    ...(hasRead ? findings ?? [] : []).map((one) => `finding of the reader: ${one?.place}: ${one?.what}`),
  ];
  return { word, below, order, card, description, made, known, status, questions, signed, released, excused, proof, noted, bytes, short, later };
}

// What the command says: the first line is the word.
export async function state(folder) {
  const { word, below } = await look(folder);
  return [word, ...below];
}

// ---------- hand-out ----------

// Several on one line are all right, but nothing else may stand there.
const LOADS_NODE = /^(?:import\s+(?:[\w$*{},\s]+\sfrom\s+)?["']node:[\w/]+["'];?\s*)+$/;
const longIn = (folder) => [...new Set(readFileSync(join(folder, "reference.mjs"), "utf8").split(/\r?\n/).map((line) => line.trim()))].filter((line) => line.length > 40 && !LOADS_NODE.test(line));

// A released line that is no such line of the reference, or that no file needs. In describe.mjs it stands once anyway, as the entry itself.
function idleIn(folder, released) {
  if (!released.length) return [];
  const long = longIn(folder);
  const texts = testFiles(folder).map((name) => [name, readFileSync(join(folder, name), "utf8")]);
  const isUsed = (line) => texts.some(([name, text]) => text.split(line).length > (name === "describe.mjs" ? 2 : 1));
  return released.map(({ line }) => line).filter((line) => !long.includes(line) || !isUsed(line));
}

function checkContent(folder, files, released) {
  const secret = ["reference.mjs", "faults.mjs"].map((name) => readFileSync(join(folder, name)));
  const onCard = files["card.md"].toString("utf8");
  const long = longIn(folder).filter((line) => !onCard.includes(line) && !released.some((one) => one.line === line));
  for (const [name, bytes] of Object.entries(files)) {
    const text = bytes.toString("utf8");
    const same = secret.some((one) => one.equals(bytes) || (one.toString("utf8").trim() && text.includes(one.toString("utf8").trim())));
    // The card is the contract itself: it may speak of these files, but not hold them.
    const tells = name !== "card.md" && /\b(reference|faults)\.mjs\b/.test(text);
    need(!same && !tells && !long.some((line) => text.includes(line)), `would show the reference: ${name}`);
  }
}

// The tests must run without the rest of the folder: what a file loads beside itself has to go along.
function checkLoads(files) {
  for (const [name, bytes] of Object.entries(files)) {
    if (!name.endsWith(".mjs")) continue;
    const text = bytes.toString("utf8");
    for (const [, path] of text.matchAll(/(?:\bfrom|\bimport|\bimport\(|\bnew URL\()\s*["'`](\.{1,2}\/[^"'`$?#]+)/g)) need(Object.hasOwn(files, posix.normalize(path)), `needs a file that is not handed out: ${name}: ${path}`);
  }
}

export async function handOut(folder) {
  const seen = await look(folder);
  need(seen.word.startsWith("READY"), `not ready: ${seen.word}`);
  const names = ["card.md", ...testFiles(folder)];
  for (const name of names) need(lstatSync(join(folder, name)).isFile(), `would show the reference: ${name}`);
  // Read once: what is checked is what goes out. "sums.json" is the last one.
  const files = { ...Object.fromEntries(names.map((name) => [name, name === "card.md" ? seen.bytes : readFileSync(join(folder, name))])), "sums.json": seen.noted };
  const noted = JSON.parse(seen.noted.toString("utf8"));
  for (const name of testFiles(folder)) need(noted[name] === digest(files[name]), "not ready: NOT PROVED");
  checkContent(folder, files, seen.released);
  checkLoads(files);

  const { order, card, status, description, signed } = seen;
  const reasons = (ids, book) => ids.map((id) => ({ place: id, reason: book[id] }));
  const told = (one) => seen.excused.filter(({ kind }) => kind === one).map(({ text }) => text);
  const report = Buffer.from(`${JSON.stringify({
    card: card.sha256, orderedBy: order.orderedBy, answerTo: order.answerTo,
    ...(seen.short ? { way: SHORT_WAY, tried: seen.proof.verdict === "GREEN" ? ONLY_DANGEROUS : "all planted faults", notTested: seen.later } : {}),
    ...(order.neighbours ? { neighbours: order.neighbours } : {}),
    cases: { made: seen.made.length, own: seen.known.ids.length - seen.made.length },
    places: { ...Object.fromEntries(["filled", "cannot", "asked", "signed"].map((one) => [one, status[one].length])), reasons: { cannot: reasons(status.cannot, description.cannot ?? {}), signed: reasons(status.signed, signed) } },
    gaps: card.gaps, questions: seen.questions, released: seen.released, faults: seen.proof.faults, ...(told("excuse").length ? { excuses: { note: UNCHECKED, reasons: told("excuse") } } : {}), ...(told("open question").length ? { openQuestions: told("open question") } : {}), sums: noted,
  }, null, 2)}\n`);

  // Look at everything that is there already, before anything is written.
  const target = join(folder, "handed-out");
  const there = lstatSync(target, { throwIfNoEntry: false });
  need(!there || there.isDirectory(), "strange file in handed-out: handed-out");
  for (const name of there ? readdirSync(target).sort() : []) {
    need(Object.hasOwn(files, name) && lstatSync(join(target, name)).isFile(), `strange file in handed-out: ${name}`);
    need(readFileSync(join(target, name)).equals(files[name]), `already handed out with other content: ${name}`);
  }
  const reportFile = join(folder, "report.json");
  need(!existsSync(reportFile) || readFileSync(reportFile).equals(report), "already handed out with other content: report.json");

  if (!there) mkdirSync(target);
  // Written beside "handed-out" first, then put in place without replacing anything: a half file never counts, and no draft stands in there.
  for (const name of readdirSync(folder).filter((one) => /^handed-out\.\d+\.draft$/.test(one))) rmSync(join(folder, name), { force: true });
  const draft = join(folder, `handed-out.${process.pid}.draft`);
  const put = (file, bytes, name) => {
    if (existsSync(file)) return;
    try {
      writeFileSync(draft, bytes, { flush: true });
      try { linkSync(draft, file); } catch (error) { if (error.code !== "EEXIST") throw error; need(readFileSync(file).equals(bytes), `already handed out with other content: ${name}`); }
    } finally { rmSync(draft, { force: true }); }
  };
  for (const [name, bytes] of Object.entries(files)) put(join(target, name), bytes, name);
  put(reportFile, report, "report.json");
  if (seen.excused.length) console.log(`${seen.word}: ${UNCHECKED}`);
  return { files: Object.keys(files).length, target };
}
