// A demand is named, whatever signs stand in front of it: card.md, N1, N2 and N6. The cases stand in signs.help.mjs.
// SUBJECT=<path of the program that gives `chain`> node --test signs.test.mjs
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { cases } from "./signs.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
for (const [name, run] of cases) test(name, () => run(program));
