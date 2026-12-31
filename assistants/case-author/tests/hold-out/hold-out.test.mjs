// Tests of the unit `hold-out`, written from card.md and interface.md alone. Run: SUBJECT=<program> node --test hold-out.test.mjs
// "(reading 3)" in a name: the card does not settle it; see questions.md, number 3.
import { deepStrictEqual } from "node:assert";
import { after, test } from "node:test";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HELD, NOW, OPEN, TEN, WORD, World, added, broken, change, clean, faultsOfDraw, last, one, program, refusal, sets, sha } from "./world.help.mjs";

after(clean);
const { chooseHeld, makeClosed } = program;
const choose = (cases, before = null, word = WORD) => chooseHeld({ cases, word, before });
const FOUR = { held: 4, of: 10, wanted: 4, missing: 0, owed: 0, uncovered: 0 };

// The draw, by calculation
test("E1-1 ten cases, three pairs and four alone: a pair and two alone, in the order of the sums", () => {
  deepStrictEqual(choose(TEN()), { held: HELD, wanted: 4, owed: 0, uncovered: [] });
});
test("M4-1 the same cases in another order, or a second time: the same draw", () => {
  deepStrictEqual([choose(TEN().reverse()).held, choose(TEN()).held], [HELD, HELD]);
});
test("M4-2 another word: another draw", () => {
  deepStrictEqual(choose(TEN(), null, "f".repeat(32)).held, ["c-000c01", "c-000c02", "c-000d01", "c-000f01"]);
});
test("M1-1 40 % of all cases, rounded to the nearest number", () => {
  deepStrictEqual([1, 2, 3, 4, 6, 7, 8, 9].map((count) => choose(added(count)).wanted), [0, 1, 1, 2, 2, 3, 3, 4]);
});
test("M1-2 a pair does not fit any more, a later one alone does", () => {
  deepStrictEqual(choose(TEN().filter(({ id }) => id !== "c-000d01")).held, ["c-000a01", "c-000a02", "c-000e01", "c-0a0a01"]);
});
test("E1-2 only pairs, five wanted: four are drawn", () => {
  const cases = Array.from({ length: 6 }, (_, i) => [one(`c-0000${i}1`, `p${i}`, ["line/M1/plain"], "x"), one(`c-0000${i}2`, `p${i}`, ["line/M1/near"], "y")]).flat();
  const { held, wanted } = choose(cases);
  deepStrictEqual([held.length, wanted], [4, 5]);
});
test("M3-1 the only case of a line stays open, and the next one is drawn instead", () => {
  deepStrictEqual(["line/M7/plain", "doubt/D1/missing"].map((place) => choose(change("c-000e01", { places: ["line/N1/plain", place] }))), [
    { held: ["c-000a01", "c-000a02", "c-000d01", "c-0a0a01"], wanted: 4, owed: 0, uncovered: [] }, { held: ["c-000a01", "c-000a02", "c-000d01", "c-0a0a01"], wanted: 4, owed: 0, uncovered: [] },
  ]);
});
test("M3-2 a line has only the two cases of one pair: this pair stays open", () => {
  const cases = TEN().map((c) => (c.pair === "A" ? { ...c, places: ["line/M3/plain"] } : c));
  deepStrictEqual(choose(cases).held, ["c-000b01", "c-000b02", "c-000d01", "c-000e01"]);
});
test("M3-3 200 made sets: never too many, no pair torn apart, no line without an open case", () => {
  deepStrictEqual(sets(200).flatMap(({ cases, word }, n) => faultsOfDraw(cases, choose(cases, null, word)).map((fault) => `${n}: ${fault}`)), []);
});

