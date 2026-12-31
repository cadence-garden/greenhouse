// The sum of all pairs for many made-up sets of rules. The expected pairs are counted here, by the table of the card.
import { test } from "node:test";
import { AssertionError, deepStrictEqual, fail } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ORDER, WORLD, duty, limit, name, row, run } from "./shapes.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

// The same numbers in every run.
let seed = 7;
const below = (most) => { seed = (seed * 48271) % 2147483647; return seed % most; };
const ACTIONS = ["answer", "read", "write", "send", "publish", "delete", "run", "pay", "other"];
function madeUp() {
  const duties = Array.from({ length: below(7) }, (_, at) => duty(`D${at + 1}`, "owner", [], `Task ${at + 1}`));
  const rows = duties.flatMap((one) => Array.from({ length: 1 + below(3) }, () => [one, ACTIONS[below(3) ? below(2) : below(9)]])).map(([one, action], at) => row(`R${at + 1}`, one.id, action, one.words));
  const limits = Array.from({ length: below(6) }, (_, at) => limit(`L${at + 1}`, "owner", [], `Limit ${at + 1}`));
  return { ...WORLD, duties, rows, limits, open: [], exclusions: ["Mail", "Print", "Paint"].slice(below(4)) };
}
function expected({ duties, rows, limits, exclusions }) {
  const quiet = (one) => rows.filter((each) => each.serves === one.id).every((each) => ["read", "answer"].includes(each.action));
  const ids = [...limits.map((one) => one.id), ...exclusions.map((_, at) => `X${at + 1}`)];
  const compared = duties.flatMap((one) => ids.map((id) => `${one.id}/${id}`));
  const left = [];
  duties.forEach((one, at) => duties.slice(at + 1).forEach((other) => (quiet(one) && quiet(other) ? left : compared).push(`${one.id}/${other.id}`)));
  return { compared: compared.sort(), left: left.sort() };
}
const worlds = Array.from({ length: 40 }, madeUp);
const ORDER_FOR_ALL = { ...ORDER, maxPairs: 200 };

// All these sets of rules are right: a program that breaks on one, or gives no list, is red by this check and not by a crash of the test.
const goesThrough = (body) => () => { try { body(); } catch (error) { if (error instanceof AssertionError) throw error; fail(`the program does not go through: ${error?.message}`); } };

test("M1-20 no pair is missing or too many, for 40 sets of rules", goesThrough(() => {
  for (const evidence of worlds) {
    const list = program.pairs({ evidence, order: ORDER_FOR_ALL, previous: null });
    deepStrictEqual({ compared: list.ask.map(name).sort(), left: list.notCompared.map(name).sort() }, expected(evidence));
  }
}));

test("M2-20 the record holds the same pairs, every duty and every row, for 40 sets of rules", goesThrough(() => {
  for (const evidence of worlds) {
    const { record } = run(program, { evidence, order: ORDER_FOR_ALL });
    deepStrictEqual({ compared: record.pairs.map(name).sort(), left: record.notCompared.map(name).sort() }, expected(evidence));
    deepStrictEqual(record.rules.flatMap((rule) => rule.serves).sort(), evidence.duties.map((one) => one.id));
    deepStrictEqual(record.rules.flatMap((rule) => rule.rows).sort(), evidence.rows.map((one) => one.id).sort());
    deepStrictEqual(record.toRead.map(name).sort(), expected(evidence).compared);
  }
}));
