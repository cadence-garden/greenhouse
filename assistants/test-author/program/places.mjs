// Looks at the places of a card: which are filled, which are not, and which fault proves each filled one. Forms: interface.md of version 1.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { isShortWay, neighboursOf, placesOf, readCard, statusOf } from "./start.mjs";

export const NO_FORM = "no fixed form: states, stops and repeats have no places";
// These kinds need a fault of their own. A line and a field have theirs in the proof as it always was.
const PROVEN = ["cell", "condition", "stop", "repeat", "other", "error"];

export const needsFault = ({ kind }) => PROVEN.includes(kind);

// A mistake in a file of the set. There is no verdict, but the message names the file and the mistake.
export class Finding extends Error {}
export const finding = async (what, run) => {
  try { return await run(); } catch (error) { throw error instanceof Finding ? error : new Finding(`${what}: ${error?.name ?? "Error"}: ${String(error?.message ?? error).split("\n")[0]}`); }
};

// A text that excuses something counts only with at least one visible sign; anything else is as if it were not there.
export const isFilled = (value) => typeof value === "string" && value.trim() !== "";
// A line that the card names and that could not be read there: "lines" must say its text, or where it belongs ("elsewhere").
// "elsewhere" is only for these: a line that stands on the card belongs to the card.
export function unreadIn(card, lines = {}) {
  const unread = card.gaps.map((gap) => /^line (\S+) named but not read$/.exec(gap)?.[1]).filter(Boolean);
  const isSettled = (line) => isFilled(line) || isFilled(line?.text) || isFilled(line?.elsewhere);
  return [
    ...unread.filter((id) => !Object.hasOwn(lines, id) || !isSettled(lines[id])).map((id) => `line ${id} named but not read`),
    ...Object.keys(lines).filter((id) => lines[id]?.elsewhere !== undefined && !unread.includes(id)).map((id) => `elsewhere is only for a line that is named but not read: ${id}`),
  ];
}

// Lines of the reference that say nothing about the right answer and may go out: [{ line, reason }].
export function releasedIn({ harmless = [] }) {
  if (!Array.isArray(harmless) || !harmless.every((one) => isRecord(one) && isFilled(one.line) && isFilled(one.reason))) throw new Finding('describe.mjs, "harmless": each entry is { line, reason }, two texts that are not blank');
  return harmless.map(({ line, reason }) => ({ line: line.trim(), reason }));
}

export const sumOf = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const jsonOf = (folder, name) => finding(name, () => JSON.parse(readFileSync(join(folder, name), "utf8")));
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isTexts = (value) => Array.isArray(value) && value.every((one) => typeof one === "string");

