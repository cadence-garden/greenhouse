import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

const messageOf = (run) => {
  try {
    run();
  } catch (error) {
    return String(error?.message);
  }
  return "no error";
};

const question = { about: "a small build", duties: [], built: [{ ref: "B1", under: ["Pictures"], text: "Text." }] };
const answer = {
  inputDigest: "0".repeat(64),
  findings: [],
  added: [{ ref: "B1", words: "known words" }, { ref: "B77", words: "private words" }],
  plain: [],
};

test("S1-2 the exported notice: exactly the words of the card", () => {
  deepStrictEqual(program.NOTICE, "not accepted: may report one finding several times");
});

test("G6-5 a report on an unknown passage: the error names its ref", () => {
  const message = messageOf(() => program.group(question, answer));
  deepStrictEqual({ namesIt: message.includes("B77") }, { namesIt: true });
});

test("G6-6 a report on an unknown passage: the error does not pass on the words of the reports", () => {
  const message = messageOf(() => program.group(question, answer));
  deepStrictEqual({ thrown: message !== "no error", words: /known words|private words/.test(message) }, { thrown: true, words: false });
});