// A later draw
const TEN_IDS = TEN().map(({ id }) => id);
test("N2-1 five new cases: what was held out stays so, what was open stays open, two of the new ones are drawn", () => {
  const draws = ["1", "2", "3", "4", "5", "6"].map((sign) => choose([...TEN(), ...added(5)], last(TEN_IDS, HELD), sign.repeat(32)));
  deepStrictEqual(draws.map(({ held, wanted }) => [wanted, held.length, HELD.filter((id) => !held.includes(id)), held.filter((id) => OPEN.includes(id))]), draws.map(() => [6, 6, [], []]));
});
const paired = (pairs) => TEN().map((c) => ({ ...c, pair: pairs[c.id] ?? c.pair }));
test("M2-1 a new half goes to the side of the old one, held out or open", () => {
  const held = choose([...paired({ "c-000e01": "E" }), one("c-000e02", "E", ["line/N1/near"], "six")], last(TEN_IDS, HELD)).held;
  const open = choose([...paired({ "c-000f01": "F", "c-0a0a01": "G" }), one("c-000f02", "F", ["line/M1/near"], "seven"), one("c-0a0a02", "G", ["line/M2/near"], "eight")], last(TEN_IDS, HELD)).held;
  deepStrictEqual([held, open], [[...HELD, "c-000e02"], HELD]);
});
test("M2-2 a held-out and an open case become a pair: both are open, one more is owed", () => {
  const { held, owed } = choose(paired({ "c-000e01": "X", "c-000f01": "X" }), last(TEN_IDS, HELD));
  deepStrictEqual([held, owed], [["c-000a01", "c-000a02", "c-000d01"], 1]);
});
test("M5-7 the new half of a held-out pair pays no debt, only a drawn case does", () => {
  const { owed } = choose([...paired({ "c-000e01": "E" }), one("c-000e02", "E", ["line/N1/near"], "six")], last(TEN_IDS, HELD, { owed: 2 }));
  deepStrictEqual(owed, 2);
});
test("M3-4 the new half of a held-out pair brings the only case of a line: the line is named", () => {
  const cases = [...TEN().map((c) => (c.id === "c-000e01" ? { ...c, pair: "E" } : c)), one("c-000e02", "E", ["line/M9/near"], "six")];
  deepStrictEqual(choose(cases, last(TEN_IDS, HELD)).uncovered, ["M9"]);
});
test("M3-5 the open cases of a line are taken away: the line is named (reading 1)", () => {
  deepStrictEqual(choose(TEN().filter(({ pair }) => pair !== "C"), last(TEN_IDS, HELD)).uncovered, ["N1"]);
});
test("M5-1 two are owed: two more than 40 % asks for are wanted, and the debt is paid", () => {
  deepStrictEqual((({ held, wanted, owed }) => [held.length, wanted, owed])(choose([...TEN(), ...added(2)], last(TEN_IDS, HELD, { owed: 2 }))), [6, 6, 0]);
});
test("M5-2 three are owed and one new case comes: two stay owed; one is owed and two are drawn: nothing is", () => {
  const some = (count, owed) => (({ held, wanted, owed: left }) => [held.length, wanted, left])(choose([...TEN(), ...added(count)], last(TEN_IDS, HELD, { owed })));
  deepStrictEqual([some(1, 3), some(5, 1)], [[5, 7, 2], [6, 6, 0]]);
});

// draw
test("M1-3 draw: only numbers in the answer, the draw itself in the closed folder", () => {
  const w = new World();
  const answer = w.draw();
  const { number: _number, ...file } = w.drawn("001");
  deepStrictEqual([answer, w.drawNames(), { ...file, cases: file.cases.sort() }], [FOUR, ["001.json"], { cases: [...TEN_IDS].sort(), held: HELD, used: [], wanted: 4, owed: 0, uncovered: [], at: NOW }]);
});
test("N3-1 draw again, also after a case was mended: nothing new is written, the same numbers", () => {
  const w = new World();
  w.draw();
  const before = readFileSync(w.drawFile("001"), "utf8");
  w.cases(change("c-000f01", { reason: "Another reason.", places: ["line/N1/plain"] }));
  deepStrictEqual([w.draw(), w.drawNames(), readFileSync(w.drawFile("001"), "utf8") === before], [FOUR, ["001.json"], true]);
});
test("N3-2 new cases: a second draw beside the first, which stays as it was", () => {
  const w = new World();
  w.draw();
  const before = readFileSync(w.drawFile("001"), "utf8");
  w.cases([...TEN(), ...added(5)]);
  const answer = w.draw();
  deepStrictEqual([answer, w.drawNames(), readFileSync(w.drawFile("001"), "utf8") === before, HELD.filter((id) => !w.drawn("002").held.includes(id))], [{ held: 6, of: 15, wanted: 6, missing: 0, owed: 0, uncovered: 0 }, ["001.json", "002.json"], true, []]);
});
test("N2-2 open cases are taken away and come back: none of them is drawn", () => {
  const w = new World();
  const stay = TEN().filter(({ id }) => HELD.includes(id));
  const others = added(6).map((c, i) => ({ ...c, places: [["line/M1/plain", "line/M2/plain", "line/N1/plain"][i % 3]] }));
  w.draw();
  w.cases([...stay, ...others]);
  w.draw();
  w.cases([...stay, ...others, ...TEN().filter(({ id }) => OPEN.includes(id))]);
  w.draw();
  deepStrictEqual([w.drawNames().length, w.drawn("003").held.filter((id) => OPEN.includes(id))], [3, []]);
});
test("N2-3 a held-out case is taken away and comes back: it is open", () => {
  const w = new World();
  w.draw();
  w.cases(TEN().filter(({ id }) => id !== "c-000e01"));
  const without = w.draw();
  w.cases(TEN());
  w.draw();
  deepStrictEqual([without.held, w.drawn("003").held], [3, ["c-000a01", "c-000a02", "c-000d01"]]);
});
test("M2-3 half of a held-out pair goes away and comes back: both halves are open, the other one is noted as used up", () => {
  const w = new World();
  w.draw();
  w.cases(TEN().filter(({ id }) => id !== "c-000a02"));
  w.draw();
  w.cases(TEN());
  const { owed } = w.draw();
  const { held, used } = w.drawn("003");
  deepStrictEqual([held, used.map((one) => one.case), owed], [["c-000d01", "c-000e01"], ["c-000a01"], 1]);
});
test("M2-4 a pair is made of a held-out and an open case, no case comes or goes: the draw does not leave it torn (reading 5)", () => {
  const w = new World();
  w.draw();
  w.cases(paired({ "c-000e01": "X", "c-000f01": "X" }));
  w.draw();
  deepStrictEqual(w.drawn(w.drawNames().at(-1).slice(0, 3)).held, ["c-000a01", "c-000a02", "c-000d01"]);
});
test("D2-1 too few cases may be drawn: the answer says how many are missing", () => {
  const w = new World({ cases: added(5).map((c, i) => ({ ...c, places: [`line/M${i}/plain`] })) });
  deepStrictEqual(w.draw(), { held: 0, of: 5, wanted: 2, missing: 2, owed: 0, uncovered: 0 });
});
test("N5-1 a line without an open case: the answer gives the number, not the line", () => {
  const w = new World({ cases: change("c-000e01", { pair: "E" }) });
  w.draw();
  w.cases([...change("c-000e01", { pair: "E" }), one("c-000e02", "E", ["line/M9/near"], "six")]);
  const answer = w.draw();
  deepStrictEqual([answer.uncovered, Object.values(answer).every(Number.isInteger), w.drawn("002").uncovered], [1, true, ["M9"]]);
});

