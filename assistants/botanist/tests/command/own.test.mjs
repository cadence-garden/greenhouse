// What does not fit into the table of describe.mjs: answers of which the card fixes only a part.
import { deepStrictEqual, ok } from "node:assert";
import { test } from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ANSWERS, NOW, OUT, SECRET, play } from "./world.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const ask = (argv, more = {}) => play(program, { argv, answer: ANSWERS.ready, now: NOW, files: { "order.json": "{}" }, ...more });
const inState = async (state, more) => {
  const seen = await ask(["status", "job-1"], { answer: { ...ANSWERS.ready, state }, ...more });
  return { code: seen.code, text: [...seen.out, ...seen.err].join("\n") };
};
const names = async (state) => { const { code, text } = await inState(state); deepStrictEqual([code, text.includes(state)], [2, true]); };
const failing = (error) => ask(["continue", "job-1"], { throws: () => error });

test("M1-90 normal run: status, ready", async () => deepStrictEqual(await ask(["status", "job-1"]), { code: 0, out: OUT.ready, err: [], calls: [{ root: "<root>", op: "status", input: { requestId: "job-1" }, now: NOW }], changed: false }));

test("D2-1 an unknown state: exit code 2 and its name", () => names("accepted"));
test("D2-2 Ready with a capital is unknown", () => names("Ready"));
test("D2-3 constructor is unknown", () => names("constructor"));
test("D2-4 a blank after ready is unknown", () => names("ready "));
// Settled on 2026-12-27.
test("H6-1 an unknown state with --json: the answer unchanged, then an error that names the state", async () => {
  const answer = { ...ANSWERS.ready, state: "accepted" };
  const { code, out, err } = await ask(["status", "job-1", "--json"], { answer });
  deepStrictEqual([code, out, err.length, /^botanist: .*accepted/.test(err[0])], [2, [{ json: answer }], 1, true]);
});
test("N3-1 the state is a list with ready in it: exit code 2", async () => deepStrictEqual((await inState(["ready"])).code, 2));
test("N3-2 no state: exit code 2", async () => deepStrictEqual((await inState(undefined)).code, 2));
test("N3-3 chain gives nothing: exit code 2", async () => deepStrictEqual((await ask(["status", "job-1"], { answer: null })).code, 2));

test("N1-1 a call that is handed in is not passed on: four fields and no more", async () => {
  const seen = [];
  try { await program.main({ argv: ["status", "job-1"], root: ".", now: NOW, out: () => {}, err: () => {}, call: () => "answer", chain: async (...input) => { seen.push(...input); return ANSWERS.ready; } }); } catch (error) { seen.push(`main threw ${error?.name}`); }
  deepStrictEqual(seen, [{ root: ".", op: "status", input: { requestId: "job-1" }, now: NOW }]);
});
test("I3-1 without now: the time of the call in UTC with milliseconds", async () => {
  const before = Date.now();
  const { calls } = await ask(["status", "job-1"], { now: undefined });
  const now = calls[0]?.now;
  ok(typeof now === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(now) && Date.parse(now) >= before && Date.parse(now) <= Date.now(), `now is ${now}`);
});
test("I2-1 the answer is a promise, also for an error", () => {
  let answer;
  try { answer = program.main({ argv: [], root: ".", out: () => {}, err: () => {}, chain: async () => ANSWERS.ready }); } catch { answer = "main threw"; }
  deepStrictEqual(typeof answer?.then, "function");
});

test("R1-11 an error with a code: name and code, nothing of its text", async () => {
  const { code, out, err } = await failing(Object.assign(new Error(`ENOENT: no such file, open '${SECRET}'`), { code: "ENOENT", path: SECRET }));
  deepStrictEqual([code, out, err.length, /^botanist: Error\b.*\bENOENT\b.{0,2}$/.test(err[0]), err.join("").includes("such")], [2, [], 1, true, false]);
});
test("N5-11 a text is thrown instead of an error: it is not shown", async () => {
  const { code, out, err } = await failing(SECRET);
  deepStrictEqual([code, out, err.length, err.join("").includes("Zoë"), String(err[0]).startsWith("botanist: ")], [2, [], 1, false, true]);
});
test("N5-12 null is thrown: exit code 2 and one line", async () => {
  const { code, out, err } = await failing(null);
  deepStrictEqual([code, out, err.length, String(err[0]).startsWith("botanist: ")], [2, [], 1, true]);
});
test("R3-11 read without an ID: the reason names its call", async () => {
  const { code, err, calls } = await ask(["read"]);
  deepStrictEqual([code, err.length, String(err[0]).startsWith("botanist: read: node botanist.mjs read <request ID>"), calls], [2, 1, true, []]);
});
test("P4-11 a note for two and a note for nobody: type and text in one line", async () => {
  const { out } = await ask(["status", "job-1"], { answer: { ...ANSWERS.ready, notes: [{ type: "marked", for: ["D1", "D2"], text: "send" }, { type: "goal", for: [], text: "none is named" }] } });
  deepStrictEqual([out.length, out[1], /^marked .*D1.*D2.*: send$/.test(out[2]), /^goal.*: none is named$/.test(out[3])], [6, "Notes: 2", true, true]);
});
test("P7-11 a line break of Windows and a single carriage return: none is left", async () => {
  const { out } = await ask(["status", "job-1"], { answer: { ...ANSWERS.ready, next: "one\r\ntwo\rthree" } });
  deepStrictEqual([out.length, /^ready: one {1,2}two three$/.test(out[0])], [3, true]);
});
test("F2-1 continue again after a stop: chain is asked again", async () => {
  const first = await failing(new Error("botanist.run: stopped"));
  const second = await ask(["continue", "job-1"]);
  deepStrictEqual([first.code, first.calls.length, second.code, second.calls.length], [2, 1, 0, 1]);
});
test("N2-1 read without a file, something to read: only status, and no file is changed", async () => {
  const { calls, changed } = await ask(["read", "job-1"], { answer: ANSWERS["to-read"] });
  deepStrictEqual([calls.map(({ op }) => op), changed], [["status"], false]);
});
