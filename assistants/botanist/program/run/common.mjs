// Words and small checks that the parts of "run" share.
import { createHash } from "node:crypto";

export const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
export const isText = (value) => typeof value === "string" && value.trim() !== "";
export const isSum = (value) => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
export const digest = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
// The digest of a record covers everything but itself.
export const digestOfRecord = ({ digest: _digest, ...rest }) => digest(rest);

export function refuse(reason) {
  throw new Error(`botanist.run: ${reason}`);
}

export function onlyFields(record, fields, place, alsoKnown = []) {
  for (const field of fields) if (!Object.hasOwn(record, field)) refuse(`${place}: "${field}" is missing`);
  for (const field of Object.keys(record)) if (!fields.includes(field) && !alsoKnown.includes(field)) refuse(`${place}: unknown field "${field}"`);
}