// useUp
test("M5-3 a used-up case: it and its other half are open, both are noted, both are owed", () => {
  const w = new World();
  w.draw();
  const answer = w.useUp("c-000a01");
  const { held, used, owed } = w.drawn("002");
  const note = { why: "the node text changed after it", by: "keeper", at: NOW };
  deepStrictEqual([answer, held, used.sort((x, y) => (x.case < y.case ? -1 : 1)), owed], [{ held: 2, of: 10, wanted: 4, missing: 2, owed: 2, uncovered: 0 }, ["c-000d01", "c-000e01"], [{ case: "c-000a01", ...note }, { case: "c-000a02", ...note }], 2]);
});
test("M5-4 new cases pay the debt; the used-up ones stay open and stay noted", () => {
  const w = new World();
  w.draw();
  w.useUp("c-000a01");
  const same = w.draw();
  w.cases([...TEN(), ...added(2)]);
  const answer = w.draw();
  const { held, used } = w.drawn("003");
  deepStrictEqual([same.owed, answer, held, used.length], [2, { held: 4, of: 12, wanted: 5, missing: 1, owed: 0, uncovered: 0 }, ["c-000d01", "c-000e01", "c-00aa00", "c-00aa01"], 2]);
});
test("M5-5 an open, an unknown and a used-up case are not held out: refused without the id, nothing written", () => {
  const w = new World();
  w.draw();
  w.useUp("c-000d01");
  const seen = ["c-000f01", "c-123456", "c-000d01"].map((id) => { const { text, all } = refusal(() => w.useUp(id)); return [text?.startsWith("not held out"), all.includes(id)]; });
  deepStrictEqual([seen, w.drawNames().length], [[[true, false], [true, false], [true, false]], 2]);
});

// The copy for the builder
const FILES = ["README.md", "card.json", "card.md", "cases.json", "cases.mjs", "places.json", "sums.json"];
test("M6-1 the copy: the seven files, only open cases, right sums, held out: 4 of 10", () => {
  const w = new World();
  w.draw();
  const answer = w.handOut(), copy = w.copy("001");
  const sums = Object.fromEntries(FILES.filter((name) => name !== "sums.json").map((name) => [name, sha(copy[name])]));
  deepStrictEqual([answer, Object.keys(copy).sort(), JSON.parse(copy["cases.json"]), JSON.parse(copy["sums.json"]), copy["card.md"], copy["README.md"].includes("held out: 4 of 10")],
    [{ number: "001", folder: join(w.out, "handed-out", "001"), heldOut: "4 of 10", files: 7 }, FILES, TEN().filter(({ id }) => OPEN.includes(id)), sums, w.cardText, true]);
});
test("M6-2 cases.mjs is the one line of the card", () => {
  const w = new World();
  w.draw();
  w.handOut();
  deepStrictEqual(w.copy("001")["cases.mjs"].trim(), 'import { readFileSync } from "node:fs"; export default JSON.parse(readFileSync(new URL("cases.json", import.meta.url), "utf8"));');
});
test("N1-1 no id, text, place or word of the held-out part in the answers or anywhere in out", () => {
  const w = new World();
  const answers = JSON.stringify([w.draw(), w.useUp("c-000d01"), w.handOut()]);
  const words = [...["c-000a01", "c-000a02", "c-000e01"], "tall baker", "short baker", "three weavers", "secret-place-51c", WORD, "uncovered", "history", "run-rule"];
  deepStrictEqual([w.shownInOut(words), words.filter((word) => answers.includes(word) && word !== "uncovered")], [[], []]);
});
test("M5-6 a used-up case stands in the next copy; the first copy stays as it was", () => {
  const w = new World();
  w.draw();
  w.handOut();
  const before = w.copy("001");
  w.useUp("c-000d01");
  const { number, heldOut } = w.handOut();
  deepStrictEqual([number, heldOut, w.copy("001"), w.copy("002")["cases.json"].includes("c-000d01")], ["002", "3 of 10", before, true]);
});
test("N3-3 the same content again: the same copy, no new one", () => {
  const w = new World();
  w.draw();
  const first = w.handOut();
  deepStrictEqual([w.handOut(), w.copies()], [first, ["001"]]);
});

