// Tests of `state`: reading the folders (readFolders). Written from card.md and interface.md only.
// Run in this folder: SUBJECT=<path of state.mjs> node --test
import { test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, sep } from "node:path";
import { CARD, EFFORT, ID, MODEL, READER, answer, find, good, kindsOf, load, loadPlaces, loadReader, look, none, note, sha, short, told, whole } from "./state.help.mjs";

const program = await load(), { asksOf } = await loadReader(), { readCard, placesOf } = await loadPlaces();
const never3 = ["never", "right", "right"];

// ---- reading the folders
const sorted = (list) => list?.map((entry) => JSON.stringify(entry, Object.keys(entry ?? {}).sort())).sort();
test("F1 what readFolders gives is what stands in the files", () => {
  const x = good({ marks: { 1: ["wrong", "right", "right"] } });
  const got = whole(program, x, undefined, (folders) => told(() => program.readFolders({ orderFile: folders.orderFile, closed: folders.closedFile })));
  deepStrictEqual({
    cases: got.cases, draw: got.draw, notes: sorted(got.notes), answers: got.answers?.map((a) => `${a.file} ${a.fileSum} ${a.case} ${a.run} ${a.text}`).sort(), reader: got.readerAnswers?.length, places: got.places, card: got.card, unreadable: got.unreadable, model: got.model, effort: got.effort,
    lines: got.card?.lines?.map((l) => `${l.id} ${l.text}`), cardText: got.cardText, readerModel: got.readerModel, readerNames: got.readerAnswers?.map((r) => r.file).sort(),
  }, {
    cases: x.cases, draw: x.draw, notes: sorted(x.notes), answers: x.answers.map((a) => `${a.file} ${a.fileSum} ${a.case} ${a.run} ${a.text}`).sort(), reader: 2, places: x.places, card: x.card, unreadable: [], model: MODEL, effort: EFFORT,
    lines: ["M1 An errand is an errand.", "M2 A thanks is a thanks.", "N1 News never becomes an errand.", "D1 When the text is not clear, say chatter."], cardText: CARD, readerModel: READER, readerNames: x.readerAnswers.map((r) => `${r.answers[0].name}-${r.call}-${r.ask.slice(0, 8)}.json`).sort(),
  });
});
test("F2 the good set on disk: GREEN", () => deepStrictEqual(short(whole(program, good())), { state: "GREEN", kinds: [] }));
test("F3 the order names no effort: medium", () => deepStrictEqual(short(whole(program, good(), ({ seal }) => seal((order) => { delete order.effort; }))), { state: "GREEN", kinds: [] }));
test("F4 the order names another model than the answers have: NOT RUN YET", () => deepStrictEqual(whole(program, good(), ({ seal }) => seal((order) => { order.models.node = "model-c"; }))?.state, "NOT RUN YET"));
test("F5 the order names another effort than the answers have: NOT RUN YET", () => deepStrictEqual(whole(program, good(), ({ seal }) => seal((order) => { order.effort = "high"; }))?.state, "NOT RUN YET"));
// here the program uses its own `doubtsOf` with the second reader beside it
const byDefault = (over) => good({ asksOf, ...over });
const kindsRead = (x, change) => short(whole(program, x, change));
test("F13 the good set on disk, the answers of the second reader belong to the present questions: GREEN", () => deepStrictEqual(kindsRead(byDefault()), { state: "GREEN", kinds: [] }));
test("F10 the order names another reader than the answers have: not read, not guessed, all places of lines are only claimed", () => deepStrictEqual(kindsRead(byDefault(), ({ seal }) => seal((order) => { order.models.reader = "model-c"; })), { state: "RED", kinds: ["place claimed", "doubt open", "not guessed yet"] }));
test("F11 the second reader saw an earlier card: not read, but the answers without rules go on counting", () => deepStrictEqual(kindsRead(byDefault({ reader: { cardText: CARD.replace("# the card", "# an earlier card") } })), { state: "RED", kinds: ["place claimed", "doubt open"] }));
test("F12 the effort of the node is not that of the second reader: GREEN", () => deepStrictEqual(kindsRead(byDefault({ before: (x) => { x.effort = "high"; x.answers = x.answers.map((a) => answer(x.node, find(x, Number(a.case.slice(2))), a.run, "right", { effort: "high" })); } }), ({ seal }) => seal((order) => { order.effort = "high"; })), { state: "GREEN", kinds: [] }));
test("F6 only places and cases are there yet: no file is missing; not read, not drawn", () => {
  const x = good({ ...none, after: (y) => { y.notes = []; y.readerAnswers = []; y.draw = null; } });
  const { state, kinds } = short(whole(program, x));
  deepStrictEqual([state, kinds.includes("file"), kinds.includes("doubt open"), kinds.includes("not drawn")], ["RED", false, true, true]);
});
test("F7 the last draw counts", () => deepStrictEqual(short(whole(program, good(), ({ put }) => put("closed/draws/002.json", { ...good().draw, number: "002", owed: 1 }))), { state: "RED", kinds: ["held-out place empty"] }));
test("F8 the last note counts", () => {
  const x = good({ cases: (list) => { list[3].places = ["always/other-form"]; return list; }, before: (y) => y.notes.push(note("cannot", "line/M2/near", { reason: "old reason" }), note("read", "line/M2/near", { by: "Berta", sha256: sha("old reason") }), note("cannot", "line/M2/near", { reason: "new reason" })) });
  deepStrictEqual(short(whole(program, x)), { state: "RED", kinds: ["cannot unread"] });
});
test("F9 half files under another name, failed calls, tasks of `write` and a lock: nothing of it counts", () => deepStrictEqual(short(whole(program, good(), ({ put }) => {
  put("closed/runs/c-000001-1.json.tmp", '{"case":'); put("closed/notes/009.json.tmp", "{"); put("closed/draws/002.json.tmp", "{");
  put(`closed/runs/failed/${ID(1)}-1-x-1.json`, { case: ID(1), run: 1, try: 1, tokens: null, at: "" }); put("closed/write/001.json", { tokens: null }); put("closed/lock.json", {});
  put("closed/reader/failed-0a1b2c3d-001.json", { ask: sha("a question"), tokens: null }); put("closed/reader/doubts-0a1b2c3d.json", { cases: 10, answered: 10, doubts: [], notes: [], spent: { in: 1, out: 1 } });
})), { state: "GREEN", kinds: [] }));

