// statusOf: which places are filled, asked, "cannot happen", signed or empty. Empty must never look filled.
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { attempt } from "./world.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program (program/start.mjs)");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

const CELL = "cell/door/open/push";
const OTHER = "cell/door/shut/push";
const GAP = "gap/door: errors not named";
const ALL = ["line/M1", "line/N5", "field/door.name", "field/door.name.first", CELL, OTHER, "stop/door/push/log/half", GAP];
const places = () => ALL.map((id) => ({ id, kind: id.split("/")[0], what: "a sentence" }));
const status = (given) => attempt(() => program.statusOf(places(), given));
// What is expected: the statuses that are not empty; all other places are empty.
const right = ({ filled = [], cannot = [], asked = [], signed = [], problems = [] } = {}) => ({ filled, cannot, asked, signed, empty: ALL.filter((id) => ![...filled, ...cannot, ...asked, ...signed].includes(id)), problems });

test("M6-1 nothing is given: every place is empty, no problem", () => deepStrictEqual(status({}), right()));
test("M6-2 each status once, in the order of the places", () =>
  deepStrictEqual(status({ lines: { M1: "opens", N5: "never" }, caseIds: ["N5-1", "M1-1"], fields: ["door.name"], places: { "N5-1": [OTHER, CELL] }, cannot: { "stop/door/push/log/half": "it is one step" }, asked: { "field/door.name.first": "Input: … Proposal: …" }, signed: { [GAP]: "the door has no errors" } }),
    right({ filled: ["line/M1", "line/N5", "field/door.name", CELL, OTHER], cannot: ["stop/door/push/log/half"], asked: ["field/door.name.first"], signed: [GAP] })));
test("M6-3 one case fills several places, two cases fill the same one: allowed", () =>
  deepStrictEqual(status({ caseIds: ["M1-1", "M1-2"], places: { "M1-1": [CELL, OTHER], "M1-2": [CELL] } }), right({ filled: ["line/M1", CELL, OTHER] })));
test("M6-4 a line belongs to nobody or to the Case Author, with a reason: filled", () =>
  deepStrictEqual(status({ lines: { M1: { text: "why", nobody: "context" }, N5: { caseAuthor: "needs judgment" } } }), right({ filled: ["line/M1", "line/N5"] })));
test("M6-5 a line with an open question: asked", () =>
  deepStrictEqual(status({ lines: { N5: { open: "Input: … Proposal: …" } } }), right({ asked: ["line/N5"] })));

test("M6-6 a case made by the program fills its line too, a case of another line does not", () =>
  deepStrictEqual([status({ caseIds: ["N5 append: previous missing"] }), status({ caseIds: ["N51 append: previous missing"] })], [right({ filled: ["line/N5"] }), right()]));
test("M6-7 a line with an open question and a case as well: asked, no problem", () =>
  deepStrictEqual(status({ lines: { N5: { open: "Input: … Proposal: …" } }, caseIds: ["N5-1"] }), right({ asked: ["line/N5"] })));
test("M6-8 a described field without a place is no problem", () => deepStrictEqual(status({ fields: ["dir", "door.name"] }), right({ filled: ["field/door.name"] })));
test("N2-1 a line that is described and has no case: empty", () =>
  deepStrictEqual(status({ lines: { M1: "opens", N5: { text: "never" } }, caseIds: [] }), right()));
test("N2-2 a case of line M12 or N51 does not fill M1 or N5", () => deepStrictEqual(status({ caseIds: ["M12-1", "N51-1"] }), right()));
test("N2-3 nobody or caseAuthor without a reason: the line is not filled", () =>
  deepStrictEqual([{ nobody: "" }, { nobody: "  " }, { caseAuthor: "" }].map((line) => status({ lines: { M1: line } })?.filled), [[], [], []]));
test("N2-30 open, nobody or caseAuthor blank, or not a text: not given, the line is empty and no question is told", () => {
  const seen = [];
  for (const word of ["open", "nobody", "caseAuthor"]) for (const value of ["", "  ", "\t", "\n", null, 7, true, ["context"], { text: "context" }]) seen.push([word, value, status({ lines: { M1: { text: "opens", [word]: value } } })]);
  deepStrictEqual(seen.filter(([, , found]) => JSON.stringify(found) !== JSON.stringify(right())), []);
});
test("N2-4 a place is named by a case that does not exist: a problem, and the place is empty", () =>
  deepStrictEqual(status({ caseIds: ["M1-1"], places: { "M1-9": [CELL] } }), right({ filled: ["line/M1"], problems: ["unknown case: M1-9"] })));
