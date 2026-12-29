// Compares an answer with its question. It is accepted as it is, without any repair, or all its faults come back with their
// places, from top to bottom. A fault that only follows from another is not named. Only a damaged question throws.
import { hasOnly, isRecord, isText, isTexts, readable, refuse, stands } from "./common.mjs";

const FIELDS = ["result", "lines", "cases", "asks", "note"];
// How many entries each list has for each result.
const AMOUNT = {
  compatible: { lines: (number) => number >= 1, cases: (number) => number === 2, asks: (number) => number === 0 },
  fact: { lines: (number) => number === 0, cases: (number) => number === 0, asks: (number) => number >= 1 },
  conflict: { lines: (number) => number === 0, cases: (number) => number === 1, asks: (number) => number === 0 },
};
const KINDS = ["shared", "forbidden", "clash"];
const isApart = ({ follows, breaks }) => follows.every((ref) => !breaks.includes(ref));
// What the cases of a result must look like, one after the other. The refs are already known to be right and without repeats.
const CASES = {
  compatible: [
    ({ kind, follows, breaks }) => kind === "shared" && follows.length === 2 && breaks.length === 0,
    (one) => one.kind === "forbidden" && one.breaks.length >= 1 && isApart(one),
  ],
  fact: [],
  conflict: [(one) => one.kind === "clash" && one.follows.length === 1 && one.breaks.length === 1 && isApart(one)],
};

function textsOf(question) {
  const entry = (one, fields, place) => {
    if (!isRecord(one) || !hasOnly(one, fields) || !isText(one.ref) || !isText(one.text) || !isTexts(one.under)) refuse(`the question is damaged: ${place}`);
    return [one.ref, [one.text, ...one.under]];
  };
  if (!isRecord(question) || !hasOnly(question, ["about", "rules", "facts"]) || !isText(question.about)) refuse("the question is damaged");
  const { rules, facts } = question;
  if (!Array.isArray(rules) || rules.length !== 2 || !Array.isArray(facts)) refuse("the question is damaged: two rules and the facts are needed");
  const known = [...rules.map((rule, index) => entry(rule, ["ref", "kind", "under", "text"], `rules[${index}]`)), ...Array.from(facts, (fact, index) => entry(fact, ["ref", "under", "text"], `facts[${index}]`))];
  if (!rules.every(({ kind }) => kind === "duty" || kind === "limit")) refuse("the question is damaged: a rule is neither duty nor limit");
  const texts = new Map(known);
  if (texts.size !== known.length) refuse("the question is damaged: a ref stands twice");
  return { texts, ruleRefs: rules.map(({ ref }) => ref) };
}

export function check(question, given) {
  const { texts, ruleRefs } = textsOf(question);
  const answer = readable(given);
  const faults = [];
  const fault = (code, place) => { faults.push({ code, place }); };
  if (!isRecord(answer)) return { ok: false, faults: [{ code: "shape", place: "answer" }] };
  if (!hasOnly(answer, FIELDS)) fault("shape", "answer");
  const { result } = answer;
  const isKnown = typeof result === "string" && Object.hasOwn(AMOUNT, result);
  if (!isKnown) fault("shape", "result");

  // The entries of a list, or none if it is no list. Says whether their number is right.
  function listOf(field) {
    if (!Array.isArray(answer[field])) { fault("shape", field); return { entries: [], isRight: false }; }
    const isRight = isKnown && AMOUNT[result][field](answer[field].length);
    if (isKnown && !isRight) fault("amount", field);
    return { entries: Array.from(answer[field]), isRight };
  }

  function quotes(field) {
    listOf(field).entries.forEach((quote, index) => {
      const place = `${field}[${index}]`;
      if (!isRecord(quote)) { fault("shape", place); return; }
      if (!hasOnly(quote, ["ref", "words"])) fault("shape", place);
      const isRef = isText(quote.ref);
      if (!isRef) fault("shape", `${place}.ref`);
      else if (!texts.has(quote.ref)) fault("ref", `${place}.ref`);
      if (!isText(quote.words)) fault("shape", `${place}.words`);
      else if (texts.has(quote.ref) && !texts.get(quote.ref).some((text) => stands(quote.words, text))) fault("quote", `${place}.words`);
    });
  }

  function refsAreRight(list, place) {
    if (!Array.isArray(list)) { fault("shape", place); return false; }
    const before = faults.length;
    Array.from(list).forEach((ref, index) => {
      if (!isText(ref)) fault("shape", `${place}[${index}]`);
      else if (!ruleRefs.includes(ref) || list.indexOf(ref) !== index) fault("ref", `${place}[${index}]`);
    });
    return faults.length === before;
  }

  quotes("lines");
  const { entries, isRight } = listOf("cases");
  entries.forEach((one, index) => {
    const place = `cases[${index}]`;
    if (!isRecord(one)) { fault("shape", place); return; }
    if (!hasOnly(one, ["kind", "situation", "follows", "breaks"])) fault("shape", place);
    const isKind = KINDS.includes(one.kind);
    if (!isKind) fault("shape", `${place}.kind`);
    if (!isText(one.situation)) fault("shape", `${place}.situation`);
    const isFollows = refsAreRight(one.follows, `${place}.follows`);
    const isBreaks = refsAreRight(one.breaks, `${place}.breaks`);
    if (isRight && isKind && isFollows && isBreaks && !CASES[result][index](one)) fault("case", place);
  });
  quotes("asks");
  if (!isText(answer.note)) fault("shape", "note");
  return faults.length ? { ok: false, faults } : { ok: true, answer };
}
