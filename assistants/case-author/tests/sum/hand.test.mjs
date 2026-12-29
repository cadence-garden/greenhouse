// SUBJECT=<path of sum.mjs> node --test hand.test.mjs      the set has two parts, text-case and hand; both must be green
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { CASES, bothSums, digestOf, given, givenCase, inWorld, refused } from "./world.help.mjs";

const [ADA, BEN, JOERG] = CASES();
const all = (list, value = "refused") => list.map(() => value);

test("M3-1 the answers read: the sum of all answers that count today, and of no other file", inWorld((w) => {
  const mine = [w.answer(JOERG), w.answer(ADA), ...[1, 2, 3].map((run) => w.answer(BEN, { run }))];
  w.answer(ADA, { digest: digestOf("An earlier text of the node") });
  w.answer({ ...ADA, order: { ...ADA.order, door: "west" } });
  w.answer(ADA, { model: "model-other" });
  w.answer(ADA, { effort: "high" });
  w.answer({ ...ADA, id: "c-a10009" });
  w.answer(BEN, { run: 4, ending: ".tmp" });
  w.inside("runs/failed/c-a10001-2-1.json", "{}");
  deepStrictEqual(given(w.hand()), w.handSum(mine));
}));
test("M3-2 one more answer, one changed answer, other line ends in a saved file: another sum each time", inWorld((w) => {
  const first = w.answer(ADA), seen = [], mine = [];
  const look = (names) => { seen.push(given(w.hand())); mine.push(w.handSum(names)); };
  look([first]);
  const second = w.answer(BEN);
  look([first, second]);
  w.answer(BEN, { note: "J\u00f6rg" });
  look([first, second]);
  w.answer(BEN, { note: "J\u00f6rg", ends: "\r\n" });
  look([first, second]);
  deepStrictEqual([seen, new Set(seen).size], [mine, 4]);
}));
test("M3-3 after a mended situation only the other answers count; after a mended reason all still do", inWorld((w) => {
  const names = [w.answer(ADA), w.answer(BEN)];
  w.cases([{ ...ADA, reason: "looked at again" }, BEN, JOERG]);
  const reason = given(w.hand());
  w.cases([{ ...ADA, order: { ...ADA.order, door: "east" } }, BEN, JOERG]);
  deepStrictEqual([reason, given(w.hand())], [w.handSum(names), w.handSum([names[1]])]);
}));
test("M3-4 model and effort are those of the order, medium if it names none", inWorld((w) => {
  const medium = w.answer(ADA), high = w.answer(ADA, { effort: "high" }), other = w.answer(ADA, { model: "model-other" });
  const seen = [{ effort: undefined }, { effort: "high" }, { effort: "medium", models: { ...w.given.models, node: "model-other" } }].map((more) => { w.order(more); return given(w.hand()); });
  deepStrictEqual(seen, [medium, high, other].map((name) => w.handSum([name])));
}));
test("N2-2 no answer counts today: no sum for nothing", inWorld((w) => {
  const none = refused(w.hand(), /answer|runs/i);
  w.answer(ADA);
  w.node("Another text of the node");
  deepStrictEqual([none, refused(w.hand(), /answer|runs/i)], all([1, 2]));
}));
test("N2-3 a damaged answer beside good ones: no sum", inWorld((w) => {
  w.answer(ADA);
  const seen = ["", "{\"case\": \"c-a1", "{}", "null"].map((text) => { w.answer(BEN, { text }); return refused(w.hand(), /answer|runs/i); });
  deepStrictEqual(seen, all(seen));
}));
test("N1-3 two cases have one id: no sum of the answers read", inWorld((w) => {
  w.answer(ADA);
  w.cases([ADA, BEN, { ...JOERG, id: ADA.id }]);
  deepStrictEqual(refused(w.hand(), /case/i), "refused");
}));
test("N1-2 closed.json belongs to another order: no sum of any kind", inWorld((w) => {
  w.answer(ADA);
  w.put("order.json", JSON.stringify({ ...w.given, limitTokens: 5 }));
  deepStrictEqual([refused(w.case(ADA.id), /another order/i), refused(w.hand(), /another order/i)], all([1, 2]));
}));
test("N2-4 order, closed.json or cases.json missing or damaged: no sum, and the error says which one", inWorld((w) => {
  const seen = [];
  for (const [name, word] of [["order.json", /order/i], ["closed.json", /closed/i], ["sealed-7b2d/cases.json", /cases/i]]) for (const spoiled of [null, "[{\"id\": \"c-a1", "null"]) {
    w.order({});
    w.cases(CASES());
    w.answer(ADA);
    if (spoiled === null) rmSync(join(w.home, name)); else w.put(name, spoiled);
    seen.push(refused(w.case(ADA.id), word), refused(w.hand(), word));
  }
  deepStrictEqual(seen, all(seen));
}));
test("N3-1 the closed folder is gone, or a folder and a file have changed places: the error does not name it", inWorld((w) => {
  w.answer(ADA);
  const swap = (name, folder) => { rmSync(join(w.folder, name), { recursive: true }); if (folder) mkdirSync(join(w.folder, name)); else w.inside(name, ""); };
  swap("runs", false);
  const seen = [refused(w.hand(), /./)];
  swap("cases.json", true);
  seen.push(refused(w.case(ADA.id), /./), refused(w.hand(), /./));
  rmSync(w.folder, { recursive: true });
  seen.push(refused(w.case(ADA.id), /./), refused(w.hand(), /./));
  deepStrictEqual(seen, all(seen));
}));
test("N4-1 nothing is written or changed, neither by a good call nor by a refused one", inWorld((w) => {
  w.answer(ADA);
  const before = w.tree();
  const good = [w.call("text", "a reason"), w.case(ADA.id), w.hand()].map(({ code }) => code);
  w.case("c-ffffff");
  deepStrictEqual([good, w.tree()], [[0, 0, 0], before]);
}));
test("M4-1 called from another folder, with relative paths: the same sums", inWorld((w) => {
  const name = w.answer(ADA);
  w.cwd = join(w.home, "elsewhere");
  deepStrictEqual([givenCase(w.call("case", "../order.json", "../closed.json", BEN.id)), given(w.call("hand", "../order.json", "../closed.json"))], [bothSums(BEN), w.handSum([name])]);
}));
