// Numbers of card lines with several letters or a point: read, or stopped at by name. Never passed over without a word.
import { test } from "node:test";
import { deepStrictEqual, ok, throws } from "node:assert";
import { readCard } from "../../program/start.mjs";

const ids = (text) => readCard(text).lines.map(({ id }) => id);
for (const id of ["HN1", "HD1", "PRN2", "C2.1", "HN1.2"]) {
  test(`${id} is read: alone, among others, in a list, in a table`, () => {
    deepStrictEqual(ids(`${id}. Never twice.`), [id]);
    deepStrictEqual(ids(`M1. First. ${id}. Second. M2. Third.`), ["M1", id, "M2"]);
    deepStrictEqual(ids(`- M1. First.\n- ${id}: Second.`), ["M1", id]);
    deepStrictEqual(ids(`| ${id} | Second. |\n| Never | ${id.replace(/^[A-Z]+/, "$&1")}. Third. |`), [id, id.replace(/^[A-Z]+/, "$&1")]);
  });
}
test("C2 and C2.1 are two lines", () => deepStrictEqual(ids("C2. Whole. C2.1. Part. C2.2. Part."), ["C2", "C2.1", "C2.2"]));
test("each gets a place of its own text", () => deepStrictEqual(readCard("HN1. Never twice. C2.1. Once.").lines.map(({ text }) => text), ["Never twice.", "Once."]));
test("a number with a point is read without a full stop behind it", () => {
  deepStrictEqual(ids("- **W3 Checks:** all.\n  - W3.1 the card exists.\n  - **W3.2 Leaks:** none."), ["W3.1", "W3.2"]);
  deepStrictEqual(ids("| Must | C2. Whole. C2.1 **Paths**: each. It counts the commits of C2.1 too. |"), ["C2", "C2.1"]);
});
test("sub-points of another card give one gap for their line, not one each", () => deepStrictEqual(readCard("C2. Whole, see W3.1 and W3.6. C2.1 Part.").gaps.filter((gap) => gap.startsWith("line")), ["line W3 named but not read"]));
test("a sub-point that is missing among its own is a gap", () => ok(readCard("C2.1 One, see C2.4.").gaps.includes("line C2.4 named but not read")));
test("a word in the middle of a sentence is no line and no gap", () => {
  const { lines, gaps } = readCard("M1. It plays MP3. Then it reads version A1.2 of the file.");
  deepStrictEqual([lines.map(({ id }) => id), gaps.filter((gap) => gap.startsWith("line"))], [["M1"], ["line A1 named but not read"]]);
});
test("a line that is named like the others and stands nowhere is a gap", () => ok(readCard("HN1. Never, see HN7.").gaps.includes("line HN7 named but not read")));
for (const [text, name] of [["M123. Text.", "M123."], ["C2.1.3. Text.", "C2.1.3."], ["C2.1.3 Text.", "C2.1.3"], ["- **W3.1.2 Text.**", "W3.1.2"], ["- HN123. Text.", "HN123."], ["| U123 | Text. |", "U123"], ["| Never | M123. Text. |", "M123."]]) {
  test(`cannot be read, so the reading stops and names it: ${text.replaceAll("|", "/")}`, () => throws(() => readCard(`M1. First.\n\n${text}`), (error) => error.message.startsWith(`a line whose number cannot be read: ${name}:`)));
}
test("inside fenced code none of this counts", () => deepStrictEqual(ids("M1. First.\n\n```js\nM123. no\nHN1. no\n```"), ["M1"]));