// ---- a file is missing or not as agreed (D1): RED, never "nothing found"
const damaged = (change, x = good()) => { const result = whole(program, x, change); return [result?.state ?? result, kindsOf(result?.against).includes("file")]; };
const RED = ["RED", true];
const first = () => good().answers[0];
const asFile = ({ file, fileSum, ...content }, over) => ({ ...content, ...over });
test("D1-2 card.json is missing", () => deepStrictEqual(damaged(({ take }) => take("out/card.json")), RED));
test("D1-3 places.json is missing", () => deepStrictEqual(damaged(({ take }) => take("out/places.json")), RED));
test("D1-4 cases.json is missing", () => deepStrictEqual(damaged(({ take }) => take("closed/cases.json")), RED));
test("D1-5 card.json is cut off", () => deepStrictEqual(damaged(({ put }) => put("out/card.json", '{"sha256":')), RED));
test("D1-6 places.json is cut off", () => deepStrictEqual(damaged(({ put }) => put("out/places.json", '{"card":')), RED));
test("D1-7 cases.json is cut off", () => deepStrictEqual(damaged(({ put }) => put("closed/cases.json", "[{")), RED));
test("D1-8 card.json belongs to another card", () => deepStrictEqual(damaged(({ put }) => put("out/card.json", good().card)), RED));
test("D1-9 places.json belongs to another card", () => deepStrictEqual(damaged(({ put }) => put("out/places.json", good().places)), RED));
test("D1-10 cases.json is no list", () => deepStrictEqual(damaged(({ put }) => put("closed/cases.json", { cases: [] })), RED));
test("D1-11 the risk of a case is a word nobody knows: no milder rule", () => deepStrictEqual(damaged(undefined, good({ cases: (list) => { list[8].risk = "Dangerous"; return list; } })), RED));
test("D1-12 an id stands twice in cases.json", () => deepStrictEqual(damaged(({ put }) => put("closed/cases.json", [...good().cases, good().cases[0]])), RED));
test("D1-13 the last draw is cut off: the earlier one is not taken instead", () => deepStrictEqual(damaged(({ put }) => put("closed/draws/002.json", "{")), RED));
test("D1-14 a note is cut off", () => deepStrictEqual(damaged(({ put }) => put("closed/notes/003.json", "{")), RED));
test("D1-15 a note without a name", () => deepStrictEqual(damaged(({ put }) => put("closed/notes/003.json", note("cannot", "line/M2/plain", { number: "003", by: " " }))), RED));
test("D1-16 an answer is cut off", () => deepStrictEqual(damaged(({ put }) => put(`closed/runs/${first().file}`, '{"case":')), RED));
test("D1-17 an answer lies under the name of another run", () => deepStrictEqual(damaged(({ put }) => put(`closed/runs/${first().file}`, asFile(first(), { run: 2 }))), RED));
test("D1-18 an answer lies under the name of another case", () => deepStrictEqual(damaged(({ put }) => put(`closed/runs/${first().file}`, asFile(first(), { case: ID(3) }))), RED));
test("D1-19 an answer of the second reader is cut off", () => deepStrictEqual(damaged(({ put }) => put("closed/reader/S-00000000-rules-00000000.json", "{")), RED));
test("D1-20 a damaged file of the closed folder: its text begins with `closed: `", () => {
  const result = whole(program, good(), ({ put }) => put(`closed/runs/${first().file}`, "{"));
  deepStrictEqual(result?.against?.filter((entry) => entry.kind === "file").map((entry) => entry.what.startsWith("closed: ")), [true]);
});
const without = (name) => ({ put }) => { const content = asFile(first()); delete content[name]; put(`closed/runs/${first().file}`, content); };
test("D1-24 an answer file without keySum", () => deepStrictEqual(damaged(without("keySum")), RED));
test("D1-25 an answer file without was", () => deepStrictEqual(damaged(without("was")), RED));
test("D1-26 an answer file without effort", () => deepStrictEqual(damaged(without("effort")), RED));
// ---- card.json and places.json are not believed: both are made anew from the card text (draft 7)
const said = (x, change) => short(whole(program, x, change)), FILE = { state: "RED", kinds: ["file"] };
const placesWithout = (id) => (on) => { const text = CARD, made = readCard(text); on.put("out/places.json", { card: sha(text), places: placesOf(made).filter((p) => p.id !== id) }); };
test("D2-1 a place that no case fills was taken out of places.json, its card is right: told, and the place is still empty", () => {
  const x = good({ cases: (list) => { list[3].places = ["always/other-form"]; return list; } });
  x.unfilled = ["line/M2/near"];
  deepStrictEqual(said(x, placesWithout("line/M2/near")), { state: "RED", kinds: ["file", "place empty"] });
});
test("D2-2 a place that a case fills was taken out of places.json", () => deepStrictEqual(said(good(), placesWithout("line/M2/near")), FILE));
test("D2-3 a line has another text in card.json, its sha256 is right", () => deepStrictEqual(said(good(), ({ put }) => { const made = readCard(CARD); made.lines[0].text = "An errand is nothing."; put("out/card.json", { sha256: sha(CARD), ...made }); }), FILE));
const twoLines = () => good({ after: (x) => { x.cardText = CARD.replace("N1. ", "M2. Another sentence.\nN1. "); x.notes = x.notes.map((n) => ({ ...n, card: sha(x.cardText) })); } });
test("D2-4 a gap was taken out of card.json and places.json: told, and the gap is still open", () => {
  const x = twoLines(), made = readCard(x.cardText);
  deepStrictEqual([made.gaps.length, said(x, ({ put }) => { put("out/card.json", { sha256: sha(x.cardText), ...made, gaps: [] }); put("out/places.json", { card: sha(x.cardText), places: placesOf({ ...made, gaps: [] }) }); })], [1, { state: "RED", kinds: ["file", "gap"] }]);
});
test("D2-5 the places stand in another order", () => deepStrictEqual(said(good(), ({ put }) => put("out/places.json", { card: sha(CARD), places: placesOf(readCard(CARD)).reverse() })), FILE));
test("D2-6 other spaces and another order of the fields: GREEN", () => deepStrictEqual(said(good(), ({ put }) => {
  const turned = (v) => (Array.isArray(v) ? v.map(turned) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).reverse().map(([k, w]) => [k, turned(w)])) : v);
  put("out/card.json", JSON.stringify(turned({ sha256: sha(CARD), ...readCard(CARD) }), null, 3)); put("out/places.json", JSON.stringify(turned({ card: sha(CARD), places: placesOf(readCard(CARD)) }), null, 3));
}), { state: "GREEN", kinds: [] }));
test("D2-7 the card was changed, card.json, places.json and the order were not", () => deepStrictEqual(damaged(({ put }) => put("card.md", CARD.replace("An errand is an errand", "An errand is nothing"))), RED));
test("D2-8 card, card.json and places.json fit each other, but the order names another card", () => deepStrictEqual(damaged(({ seal }) => seal((order) => { order.card.sha256 = sha("an earlier card"); })), RED));
test("D2-10 the card, card.json and places.json were changed together, the confirmation still fits the order: told, and nothing else is wrong", () => deepStrictEqual(damaged(({ put, seal }) => {
  put("yes.md", `confirmed: ${sha("an earlier card")}\n`); seal((order) => { order.card.sha256 = sha("an earlier card"); });
}), RED));
test("D2-9 the card has a form that nobody can read: told, no error goes out", () => deepStrictEqual(damaged(undefined, good({ after: (x) => { x.cardText = "# the card\n\n```json form\n{\n```\n"; } })), RED));
// the card must be confirmed now, not only at `start` (draft 8). Everything else fits, so it is the only reason
const unconfirmed = (change) => {
  const result = whole(program, good(), change);
  return [result?.state ?? result, kindsOf(result?.against), result?.against?.some((entry) => entry.what.includes("card not confirmed"))];
};
const NOT_CONFIRMED = ["RED", ["file"], true], line = `confirmed: ${sha(CARD)}`;
const confirmedBy = (change) => ({ seal }) => seal((order) => change(order.card));
test("D3-1 the line was taken away after `start`", () => deepStrictEqual(unconfirmed(({ put }) => put("yes.md", "another text\n")), NOT_CONFIRMED));
test("D3-2 the file with the line has gone", () => deepStrictEqual(unconfirmed(({ take }) => take("yes.md")), NOT_CONFIRMED));
test("D3-3 card.json and places.json were made without `start`, nobody has confirmed the card", () => deepStrictEqual(unconfirmed(confirmedBy((card) => { delete card.confirmed; })), NOT_CONFIRMED));
test("D3-4 the line confirms an earlier card", () => deepStrictEqual(unconfirmed(({ put }) => put("yes.md", `confirmed: ${sha("an earlier card")}\n`)), NOT_CONFIRMED));
test("D3-5 the line stands in the file, but not where the order says", () => deepStrictEqual(unconfirmed(({ put }) => put("yes.md", `first\n${line}\n`)), NOT_CONFIRMED));
test("D3-6 the name of who has confirmed is blank", () => deepStrictEqual(unconfirmed(confirmedBy((card) => { card.confirmed.by = " "; })), NOT_CONFIRMED));
test("D3-7 the source is relative, the present folder has a file of that name without the line: that of the order counts, GREEN", () => deepStrictEqual(fromElsewhere((on) => {
  on.put("elsewhere/yes.md", "no\n");
  on.seal((order) => { order.card.confirmed.source = "yes.md:1"; });
}), { state: "GREEN", kinds: [] }));
test("D3-8 the source is relative and has no such line, the present folder has a file with it: RED", () => deepStrictEqual(fromElsewhere((on) => {
  on.put("elsewhere/yes.md", `${line}\n`); on.put("yes.md", "no\n");
  on.seal((order) => { order.card.confirmed.source = "yes.md:1"; });
}), { state: "RED", kinds: ["file"] }));
test("D3-9 a reason beside it is named too", () => deepStrictEqual(kindsOf(whole(program, good({ marks: { 1: never3 } }), ({ take }) => take("yes.md"))?.against), ["file", "case red"]));
test("N5-14 a line of the card was changed and everything made anew, the notes belong to the card before: none of them counts", () => {
  const x = good({ cases: (list) => { list[3].places = ["always/other-form"]; return list; }, before: (y) => { y.cardText = CARD.replace("A thanks is a thanks", "A thanks is no errand"); y.notes.push(note("cannot", "line/M2/near"), note("read", "line/M2/near", { by: "Berta", sha256: sha("why cannot") })); } });
  deepStrictEqual(said(x), { state: "RED", kinds: ["place empty", "not read by hand"] });
});
test("D1-34 the card of a note is no sha256: the note is damaged", () => deepStrictEqual(damaged(({ put }) => put("closed/notes/003.json", note("asked", "line/M2/plain", { number: "003", card: "the card" }))), RED));
test("D1-35 a note without a card is not damaged, it only does not count", () => deepStrictEqual(said(good(), ({ put }) => { const { card, ...rest } = note("asked", "line/M2/plain", { number: "003" }); put("closed/notes/003.json", rest); }), { state: "GREEN", kinds: [] }));
// the numbers of the notes have no gap: the missing one may have been a withdrawal (draft 10). Whether the notes behind the gap still count is free
test("D1-36 the note that withdrew a reason was taken away, a later one is there: RED", () => {
  const x = good({ cases: (list) => { list[3].places = ["always/other-form"]; return list; }, before: (y) => y.notes.push(note("cannot", "line/M2/near"), note("read", "line/M2/near", { by: "Berta", sha256: sha("why cannot") }), note("withdrawn", "cannot:line/M2/near")) });
  deepStrictEqual([said(x), damaged(({ take }) => take("closed/notes/003.json"), x)], [{ state: "RED", kinds: ["place empty"] }, RED]);
});
test("D1-37 the first note is missing", () => deepStrictEqual(damaged(({ take }) => take("closed/notes/001.json"), good({ before: (x) => x.notes.push(note("asked", "line/M2/plain")) })), RED));
// an earlier file is damaged, the newest one is good: told, not passed over
test("D1-30 an earlier draw is cut off, the last one is good", () => deepStrictEqual(damaged(({ put }) => { put("closed/draws/002.json", { ...good().draw, number: "002" }); put("closed/draws/001.json", "{"); }), RED));
test("D1-31 an earlier note is cut off, the last one is good", () => deepStrictEqual(damaged(({ put }) => { put("closed/notes/003.json", { ...good().notes[0], number: "003" }); put("closed/notes/001.json", "{"); }), RED));
test("D1-32 an answer to an earlier text is cut off, those to the present one are good", () => deepStrictEqual(damaged(({ put }) => put(`closed/runs/${ID(1)}-1-0123456789abcdef-0123456789abcdef-01234567.json`, '{"case":')), RED));
test("D1-33 an earlier answer of the second reader is cut off, the present ones are good", () => deepStrictEqual(damaged(({ put }) => put("closed/reader/S-0afca894-blind-01234567.json", "{")), RED));

