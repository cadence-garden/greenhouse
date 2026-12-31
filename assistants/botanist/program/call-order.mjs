// How a call to the model is put together. What is the same in every call of a step within one request stands in the system text, and
// only what differs in the user message: the model's cache holds nothing but a beginning that is the same byte for byte.
// The questions themselves are saved as they always were; here they are only laid out.

// The number of this order; the first one, up to 1.1.3, had all but the form in the user message. Raise it with every change of what the
// functions below give: the set call-words holds a sum for each number. It is not saved, so the files of a request are the same as before.
export const CALL_ORDER = 2;

const COMMON = { intent: ["about"], acts: ["about"], evidence: ["about", "sources"], conflict: ["about", "facts"] };
// The facts S1, S2 … are what the sources said about the two rules of one pair. All others are the same for every pair.
const isOfPair = ({ ref }) => /^S[1-9]/.test(ref);

function partsOf(step, question) {
  const [common, own] = [{}, {}];
  for (const [field, value] of Object.entries(question)) (COMMON[step].includes(field) ? common : own)[field] = value;
  if (step === "conflict") {
    common.facts = question.facts.filter((fact) => !isOfPair(fact));
    const found = question.facts.filter(isOfPair);
    // An empty list would say that there are no facts at all.
    if (found.length) own.facts = found;
  }
  return { common, own };
}

const lettersOf = (value) => JSON.stringify(value, null, 1);
const systemOf = (instruction, ask, common) => `${instruction}\n\n${lettersOf({ ask, ...common })}`;

// One question alone. Faults come only with the second attempt, and only into the user message.
export function callFor(step, { instruction, ask, question, faults }) {
  const { common, own } = partsOf(step, question);
  return { system: systemOf(instruction, ask, common), prompt: lettersOf({ ...own, ...(faults && { faults }) }) };
}

// Several questions of one step in one call. "refuse" is told if they do not share what they have to share.
export function callForAll(step, { instruction, ask, questions, refuse }) {
  const parts = questions.map((question) => partsOf(step, question));
  const system = systemOf(instruction, ask, parts[0].common);
  if (parts.some(({ common }) => systemOf(instruction, ask, common) !== system)) refuse(`the questions of one call to "${step}" do not belong to the same request`);
  return { system, prompt: lettersOf({ pairs: parts.map(({ own }, index) => ({ pair: index + 1, ...own })) }) };
}