test("N2-5 a case names a place that does not exist: a problem, the others stay filled", () =>
  deepStrictEqual(status({ caseIds: ["M1-1"], places: { "M1-1": ["cell/door/ajar/push", CELL] } }), right({ filled: ["line/M1", CELL], problems: ["unknown place: cell/door/ajar/push"] })));
test("N2-6 cannot, asked and signed name a place that does not exist: a problem for each", () =>
  deepStrictEqual([{ cannot: { "cell/x": "why" } }, { asked: { "cell/x": "why" } }, { signed: { "gap/x": "why" } }].map((given) => status(given)), [right({ problems: ["unknown place: cell/x"] }), right({ problems: ["unknown place: cell/x"] }), right({ problems: ["unknown place: gap/x"] })]));
test("N2-7 two statuses for one place: a problem, and the place is empty", () =>
  deepStrictEqual([
    { caseIds: ["M1-1"], places: { "M1-1": [CELL] }, cannot: { [CELL]: "why" } },
    { caseIds: ["M1-1"], places: { "M1-1": [CELL] }, asked: { [CELL]: "why" } },
    { caseIds: ["M1-1"], cannot: { [CELL]: "why" }, asked: { [CELL]: "why" } },
  ].map((given) => status(given)), Array(3).fill(right({ filled: ["line/M1"], problems: [`two statuses: ${CELL}`] }))));
test("N2-8 a line with a case, or a described field, that also cannot happen: a problem, and empty", () =>
  deepStrictEqual([status({ caseIds: ["M1-1"], cannot: { "line/M1": "why" } }), status({ fields: ["door.name"], asked: { "field/door.name": "why" } })], [right({ problems: ["two statuses: line/M1"] }), right({ problems: ["two statuses: field/door.name"] })]));
test("N2-9 a reason that is blank or no text: a problem, and the place is empty", () =>
  deepStrictEqual(["", "  ", null, true].flatMap((reason) => [status({ cannot: { [CELL]: reason } }), status({ asked: { [CELL]: reason } })]), Array(8).fill(right({ problems: [`no reason: ${CELL}`] }))));
test("N2-10 the outer field is described, the inner one is not: the inner one is empty", () =>
  deepStrictEqual([status({ fields: ["door.name"] }), status({ fields: ["door.name.first"] })], [right({ filled: ["field/door.name"] }), right({ filled: ["field/door.name.first"] })]));
test("N2-11 a line is only named in places by the case of another line: it is not filled, and that is no problem", () =>
  deepStrictEqual(status({ caseIds: ["M1-1"], places: { "M1-1": ["line/N5"] } }), right({ filled: ["line/M1"] })));

test("N7-1 a gap in places, cannot or asked: a problem, and it stays red", () =>
  deepStrictEqual([{ places: { "M1-1": [GAP] } }, { cannot: { [GAP]: "why" } }, { asked: { [GAP]: "why" } }].map((given) => status({ caseIds: ["M1-1"], ...given })), Array(3).fill(right({ filled: ["line/M1"], problems: [`only the second reader can sign a gap: ${GAP}`] }))));
test("N7-2 a gap signed without a reason: a problem, and it stays red", () =>
  deepStrictEqual(["", " ", true].map((reason) => status({ signed: { [GAP]: reason } })), Array(3).fill(right({ problems: [`no reason: ${GAP}`] }))));
test("N7-3 a place that is no gap is signed: a problem, and it stays empty", () =>
  deepStrictEqual(status({ signed: { [CELL]: "why" } }), right({ problems: [`only a gap can be signed: ${CELL}`] })));
test("N7-4 a gap is signed and also named by a case: it does not count as signed", () =>
  deepStrictEqual((({ filled, signed, empty }) => ({ filled, signed, empty: empty?.includes(GAP) }))(status({ caseIds: ["M1-1"], places: { "M1-1": [GAP] }, signed: { [GAP]: "why" } }) ?? {}), { filled: ["line/M1"], signed: [], empty: true }));
