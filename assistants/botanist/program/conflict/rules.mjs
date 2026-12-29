// Reads the record of botanist.evidence and the order into rules, facts and pairs. pairs, ask and join all start here,
// so they cannot see different rules. Whatever is damaged is refused.
import { contained } from "../forecast/index.mjs";
import { digest, isRecord, isText, isTexts, letters, refuse } from "./common.mjs";

const NO_EFFECT = ["read", "answer"];

// Lists that the record of evidence always holds. If one is missing, something was lost, and a limit could go with it.
const ALWAYS = ["duties", "limits", "rows", "exclusions", "open", "sources"];
// Under these names a question shows its facts; a rule with such a name could never be asked about.
const isNameOfFact = (id) => /^[FCGS][1-9][0-9]*$/.test(id);

const listOf = (record, field, place) => {
  const list = record[field] ?? [];
  if (!Array.isArray(list)) refuse(`${place}.${field}: not a list`);
  return Array.from(list);
};

function ruleOf(entry, kind, place) {
  if (!isRecord(entry) || !isText(entry.id)) refuse(`${place}: no id`);
  if (entry.kind !== kind) refuse(`${place}: not a ${kind}`);
  if (!isText(entry.by)) refuse(`${place}: nobody said it`);
  if (!isTexts(entry.under)) refuse(`${place}: "under" holds no texts`);
  if (!isText(entry.words)) refuse(`${place}: no words`);
  return { id: entry.id, kind, under: [...entry.under], text: entry.words, by: [entry.by], serves: [entry.id], rows: [] };
}

const limitWithoutAuthor = (id, text) => ({ id, kind: "limit", under: [], text, by: [], serves: [id], rows: [] });

// Without its own id, and with "own" in place of the duty it serves: only then can two rows be equal.
function contentOf(row) {
  const { id: _id, serves, ...rest } = row;
  const own = (value) => {
    if (Array.isArray(value)) return value.map(own);
    if (!isRecord(value)) return value;
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => (key === "ref" && inner === serves ? ["own", true] : [key, own(inner)])));
  };
  return letters(own(rest));
}

// Equal rules become one; the first gives it its id. A duty without rows is equal to nothing, because nobody knows what it does.
function together(rules) {
  const found = new Map();
  const equal = [];
  for (const rule of rules) {
    const content = letters({ kind: rule.kind, under: rule.under, text: rule.text, rows: rule.rows.map(contentOf).sort() });
    const key = rule.kind === "duty" && rule.rows.length === 0 ? `alone ${rule.id}` : content;
    const first = found.get(key);
    if (first) {
      first.serves.push(...rule.serves);
      first.rows.push(...rule.rows);
      first.by.push(...rule.by);
      equal.push({ a: first.id, b: rule.id, reason: "equal" });
    } else found.set(key, { ...rule, content: digest(content) });
  }
  return { rules: [...found.values()], equal };
}

function factsOf(order, about) {
  const facts = listOf(order, "facts", "order").map((fact, index) => {
    if (!isRecord(fact) || !isText(fact.id) || !isText(fact.text) || !isText(fact.source)) refuse(`order.facts[${index}]: a fact needs an id, a text and a source`);
    return { ref: `F${index + 1}`, under: [], text: fact.text };
  });
  const { chain } = order;
  let place = `${about} works for somebody who gives it its tasks.`;
  if (chain !== undefined && chain !== null) {
    if (!isRecord(chain) || !isText(chain.above) || !isTexts(chain.below ?? [])) refuse("order.chain: needs above and below");
    place = `${about} works for ${chain.above}.`;
    if (chain.below?.length) place += ` ${about} gives work to ${chain.below.join(", ")}.`;
  }
  facts.push({ ref: "C1", under: [], text: place });
  listOf(order, "grants", "order").forEach((grant, index) => {
    if (!isRecord(grant) || !isText(grant.action) || !isText(grant.target)) refuse(`order.grants[${index}]: a grant needs an action and a target`);
    facts.push({ ref: `G${index + 1}`, under: [], text: `${about} may ${grant.action} ${grant.target}.` });
  });
  return facts;
}

