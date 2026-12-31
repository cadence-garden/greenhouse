// The invented set of `example/` from `close` to GREEN, with the real units and answers written here instead of a model. Card: card.md, M8, N7.
import { deepStrictEqual } from "node:assert";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program");
const { main } = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const example = join(import.meta.dirname, "../../example"), CASES = JSON.parse(readFileSync(join(example, "cases.json"), "utf8"));
const LINE = "whether the cases can be guessed: not tried";

// The stand-in knows a situation by its text and gives the key; `odd` changes what the second reader says.
async function inExample({ tryGuessing, odd = () => ({}) }, body) {
  const root = mkdtempSync(join(tmpdir(), "example-")), order = join(root, "order.json"), closed = join(root, "closed.json"), calls = { rules: 0, blind: 0, node: 0 };
  const ask = async ({ system, input }) => {
    const given = JSON.parse(input), of = (shown) => CASES.find((c) => JSON.stringify(shown).includes(JSON.stringify(c.order.text)));
    if (!Array.isArray(given)) { calls.node += 1; return { text: JSON.stringify(of(given).order.key), in: 10, out: 5 }; }
    const call = system.startsWith("Choose") ? "blind" : "rules";
    calls[call] += 1;
    const more = (c) => (call === "blind" ? {} : { deciding: c.places.map((id) => /^(?:line|doubt)\/([^/]+)/.exec(id)?.[1]).filter(Boolean), twoReadings: false, why: "The line says so.", ...odd(c) });
    return { text: JSON.stringify({ answers: given.map(({ name, input: shown }) => ({ name, ...of(shown).order.key, ...more(of(shown)) })) }), in: 10, out: 5 };
  };
  const go = async (command, ...rest) => {
    const out = [], errors = [];
    const code = await main([command, order, ...rest, ...(["close", "start"].includes(command) ? [] : ["--closed", closed])], { print: (t) => out.push(t), printError: (t) => errors.push(t), ask });
    return { code, json: out.length ? JSON.parse(out.join("\n")) : null, next: errors.at(-1) };
  };
  try {
    for (const name of ["card.md", "confirmed.md", "adapter.mjs", "ask.txt", "form.txt"]) copyFileSync(join(example, name), join(root, name));
    writeFileSync(order, JSON.stringify({ ...JSON.parse(readFileSync(join(example, "order.json"), "utf8")), ...(tryGuessing === undefined ? {} : { tryGuessing }) }));
    await go("close", join(root, "secret"), closed);
    await go("start");
    copyFileSync(join(example, "cases.json"), join(root, "secret/cases.json"));
    await body({ go, calls });
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test("N7-5 the example without the field: two calls with the rules, none without them, GREEN; the state says what was not tried", () => inExample({}, async ({ go, calls }) => {
  const read = await go("read"), copy = await go("hand-out"), ran = await go("run"), { json, code } = await go("state");
  deepStrictEqual([read.code, read.next, read.json.guessed, read.json.draw.held > 0, copy.next, ran.code, code, json.state, json.beside.filter((text) => text.includes("guess")), calls.rules, calls.blind], [0, "next: hand-out", null, true, "next: run", 0, 0, "GREEN", [LINE], 2, 0]);
}));
test("M8-5 the example with the field: the same set needs a second read with two calls more, and the line is not there", () => inExample({ tryGuessing: true }, async ({ go, calls }) => {
  const first = await go("read"), second = await go("read");
  await go("hand-out");
  const ran = await go("run"), { json } = await go("state");
  deepStrictEqual([first.next, second.next, second.json.guessed, ran.code, json.state, json.beside.filter((text) => text.includes("guess")), calls.rules, calls.blind], ["next: read", "next: hand-out", 10, 0, "GREEN", [], 2, 2]);
}));
test("N7-6 a second reading of one case is found with and without the field, and run does not start", async () => {
  const seen = [];
  for (const tryGuessing of [undefined, true]) await inExample({ tryGuessing, odd: (c) => (c.id === CASES[0].id ? { twoReadings: true, why: "It may be an offer." } : {}) }, async ({ go, calls }) => {
    const read = await go("read"), ran = await go("run");
    seen.push([read.code, read.json.doubts.map((d) => [d.case, d.kind]), ran.code, calls.blind, calls.node]);
  });
  deepStrictEqual(seen, Array(2).fill([1, [[CASES[0].id, "two-readings"]], 4, 0, 0]));
});
