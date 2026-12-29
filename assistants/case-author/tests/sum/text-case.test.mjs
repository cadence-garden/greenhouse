// SUBJECT=<path of sum.mjs> node --test text-case.test.mjs      the set has two parts, text-case and hand; both must be green
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { CASES, bothSums, given, givenCase, inWorld, refused, sha } from "./world.help.mjs";

const [ADA, BEN, JOERG] = CASES();
const all = (list, value = "refused") => list.map(() => value);

test("M1-1 a text gives the sum of exactly this text: umlauts, quotation marks, blanks, line ends", inWorld((w) => {
  const texts = ["The note may be empty.", "J\u00f6rg \u00fcberpr\u00fcft \u201edas Ma\u00df\u201c \u2014 na\u00efve \ud83d\ude42", "Jo\u0308rg", 'She said: "no  program".', " a blank at both ends ", "two\nlines", "two\r\nlines", "a line end\n", "UPPER and lower", "gaps/in a name"];
  deepStrictEqual(texts.map((text) => given(w.call("text", text))), texts.map((text) => sha(text)));
}));
test("N2-1 no text, only blanks, or several words without quotation marks: no sum", inWorld((w) => {
  const calls = [[], [""], ["  "], ["the", "note", "may", "be", "empty"]];
  deepStrictEqual(calls.map((words) => refused(w.call("text", ...words), /text/i)), all(calls));
}));
test("M2-1 a case gives the sum of its content, whatever the spacing and the line ends of the file", inWorld((w) => {
  const list = CASES(), forms = [JSON.stringify(list), JSON.stringify(list, null, 1), `${JSON.stringify(list, null, 2).replaceAll("\n", "\r\n")}\r\n`];
  deepStrictEqual(forms.map((text) => { w.cases(list, text); return list.map((c) => givenCase(w.case(c.id))); }), all(forms, list.map(bothSums)));
}));
test("M2-2 every mended field gives another sum, also one that the run does not depend on", inWorld((w) => {
  const mends = [{ reason: "M1 decides, looked at again" }, { risk: "dangerous" }, { right_choices: ["keep"] }, { never_choices: ["ask"] }, { places: ["line/M1/plain", "always/other-form"] }, { finding: "it opens too late" }, { order: { ...ADA.order, door: "east" } }];
  const changed = mends.map((more) => ({ ...ADA, ...more }));
  const seen = changed.map((c) => { w.cases([c, BEN, JOERG]); return givenCase(w.case(c.id)); });
  deepStrictEqual([seen, new Set([...seen, bothSums(ADA)].map((one) => one.case)).size], [changed.map(bothSums), mends.length + 1]);
}));
test("M2-3 the key sum changes with the weights of a case, and only with what decides about an answer", inWorld((w) => {
  const weighed = [{}, { pairWeights: { "keep > open": "dangerous" } }, { pairWeights: { "keep > open": "ordinary" } }, { reason: "looked at again" }].map((more) => ({ ...BEN, ...more }));
  const seen = weighed.map((c) => { w.cases([ADA, c, JOERG]); return givenCase(w.case(c.id)); });
  deepStrictEqual([seen, new Set(seen.map((one) => one.key)).size], [weighed.map(bothSums), 3]);
}));
// What is hashed is written out here by hand: interface.md, "Sum of a case" and "keySum(case)". No function of the helper takes part.
test("M2-4 case and key sum of two cases written out by hand", inWorld((w) => {
  const plain = '{"id":"c-b20001","places":["line/M1/plain"],"card_line":"M1","kind":"plain","origin":"made","reason":"M1 decides","risk":"ordinary","pair":null,"order":{"message":"One. Two.","door":"east"},"right_choices":["open","ask"],"never_choices":[]}';
  const weighed = '{"id":"c-b20002","places":["line/M1/near"],"card_line":"M1","kind":"near","origin":"made","reason":"M1 decides","risk":"dangerous","pair":null,"order":{"message":"Three. Four.","door":"west"},"right_choices":["keep"],"never_choices":["open"],"pairWeights":{"keep > open":"dangerous","keep > ask":"ordinary"}}';
  w.cases([], `[${plain},\n${weighed}]`);
  deepStrictEqual(["c-b20001", "c-b20002"].map((id) => givenCase(w.case(id))), [
    { case: sha(plain), key: sha('[["open","ask"],[],"ordinary"]') },
    { case: sha(weighed), key: sha('[["keep"],["open"],"dangerous",{"keep > open":"dangerous","keep > ask":"ordinary"}]') },
  ]);
}));
test("N1-1 an id that is not there, only a part of one, or there twice: no sum", inWorld((w) => {
  w.cases([ADA, BEN, { ...JOERG, id: "c-b70003" }]); // "c-b7" and "70003" fit only this one
  const seen = ["c-ffffff", "c-b7", "70003", ""].map((id) => refused(w.case(id), /case/i));
  w.cases([ADA, BEN, { ...JOERG, id: ADA.id }]);
  deepStrictEqual([...seen, refused(w.case(ADA.id), /case/i)], all([1, 2, 3, 4, 5]));
}));
test("N2-5 no command, an unknown one, or a part of the call missing: no sum", inWorld((w) => {
  w.answer(ADA);
  const calls = [[], ["sum", "a text"], ["case", w.orderFile, w.closedFile], ["hand", w.orderFile], ["case"]];
  deepStrictEqual(calls.map((words) => refused(w.call(...words), /./)), all(calls));
}));
