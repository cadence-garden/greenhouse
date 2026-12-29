// Words and small checks that the parts of "answer" share.
import { createHash } from "node:crypto";

export const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
export const isText = (value) => typeof value === "string" && value.trim() !== "";
export const sum = (bytes) => createHash("sha256").update(bytes).digest("hex");

export function refuse(reason) {
  throw new Error(`botanist.answer: ${reason}`);
}
