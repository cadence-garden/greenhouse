// No adapter for the node: the command says so plainly and does nothing else. With the real units and the card of `example/`; no model is called.
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";

if (!process.env.SUBJECT) throw new Error("SUBJECT is missing: name the program under test, for example SUBJECT=../../author.mjs");
const { main } = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const example = join(import.meta.dirname, "../../example");
const files = (dir) => Object.fromEntries(readdirSync(dir, { recursive: true }).map(String).sort().map((name) => [name, statSync(join(dir, name)).isFile() ? readFileSync(join(dir, name), "utf8") : null]));

test("the adapter named in the order is not there: every command that needs it says so, and does nothing", async () => {
  const root = mkdtempSync(join(tmpdir(), "no-adapter-"));
  try {
    for (const name of ["card.md", "confirmed.md", "order.json"]) copyFileSync(join(example, name), join(root, name)); // order.json names adapter.mjs
    writeFileSync(join(root, "note.json"), JSON.stringify({ kind: "asked", about: "line/M1/plain", by: "Ana", reason: "Is it meant so?" }));
    const order = join(root, "order.json"), closed = join(root, "closed.json");
    let asked = 0;
    const call = async (...args) => {
      const out = [], errors = [];
      const code = await main(args, { print: (t) => out.push(t), printError: (t) => errors.push(t), ask: async () => { asked++; return null; } });
      return { code, out, errors };
    };
    // these two need no adapter
    assert.equal((await call("close", order, join(root, "secret"), closed)).code, 0);
    assert.equal((await call("start", order)).code, 0);
    copyFileSync(join(example, "cases.json"), join(root, "secret/cases.json"));

    const before = files(root), rest = ["--closed", closed];
    for (const [code, ...args] of [[4, "state", order, ...rest], [4, "state", order, "--full", ...rest], [2, "read", order, ...rest], [2, "note", order, join(root, "note.json"), ...rest],
      [2, "hand-out", order, ...rest], [4, "run", order, ...rest], [2, "use-up", order, "c-0ae71f", "--why", "seen", "--by", "Ana", ...rest]]) {
      const got = await call(...args), name = args.filter((x) => !x.includes(root)).join(" ");
      assert.deepEqual([got.code, got.out, got.errors.filter((t) => t !== "closed: not for the line")], [code, [], ["marking: adapter missing: file"]], name);
      assert.deepEqual(files(root), before, `${name} changed a file`);
    }
    assert.equal(asked, 0);
  } finally { rmSync(root, { recursive: true, force: true }); }
});