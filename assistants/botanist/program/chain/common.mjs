// Words and small checks that the parts of "chain" share.
export const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
export const isText = (value) => typeof value === "string" && value.trim() !== "";

export function refuse(reason) {
  throw new Error(`botanist.chain: ${reason}`);
}

export function onlyFields(record, fields, place, alsoKnown = []) {
  for (const field of fields) if (!Object.hasOwn(record, field)) refuse(`${place}: "${field}" is missing`);
  for (const field of Object.keys(record)) if (!fields.includes(field) && !alsoKnown.includes(field)) refuse(`${place}: unknown field "${field}"`);
}