// M7, D1: the search. An open case is mended after the draw, or the card itself shows something.
const SENTENCE = "Nobody else saw three weavers that evening.";
const search = (more, options) => {
  const w = new World(options);
  w.draw();
  if (more) w.cases(change("c-000f01", more(w)));
  const { text, all } = refusal(() => w.handOut());
  return { text, copies: w.copies(), shown: w.shownInOut(["c-000e01", SENTENCE, "secret-place-51c"]), told: ["c-000e01", "weavers", "secret-place-51c", "c-000f01"].filter((word) => all.includes(word)) };
};
const found = (what) => ({ text: `the copy shows a held-out case: ${what}`, copies: [], shown: [], told: [] });
test("N1-2 an open case names a held-out one as its pattern: no copy, and nothing of it left in out", () => {
  deepStrictEqual(search(() => ({ like: "c-000e01", change: { when: "tomorrow" } })), found("cases.json, id"));
});
test("N1-3 an open case tells a sentence of a held-out one: no copy", () => {
  deepStrictEqual(search(() => ({ reason: `As before. ${SENTENCE} So the door stays shut.` })), found("cases.json, text"));
});
test("N1-4 the sentence has quotation marks, which JSON writes in another way: no copy", () => {
  deepStrictEqual(search(() => ({ reason: 'As before: The keeper meets three weavers at the "green" gate. So the door stays shut.' })), found("cases.json, text"));
});
test("N1-5 the two sentences stand there with a blank instead of the line break: no copy", () => {
  deepStrictEqual(search(() => ({ reason: `As before: ${TEN()[7].order.situation.replace("\n", " ")} So the door stays shut.` })), found("cases.json, text"));
});
test("N1-6 an open case names the closed folder, with either kind of slash: no copy", () => {
  deepStrictEqual([search((w) => ({ reason: `see ${w.folder}` })), search((w) => ({ reason: `see ${w.folder.replaceAll("\\", "/")}/cases.json` }))], [found("cases.json, place"), found("cases.json, place")]);
});
// The same closed folder by a second way: a link beside it that leads to the folder above it. Its name has a blank, and with a backslash before it looks like a line break.
const secondWay = (w) => { symlinkSync(w.root, join(w.root, "next way"), "junction"); return join(w.root, "next way", w.closedAt); };
const slashes = (path, sign) => path.replace(/[\\/]/g, () => sign);
// Each text stands alone in the card, in the list of places or in the reason of an open case. Says what became of the copy.
const showing = (closedAt, textOf, where = "cases.json") => {
  const w = new World({ closedAt });
  w.closedAt = closedAt;
  const text = textOf(w);
  if (where === "card.md") {
    w.cardText += text;
    writeFileSync(join(w.root, "card.md"), w.cardText);
    w.order({});
    w.close({});
  }
  if (where === "places.json") writeFileSync(join(w.out, "places.json"), JSON.stringify({ places: [{ what: text }] }));
  w.draw();
  if (where === "cases.json") w.cases(change("c-000f01", { reason: text }));
  const seen = refusal(() => w.handOut());
  return [seen.text, w.copies(), seen.all.includes(closedAt)];
};
const NAME = "secret-place-51c", refused = (file) => ["the copy shows a held-out case: " + file + ", place", [], false], made = [null, ["001"], false];
test("N1-16 the closed folder by a second way to it, without a slash at the end: no copy, whatever the slashes", () => {
  const ways = [(p) => p, (p) => slashes(p, "/"), (p) => p + "/", (p) => join(p, "cases.json")];
  if (process.platform === "win32") ways.push((p) => slashes(p, "\\\\"), (p) => p.toUpperCase(), (p) => "\\\\?\\" + p);
  const seen = ["card.md", "places.json", "cases.json"].map((file) => ways.map((way) => showing(NAME, (w) => "see " + way(secondWay(w)), file)));
  deepStrictEqual(seen, ["card.md", "places.json", "cases.json"].map((file) => ways.map(() => refused(file))));
});
test("N1-17 the same with something right after the name, or right before the path: no copy", () => {
  const around = [["see ", "."], ["see ", ", then go on"], ['the folder "', '"'], ["(", ")"], ["`", "`"], ["file:///", " is the place"], ["first line\n", "\nlast line"], ["at D:/other/place or ", " as before"]];
  deepStrictEqual(around.map(([before, after]) => showing(NAME, (w) => before + secondWay(w) + after)), around.map(() => refused("cases.json")));
});
test("N1-18 the same inside a text that is JSON itself, after a line break: no copy", () => {
  const seen = ["card.md", "cases.json"].map((file) => showing(NAME, (w) => JSON.stringify({ note: "look here:\n" + secondWay(w) }), file));
  deepStrictEqual(seen, [refused("card.md"), refused("cases.json")]);
});
test("N1-20 the closed folder as Git Bash on Windows writes it, /c/Users/..., with and without a slash at the end: no copy", () => {
  const gitBash = (path) => slashes(path, "/").replace(/^([a-z]):|^/i, (_, drive) => "/" + (drive ?? "c").toLowerCase());
  const ways = [(w) => w.folder, (w) => w.folder + "/", (w) => secondWay(w), (w) => secondWay(w) + "/"], files = ["card.md", "places.json", "cases.json"];
  deepStrictEqual(files.map((file) => ways.map((way) => showing(NAME, (w) => "see " + gitBash(way(w)) + " there", file))), files.map((file) => ways.map(() => refused(file))));
});
test("N1-21 JSON inside JSON, with a line break before the path and words after it: no copy", () => {
  const seen = ["card.md", "cases.json"].map((file) => showing(NAME, (w) => JSON.stringify({ a: JSON.stringify({ b: "look here:\n" + secondWay(w) + " is it" }) }), file));
  deepStrictEqual(seen, [refused("card.md"), refused("cases.json")]);
});
test("N1-22 a line or a hyphen right after the name, as in italics, or a full stop without a blank: no copy", () => {
  const around = [["_", "_ there"], ["__", "__"], ["see ", "- the place"], ["see ", "--"], ["see ", ".Then go on"]];
  deepStrictEqual(around.map(([before, after]) => showing(NAME, (w) => before + secondWay(w) + after)), around.map(() => refused("cases.json")));
});
test("M7-3 near miss: the name of the closed folder is an ordinary word of the card: the copy is made", () => {
  const texts = ["The door is open/closed.", "open / closed", "closed", "either ./closed or ../closed", "~/closed", "opened/closed-doors", "Is it open/closed?"];
  deepStrictEqual(texts.flatMap((text) => ["card.md", "cases.json"].map((file) => showing("closed", () => text, file))), texts.flatMap(() => [made, made]));
});
test("M7-4 near miss: a path to another folder of the same name, or to a name that goes on with a letter, a hyphen or a line: the copy is made", () => {
  const paths = [
    (w) => { mkdirSync(join(w.root, "elsewhere/closed"), { recursive: true }); return join(w.root, "elsewhere/closed"); },
    (w) => join(w.root, "never-made/closed"), (w) => secondWay(w) + "-doors", (w) => secondWay(w) + "ness", (w) => secondWay(w) + "_old",
  ];
  deepStrictEqual(paths.map((path) => showing("closed", (w) => "see " + path(w))), paths.map(() => made));
});
test("N1-19 a path with the name that cannot be looked up: no error of the system, the copy is made", () => {
  const paths = [
    (w) => join(w.root, "card.md", "closed"), (w) => join(w.root, "x".repeat(40000), "closed"), (w) => w.root + "/a\u0000b/closed", () => "https://closed.example/closed",
    (w) => { symlinkSync(join(w.root, "round"), join(w.root, "round"), "junction"); return join(w.root, "round", "closed"); },
  ];
  deepStrictEqual(paths.map((path) => showing("closed", (w) => "see " + path(w))), paths.map(() => made));
});
test("D3-1 shared by right: in the card, in the situation of an open case, or as its whole reason: the copy is made", () => {
  const copies = [search(null, { card: `# Card\nM1. A door stays shut.\nExample: ${SENTENCE}\n` }), search(() => ({ order: TEN()[7].order })), search(() => ({ reason: SENTENCE }))].map((seen) => seen.copies);
  deepStrictEqual(copies, [["001"], ["001"], ["001"]]);
});
test("N1-7 the list of places tells a sentence of a held-out case: no copy, the error names the list", () => {
  const { text, copies, told } = search(null, { what: `as in: ${SENTENCE} And so on.` });
  deepStrictEqual([text, copies, told], ["the copy shows a held-out case: places.json, text", [], []]);
});
test("N1-8 the list of places names a held-out case: no copy, the error names the list", () => {
  const { text, copies } = search(null, { what: "filled by c-000e01" });
  deepStrictEqual([text, copies], ["the copy shows a held-out case: places.json, id", []]);
});
test("M7-1 near miss: an open case has one ordinary word that only a held-out one has: the copy is made", () => {
  deepStrictEqual(search(() => ({ reason: "Of the three doors this one stays shut." })).copies, ["001"]);
});

