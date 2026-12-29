// Words and small checks that the programs around botanist.conflict share.
import { createHash } from "node:crypto";

export const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
export const isText = (value) => typeof value === "string" && value.trim() !== "";
export const isTexts = (value) => Array.isArray(value) && Array.from(value).every(isText);
export const hasOnly = (record, fields) => Object.keys(record).every((field) => fields.includes(field));
export const digest = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const nameOf = ({ a, b }) => JSON.stringify([a, b]);

export function refuse(reason) {
  throw new Error(`botanist.conflict: ${reason}`);
}

// The same content gives the same text, whatever the order of its fields.
export function letters(value) {
  if (Array.isArray(value)) return `[${value.map(letters).join(",")}]`;
  if (isRecord(value)) return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${letters(value[key])}`).join(",")}}`;
  return JSON.stringify(value) ?? "null";
}

// Reads a foreign value once into plain records and lists. What cannot be read counts as missing.
function plain(value, known) {
  if (value === null || typeof value !== "object") return value;
  if (known.has(value)) return known.get(value);
  const isList = Array.isArray(value);
  const copy = isList ? new Array(value.length) : {};
  known.set(value, copy);
  for (const key of isList ? copy.keys() : Object.keys(value)) {
    let read;
    try { read = plain(value[key], known); } catch { read = undefined; }
    // Not "copy[key] = read": a field named "__proto__" would disappear.
    Object.defineProperty(copy, key, { value: read, enumerable: true, writable: true, configurable: true });
  }
  return copy;
}
export function readable(value) {
  try { return plain(value, new Map()); } catch { return undefined; }
}

// Does the quote stand there letter for letter, with whole words at both ends?
export function stands(quote, text) {
  for (let at = text.indexOf(quote); at >= 0; at = text.indexOf(quote, at + 1)) {
    const end = at + quote.length;
    const isCutBefore = /^[\p{L}\p{N}]/u.test(quote) && /[\p{L}\p{N}]$/u.test(text.slice(Math.max(0, at - 2), at));
    const isCutAfter = /[\p{L}\p{N}]$/u.test(quote) && /^[\p{L}\p{N}]/u.test(text.slice(end, end + 2));
    if (!isCutBefore && !isCutAfter) return true;
  }
  return false;
}
