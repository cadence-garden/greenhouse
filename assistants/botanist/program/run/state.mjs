// The place where a unit keeps its state. As in botanist.intent, but the unit is given from outside, and the names can be listed.
// Every value is saved once: first whole under a name nobody reads, then under its own name, if nobody has it yet.
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import { isAbsolute, join } from "node:path";
import { isRecord, refuse } from "./common.mjs";

const digestOf = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

function look(path) {
  try { return fs.lstatSync(path); } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

export function open(root, unit, requestId) {
  if (typeof root !== "string" || !isAbsolute(root)) refuse("the project folder is not an absolute path");
  if (typeof unit !== "string" || !/^[a-z][a-z-]*$/.test(unit)) refuse("this unit cannot name a folder");
  if (typeof requestId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(requestId) || requestId.endsWith(".")) refuse("this request ID cannot name a folder");
  const folders = [".local", "botanist", unit, requestId].map((_, index, parts) => join(root, ...parts.slice(0, index + 1)));
  const folder = folders.at(-1);

  // Is the folder there? Each step below the project is looked at itself, never at the target of a link.
  function isThere() {
    for (const path of folders) {
      const found = look(path);
      if (!found) return false;
      if (found.isSymbolicLink() || !found.isDirectory()) refuse(`${path}: not an ordinary folder`);
    }
    return true;
  }

  const names = () => (isThere() ? fs.readdirSync(folder).filter((name) => name.endsWith(".json")).map((name) => name.slice(0, -5)).sort() : []);

  function read(name) {
    const file = join(folder, `${name}.json`);
    const found = isThere() ? look(file) : null;
    if (!found) return null;
    if (!found.isFile()) refuse(`${name}.json: not an ordinary file`);
    let saved;
    // The error of JSON.parse quotes the file. It is not passed on.
    try { saved = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(file))); } catch (error) { refuse(`${name}.json: cannot be read${error.syscall ? ` (${error.code})` : ""}`); }
    if (!isRecord(saved) || Object.keys(saved).sort().join() !== "digest,value" || saved.digest !== digestOf(saved.value)) refuse(`${name}.json: damaged`);
    return saved.value;
  }

  function keep(name, value) {
    const before = read(name);
    if (before !== null) return before;
    const text = JSON.stringify({ digest: digestOf(value), value });
    for (const path of folders) if (!look(path)) fs.mkdirSync(path, { recursive: true });
    isThere();
    const aside = join(folder, `${name}.${randomUUID()}.tmp`);
    const file = fs.openSync(aside, "wx");
    try { fs.writeFileSync(file, text); fs.fsyncSync(file); } finally { fs.closeSync(file); }
    // A link fails if the name is taken, so whoever came first stays.
    try { fs.linkSync(aside, join(folder, `${name}.json`)); } catch (error) { if (error.code !== "EEXIST") throw error; }
    // Left over it does no harm: nobody reads it.
    try { fs.unlinkSync(aside); } catch { /* still held by another program */ }
    return read(name);
  }

  return { names, read, keep };
}
