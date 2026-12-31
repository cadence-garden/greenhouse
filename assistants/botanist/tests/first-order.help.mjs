// Puts a call to the model back into the order it had up to 1.1.3, when everything but the form stood in the user message. So the sets that were
// written then see the same words as always, letter for letter, and still demand the same. A call that is in that order already stays as it is.
// The order of today is tested in call-words/ alone.
const FIELDS = ["pair", "about", "passages", "base", "inputDigest", "duty", "step", "points", "sources", "rules", "facts", "faults"];
const START = '\n\n{\n "ask": ';

export function inFirstOrder(given) {
  const at = given.system.indexOf(START);
  if (at < 0) return given;
  const { ask, ...common } = JSON.parse(given.system.slice(at));
  const { pairs, ...alone } = JSON.parse(given.prompt);
  const whole = (own) => {
    const all = { ...common, ...own, ...(common.facts && { facts: [...common.facts, ...(own.facts ?? [])] }) };
    const strange = Object.keys(all).find((field) => !FIELDS.includes(field));
    if (strange) throw new Error(`a call holds the field "${strange}", which no step has`);
    return Object.fromEntries(FIELDS.filter((field) => Object.hasOwn(all, field)).map((field) => [field, all[field]]));
  };
  return { ...given, system: given.system.slice(0, at), prompt: JSON.stringify({ ask, ...(pairs ? { pairs: pairs.map(whole) } : whole(alone)) }, null, 1) };
}
