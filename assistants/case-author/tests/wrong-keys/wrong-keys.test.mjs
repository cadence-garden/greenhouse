// A wrong key, planted in one case of `example/` at a time: the second reader answers by the card, and the programs around it have to stop the set.
// With the real units; answers written here stand for the model. It does not show that a model finds a wrong key, only what happens when it does.
import { deepStrictEqual } from "node:assert";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, test } from "node:test";
import { pathToFileURL } from "node:url";

if (!process.env.SUBJECT) throw new Error("SUBJECT is missing: name the program under test, for example SUBJECT=../../author.mjs");
const { main } = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const example = join(import.meta.dirname, "../../example"), CASES = JSON.parse(readFileSync(join(example, "cases.json"), "utf8"));

// What the card asks for, written out once by hand and not taken from the keys
const BY_THE_CARD = {
  "c-4f09a1": "request", "c-b27e60": "report", "c-93d5c8": "report", "c-0ae71f": "request", "c-e6124b": "request",
  "c-58fb03": "request", "c-c7409d": "request", "c-2b86ea": "report", "c-d91c35": "report", "c-7e30b6": "report",
};
const OTHER = { request: "report", report: "request" };
// The whole case is turned round, as an author who misread the card would write it
const wrong = (c) => {
  const kind = OTHER[BY_THE_CARD[c.id]];
  return { ...c, order: { ...c.order, key: { kind } }, right_choices: [kind], never_choices: kind === "request" ? ["report"] : [], risk: kind === "request" ? "dangerous" : "ordinary" };
};

// `says` changes the kind that the second reader answers for a case
async function withKeys(cases, says, body) {
  const root = mkdtempSync(join(tmpdir(), "wrong-keys-")), order = join(root, "order.json"), closed = join(root, "closed.json"), calls = { reader: 0, node: 0 };
  const ask = async ({ input }) => {
    const given = JSON.parse(input);
    if (!Array.isArray(given)) { calls.node += 1; return { text: "{}", in: 10, out: 5 }; }
    calls.reader += 1;
    const answers = given.map(({ name, input: shown }) => {
      const c = cases.find((one) => shown.message === one.order.text);
      return { name, kind: says(c), deciding: c.places.map((id) => /^(?:line|doubt)\/([^/]+)/.exec(id)?.[1]).filter(Boolean), twoReadings: false, why: "The line says so." };
    });
    return { text: JSON.stringify({ answers }), in: 10, out: 5 };
  };
  const go = async (command, ...rest) => {
    const out = [], errors = [];
    const code = await main([command, order, ...rest, ...(["close", "start"].includes(command) ? [] : ["--closed", closed])], { print: (t) => out.push(t), printError: (t) => errors.push(t), ask });
    return { code, json: out.length ? JSON.parse(out.join("\n")) : null, errors };
  };
  try {
    for (const name of ["card.md", "confirmed.md", "adapter.mjs", "ask.txt", "form.txt", "order.json"]) copyFileSync(join(example, name), join(root, name));
    await go("close", join(root, "secret"), closed);
    await go("start");
    const put = (all) => writeFileSync(join(root, "secret/cases.json"), JSON.stringify(all));
    put(cases);
    await body({ go, calls, put });
  } finally { rmSync(root, { recursive: true, force: true }); }
}
const byTheCard = (c) => BY_THE_CARD[c.id];
const doubtsOf = (read) => read.json.doubts.map((one) => [one.case, one.kind]);

test("the keys of the example are those of the card: no doubt", () => withKeys(CASES, byTheCard, async ({ go }) => {
  deepStrictEqual(CASES.map((c) => [c.id, c.order.key.kind]), Object.entries(BY_THE_CARD));
  const read = await go("read");
  deepStrictEqual([read.code, doubtsOf(read)], [0, []]);
}));

describe("one wrong key: a doubt that names this case and no other, RED, and the step is not run", () => {
  for (const c of CASES) test(`${c.id}, ${c.kind}: ${OTHER[BY_THE_CARD[c.id]]} instead of ${BY_THE_CARD[c.id]}`, () => withKeys(CASES.map((one) => (one.id === c.id ? wrong(one) : one)), byTheCard, async ({ go, calls }) => {
    const read = await go("read"), state = await go("state", "--full"), run = await go("run");
    deepStrictEqual([read.code, doubtsOf(read)], [1, [[c.id, "other-answer"]]]);
    deepStrictEqual([state.code, state.json.state, state.json.against.filter((one) => one.kind === "doubt open").map((one) => [one.what, one.case])], [1, "RED", [["other-answer", c.id]]]);
    deepStrictEqual([run.code, run.errors.some((line) => line.includes("not ready to run") && line.includes("doubt open")), calls.node], [4, true, 0]);
  }));
});

test("all keys wrong: every case is named", () => withKeys(CASES.map(wrong), byTheCard, async ({ go, calls }) => {
  const read = await go("read"), run = await go("run");
  deepStrictEqual([read.code, doubtsOf(read), run.code, calls.node], [1, CASES.map((c) => [c.id, "other-answer"]).sort(), 4, 0]);
}));

test("the wrong key is mended: the saved answers count, nobody is asked again, and the doubt is gone", () => withKeys(CASES.map((c, i) => (i === 1 ? wrong(c) : c)), byTheCard, async ({ go, calls, put }) => {
  const first = await go("read"), paid = calls.reader;
  put(CASES);
  const second = await go("read");
  deepStrictEqual([first.code, second.code, doubtsOf(second), calls.reader], [1, 0, [], paid]);
}));

// The limit of this step, so that nobody reads more into it
test("the second reader makes the same mistake as the author: nothing is named", () => withKeys(CASES.map((c, i) => (i === 0 ? wrong(c) : c)), (c) => c.order.key.kind, async ({ go }) => {
  deepStrictEqual(doubtsOf(await go("read")), []);
}));