export const namesIn = (text) => [...text.matchAll(/^test\((["'`])((?:\\.|(?!\1).)*)\1/gm)].map((match) => match[2]);

// The fields of the situations as the places name them: "chain.previous", "chain.items[].name".
// A situation belongs to an object if it bears its name or the name of one of its actions, or if there is only one object.
// Before the field may stand one name of the input, such as "record.previous". A field counts only with the type of the card.
function fieldsOf(form, situations) {
  const pathsOf = (fields, before = "") => Object.entries(fields ?? {}).flatMap(([name, field]) => {
    let path = `${before}${name}`;
    const paths = [[path, field.type]];
    let inner = field;
    while (inner.type === "list" && inner.of) { inner = inner.of; path += "[]"; }
    return [...paths, ...pathsOf(inner.fields, `${path}.`)];
  });
  const objects = Object.entries(form?.objects ?? {});
  return objects.flatMap(([name, object]) => {
    const meant = [name, ...Object.keys(object.actions ?? {})];
    const isMine = (situation) => objects.length === 1 || meant.some((word) => situation === word || (situation.startsWith(word) && /^[\s.:/]/.test(situation.slice(word.length))));
    const described = Object.entries(situations).filter(([situation]) => isMine(situation)).flatMap(([, { fields }]) => pathsOf(fields));
    const has = (path, type) => described.some(([one, itsType]) => itsType === type && (one === path || one.replace(/^[^.[\]]+\./, "") === path));
    return pathsOf(object.fields).filter(([path, type]) => has(path, type)).map(([path]) => `${name}.${path}`);
  });
}

// The reasons that the second reader named in the order has signed, from the last answer.
async function signedIn(folder) {
  if (!existsSync(join(folder, "answers")) || !existsSync(join(folder, "order.json"))) return {};
  const last = readdirSync(join(folder, "answers")).filter((name) => /^\d{3}-reader\.json$/.test(name)).sort().at(-1);
  if (!last) return {};
  const [{ by, answer }, { reader }] = [await jsonOf(folder, `answers/${last}`), await jsonOf(folder, "order.json")];
  return by === reader && isRecord(answer?.signed) ? answer.signed : {};
}

// On the short way nobody has to stop the program at every moment of writing, and a place needs no fault of its own.
const isShort = async (folder) => existsSync(join(folder, "order.json")) && isShortWay(await jsonOf(folder, "order.json"));

// ids: every case id; byFile: file of own tests → its ids.
export async function lookAtPlaces(folder, description, { ids, byFile }) {
  const nothing = { places: [], status: undefined, form: false, problems: [], named: {}, sweeps: [], swept: [] };
  const card = await finding("card.md", () => readCard(readFileSync(join(folder, "card.md"), "utf8")));
  if (!existsSync(join(folder, "places.json"))) return { ...nothing, form: Boolean(card.form), problems: card.form ? ["places.json is missing: run start first"] : [] };
  const noted = await jsonOf(folder, "places.json");
  // The places are made anew: one that is lost from the file must not be lost from the proof.
  const order = existsSync(join(folder, "order.json")) ? await jsonOf(folder, "order.json") : undefined;
  const places = placesOf(card, order);
  // The sentence for the reader ("what") may be worded otherwise by a newer program; the places themselves may not differ.
  const core = (list) => JSON.stringify(Array.isArray(list) ? list.map((one) => [one?.id, one?.kind]) : list);
  if (noted?.card !== card.sha256 || core(noted.places) !== core(places)) return { ...nothing, form: Boolean(card.form), problems: ["places.json does not belong to card.md: a changed card needs a new folder, and so do other neighbours in the order"] };
  const { lines, situations, places: named = {}, cannot = {}, asked = {} } = description;
  for (const [book, value] of Object.entries({ places: named, cannot, asked })) if (!isRecord(value)) throw new Finding(`describe.mjs, "${book}": it must be a record`);
  for (const [id, list] of Object.entries(named)) if (!isTexts(list)) throw new Finding(`describe.mjs, "places", "${id}": it must be a list of place ids`);
  const status = statusOf(places, { lines, caseIds: ids, fields: fieldsOf(card.form, situations), places: named, cannot, asked, signed: await signedIn(folder) });
  const short = await isShort(folder);
  const isStop = (id) => id.startsWith("stop/");
  const later = short ? status.empty.filter(isStop) : [];
  if (short) status.empty = status.empty.filter((id) => !isStop(id));
  // Who says that a case takes the real answer has to load the file, too.
  const texts = readdirSync(folder).filter((name) => name === "describe.mjs" || /\.(test|help)\.mjs$/.test(name)).map((name) => readFileSync(join(folder, name), "utf8"));
  const unused = Object.values(neighboursOf(order)).map(({ answer }) => answer).filter((answer) => answer && !texts.some((text) => text.includes(answer)));
  const sweepIds = Object.entries(byFile).filter(([name]) => name.endsWith(".sweep.test.mjs")).flatMap(([, own]) => own);
  const writing = Object.entries(card.form?.objects ?? {}).flatMap(([object, { actions = {} }]) => Object.entries(actions).filter(([, { writes = [] }]) => writes.length).map(([action, { writes }]) => [object, action, writes.length]));
  const sweptBy = ([object, action]) => sweepIds.filter((id) => named[id]?.some((one) => one.startsWith(`stop/${object}/${action}/`)));
  return {
    places, status, named, form: Boolean(card.form), short, later,
    problems: [...unreadIn(card, lines), ...status.problems, ...status.empty.map((id) => `empty place: ${id}`), ...unused.map((answer) => `no file of the tests loads ${answer}, the real answer of the neighbour`)],
    swept: writing.map((one) => ({ name: `${one[0]}.${one[1]}`, writes: one[2], ids: sweptBy(one) })).filter(({ ids: own }) => own.length),
    sweeps: writing.filter((one) => !short && !sweptBy(one).length).map(([object, action]) => `no sweep over all moments: ${object}.${action}`),
  };
}

export async function disagreementsIn(folder) {
  if (!existsSync(join(folder, "disagree.json"))) return [];
  const list = await jsonOf(folder, "disagree.json");
  if (!Array.isArray(list)) throw new Finding("disagree.json: it must be a list");
  return list.map((one) => `disagreement open: ${one?.case}`);
}

const MOST_PLACES = 3;
// What must be proven, and by which faults: [{ id, kind, cases, faults }], with the problems that need no run.
export function provesOf({ places, status, named, short = false }, proves, known, { byFile, normal }) {
  if (!isRecord(proves)) throw new Finding('faults.mjs, "proves": it must be a record');
  for (const [id, list] of Object.entries(proves)) if (!isTexts(list)) throw new Finding(`faults.mjs, "proves", "${id}": it must be a list of names`);
  const isPlace = (id) => places.some((place) => place.id === id);
  const tooMany = known.filter((name) => Object.keys(proves).filter((id) => isPlace(id) && proves[id].includes(name)).length > MOST_PLACES);
  const problems = [
    ...[...new Set(Object.values(proves).flat())].filter((name) => !known.includes(name)).map((name) => `proves names an unknown fault: ${name}`),
    ...Object.keys(proves).filter((id) => !isPlace(id)).map((id) => `proves names an unknown place: ${id}`),
  ];
  const filled = new Set(status?.filled);
  const todo = places.filter((place) => needsFault(place) && filled.has(place.id)).map(({ id, kind }) => ({
    id, kind, cases: Object.keys(named).filter((one) => named[one].includes(id)), faults: (Object.hasOwn(proves, id) ? proves[id] : []).filter((name) => known.includes(name)),
  })).filter(({ faults }) => !short || faults.length);
  for (const { id, faults } of todo) if (!faults.length) problems.push(`no fault proves the place: ${id}`);
  problems.push(...tooMany.map((name) => `one fault for more than three places: ${name}`));
  // A blunt fault shows itself only where something must stay green: each own file has a normal run for that.
  const without = Object.keys(byFile).filter((name) => !normal[name].length && todo.some(({ cases }) => cases.some((id) => byFile[name].includes(id))));
  problems.push(...without.map((name) => `no normal run in the file: ${name}`));
  const loose = new Set(without.flatMap((name) => byFile[name]));
  return { problems, loose, todo: todo.map((place) => ({ ...place, faults: place.faults.filter((name) => !tooMany.includes(name)) })) };
}
