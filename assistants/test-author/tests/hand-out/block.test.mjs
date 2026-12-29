// Tests of: hand-out and state: the contract goes out, and where the work stands. Written from card.md only; the list for reading is list.md.
// Run in this folder: SUBJECT=<path of the program> node --test
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import * as description from "./describe.mjs";
import { register } from "./kit.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
register(description, JSON.parse(readFileSync(new URL("cases.json", import.meta.url), "utf8")), program);
