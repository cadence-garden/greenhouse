// Loaded first by every Node process that a test starts (NODE_OPTIONS, set by one-run.mjs): the spoiled program takes the place of the right one there too.
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { SUBJECT, SPOILED } = process.env;
if (SUBJECT && SPOILED) {
  const subject = pathToFileURL(resolve(SUBJECT)).href;
  registerHooks({ load: (url, context, next) => (url.split(/[?#]/)[0] === subject ? { format: "module", source: readFileSync(SPOILED, "utf8"), shortCircuit: true } : next(url, context)) });
}