// the computer refuses something: told, and no text shows where the closed folder lies
const placeIn = (text, root) => text.replace(/[\\/]+/g, "\\").toLowerCase().replaceAll("closed.json", "").includes(join(root, "closed").toLowerCase());
const refused = (change) => whole(program, good(), change, (folders, judge) => {
  const result = judge(folders), named = result?.error !== undefined || (result?.state === "RED" && kindsOf(result?.against).includes("file"));
  return { named, place: placeIn(JSON.stringify([result, result?.error ? null : program.reportOf(result)]), folders.root) };
});
const SAFE = { named: true, place: false };
const codeOf = (change) => whole(program, good(), change, (folders, judge) => { const result = judge(folders); return /\bE[A-Z]{4,}\b/.test(result?.error ?? JSON.stringify(result?.against?.filter((entry) => entry.kind === "file"))); });
test("N3-6 the code of the system error is told: a folder is a file, a file is a folder", () => deepStrictEqual([
  codeOf(({ root, put }) => { rmSync(join(root, "closed", "runs"), { recursive: true }); put("closed/runs", "x"); }), codeOf(({ take, put }) => { take("closed/cases.json"); put("closed/cases.json/x", "x"); }),
], [true, true]));
test("N3-1 the folder of the answers is a file", () => deepStrictEqual(refused(({ root, put }) => { rmSync(join(root, "closed", "runs"), { recursive: true }); put("closed/runs", "x"); }), SAFE));
test("N3-2 the folder of the draws is a file", () => deepStrictEqual(refused(({ root, put }) => { rmSync(join(root, "closed", "draws"), { recursive: true }); put("closed/draws", "x"); }), SAFE));
test("N3-3 cases.json is a folder", () => deepStrictEqual(refused(({ take, put }) => { take("closed/cases.json"); put("closed/cases.json/x", "x"); }), SAFE));
test("N3-4 the closed folder is not there", () => deepStrictEqual(refused(({ root }) => rmSync(join(root, "closed"), { recursive: true })), SAFE));
test("N3-5 closed.json is damaged right behind the place", () => deepStrictEqual(refused(({ root, put }) => put("closed.json", `${JSON.stringify(join(root, "closed"))}x`)), SAFE));
const thrown = (change) => whole(program, good(), change, ({ orderFile, closedFile, root }) => {
  const error = told(() => program.readFolders({ orderFile, closed: closedFile })).error;
  return { thrown: error !== undefined, other: error?.startsWith("closed.json belongs to another order") ?? false, place: Boolean(error?.includes(join(root, "closed") + "\\")) };
});
test("D1-21 closed.json belongs to another order: an error with this text", () => deepStrictEqual(thrown(({ put }) => put("order.json", `${JSON.stringify({ out: "C:/x", card: {}, models: {} })}\n`)), { thrown: true, other: true, place: false }));
test("D1-22 order.json is missing: an error", () => deepStrictEqual(thrown(({ take }) => take("order.json")).thrown, true));
test("D1-23 closed.json is cut off: an error", () => deepStrictEqual(thrown(({ put }) => put("closed.json", "{")).thrown, true));
// a relative path in the order counts from the folder of order.json. The present folder is another one, with files of the same names in it
const fromElsewhere = (change, x = good()) => whole(program, x, change, (folders, judge) => {
  const cwd = process.cwd();
  process.chdir(join(folders.root, "elsewhere"));
  try { return short(judge(folders)); } finally { process.chdir(cwd); }
});
const relative = ({ seal }) => seal((order) => { order.out = "out"; });
test("D1-27 `out` is relative, the present folder has a damaged one of that name: that of the order counts, GREEN", () => deepStrictEqual(fromElsewhere((on) => {
  for (const name of ["card.json", "places.json"]) on.put(`elsewhere/out/${name}`, "{");
  relative(on);
}), { state: "GREEN", kinds: [] }));
test("D1-28 `out` is relative and damaged, the present folder has a good one of that name: RED", () => deepStrictEqual(fromElsewhere((on) => {
  for (const name of ["card.json", "places.json"]) { on.put(`elsewhere/out/${name}`, readFileSync(join(on.root, "out", name), "utf8")); on.put(`out/${name}`, "{"); }
  relative(on);
}).kinds.includes("file"), true));
test("D1-29 the path of the card is relative, the present folder has another card of that name: that of the order counts, GREEN", () => deepStrictEqual(fromElsewhere((on) => {
  on.put("elsewhere/card.md", "# another card\n");
  on.seal((order) => { order.card.path = "card.md"; });
}, byDefault()), { state: "GREEN", kinds: [] }));

