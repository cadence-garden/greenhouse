// A folder of its own for each test, and the form of a saved file. Only this file knows both.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const ID = "intent-1";
export const NAME = "order"; // the name given to read and keep; the file is order.json
export const REFUSED = "refused";
export const sum = (text) => createHash("sha256").update(text).digest("hex");
export const VALUE = { unit: "1", about: "The Archivist", note: "Zoë:\n two lines ", list: [{ b: 1, a: null }] };
export const OTHER = { unit: "1", about: "Somebody else", note: "", list: [] };
export const inFile = (value, digest = sum(JSON.stringify(value))) => JSON.stringify({ digest, value });

export class Folder {
  constructor() { this.root = mkdtempSync(join(tmpdir(), "intent-state-")); }
  end() { rmSync(this.root, { recursive: true, force: true, maxRetries: 5 }); }
  get path() { return join(this.root, ".local/botanist/intent", ID); }
  file(name = NAME) { return join(this.path, `${name}.json`); }
  put(text, name = `${NAME}.json`) { mkdirSync(this.path, { recursive: true }); writeFileSync(join(this.path, name), text); }
  text(name) { return existsSync(this.file(name)) ? readFileSync(this.file(name), "utf8") : null; }
  all() { return readdirSync(this.root, { recursive: true }).sort(); }
  // What a call answers, or "refused".
  async read(program, name = NAME, id = ID) { try { return await (await program.open(this.root, id)).read(name); } catch { return REFUSED; } }
  async keep(program, value, name = NAME, id = ID) { try { return await (await program.open(this.root, id)).keep(name, value); } catch { return REFUSED; } }
}
export const inFolder = (run) => async () => {
  const folder = new Folder();
  try { return await run(folder); } finally { folder.end(); }
};
