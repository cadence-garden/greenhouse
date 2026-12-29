// The handed-out tests run alone: a real test run in a folder of their own.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { handOut, inReady, runHandedOut } from "./world.help.mjs";

test("M2-1 the tests run in handed-out without the rest of the folder", async () =>
  deepStrictEqual(await inReady(async (folder) => { await handOut(folder); return runHandedOut(folder); }), 0));