// Three sentences on one line, as people write them.
const ONE_LINE = ["Who saw three weavers at the northern gate?", SENTENCE, "They ask for the green key."];
const onLine = (reason, what = "a plain case") => {
  const cases = change("c-000e01", { order: { situation: ONE_LINE.join(" "), when: "today" } });
  const w = new World({ cases, what });
  w.draw();
  w.cases(cases.map((c) => (c.id === "c-000f01" ? { ...c, reason } : c)));
  const { text } = refusal(() => w.handOut());
  return [text, w.copies()];
};
test("N1-11 several sentences on one line: each of them alone in the reason of an open case is found", () => {
  deepStrictEqual(ONE_LINE.map((sentence) => onLine(`As before. ${sentence} So the door stays shut.`)), ONE_LINE.map(() => ["the copy shows a held-out case: cases.json, text", []]));
});
test("N1-12 the same in the list of places", () => {
  deepStrictEqual(ONE_LINE.map((sentence) => onLine("The door stays shut.", `as in: ${sentence} And so on.`)), ONE_LINE.map(() => ["the copy shows a held-out case: places.json, text", []]));
});
test("M7-2 near miss: the same cases without such a sentence: the copy is made", () => {
  deepStrictEqual(onLine("The door stays shut."), [null, ["001"]]);
});
test("M2-5 a pair is torn by a mend since the draw: no copy before the next draw", () => {
  const w = new World();
  w.draw();
  w.cases(paired({ "c-000e01": "X", "c-000f01": "X" }));
  const torn = [starts(() => w.handOut(), "pair torn: draw again"), w.copies()];
  w.draw();
  deepStrictEqual([torn, w.handOut().heldOut], [[[true, false], []], "3 of 10"]);
});
test("M2-6 near miss: two open cases, or two held-out ones, become a pair: the copy is made", () => {
  const seen = [{ "c-000f01": "X", "c-0a0a01": "X" }, { "c-000d01": "X", "c-000e01": "X" }].map((pairs) => { const w = new World(); w.draw(); w.cases(paired(pairs)); return w.handOut().number; });
  deepStrictEqual(seen, ["001", "001"]);
});

