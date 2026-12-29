// readCard: numbered lines, interface, form, gaps, vague words.
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { FENCE, FORM, NO_FORM, VAGUE, card, door, FACE, face, formWith, gaps, lineIds, lineTexts, only, others, points, read, sha, sorted } from "./world.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program (program/start.mjs)");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));

test("M1-1 two lines in the prose: both, with their text", () =>
  deepStrictEqual(lineTexts(read(program, {})), [["M1", "A saved record is read back."], ["N5", "A `previous` has two successors."]]));
test("M1-2 several on one line of a table: each text ends at the next id or at the end of the cell", () =>
  deepStrictEqual(lineTexts(read(program, { lines: "| Must | M1. First. M2. Second (G). | a remark |\n| Never | N1. Third. |" })), [["M1", "First."], ["M2", "Second (G)."], ["N1", "Third."]]));
test("M1-3 the id alone in the first cell of a row: a line, its text is the next cell", () =>
  deepStrictEqual(lineTexts(read(program, { lines: "| Id | Text | Source |\n|---|---|---|\n| U1 | opens the door | W |\n| U12 | shuts it | W |" })), [["U1", "opens the door"], ["U12", "shuts it"]]));
test("M1-4 a text goes on in the next lines of the file, joined with one blank each, and a sign | in it ends nothing", () =>
  deepStrictEqual(lineTexts(read(program, { lines: "M1. First\n  a | b\ngoes on. And N12. Twelfth,\nto its end.\n\nNo part of it." })), [["M1", "First a | b goes on. And"], ["N12", "Twelfth, to its end."]]));
test("M1-5 the id is the last thing on its line: the text stands in the next one", () =>
  deepStrictEqual(lineTexts(read(program, { lines: "M1. First.\nN9.\nNever twice." })), [["M1", "First."], ["N9", "Never twice."]]));
test("M1-17 the text ends at a line of dashes, a list point, a table row, a heading and fenced code", () =>
  deepStrictEqual(lineTexts(read(program, { lines: `M1. One\n---\nno\n\nM2. Two\n- no\n\n- M3. Three\n  goes on\n- no\n\nM4. Four\n| no |\n\nM5. Five\n### no\n\nM6. Six\n${FENCE}\nno\n${FENCE}\nno` })), [["M1", "One"], ["M2", "Two"], ["M3", "Three goes on"], ["M4", "Four"], ["M5", "Five"], ["M6", "Six"]]));
test("M1-18 a heading and a table row are one line: what follows is not part of them, and is told", () => {
  const found = read(program, { lines: "### M1. First | whole\nbelow it\n\n| M2. Second |\nbehind it" });
  deepStrictEqual([lineTexts(found), found?.gaps], [[["M1", "First | whole"], ["M2", "Second"]], ["point without a number: below it", "point without a number: behind it"]]);
});
test("M1-8 looks almost like an id: no line", () =>
  deepStrictEqual(lineIds(read(program, { lines: "M1. First. AB-3. No, X-M4. no. M123. No. m5. No. (M7) no, M8; no.\n| a | U1 |\n| U2 and more | x |" })), ["M1"]));
test("M1-9 inside fenced code nothing counts, after it everything counts again", () =>
  deepStrictEqual(lineIds(read(program, { lines: `M1. First.\n\n${FENCE}js\n// N1. no\n| U1 | no |\n${FENCE}\n\nM2. Second.\n\n~~~\nN2. no\n${FENCE}\nN3. no\n~~~\n\nM3. Third.\n\n${FENCE}${"`"}\n${FENCE}\nN4. no\n${FENCE}\nN5. no\n${FENCE}${"`"}\n\nM4. Fourth.` })), ["M1", "M2", "M3", "M4"]));
