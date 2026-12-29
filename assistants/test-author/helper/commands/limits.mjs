// Runs one thing of a clean helper within limits: it reads the work folder and this version, writes only the work folder, and gets no key and no token.
// Not limited: the network. Node 22 has no switch for it.
import { spawnSync } from "node:child_process";
import { mkdirSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const here = realpathSync(process.cwd());
export const V1 = realpathSync(join(import.meta.dirname, "../..")); // the folder of this version
if (process.argv.length > 2) { console.log("this command takes no words"); process.exit(2); }
if (here.startsWith(V1)) { console.log("not in the folder of the version"); process.exit(2); }
mkdirSync(join(here, "tmp"), { recursive: true });
const { SystemRoot } = process.env;
export function limited(words, { subject, children = false, minutes = 2 } = {}) {
  const first = pathToFileURL(join(import.meta.dirname, "inside.mjs")).href;
  const env = { NODE_NO_WARNINGS: "1", NODE_OPTIONS: `--import ${first}`, SystemRoot, TEMP: join(here, "tmp"), TMP: join(here, "tmp"), ...(subject ? { SUBJECT: subject } : {}) };
  return spawnSync(process.execPath, ["--permission", ...(children ? ["--allow-child-process"] : []), `--allow-fs-read=${here}`, `--allow-fs-read=${V1}`, `--allow-fs-read=${join(import.meta.dirname, "inside.mjs")}`, `--allow-fs-write=${here}`,
    "--no-warnings", ...words], { cwd: here, env, encoding: "utf8", timeout: minutes * 60_000 });
}
export function tell({ stdout, stderr, status, error }) { console.log(`${stdout ?? ""}${stderr ?? ""}${error ? `ended: ${error.code}` : ""}`.trim()); process.exitCode = status ?? 1; }