// Refusals
const starts = (run, beginning) => { const { text, all } = refusal(run); return [text?.startsWith(beginning) || text, /c-0|secret-place|baker|weavers/.test(all)]; };
test("I1-1 no closed file, or not as agreed: the field is named, not the place", () => {
  const w = new World();
  const seen = [["order", { order: "x" }], ["folder", { folder: undefined }], ["word", { word: "short" }], ["word", { word: undefined }]].map(([field, more]) => { w.close(more); return starts(() => w.draw(), `closed file not as agreed: ${field}`); });
  writeFileSync(w.closed, `{ "folder": "${"secret-place"}`);
  const half = starts(() => w.draw(), "closed file not as agreed");
  rmSync(w.closed);
  deepStrictEqual([...seen, half, starts(() => w.draw(), "no closed file")], Array.from({ length: 6 }, () => [true, false]));
});
test("I1-2 no cases: no file, no folder, or an empty list; the place is not named", () => {
  const w = new World();
  w.cases([]);
  const empty = starts(() => w.draw(), "no cases");
  rmSync(join(w.folder, "cases.json"));
  const none = starts(() => w.draw(), "no cases");
  rmSync(w.folder, { recursive: true });
  deepStrictEqual([empty, none, starts(() => w.draw(), "no cases")], [[true, false], [true, false], [true, false]]);
});
test("I1-3 cases not as agreed: said without id or text, nothing written", () => {
  const w = new World();
  const seen = ['[{ "id": "c-000a01", three weavers', "c-000a01 three weavers", { a: 1 }, [...TEN(), TEN()[0]], change("c-000a01", { places: undefined }), change("c-000a01", { places: "line/M1/plain" }), change("c-000a01", { id: undefined })]
    .map((cases) => { w.cases(cases); return starts(() => w.draw(), "cases not as agreed: "); });
  deepStrictEqual([seen, w.drawNames()], [Array.from({ length: 7 }, () => [true, false]), []]);
});
test("I1-4 before the first draw: useUp and handOut are refused", () => {
  const w = new World();
  deepStrictEqual([starts(() => w.useUp("c-000a01"), "no draw yet"), starts(() => w.handOut(), "no draw yet"), w.copies()], [[true, false], [true, false], []]);
});
test("I1-5 a case came or went since the draw: no copy", () => {
  const w = new World();
  w.draw();
  const seen = [[...TEN(), ...added(1)], TEN().slice(1), [...TEN().slice(1), ...added(1)]].map((cases) => { w.cases(cases); return starts(() => w.handOut(), "cases changed since the draw: draw again"); });
  deepStrictEqual([seen, w.copies()], [[[true, false], [true, false], [true, false]], []]);
});
test("I1-6 the order is another one than the closed file names: no copy", () => {
  const w = new World();
  w.draw();
  w.order({ limitTokens: 2000 });
  deepStrictEqual([starts(() => w.handOut(), "closed.json belongs to another order"), w.copies()], [[true, false], []]);
});
test("N1-9 closed folder in out, out in the closed folder, or the same: no copy", () => {
  const seen = [{ out: "line/out", closedAt: "line/out/secret-place" }, { out: "secret-place/out", closedAt: "secret-place" }, { out: "secret-place", closedAt: "secret-place" }].map((places) => {
    const w = new World(places);
    refusal(() => w.draw());
    return [starts(() => w.handOut(), "the closed folder and out lie in each other"), w.copies()];
  });
  deepStrictEqual(seen, Array.from({ length: 3 }, () => [[true, false], []]));
});
test("N1-10 near miss: two folders side by side, one name begins with the other", () => {
  const w = new World({ out: "line/out", closedAt: "line/out-closed" });
  w.draw();
  deepStrictEqual(w.handOut().number, "001");
});
test("N3-4 a damaged draw: named by its number, left as it is, no other draw beside it", () => {
  const seen = [(text) => text.slice(0, 60), () => "{}"].map((damage) => {
    const w = new World();
    w.draw();
    const text = damage(readFileSync(w.drawFile("001"), "utf8"));
    writeFileSync(w.drawFile("001"), text);
    w.cases([...TEN(), ...added(1)]);
    return [starts(() => w.draw(), "draw damaged: 001"), w.drawNames(), readFileSync(w.drawFile("001"), "utf8") === text];
  });
  deepStrictEqual(seen, Array.from({ length: 2 }, () => [[true, false], ["001.json"], true]));
});