test("M1-10 the card with line ends of Windows: the same lines, the same form, the same interface", () => {
  const windows = read(program, card().replaceAll("\n", "\r\n"));
  deepStrictEqual([lineTexts(windows), windows?.form, face(windows), windows?.gaps], [[["M1", "A saved record is read back."], ["N5", "A `previous` has two successors."]], FORM, FACE, []]);
});
test("M1-15 up to three blanks may stand before a block, four begin none", () =>
  deepStrictEqual(["   ", "    "].map((blanks) => lineIds(read(program, { lines: `M1. First.\n\n${blanks}${FENCE}\nN1. Inside.\n${blanks}${FENCE}\n\nM2. Second.` }))), [["M1", "M2"], ["M1", "N1", "M2"]]));
test("M1-20 a point that holds only the id is a line with an empty text", () => deepStrictEqual(lineTexts(read(program, { lines: "- M1.\n- M2. Second." })), [["M1", ""], ["M2", "Second."]]));
test("M1-21 three dashes beside words are no line of dashes", () => deepStrictEqual(lineTexts(read(program, { lines: "M1. One\n---two\nthree ---\nfour" })), [["M1", "One ---two three --- four"]]));
test("M1-16 an id on the first line of fenced code is none", () =>
  deepStrictEqual(lineIds(read(program, { lines: `M1. First.\n\n${FENCE}js N1. no\nrun\n${FENCE}\n\nM2. Second.` })), ["M1", "M2"]));
test("M1-14 an id with a colon is read like one with a full stop", () =>
  deepStrictEqual(lineTexts(read(program, { lines: "M1: First. M2: Second.\n| Never | N1: Third. |" })), [["M1", "First."], ["M2", "Second."], ["N1", "Third."]]));
test("M1-13 three signs in the middle of a line, or a sentence that begins with code, begin no block", () =>
  deepStrictEqual(lineIds(read(program, { lines: `M1. The sign ${FENCE} begins code.\nM2. Second.\n\n${FENCE}js${FENCE} is code. M3. Third.\n\n~5 minutes later.\n\nM4. Fourth.` })), ["M1", "M2", "M3", "M4"]));