// ---- the same folders, named in another way (M6). Everything is compared, not only the word
const asBefore = (rename, change) => whole(program, good({ marks: { 1: never3 } }), change, (folders, judge) => {
  const usual = judge(folders), cwd = process.cwd();
  process.chdir(folders.root);
  try { return { red: usual?.state, same: JSON.stringify(judge(rename(folders))) === JSON.stringify(usual) }; } finally { process.chdir(cwd); }
});
const SAME = { red: "RED", same: true };
const swapped = (path) => (path[0] === path[0].toUpperCase() ? path[0].toLowerCase() : path[0].toUpperCase()) + path.slice(1);
const both = (how) => ({ orderFile, closedFile, ...rest }) => ({ ...rest, orderFile: how(orderFile), closedFile: how(closedFile) });
test("M6-1 the files are named relative to the present folder", () => deepStrictEqual(asBefore(both((path) => basename(path))), SAME));
test("M6-2 with slashes instead of backslashes", () => deepStrictEqual(asBefore(both((path) => path.replaceAll("\\", "/"))), SAME));
test("M6-3 with the drive letter in the other case", () => deepStrictEqual(asBefore(both(swapped)), SAME));
test("M6-4 with a detour through another folder", () => deepStrictEqual(asBefore(both((path) => `${dirname(path)}${sep}out${sep}..${sep}${basename(path)}`)), SAME));
const written = (how) => whole(program, good(), ({ seal }) => seal((order, closed) => { order.out = how(order.out); closed.folder = how(closed.folder); }));
test("M6-5 `out` and the closed folder are written with slashes and an end stroke", () => deepStrictEqual(written((path) => `${path.replaceAll("\\", "/")}/`), whole(program, good())));
test("M6-6 `out` and the closed folder are written with the drive letter in the other case and a detour", () => deepStrictEqual(written((path) => `${swapped(dirname(path))}${sep}out${sep}..${sep}${basename(path)}`), whole(program, good())));

test("N4-2 no file is changed, made or taken away", () => whole(program, good({ marks: { 2: never3 } }), undefined, (folders, judge) => {
  const before = look(folders.root);
  program.reportOf(judge(folders));
  deepStrictEqual(look(folders.root), before);
}));
