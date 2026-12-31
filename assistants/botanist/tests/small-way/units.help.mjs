// The programs under test, and version 1.0, which says what "as before" means.
// SUBJECT: the folder with botanist.mjs, chain/, run/, intent/ and conflict/ of the program under test.
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the folder of the program, the one with botanist.mjs");
export const SUBJECT = resolve(process.env.SUBJECT);
const load = (folder, file) => import(pathToFileURL(join(folder, file)));
export const { execute } = await load(SUBJECT, "intent/index.mjs");
export const program = await load(SUBJECT, "chain/index.mjs");
export const { main } = await load(SUBJECT, "botanist.mjs");
export { v1 } from "./version-1.help.mjs";
