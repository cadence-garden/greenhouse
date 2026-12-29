// The short look at all pairs of the small way: the table that is asked, and the check of its answer.
import { questionOf, readRules } from "./rules.mjs";

const unique = (list) => [...new Map(list.map((one) => [JSON.stringify(one), one])).values()];
const isRow = (row, index) => row?.pair === index + 1 && (row.result === "clear" || row.result === "look") && typeof row.why === "string" && row.why.trim() !== "";

// Each rule and each fact stands there once, in the order in which the pairs bring them. A fact has no ref: every pair numbers its sources for itself.
export function tableOf({ evidence, order, pairs }) {
  const read = readRules(evidence, order);
  const questions = pairs.map(({ a, b }) => questionOf(read, a, b));
  return {
    about: read.about,
    rules: unique(questions.flatMap(({ rules }) => rules)),
    facts: unique(questions.flatMap(({ facts }) => facts.map(({ text }) => text))),
    pairs: pairs.map(({ a, b }, index) => ({ pair: index + 1, a, b })),
  };
}

// The whole list or nothing: after a gap nobody can tell which mark belongs to which pair.
export function checkLook(table, answer) {
  const rows = answer?.rows;
  const isRight = Array.isArray(rows) && rows.length === table.pairs.length && Array.from(rows).every(isRow);
  return isRight ? { ok: true, rows: rows.map(({ pair, result, why }) => ({ pair, result, why })) } : { ok: false, faults: [{ code: "list", place: "rows" }] };
}
