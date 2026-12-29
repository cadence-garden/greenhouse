// Makes the question about one duty from the record of botanist.intent. No source and no grant is in it.
import { isRecord, isText } from "../conflict/common.mjs";
import { dutyOf, refuse } from "./common.mjs";

export function ask(given) {
  if (!isRecord(given)) refuse("about and duty are needed");
  const { about, duty } = given;
  if (!isText(duty?.id)) refuse("duty: the id is missing");
  // The record keeps a quote as a text or as {text, ref}. Only the text counts.
  return { about, duty: dutyOf(about, duty, (entry) => (isRecord(entry) ? entry.text : entry)) };
}
