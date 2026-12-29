// Which pairs of rules are asked about, which are carried over from the previous record, which are left out and why, and which
// are held: one of their limits stands in another one, and nobody has decided yet whether it still holds beside it.
import { digest, isRecord, isText, refuse } from "./common.mjs";
import { allPairs, isAuthor, questionOf, readRules } from "./rules.mjs";

export function pairs({ evidence, order, previous = null }) {
  const read = readRules(evidence, order);
  // Nothing is paid for that nobody may read.
  if ([...read.duties, ...read.limits].some((rule) => isAuthor(read.reader, rule))) refuse("reader missing: whoever would read has written one of the rules");
  if (previous !== null && (!isRecord(previous) || !Array.isArray(previous.pairs) || !Array.isArray(previous.rules) || !Array.isArray(previous.limits))) refuse("the previous record is damaged");
  const earlier = previous !== null && previous.about === read.about ? previous : null;
  // An earlier record may name the two rules of a pair the other way round. It is the same pair; the last entry counts.
  const anyOrder = ({ a, b }) => JSON.stringify([a, b].sort());
  // A pair that was held back then, or only looked at, was never examined, so it has no answer to carry over.
  const answered = new Map((earlier?.pairs ?? []).filter(({ answer }) => answer !== "held" && answer !== "clear").map((pair) => [anyOrder(pair), pair]));

  const { compared, notCompared } = allPairs(read);
  const ask = [];
  const carried = [];
  const held = [];
  for (const { a, b } of compared) {
    const questionDigest = digest(questionOf(read, a, b));
    const before = answered.get(anyOrder({ a, b }));
    if (read.uncertain.has(b)) { held.push({ a, b }); continue; }
    if (before?.questionDigest !== questionDigest) { ask.push({ a, b, questionDigest }); continue; }
    if (before.reading && !isText(before.reading.by)) refuse(`the previous record is damaged: nobody has read ${a}, ${b}`);
    // A reading by somebody who counts as an author today is no fresh view any more.
    const isOwnWork = before.reading && [a, b].some((id) => isAuthor(before.reading.by, read.byId.get(id)));
    carried.push({ a, b, questionDigest, tries: before.tries, reading: isOwnWork ? null : before.reading ?? null });
  }
  return { ask, carried, notCompared, held };
}
