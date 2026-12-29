// What a yes gives: one grant for each named place, and which duties get through by it. A grant holds for its action and its text everywhere,
// so a waiting duty that nobody was asked about must not slip through.
import { refuse } from "./common.mjs";

const same = (one, other) => one.action === other.action && one.text === other.text;

// The places a grant could name for this row: those that were asked for, and the words of the sentence where they are enough.
function placesOf(row, asks) {
  const asked = asks.flatMap(({ places = [] }) => places).filter((one) => one.row === row.id);
  const areWordsEnough = !row.marked || !row.place || row.place.from === "runtime";
  return [...asked, ...(areWordsEnough ? row.target.map(({ text }) => ({ action: row.action, text })) : [])];
}

export function rightsOf({ entries, evidence, denies, grants, file }) {
  const waiting = (evidence?.rows ?? []).filter(({ state }) => state !== "ready");
  const dutiesFor = (place) => [...new Set(waiting.filter((row) => placesOf(row, evidence.asks).some((one) => same(one, place))).map(({ serves }) => serves))];
  const yes = entries.filter(({ kind }) => kind === "yes");
  let highest = Math.max(0, ...(grants ?? []).map(({ id }) => Number(/^g(\d+)$/.exec(id)?.[1] ?? 0)));
  const added = [];
  const covers = [];
  for (const { asked, entry, by, name } of yes) for (const { action, text } of entry.places) {
    const place = { action, text };
    const denied = denies?.find((one) => one.action === action && one.target === text);
    if (denied) refuse(`answers: ${asked.id}: stands in denies as ${denied.id}`);
    // Another duty is all right if it gets its own yes for the same place in the same file.
    const known = yes.filter(({ entry: other }) => other.places.some((one) => same(one, place))).flatMap(({ asked: other }) => other.for);
    const others = dutiesFor(place).filter((id) => !known.includes(id));
    if (others.length) refuse(`answers: ${asked.id}: places: the yes would also count for ${others.join(", ")}`);
    const id = `g${(highest += 1)}`;
    added.push({ id, action, target: text, source: `${file}, ${asked.id}, ${by}: ${name}` });
    covers.push({ grant: id, action, text, for: dutiesFor(place) });
  }
  return { added, covers };
}
