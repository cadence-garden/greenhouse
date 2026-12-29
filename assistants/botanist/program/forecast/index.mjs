// How large does the work become, when is it more than was estimated, and which limits stand in one another? Only calculates.
// A number is never a reason to stop: whoever calls this works on.
import { countedWords } from "../counted.mjs";
import { ACTS_IN_A_CALL, MOST_PAIRS, PROOFS_IN_A_CALL } from "../small-way.mjs";
import { PAIRS_IN_A_CALL } from "../usual.mjs";

// Averages of three measured runs, and for pairs asked together that of their proof; 2026-12-27, in tokens.
const COST = { acts: 2800, evidence: 3700, pairAlone: 2800, pairTogether: 1000, reading: 700 };
// The small way: "pair" is 120 for the look and a quarter of 1,000 for a close examination. "evidence" and the quarter are estimates.
const SMALL = { acts: 800, evidence: 1700, pair: 370, pairsInAPart: 24 };
const isSmall = ({ way } = {}) => way === "small";
const perCallOf = ({ perCall } = {}) => perCall ?? PAIRS_IN_A_CALL;
const costOfPair = (fields) => isSmall(fields) ? SMALL.pair : costInChain(fields);
const costInChain = (fields) => (perCallOf(fields) > 1 ? COST.pairTogether : COST.pairAlone) + COST.reading;

function refuse(reason) {
  throw new Error(`botanist.forecast: ${reason}`);
}

// What the order estimates, in tokens, or null.
export function estimateOf(fields = {}) {
  const { estimate, maxPairs } = fields;
  for (const [name, value] of Object.entries({ estimate, maxPairs })) if (value !== undefined && value !== null && !(Number.isInteger(value) && value >= 1)) refuse(`packet: fields.${name} is a whole number from 1`);
  return estimate ?? (maxPairs ? maxPairs * costOfPair(fields) : null);
}

// "denies" is undefined if nobody has decided about them; then the exclusions of the order hold as limits. "conflict" asks about both.
export function forecast({ record: { duties, limits, exclusions = [] }, fields, denies }) {
  const rules = [...limits.map(({ under, words }) => ({ under, words })), ...(denies ? denies.map(({ action, target }) => ({ action, target })) : exclusions.map((words) => ({ under: [], words })))];
  // The same rule twice is asked about once.
  const different = (list) => new Set(list.map((one) => JSON.stringify(one))).size;
  // The pairs of a limit that stands in another one are held back and may never be asked.
  const mayBeHeld = new Set(contained(limits, fields?.stay).map(({ inner }) => inner));
  const sure = rules.filter((_rule, index) => !mayBeHeld.has(limits[index]?.id));
  const certain = different(duties.map(({ under, words }) => ({ under, words }))) * different(sure);
  const atMost = duties.length * rules.length + (duties.length * (duties.length - 1)) / 2;
  // The ref of a duty from the base names a passage of an earlier brief.
  const byRef = new Map();
  for (const { id, ref, from } of duties) if (from !== "base") byRef.set(ref, [...(byRef.get(ref) ?? []), id]);
  return {
    certain, atMost,
    // With more pairs the chain takes over. Too high is better here than too low.
    tokens: isSmall(fields) && atMost <= MOST_PAIRS ? duties.length * (SMALL.acts + SMALL.evidence) + atMost * SMALL.pair : duties.length * (COST.acts + COST.evidence) + atMost * costInChain(fields),
    estimate: estimateOf(fields),
    severalFrom: [...byRef].filter(([, ids]) => ids.length > 1).map(([ref, ids]) => ({ ref, ids })),
  };
}

// In how many steps the work is done, for the signal line.
export function partsOf({ duties, atMost, fields }) {
  if (isSmall(fields) && atMost <= MOST_PAIRS) return 2 + Math.ceil(duties / ACTS_IN_A_CALL) + Math.ceil(duties / PROOFS_IN_A_CALL) + Math.ceil(atMost / SMALL.pairsInAPart);
  return 1 + 2 * duties + Math.ceil(atMost / perCallOf(fields));
}

// Limits of which all words that count stand in another one: { inner, outer }. Those in one entry of "stay" were decided already.
export function contained(limits, stay = []) {
  const all = limits.map(({ id, words }) => ({ id, words, set: countedWords(words) }));
  const isIn = (one, other) => one.set.size > 0 && [...one.set].every((word) => other.set.has(word));
  const isDecided = (one, other) => stay.some((entry) => entry.limits.includes(one.id) && entry.limits.includes(other.id));
  const numberOf = ({ id }) => Number(id.slice(1));
  const found = [];
  all.forEach((one, index) => {
    for (const other of all.slice(index + 1)) {
      if (one.words === other.words || isDecided(one, other)) continue;
      const [first, second] = numberOf(one) <= numberOf(other) ? [one, other] : [other, one];
      if (isIn(first, second)) found.push({ inner: first.id, outer: second.id });
      else if (isIn(second, first)) found.push({ inner: second.id, outer: first.id });
    }
  });
  return found;
}

// The highest n that is reached, with n doublings of the estimate, if it is not written yet. Without an estimate the forecast takes its place.
export function signalFor({ used, forecast: expected, estimate, written }) {
  const base = estimate ?? expected;
  if (!base) return null;
  let number = 0;
  const isReached = (limit) => used >= limit || (estimate !== null && expected > limit);
  while (isReached(base * 2 ** (number + 1))) number += 1;
  return number > written ? number : null;
}
