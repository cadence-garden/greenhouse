// Written from card.md only.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ID, OTHER, REFUSED, VALUE, inFile, inFolder, sum } from "./folder.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

test("S1-1 open, then read: no folder and no file is made", inFolder(async (f) => deepStrictEqual([await f.read(program), f.all()], [null, []])));
test("S4-1 kept for the first time: my value comes back, and read gives it too", inFolder(async (f) => deepStrictEqual([await f.keep(program, VALUE), await f.read(program)], [VALUE, VALUE])));
test("S4-2 kept a second time with another value: the first one comes back", inFolder(async (f) => { await f.keep(program, VALUE); deepStrictEqual([await f.keep(program, OTHER), await f.read(program)], [VALUE, VALUE]); }));
test("S4-3 two names of one request, and one name of two requests: each has its own value", inFolder(async (f) => {
  await f.keep(program, VALUE);
  deepStrictEqual([await f.keep(program, OTHER, "source"), await f.keep(program, OTHER, "order", "intent-2"), await f.read(program)], [OTHER, OTHER, VALUE]);
}));
test("S5-1 kept a second time: the file stays byte for byte", inFolder(async (f) => { await f.keep(program, VALUE); const before = f.text(); await f.keep(program, OTHER); deepStrictEqual([typeof before, f.text()], ["string", before]); }));
test("S5-2 a damaged file is there: error, and it stays as it is", inFolder(async (f) => { f.put("half a fi"); deepStrictEqual([await f.keep(program, VALUE), f.text(), await f.keep(program, OTHER, "source")], [REFUSED, "half a fi", OTHER]); }));
test("S6-1 the file: digest and value, the digest over the text of the value", inFolder(async (f) => { await f.keep(program, VALUE); deepStrictEqual(JSON.parse(f.text() ?? "null"), { digest: sum(JSON.stringify(VALUE)), value: VALUE }); }));
test("S8-1 files under other names: never read", inFolder(async (f) => {
  for (const name of ["order.json.part", "order.tmp", "order", ".order.json"]) f.put(inFile(OTHER), name);
  deepStrictEqual([await f.read(program), await f.keep(program, VALUE), await f.read(program)], [null, VALUE, VALUE]);
}));
