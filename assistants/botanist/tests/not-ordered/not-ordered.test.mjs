// Never `ready` without a duty, and what others demand is named: card.md. The cases stand in cases.help.mjs.
// SUBJECT=<path of the program that gives `chain`> node --test not-ordered.test.mjs
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { cases } from "./cases.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
for (const [name, run] of cases) test(name, () => run(program));