test("M1-19 a block ends with the same sign, at least as often, blanks around it allowed", () =>
  deepStrictEqual(lineIds(read(program, { lines: `M1. First.\n\n${FENCE}\nN1. no\n  ${FENCE}${"`"}  \n\nM2. Second.\n\n~~~\n${FENCE}js\nN2. no\n~~~\n\nM3. Third.\n\n~~~js \`a\`\nN3. no\n~~~\n\nM4. Fourth.` })), ["M1", "M2", "M3", "M4"]));
test("D2-1 a line stands twice: one line and a gap", () => {
  const found = read(program, { lines: "M1. First. M2. Second.\n\n| M1 | again |" });
  deepStrictEqual([lineIds(found), found?.gaps], [["M1", "M2"], ["line M1 stands twice"]]);
});

test("D2-2 an id is only mentioned at the end of a sentence, before or after its line: one line, no gap", () => {
  const found = read(program, { lines: "N1. Never because of M7.\nM7. Seven.\nN2. Nor because of M7." });
  deepStrictEqual([lineIds(found), found?.lines?.[1]?.text?.trim(), found?.gaps], [["N1", "M7", "N2"], "Seven.", []]);
});
test("D2-3 an id at the end of a sentence with text behind it: a second line, so a gap", () => {
  const found = read(program, { lines: "M7. Seven.\nN1. Never because of M7. Then more." });
  deepStrictEqual([lineIds(found), found?.gaps], [["M7", "N1"], ["line M7 stands twice"]]);
});
test("I1-1 exactly the fields of card.json", () =>
  deepStrictEqual(Object.keys(read(program, {}) ?? {}).sort(), ["form", "gaps", "interface", "lines", "sha256", "vague"]));
test("I1-2 the sum is the one of the text, letters with accents too", () =>
  deepStrictEqual([read(program, "Zo\u00eb")?.sha256, read(program, "abc")?.sha256], [sha(Buffer.from([0x5a, 0x6f, 0xc3, 0xab])), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"]));
test("I1-3 the interface: without its heading, a deeper heading belongs to it, the next one of the same level ends it", () =>
  deepStrictEqual(face(read(program, { face: "## Interface (G)\n\nCall it.\n\n### Form\n\nA form." })), "Call it.\n\n### Form\n\nA form."));
test("I1-4 a heading of a higher level ends the interface", () =>
  deepStrictEqual(face(read(program, { face: "### Interface\n\nCall it.\n\n# Another card\n\nNo." })), "Call it."));
test("I1-5 a remark in fenced code looks like a heading: the interface goes on, and the code is in it", () =>
  deepStrictEqual(face(read(program, { face: `## Interface\n\n${FENCE}sh\n# start it\nrun\n${FENCE}\n\nAfter.` })), `${FENCE}sh\n# start it\nrun\n${FENCE}\n\nAfter.`));
test("I1-11 the interface is the first and the last thing on the card, and a sign # inside a line ends nothing", () =>
  deepStrictEqual(face(read(program, "## Interface\nCall it.\nSee number # 5 below.\nAnd more.")), "Call it.\nSee number # 5 below.\nAnd more."));
test("I1-12 two sections Interface: both, with an empty line between them", () =>
  deepStrictEqual(face(read(program, { face: "## Interface\n\nCall it.\n\n## Between\n\nNo.\n\n### Interface of the second part\n\nCall that." })), "Call it.\n\nCall that."));
test("I1-13 a heading interface with a small letter counts", () =>
  deepStrictEqual(face(read(program, { face: "## interface of the block\n\nCall it." })), "Call it."));
test("I1-6 no heading begins with the word Interface: null and a gap", () =>
  deepStrictEqual([read(program, { face: "" }), read(program, { face: "## The Interface" }), read(program, { face: "## Interfaces of others" }), read(program, { face: `${FENCE}\n## Interface\n${FENCE}` })].map((found) => [found?.interface, found?.gaps]), Array(4).fill([null, ["no interface"]])));
test("I1-7 the form as it stands on the card; none: null", () =>
  deepStrictEqual([read(program, {})?.form, read(program, { form: null })?.form], [FORM, null]));
test("I1-8 a vague word is found with what stands around it, in any letter case; inside a longer word it is none", () => {
  const found = read(program, { lines: "M1. It waits for Several minutes. A handsome door.\nM2. For some time." })?.vague;
  deepStrictEqual(sorted(only(found, () => true)?.map?.(({ word, around }) => `${String(word).toLowerCase()}: ${/for Several minutes|For some time/.exec(around)?.[0]}`)), ["several: for Several minutes", "some: For some time"]);
});
test("I1-14 every word of today's list is found", () =>
  deepStrictEqual(VAGUE.filter((word) => !only(read(program, { lines: `M1. It is ${word} here.` })?.vague, (one) => one.word === word && one.around.includes(`is ${word} here`))?.length), []));
test("I1-9 no vague word: an empty list", () => deepStrictEqual(read(program, {})?.vague, []));
test("M3-1 a card with everything has no gap", () => deepStrictEqual(gaps(program, {}), []));
test("M3-2 each word of an object left out: its gap, word for word", () =>
  deepStrictEqual(others(["fields", "states", "conditions", "actions", "errors"].map((word) => [word, formWith((chain) => { delete chain[word]; }), [`chain: ${word} not named`]]), (form) => gaps(program, { form })), []));
test("M3-3 writes or key left out: the gap names object and action", () =>
  deepStrictEqual(others(["writes", "key"].map((word) => [word, formWith((chain) => { delete chain.actions.append[word]; }), [`chain.append: ${word} not named`]]), (form) => gaps(program, { form })), []));
test("M3-4 what is named as none, variants left out, no key where nothing is written: no gap", () =>
  deepStrictEqual(gaps(program, { form: door({ actions: { look: { writes: [] }, open: { writes: ["log"], key: [] } } }) }), []));
test("M3-5 several gaps stand in the order of the card", () =>
  deepStrictEqual(gaps(program, { lines: "M1. One. M1. Two.", face: "", form: { objects: { door: { fields: {}, conditions: [], actions: { open: {}, shut: { writes: ["log"] } } }, wall: { fields: {}, states: [], conditions: [], actions: {} } } } }),
    ["line M1 stands twice", "no interface", "door: states not named", "door.open: writes not named", "door.shut: key not named", "door: errors not named", "wall: errors not named"]));
test("N1-20 ids that are named but not read as a line: a gap for each, once, in the order of the card", () =>
  deepStrictEqual(gaps(program, { lines: "M1. First (see M9), then M1 again.\n| x | M11, M10 |\n(M9) twice. M2. One. M2. Two.", face: "" }), ["line M2 stands twice", "line M9 named but not read", "line M11 named but not read", "line M10 named but not read", "point without a number: x | M11, M10", "no interface"]));
test("N1-21 what only looks like an id, and what stands in fenced code, gives no gap", () =>
  deepStrictEqual(gaps(program, { lines: `M1. First. AB-35, X-M4, AM2, M123, W3C, m5.\n\n${FENCE}\n(see M9)\n${FENCE}` }), []));
test("N1-30 a table row without an id is told, word for word", () =>
  deepStrictEqual(gaps(program, { lines: "| Field | Value |\n|---|---|\n| **Must** | M1. First. |\n| **Source** | Wish of the reading room. |" }), ["point without a number: **Source** | Wish of the reading room."]));
test("N1-31 every sign of a list begins a point of its own, and the sign is not in the text", () =>
  deepStrictEqual(points(program, "- by hand\n* by post\n+ by wire\n1. by foot\n2) by train"), ["by hand", "by post", "by wire", "by foot", "by train"]));
test("N1-32 a point below a numbered one is told, the numbered one is not", () =>
  deepStrictEqual(points(program, "- M2. Second.\n  - only on weekdays\n- N3: Third.\n1. M4. Fourth."), ["only on weekdays"]));
test("N1-33 a paragraph and a point go on in the next line; each run of blanks is one blank", () =>
  deepStrictEqual(points(program, "The door\n  opens   at eight.\n\n- and shuts\n  at ten"), ["The door opens at eight.", "and shuts at ten"]));
test("N1-34 a paragraph ends at a list point, a row, a heading and fenced code", () =>
  deepStrictEqual(points(program, `one\n- two\n| three |\nfour\n### Heading\nfive\n${FENCE}\nno\n${FENCE}\nsix`), ["one", "two", "three", "four", "five", "six"]));
test("N1-35 the head of a table, lines of dashes and signs alone are not told; the first row without dashes below it is", () =>
  deepStrictEqual(points(program, "| Head | Text |\n|:--|---|\n| a | b |\n| - | |\n\n---\n\n***\n\n| c | d |\n| e | f |\n\n# Last"), ["a | b", "c | d", "e | f"]));
test("N1-36 exactly 60 signs stay whole, of 61 the last one is cut, a blank at the cut goes, an emoji is one sign", () =>
  deepStrictEqual(points(program, [`- ${"a".repeat(60)}`, `- ${"b".repeat(61)}`, `- ${"c".repeat(59)} dd`, `- ${"\u{1F511}".repeat(61)}e`, `- e${"\u{1F511}".repeat(60)}`].join("\n")), ["a".repeat(60), "b".repeat(60), "c".repeat(59), "\u{1F511}".repeat(60), `e${"\u{1F511}".repeat(59)}`]));
test("N1-37 a point that only mentions a line is told", () => deepStrictEqual(points(program, "- shut because of M1.\n- see M1"), ["shut because of M1.", "see M1"]));
test("N1-38 a paragraph that holds a numbered line anywhere is not told", () =>
  deepStrictEqual(only(points(program, "M2. Second\nand more of it.\n\nBefore it.\nM3. Third.\n\nN9.\nNever twice.\n\n| M1 | again |"), (gap) => gap !== "other gap: line M1 stands twice"), []));
test("N1-43 a sign | or # inside a line makes no row and no heading, and a line of blanks is empty", () =>
  deepStrictEqual(points(program, "a | b\ngoes on\n   \nsee # 5 there\nand here"), ["a | b goes on", "see # 5 there and here"]));
test("N1-44 only the first row with nothing but dashes below it is a head", () =>
  deepStrictEqual(points(program, "A line\n---\nafter it\n\nx | y\n  | Head |\n|---|\n  | c |\n\n| d |\n| e |\n|---|\n\n| f |\n| g - |\n\n| h |\n| - i |"), ["A line", "after it", "x | y", "c", "d", "e", "f", "g -", "h", "- i"]));
test("N1-45 the outer signs of a row do not count, a sign | at the end of a point stays, a card may begin with a table", () =>
  deepStrictEqual([points(program, `| ${"f".repeat(60)} |\n\n- b |`), (read(program, "| a |\n\nM1. First.")?.gaps ?? []).slice(0, 1)], [["f".repeat(60), "b |"], ["point without a number: a"]]));
test("N1-39 two points with the same words are told twice", () => deepStrictEqual(points(program, "- by hand\n- by hand"), ["by hand", "by hand"]));
test("N1-40 the section Interface is told like any other, and letters of every script count", () =>
  deepStrictEqual(gaps(program, { face: "## Interface\n\nCall it.\n\n- \u0416" }), ["point without a number: Call it.", "point without a number: \u0416"]));
test("N1-41 the card with line ends of Windows: the same points", () =>
  deepStrictEqual(gaps(program, card({ lines: "M1. First.\n\nThe door\nopens.\n\n| Head |\n|---|\n| a |" }).replaceAll("\n", "\r\n")), ["point without a number: The door opens.", "point without a number: a"]));
test("N8-1 a block that is never closed is an error with the line where it begins", () =>
  deepStrictEqual([
    `M1. First.\n\n${FENCE}js\nrun\n\nM2. Second.`,
    `${FENCE}\nrun\n${FENCE}\n~~~\nM2. Second.\n${FENCE}`,
    `${FENCE}${"`"}\nM2. Second.\n${FENCE}`,
    `${FENCE}json form\n${JSON.stringify(FORM)}\n`,
  ].map((text) => read(program, text)?.error), [3, 4, 1, 1].map((line) => `fenced code not closed: line ${line}`)));
test("N8-2 a block begins inside an open one: the error names the open one, although the signs come out even", () =>
  deepStrictEqual([`M1. First.\n${FENCE}js\nrun\n\nM2. Second.\n\n${FENCE}json\n{}\n${FENCE}`, `~~~\nrun\n~~~js\nrun\n~~~`, `${FENCE}js\nrun\n\n${FENCE}json form\n{}\n${FENCE}`, `~~~\nrun\n~~~ js \nrun\n~~~`].map((text) => read(program, text)?.error), ["fenced code not closed: line 2", "fenced code not closed: line 1", "fenced code not closed: line 1", "fenced code not closed: line 1"]));
test("N8-3 the first line of the form in any other writing is an error with its line, never a card without a form", () =>
  deepStrictEqual(others([`${FENCE}json  form`, `${FENCE}JSON form`, `${FENCE}json Form`, `${FENCE}json form:`, `${FENCE}json form `, `${FENCE} json form`, ` ${FENCE}json form`, `    ${FENCE}json form`, `${FENCE}${"`"}json form`, "~~~json form", `${FENCE}form json`]
    .map((first) => [first, `M1. First.\n\n${first}\n{}\n${/[~`]+/.exec(first)[0]}\n`, "fixed form: not as agreed, line 3"]), (text) => read(program, text)?.error), []));
test("N8-4 the form in a quotation or in a list point is an error with its line", () =>
  deepStrictEqual(others([["quotation", `M1. First.\n\n> ${FENCE}json form\n> {}\n> ${FENCE}`], ["list point", `M1. First.\n\n- ${FENCE}json form\n  {}\n  ${FENCE}`], ["numbered point", `M1. First.\n\n1. ${FENCE}json form\n   {}\n   ${FENCE}`]]
    .map(([what, text]) => [what, text, "fixed form: not as agreed, line 3"]), (text) => read(program, text)?.error), []));
test("N8-5 an ordinary block with objects at the top is an error with its line, in any writing and also damaged", () =>
  deepStrictEqual(others([["json", JSON.stringify(FORM)], ["json", "{ \"Objects\": {} }"], ["", JSON.stringify(FORM, null, 2)], ["js", "{ \"note\": 1, \"objects\": {} }"], ["json", "{\n  \"objects\": { \"chain\": "], ["json", "{ \"OBJECTS\": {}, }"]]
    .map(([word, inside]) => [`${word} ${inside}`, `M1. First.\n\n${FENCE}${word}\n${inside}\n${FENCE}\n`, "fixed form: not as agreed, line 3"]), (text) => read(program, text)?.error), []));
test("N8-6 other blocks are left alone: objects deeper down, in a list, or only as a word; json or form alone", () =>
  deepStrictEqual([`${FENCE}json\n{ "list": { "objects": 1 } }`, `${FENCE}json\n[{ "objects": 1 }]`, `${FENCE}\nobjects are here`, `${FENCE}json\nnull`, `${FENCE}form\nname`, `${FENCE}js\nconst form = { objects: 1 };`]
    .map((block) => gaps(program, { form: null, more: `${block}\n${FENCE}` })), Array(6).fill([NO_FORM])));
test("N8-8 inside an open block, the same sign with any words behind it is an error: the lines between would be lost", () =>
  deepStrictEqual(others(["not the end", "js example", "JSON form", "json form:", "json  form", "js``` is code", "`js"].map((words) => [words, `M1. First.\n\n${FENCE}js\nrun\n\nN1. Between.\n\n${FENCE}${words}\nrun\n${FENCE}\n\nM2. Second.`, "fenced code not closed: line 3"]), (text) => read(program, text)?.error), []));
test("N8-10 the same with three blanks before the sign", () =>
  deepStrictEqual(read(program, { lines: `M1. First.\n\n${FENCE}js\nrun\n\nN1. Between.\n\n   ${FENCE}js\nrun\n${FENCE}` })?.error?.startsWith("fenced code not closed: line "), true));
test("N8-9 shorter signs, and four blanks before the sign, are part of the block", () =>
  deepStrictEqual(lineIds(read(program, { lines: `M1. First.\n\n${FENCE}${"`"}\n${FENCE}js example\nN1. no\n${FENCE}\n${FENCE}${"`"}\n\nM2. Second.\n\n${FENCE}\n    ${FENCE}js\nN2. no\n${FENCE}\n\nM3. Third.` })), ["M1", "M2", "M3"]));
test("N8-7 a sentence that speaks of a json form is no block", () =>
  deepStrictEqual(gaps(program, { lines: `M1. The first line is ${FENCE}json form and nothing else.` }), []));
test("M3-6 no numbered line, no interface and no form: a gap for each, and one for the paragraph", () =>
  deepStrictEqual(gaps(program, { lines: "Nothing.", face: "", form: null }), ["no numbered line", "point without a number: Nothing.", "no interface", NO_FORM]));
test("M3-7 an ordinary JSON block is no form, and the gap says so", () =>
  deepStrictEqual([`${FENCE}json\n{}\n${FENCE}`, `${FENCE}js form\n{}\n${FENCE}`].map((more) => { const found = read(program, { form: null, more }); return [found?.form, found?.gaps]; }), Array(2).fill([null, [NO_FORM]])));
