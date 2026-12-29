// make: blank texts in describe.mjs count as not given.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { ONLY_MENTIONED, problems, silent } from "./world.help.mjs";

const TEXT = "the door is quiet";
test("M1-1 open blank or not a text, no case: a problem names the line", async () => deepStrictEqual(await silent("M7", (open) => ({ line: { text: TEXT, open } })), []));
test("M1-2 nobody blank or not a text, no case: a problem names the line", async () => deepStrictEqual(await silent("M7", (nobody) => ({ line: { text: TEXT, nobody } })), []));
test("M1-3 caseAuthor blank or not a text, no case: a problem names the line", async () => deepStrictEqual(await silent("M7", (caseAuthor) => ({ line: { text: TEXT, caseAuthor } })), []));
test("M2-1 leave of the situation blank or not a text: a problem names the kind", async () => deepStrictEqual(await silent("blank", (blank) => ({ leave: { blank } })), []));
test("M2-2 leave of the field blank or not a text: a problem names the kind", async () => deepStrictEqual(await silent("blank", (blank) => ({ leave: {}, fieldLeave: { blank } })), []));
test("M2-3 open of the situation blank or not a text: a problem names the kind", async () => deepStrictEqual(await silent("blank", (blank) => ({ leave: {}, open: { blank } })), []));
test("M2-4 open of the field blank or not a text: a problem names the kind", async () => deepStrictEqual(await silent("blank", (blank) => ({ leave: {}, fieldOpen: { blank } })), []));
test("M4-1 elsewhere blank or not a text, no case, a line of the card: a problem names the line", async () => deepStrictEqual(await silent("M7", (elsewhere) => ({ line: { text: TEXT, elsewhere } })), []));
test("M4-2 elsewhere blank or not a text, no case, a line the card only mentions: a problem names the line", async () => deepStrictEqual(await silent("M7", (elsewhere) => ({ card: ONLY_MENTIONED, line: { elsewhere } })), []));
test("M5-1 leave or open of the field blank, the situation gives a reason: no problem", async () => {
  const seen = [];
  for (const value of ["", "  ", "\n", null, 7]) for (const word of ["fieldLeave", "fieldOpen"]) seen.push(await problems({ [word]: { blank: value } }));
  deepStrictEqual(seen, seen.map(() => []));
});
test("M3-1 a reason or a question that is not blank, in each of these places: no problem", async () => {
  const good = [{}, { line: { text: TEXT, open: "Input: … Proposal: …" } }, { line: { text: TEXT, caseAuthor: "needs judgment" } }, { line: TEXT, own: true },
    { leave: {}, fieldLeave: { blank: "any text" } }, { leave: {}, open: { blank: "Input: … Proposal: …" } }, { leave: {}, fieldOpen: { blank: "Input: … Proposal: …" } }];
  const seen = [];
  for (const change of good) seen.push(await problems(change));
  deepStrictEqual(seen, good.map(() => []));
});
