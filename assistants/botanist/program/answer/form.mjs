// Checks the file of answers against the questions of the request: every question once, every entry in its exact form, by somebody who may
// answer it. Gives the entries with their questions. No error quotes an answer, a brief or a source; it names the question and the field.
import { isRecord, isText, refuse } from "./common.mjs";

const GIVERS = ["owner", "gardener", "other"];
// Whose rules may somebody take back? The same as in "intent", which would refuse it only after it is paid for.
const MAY_WITHDRAW = { owner: ["owner", "gardener", "other"], gardener: ["gardener", "other"], other: [] };

const TWO = "Which of these two holds?";
const STILL = "Does this limit still hold beside the other?";
const FOREIGN = "This limit does not come from you. Does it hold?";
const LIMITS = "Do these limits hold for the job only, or for the assistant too?";
const WHAT = "What exactly is to happen here?";
const TO_BE_SAID = [WHAT, "The sentence could not be read in two attempts. Can it be said more simply?"];
const NO_PLACE = "The sentence names no place. Where may it ";

const FIELDS = { sentence: ["replaces", "texts"], withdraw: ["rules"], yes: ["places"], both: ["text", "source"], fact: ["text"], "job-only": [], "assistant-too": [], open: [] };
const KNOWN = ["question", "kind", "by", "name", ...new Set(Object.values(FIELDS).flat())];

const isMissingFact = ({ from, question, places }) => (from === "evidence" && !places.length && question !== LIMITS && !TO_BE_SAID.includes(question) && !question.startsWith(NO_PLACE))
  || (from === "conflict" && ![TWO, STILL, FOREIGN].includes(question));
const FITS = {
  sentence: () => true, withdraw: () => true, open: () => true,
  yes: ({ places }) => places.length > 0,
  both: ({ question }) => question === TWO || question === STILL,
  fact: isMissingFact,
  "job-only": ({ question }) => question === LIMITS,
  "assistant-too": ({ question }) => question === LIMITS,
};

const isLine = (value) => isText(value) && !/[\p{Cc}\u2028\u2029]/u.test(value);
const isTextList = (value) => Array.isArray(value) && Array.from(value).every(isText);
const isPlace = (value) => isRecord(value) && Object.keys(value).sort().join() === "action,text" && isText(value.action) && isText(value.text);
// A paragraph of its own: no empty line, and no line that begins a heading, a list, a quote, a table or code.
const isParagraph = (text) => text.split("\n").every((line, index, all) => (line.trim() !== "" || index === all.length - 1) && !/^\s*(?:#+(?:\s|$)|[-*+•](?:\s|$)|\d+[.)](?:\s|$)|>|\||`{3}|~{3})/.test(line));
const isDouble = (list) => new Set(list.map((one) => JSON.stringify(one))).size !== list.length;

// "ruleOf" gives the rule or the undecided sentence with this id: { by, ... }.
function checkEntry(entry, asked, giver, ruleOf) {
  const wrong = (field) => refuse(`answers: ${asked.id}: ${field}`);
  const { kind } = entry;
  if (typeof kind !== "string" || !Object.hasOwn(FIELDS, kind)) wrong("kind");
  // Two limits that both stay need no reason: nobody says that they contradict each other.
  const fields = kind === "both" && asked.question === STILL ? [] : FIELDS[kind];
  const own = ["question", "kind", ...fields];
  for (const field of own) if (!Object.hasOwn(entry, field)) wrong(field);
  for (const field of Object.keys(entry)) if (!own.includes(field) && field !== "by" && field !== "name") wrong(KNOWN.includes(field) ? field : "unknown field");
  if (Object.hasOwn(entry, "by") !== Object.hasOwn(entry, "name")) wrong(Object.hasOwn(entry, "by") ? "name" : "by");
  const { by, name } = Object.hasOwn(entry, "by") ? entry : giver;
  if (!GIVERS.includes(by)) wrong("by");
  if (!isLine(name)) wrong("name");
  if (by === "other" && kind !== "open" && !(kind === "fact" && asked.from === "evidence")) wrong("by");
  if (!FITS[kind](asked)) wrong("kind");

  const field = kind === "sentence" ? "replaces" : "rules";
  const rules = entry[field];
  if (rules !== undefined) {
    if (!isTextList(rules) || isDouble(rules) || !rules.every((id) => asked.for.includes(id)) || (kind === "withdraw" && !rules.length)) wrong(field);
    const giverOf = (id) => { const said = ruleOf(id)?.by; return GIVERS.includes(said) ? said : "owner"; };
    if (!rules.every((id) => MAY_WITHDRAW[by].includes(giverOf(id)))) wrong("by");
    // Only the giver of a duty can say what it means. Anything else would bring the same question back.
    if (asked.question === WHAT && !rules.length && by !== "owner" && asked.for.every((id) => giverOf(id) === "owner")) wrong("by");
  }
  if (kind === "sentence" && !(isTextList(entry.texts) && entry.texts.length && entry.texts.every(isParagraph) && !isDouble(entry.texts))) wrong("texts");
  if (kind === "yes") {
    const { places } = entry;
    if (!Array.isArray(places) || !places.length || !Array.from(places).every(isPlace) || isDouble(places.map(({ action, text }) => [action, text]))) wrong("places");
    if (!places.every((one) => asked.places.some(({ action, text }) => action === one.action && text === one.text))) wrong("places");
  }
  if (fields.includes("text")) {
    if (!isText(entry.text)) wrong("text");
    if (kind === "both" && !isLine(entry.source)) wrong("source");
  }
  return { asked, kind: kind === "both" && !fields.length ? "stay" : kind, entry, rules: rules ?? [], by, name };
}

export function checkAnswers(given, questions, ruleOf) {
  if (!isRecord(given)) refuse("answers: not a record");
  for (const field of ["requestId", "by", "name", "answers"]) if (!Object.hasOwn(given, field)) refuse(`answers: "${field}" is missing`);
  if (Object.keys(given).length !== 4) refuse("answers: an unknown field");
  const { requestId, by, name, answers } = given;
  if (typeof requestId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(requestId) || requestId.endsWith(".")) refuse("answers: requestId");
  if (!GIVERS.includes(by)) refuse("answers: by");
  if (!isLine(name)) refuse("answers: name");
  if (!Array.isArray(answers)) refuse("answers: no list");
  const known = new Map(questions.map((one) => [one.id, one]));
  const seen = new Set();
  Array.from(answers).forEach((entry, index) => {
    if (!isRecord(entry) || !isText(entry.question)) refuse(`answers: entry ${index + 1}: question`);
    // An unknown name can be any text, so only what looks like the number of a question is repeated.
    if (!known.has(entry.question)) refuse(`answers: ${/^Q\d{1,4}$/.test(entry.question) ? entry.question : `entry ${index + 1}`}: unknown`);
    if (seen.has(entry.question)) refuse(`answers: ${entry.question}: twice`);
    seen.add(entry.question);
  });
  for (const { id } of questions) if (!seen.has(id)) refuse(`answers: ${id}: missing`);
  return Array.from(answers, (entry) => checkEntry(entry, known.get(entry.question), { by, name }, ruleOf));
}