export function readRules(evidence, order) {
  if (!isRecord(evidence)) refuse("no record of evidence");
  for (const field of ALWAYS) if (!Array.isArray(evidence[field])) refuse(`evidence.${field}: the list is missing`);
  if (!isRecord(order)) refuse("no order");
  const { about } = order;
  if (!isText(about)) refuse("order.about: no text");
  // Only a number for the forecast. It stops nothing, but a wrong one is refused.
  if (order.maxPairs !== undefined && order.maxPairs !== null && !(Number.isInteger(order.maxPairs) && order.maxPairs >= 1)) refuse("order.maxPairs: a whole number from 1");
  if (order.reader !== undefined && order.reader !== null && !isText(order.reader)) refuse("order.reader: no text");

  const duties = listOf(evidence, "duties", "evidence").map((duty, index) => ruleOf(duty, "duty", `evidence.duties[${index}]`));
  const limits = listOf(evidence, "limits", "evidence").map((limit, index) => ruleOf(limit, "limit", `evidence.limits[${index}]`));
  // As long as nobody has decided about denies, the exclusions hold as limits.
  if (evidence.denies === undefined || evidence.denies === null) {
    listOf(evidence, "exclusions", "evidence").forEach((text, index) => {
      if (!isText(text)) refuse(`evidence.exclusions[${index}]: no text`);
      limits.push(limitWithoutAuthor(`X${index + 1}`, text));
    });
  } else {
    listOf(evidence, "denies", "evidence").forEach((deny, index) => {
      if (!isRecord(deny) || !isText(deny.id) || !isText(deny.action) || !isText(deny.target)) refuse(`evidence.denies[${index}]: needs id, action and target`);
      limits.push(limitWithoutAuthor(deny.id, `${about} may not ${deny.action} ${deny.target}.`));
    });
  }
  const known = new Map();
  for (const rule of [...duties, ...limits]) {
    if (known.has(rule.id)) refuse(`"${rule.id}" stands twice`);
    if (isNameOfFact(rule.id)) refuse(`"${rule.id}" is the name of a fact`);
    known.set(rule.id, rule);
  }
  const rowIds = new Set();
  listOf(evidence, "rows", "evidence").forEach((row, index) => {
    if (!isRecord(row) || !isText(row.id) || rowIds.has(row.id)) refuse(`evidence.rows[${index}]: no id of its own`);
    rowIds.add(row.id);
    if (known.get(row.serves)?.kind !== "duty") refuse(`row ${row.id}: serves a duty that is not there`);
    known.get(row.serves).rows.push(row);
  });

  const one = together(duties);
  const other = together(limits);
  const rules = [...one.rules, ...other.rules];
  const byId = new Map(rules.flatMap((rule) => rule.serves.map((id) => [id, rule])));
  // An open point about a limit that is not there: the limit was lost. Seen here, before anything is asked and paid for.
  const foreign = listOf(evidence, "open", "evidence").filter((point) => point?.type === "foreign-limit").map(({ id, concerns }) => {
    const limit = byId.get(concerns);
    if (limit?.kind !== "limit") refuse(`open point ${id}: its limit is not there`);
    return { id, limit: limit.id };
  });
  const stay = listOf(order, "stay", "order");
  stay.forEach((entry, index) => { if (!isRecord(entry) || !isTexts(entry.limits) || !isText(entry.source)) refuse(`order.stay[${index}]: needs limits and source`); });
  // Limits of the brief that stand in one another. The pairs of the inner one wait for the answer.
  const nested = order.isNested === false ? [] : contained(listOf(evidence, "limits", "evidence"), stay);
  const uncertain = new Set(nested.map(({ inner }) => byId.get(inner).id));
  const sources = new Set(listOf(evidence, "sources", "evidence").map((source) => source?.id));
  return { about, nested, uncertain, duties: one.rules, limits: other.rules, equal: [...one.equal, ...other.equal], byId, foreign, facts: factsOf(order, about), sources, reader: order.reader ?? "gardener", isChainGiven: isRecord(order.chain) };
}

// Every possible pair stands in exactly one of the two lists.
export function allPairs({ duties, limits, equal }) {
  const isQuiet = (duty) => duty.rows.length > 0 && duty.rows.every((row) => NO_EFFECT.includes(row.action));
  const compared = [];
  const notCompared = [...equal];
  duties.forEach((duty, index) => {
    for (const later of duties.slice(index + 1)) {
      if (isQuiet(duty) && isQuiet(later)) notCompared.push({ a: duty.id, b: later.id, reason: "no-effect" });
      else compared.push({ a: duty.id, b: later.id });
    }
    for (const limit of limits) compared.push({ a: duty.id, b: limit.id });
  });
  return { compared, notCompared };
}

// What the sources said about a rule: every quote from one of them, in the order of the fields.
function findingsOf(rule, sources) {
  const quotes = rule.rows.flatMap((row) => [row.actor, row.trigger, row.effect, row.target, ...(Array.isArray(row.needs) ? row.needs.map((need) => need?.from) : [])]);
  return quotes.flatMap((list) => (Array.isArray(list) ? list : [])).filter((quote) => sources.has(quote?.ref) && isText(quote.text)).map((quote) => quote.text);
}

export function questionOf(read, a, b) {
  const [one, other] = [a, b].map((id) => read.byId.get(id) ?? refuse(`there is no rule "${id}"`));
  if (one === other) refuse(`"${a}" and "${b}" are the same rule`);
  if (one.kind === "limit" && other.kind === "limit") refuse("two limits are not compared");
  const place = (rule) => (rule.kind === "limit" ? Infinity : read.duties.indexOf(rule));
  const pair = place(one) < place(other) ? [one, other] : [other, one];
  const found = [...new Set(pair.flatMap((rule) => findingsOf(rule, read.sources)))];
  return {
    about: read.about,
    rules: pair.map(({ id, kind, under, text }) => ({ ref: id, kind, under: [...under], text })),
    facts: [...read.facts.map((fact) => ({ ...fact, under: [] })), ...found.map((text, index) => ({ ref: `S${index + 1}`, under: [], text }))],
  };
}

const sameName = (one, other) => one.trim().toLowerCase() === other.trim().toLowerCase();
export const isAuthor = (name, rule) => rule.by.some((author) => sameName(author, name));