test("N3-5 an earlier draw is damaged, the last one is good: named by its number, no new draw", () => {
  const seen = [() => "{}", (text) => text.slice(0, 60)].map((damage) => {
    const w = new World();
    w.draw();
    w.cases([...TEN(), ...added(1)]);
    w.draw();
    writeFileSync(w.drawFile("001"), damage(readFileSync(w.drawFile("001"), "utf8")));
    w.cases([...TEN(), ...added(5)]);
    return [starts(() => w.draw(), "draw damaged: 001"), w.drawNames()];
  });
  deepStrictEqual(seen, Array.from({ length: 2 }, () => [[true, false], ["001.json", "002.json"]]));
});
test("N1-13 the folder of the draws is a file: draw, useUp and handOut are refused without naming the closed folder", () => {
  const w = new World();
  writeFileSync(join(w.folder, "draws"), "");
  const seen = [() => w.draw(), () => w.useUp("c-000a01"), () => w.handOut()].map((run) => { const { text, all } = refusal(run); return [typeof text, all.includes("secret-place")]; });
  deepStrictEqual([seen, w.copies()], [[["string", false], ["string", false], ["string", false]], []]);
});
test("N1-14 the draw cannot be written: refused without naming the closed folder", () => {
  const w = new World(), draws = join(w.folder, "draws");
  // Whoever asks for the time finds the folder gone and a file in its place.
  w.now = () => { rmSync(draws, { recursive: true, force: true }); writeFileSync(draws, ""); return NOW; };
  const { text, all } = refusal(() => w.draw());
  deepStrictEqual([typeof text, all.includes("secret-place")], ["string", false]);
});
test("N1-15 cases.json is a folder: refused without naming the closed folder", () => {
  const w = new World();
  rmSync(join(w.folder, "cases.json"));
  mkdirSync(join(w.folder, "cases.json"));
  const { text, all } = refusal(() => w.draw());
  deepStrictEqual([typeof text, all.includes("secret-place")], ["string", false]);
});

