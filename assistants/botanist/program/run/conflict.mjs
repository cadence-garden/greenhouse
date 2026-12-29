// The table of botanist.conflict: what "run" needs to know about it.
import { ask, check, checkLook, join, pairs, tableOf } from "../conflict/index.mjs";
import { isWanted, MOST_PAIRS, wayOf } from "../small-way.mjs";
import { isRecord, refuse } from "./common.mjs";
import { lookNode, nodeOf } from "./node.mjs";
import { PAIRS_IN_A_CALL } from "../usual.mjs";

const MOST = 6;

// What version 1 began has asked its pairs already. None of them is held afterwards.
const orderOf = ({ basis, fields, began }) => ({ about: basis.about, ...fields, ...(began === "1" && { isNested: false }) });
const pairsOf = (known) => pairs({ evidence: known.basis, order: orderOf(known), previous: known.previous });

// A pair as the name of a file. Ids from an order can hold any sign, and on some disks "g1" is "G1": then the place in the list names it.
const isPlain = (id) => /^[DLX][1-9][0-9]*$/.test(id);
function keysOf({ ask: asked, carried }) {
  return new Map([...asked, ...carried].map(({ a, b }, index) => [JSON.stringify([a, b]), isPlain(a) && isPlain(b) ? `${a}_${b}` : `pair-${index + 1}`]));
}
const keyIn = (keys, { a, b }) => keys.get(JSON.stringify([a, b]));

// The small way holds up to the largest table it was tried with. It depends only on what the order began with, so it never changes.
const isSmall = (known, found) => isWanted(known) && found.ask.length <= MOST_PAIRS;
const isClear = ({ marks }, index) => marks?.[index]?.result === "clear";
const toExamine = (known, found) => found.ask.filter((_, index) => !isClear(known, index));

function joined(known, readings) {
  const found = pairsOf(known);
  const answers = toExamine(known, found).map(({ a, b, questionDigest }, index) => ({ a, b, questionDigest, tries: known.stages.conflict[index].tries }));
  const cleared = isSmall(known, found) ? found.ask.flatMap(({ a, b }, index) => (isClear(known, index) ? [{ a, b, why: known.marks[index].why }] : [])) : null;
  return join({ evidence: known.basis, order: orderOf(known), pairs: found, answers, readings, cleared });
}

export const conflict = {
  name: "conflict",
  version: "2",
  basis: "evidence",
  isOwnCarry: true, // "pairs" finds the earlier answers itself, in the previous record

  fields(workOrder) {
    const { grants, fields = {} } = workOrder;
    if (!isRecord(fields)) refuse("packet: fields is no record");
    const { facts, chain, reader, maxPairs, perCall, stay } = fields;
    const way = wayOf(fields, refuse);
    if (perCall !== undefined && !(Number.isInteger(perCall) && perCall >= 1 && perCall <= MOST)) refuse(`packet: fields.perCall is a whole number from 1 to ${MOST}`);
    // A field that is missing stays missing: "not decided" is not the same as "none".
    return Object.fromEntries(Object.entries({ grants, facts, chain, reader, maxPairs, perCall, stay, way }).filter(([, value]) => value !== undefined));
  },
  // What version 1 saved of the packet: it did not know these fields and passed them over.
  fieldsOfVersion: (fields, version) => { if (version !== "1") return fields; const { perCall: _perCall, stay: _stay, way: _way, ...rest } = fields; return rest; },
  tryOut: (known) => { pairsOf(known); },
  // One short look before anything is examined. No pair to ask, no look.
  look: {
    node: lookNode,
    table: (known) => { const found = pairsOf(known); return isSmall(known, found) && found.ask.length ? tableOf({ evidence: known.basis, order: orderOf(known), pairs: found.ask }) : null; },
    check: checkLook,
    // If no list could be read, every pair is examined.
    marks: (table, result) => (result?.ok ? result.rows : table.pairs.map(() => ({ result: "look", why: "" }))),
    isSmall: (known) => isSmall(known, pairsOf(known)),
  },
  // For the answer of the chain: how far the pairs were examined, or that there were too many of them.
  shown(known) {
    if (!isWanted(known)) return {};
    const found = pairsOf(known);
    if (!isSmall(known, found)) return { tooMany: found.ask.length };
    if (found.ask.length && !known.marks) return {};
    const notClosely = found.ask.filter((_, index) => isClear(known, index)).length;
    return { looked: { all: found.ask.length + found.carried.length + found.held.length, closely: found.carried.length + (known.stages.conflict?.length ?? 0), notClosely } };
  },
  stages: [{
    name: "conflict",
    node: nodeOf("conflict"),
    // Version 1 asked each pair alone. What it began goes on so, or its paid answers would not fit any more.
    perCall: ({ fields, began }) => (began === "1" ? 1 : fields.perCall ?? PAIRS_IN_A_CALL),
    questions(known) {
      const found = pairsOf(known);
      const keys = keysOf(found);
      return toExamine(known, found).map(({ a, b }) => ({ key: keyIn(keys, { a, b }), question: ask({ evidence: known.basis, order: orderOf(known), a, b }) }));
    },
    check,
  }],
  reader: {
    keys: (known) => [...keysOf(pairsOf(known)).values()],
    open: (known) => joined(known, known.readings).toRead,
    accept(known, before, fresh) {
      const keys = keysOf(pairsOf(known));
      joined(known, [...before, ...fresh]); // refuses what is no reading of an open pair, and a second one
      return fresh.map((reading) => ({ key: keyIn(keys, reading), reading }));
    },
  },
  record: (known) => {
    const { station: _station, ...rest } = joined(known, known.readings);
    return rest;
  },
};
