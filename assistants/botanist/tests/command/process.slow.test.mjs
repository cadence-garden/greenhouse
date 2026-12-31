// Changed for version 1.1 on 2026-12-27. Reason: the command has two more calls, answer and
// review, and its error names every call there is. Changed: I5-1, which compares the same line. Nothing became milder: the whole line is compared letter for letter.
// The program as a process, with the real chain. Only calls that end before a model could be asked.
import { deepStrictEqual, ok } from "node:assert";
import { spawnSync } from "node:child_process";
import { relative, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { SECRET, clear, newFolder, snapshot } from "./world.help.mjs";

const SUBJECT = resolve(process.env.SUBJECT);
const inFolder = (files, body) => () => {
  const folder = newFolder(files);
  const before = snapshot(folder);
  const node = (...words) => {
    const { status, stdout, stderr, error } = spawnSync(process.execPath, ["--no-warnings", ...words], { cwd: folder, env: { ...process.env }, encoding: "utf8", timeout: 60_000, windowsHide: true });
    ok(!error, `the process did not end by itself within 60 seconds: ${error?.message}`);
    return { status, stdout, stderr: stderr.replace(/\r?\n$/, "") };
  };
  try { body({ folder, node, call: (...words) => node(SUBJECT, ...words), changed: () => JSON.stringify(snapshot(folder)) !== JSON.stringify(before) }); } finally { clear(folder); }
};

test("I5-1 an unknown command: one line on stderr, exit code 2", inFolder({}, ({ call }) => deepStrictEqual(call("instruct"), { status: 2, stdout: "", stderr: "botanist: commands: start, continue, read, status, answer, review (review: not accepted)" })));
test("I5-2 the present folder is the project", inFolder({ "order.json": SECRET }, ({ call }) => {
  const { status, stdout, stderr } = call("start", "order.json");
  deepStrictEqual([status, stdout, stderr.endsWith("order.json: no JSON"), stderr.split("\n").length], [2, "", true, 1]);
}));
test("I5-3 the path of the program is a relative one", inFolder({}, ({ folder, node }) => deepStrictEqual(node(relative(folder, SUBJECT), "stat").status, 2)));
test("I1-1 imported by another program it starts nothing", inFolder({}, ({ node }) => deepStrictEqual(node("--input-type=module", "-e", `await import(${JSON.stringify(pathToFileURL(SUBJECT).href)}); console.log("loaded");`), { status: 0, stdout: "loaded\n", stderr: "" })));
test("F1-1 status of an unknown request: not 0, and nothing is written", inFolder({ "a.txt": "a" }, ({ call, changed }) => {
  const { status, stderr } = call("status", "job-1");
  deepStrictEqual([status, /^botanist: [^\n]+$/.test(stderr), changed()], [2, true, false]);
}));
test("F1-2 read of an unknown request without a file: not 0, and nothing is written", inFolder({ "a.txt": "a" }, ({ call, changed }) => {
  const { status, stderr } = call("read", "job-1");
  deepStrictEqual([status, /^botanist: [^\n]+$/.test(stderr), changed()], [2, true, false]);
}));
test("F3-2 the saved order is damaged: exit code 2, the file is named, nothing is repaired or shown", inFolder({ ".local/botanist/chain/job-1/order.json": `{"about": "${SECRET}` }, ({ call, changed }) => {
  const { status, stderr } = call("status", "job-1");
  deepStrictEqual([status, stderr.includes("order.json"), stderr.includes("Zoë"), stderr.split("\n").length, changed()], [2, true, false, 1, false]);
}));