// makeClosed
const making = (w, more = {}) => makeClosed({ orderFile: w.orderFile, folder: join(w.root, "new-secret"), file: join(w.root, "keeper/new.json"), word: WORD, ...more });
test("I2-1 makeClosed writes the closed file and makes the folder", () => {
  const w = new World();
  making(w);
  deepStrictEqual([JSON.parse(readFileSync(join(w.root, "keeper/new.json"), "utf8")), existsSync(join(w.root, "new-secret"))], [{ order: sha(readFileSync(w.orderFile, "utf8")), folder: join(w.root, "new-secret"), word: WORD }, true]);
});
test("I2-2 without a word: 32 signs, another one each time", () => {
  const w = new World();
  const words = ["one", "two"].map((name) => { making(w, { word: undefined, file: join(w.root, `keeper/${name}.json`) }); return JSON.parse(readFileSync(join(w.root, `keeper/${name}.json`), "utf8")).word; });
  deepStrictEqual([words.map((word) => /^[0-9a-f]{32}$/.test(word)), words[0] !== words[1]], [[true, true], true]);
});
test("I2-3 the closed folder in out, or out in it: refused, no closed file", () => {
  const w = new World();
  const seen = [join(w.out, "new"), join(w.root, "line"), `${w.root}/line/x/../out/new`].map((folder) => starts(() => making(w, { folder }), "the closed folder and out lie in each other")[0]);
  deepStrictEqual([seen, existsSync(join(w.root, "keeper/new.json"))], [[true, true, true], false]);
});
test("I2-4 the closed file itself in out: refused, nothing of it in out (reading 2)", () => {
  const w = new World();
  const { text } = refusal(() => making(w, { file: join(w.out, "closed.json") }));
  deepStrictEqual([typeof text, w.shownInOut(["new-secret", WORD])], ["string", []]);
});
test("I2-5 a closed file is there already: refused, it keeps its word (reading 3)", () => {
  const w = new World();
  const before = readFileSync(w.closed, "utf8");
  const { text } = refusal(() => making(w, { file: w.closed, word: "e".repeat(32) }));
  deepStrictEqual([typeof text, readFileSync(w.closed, "utf8") === before], ["string", true]);
});

// Stopped in the middle
const stops = (prepare, run, look) => {
  const count = broken({ number: 0, when: "after" }, () => run(prepare()));
  const wrong = [];
  for (let number = 1; number <= count; number += 1) for (const when of ["half", "after"]) {
    const w = prepare();
    broken({ number, when }, () => run(w));
    const fault = look(w);
    if (fault) wrong.push(`${when} write ${number}: ${fault}`);
  }
  return [count > 0, wrong];
};
test("N4-1 draw stopped at every write: no half draw, and the next call gives the same one", () => {
  const seen = stops(() => new World(), (w) => w.draw(), (w) => {
    if (w.drawNames().some((name) => { try { return !JSON.parse(readFileSync(join(w.folder, "draws", name), "utf8")).at; } catch { return true; } })) return "a half draw has a name";
    const answer = w.draw();
    return JSON.stringify([answer, w.drawNames(), w.drawn("001").held]) === JSON.stringify([FOUR, ["001.json"], HELD]) ? "" : "another draw than without the stop";
  });
  deepStrictEqual(seen, [true, []]);
});
test("N4-2 handOut stopped at every write: no half copy has a name, and the next call makes the first one", () => {
  const whole = new World();
  whole.draw();
  whole.handOut();
  const right = Object.keys(whole.copy("001")).length;
  const drawn = () => { const w = new World(); w.draw(); return w; };
  const seen = stops(drawn, (w) => w.handOut(), (w) => {
    const complete = (number) => { const copy = w.copy(number); return Object.keys(copy).length === right && Object.entries(JSON.parse(copy["sums.json"])).every(([name, sum]) => sha(copy[name] ?? "") === sum); };
    if (w.copies().some((number) => !complete(number))) return "a half copy has a name";
    if (w.shownInOut([...HELD, "secret-place-51c"]).length) return "something held out lies in out";
    const { number } = w.handOut();
    return number === "001" && w.copies().join() === "001" && complete("001") ? "" : "the next call does not make the first copy";
  });
  deepStrictEqual(seen, [true, []]);
});
test("N4-3 a half file of an earlier stop lies among the draws: nobody reads it", () => {
  const w = new World();
  w.draw();
  appendFileSync(join(w.folder, "draws", "002.json.tmp"), '{ "held": [');
  w.cases([...TEN(), ...added(5)]);
  deepStrictEqual([w.draw().held, readdirSync(join(w.folder, "draws")).includes("002.json")], [6, true]);
});
// readOrder: the field that asks for the reading without rules (1.2)
const withField = (value) => { const w = new World(); w.order(value === undefined ? {} : { tryGuessing: value }); return w; };
test("I3-1 readOrder gives tryGuessing: true only for true, false for false and for no field", () => {
  deepStrictEqual([true, false, undefined].map((value) => program.readOrder(withField(value).orderFile).tryGuessing), [true, false, false]);
});
test("I3-2 any other value is refused by name, and makeClosed writes nothing", () => {
  const seen = ["true", "", 1, 0, null, [], {}].map((value) => {
    const w = withField(value);
    return [refusal(() => program.readOrder(w.orderFile)).text, refusal(() => making(w)).text, existsSync(join(w.root, "keeper/new.json")), existsSync(join(w.root, "new-secret"))];
  });
  deepStrictEqual(seen, Array(7).fill(["order not as agreed: tryGuessing", "order not as agreed: tryGuessing", false, false]));
});
