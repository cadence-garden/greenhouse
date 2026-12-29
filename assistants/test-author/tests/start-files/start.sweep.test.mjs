// start: order and card belong together, four files are written once, and an error leaves nothing behind.
import { under } from "./watch.help.mjs"; // first, so that every import of node:fs in the program sees the watched calls
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { FORM, NO_FORM, PLACES, RESULT, attempt, bytes, card, formWith, inFolder, json, makeOld, names, put, putFolder, refusal, refused, remove, sha, sumOf, textOf, touched, there } from "./world.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program (program/start.mjs)");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const start = (folder) => attempt(() => program.start(folder));
const GOOD = { places: 16, gaps: [] };
const WATCH = "e5043620809907196c4314ae02bb7842202c4de73ee88b92e7587efb30fc5c2c";
const DIFFERS = "already there with other content: ";
// Calls look(folder, number) for number 1, 2, 3 ... in new folders until it says that the number was not reached.
const each = (look) => { const wrong = []; let number = 0; for (let on = true; on && number < 200;) { number += 1; inFolder((folder) => { const found = look(folder, number); on = found.reached; if (on && found.wrong) wrong.push([number, found.wrong]); }); } return { tried: number > 4, wrong }; };
const whole = (folder) => ({ card: json(folder, "card.json"), places: json(folder, "places.json"), watch: sumOf(folder, "watch.help.mjs"), kit: sumOf(folder, "kit.mjs") });

test("M2-20 a started folder: the answer, the four files, and nothing else", () =>
  deepStrictEqual(inFolder((folder) => [start(folder), names(folder)]), [GOOD, ["card.json", "card.md", "kit.mjs", "order.json", "places.json", "watch.help.mjs"]]));
test("M2-21 card.json is what readCard gives, places.json holds the sum of the card and the places", () =>
  deepStrictEqual(inFolder((folder) => { start(folder); const places = json(folder, "places.json"); return [json(folder, "card.json"), Object.keys(places), places.card, places.places?.map((place) => place.id)]; }),
    [attempt(() => program.readCard(card())), ["card", "places"], sha(card()), PLACES]));
test("M2-22 kit.mjs can register cases, watch.help.mjs is the one of the interface", () =>
  deepStrictEqual(inFolder((folder) => { start(folder); return [/export function register\(/.test(textOf(folder, "kit.mjs")), sumOf(folder, "watch.help.mjs")]; }), [true, WATCH]));
test("M3-20 a card without a form and one with a gap: started, and the gaps are in the answer", () =>
  deepStrictEqual([card({ form: null }), card({ form: formWith((chain) => { delete chain.errors; }) })].map((text) => inFolder(start, { text })), [{ places: 2, gaps: [NO_FORM] }, { places: 15, gaps: ["chain: errors not named"] }]));

test("M4-1 the same card in two folders: the same four files, byte for byte", () =>
  deepStrictEqual(inFolder((folder) => { start(folder); return bytes(folder); }), inFolder((folder) => { start(folder); return bytes(folder); }, { order: { orderedBy: "somebody else" } })));
test("M4-2 start again: the same answer, and no file is touched", () =>
  deepStrictEqual(inFolder((folder) => { start(folder); const before = [bytes(folder), names(folder)]; makeOld(folder); const again = start(folder); return [again, touched(folder), JSON.stringify([bytes(folder), names(folder)]) === JSON.stringify(before)]; }), [GOOD, [], true]));
test("M4-3 order, card and files of others stay as they were", () =>
  deepStrictEqual(inFolder((folder) => { put(folder, "describe.mjs", "by hand"); const before = ["card.md", "order.json", "describe.mjs"].map((name) => sumOf(folder, name)); return [start(folder), ...["card.md", "order.json", "describe.mjs"].map((name, index) => sumOf(folder, name) === before[index])]; }), [GOOD, true, true, true]));
test("M5-1 stopped at any write, in the middle or right after it: start again finishes the work, and no other .mjs or .json file stays", () => {
  const right = inFolder((folder) => { start(folder); return whole(folder); });
  const stopped = (when) => each((folder, number) => {
    const plan = { stop: { number, when } };
    try { under(plan, () => program.start(folder)); } catch { /* nobody hears it */ }
    const again = start(folder);
    const same = JSON.stringify([again, whole(folder)]) === JSON.stringify([GOOD, right]) && names(folder).filter((name) => /\.(mjs|json)$/.test(name)).join() === "card.json,kit.mjs,order.json,places.json,watch.help.mjs";
    return { reached: Boolean(plan.dead), wrong: same ? undefined : again?.error ?? "other files" };
  });
  const [half, after] = [stopped("half"), stopped("after")];
  deepStrictEqual([half.wrong, after.wrong, after.tried], [[], [], true]);
});
test("M5-2 some files of an earlier start are there: the missing ones come, the others are not touched", () =>
  deepStrictEqual(inFolder((folder) => { start(folder); remove(folder, "places.json"); remove(folder, "kit.mjs"); makeOld(folder); return [start(folder), there(folder), touched(folder)]; }), [GOOD, RESULT, ["kit.mjs", "places.json"]]));

test("N3-1 the card is not the one of the order: error, nothing written", () =>
  deepStrictEqual(refused(program, [
    ["sum of another card", { order: { sha256: sha("another card") } }, "card does not match the order"],
    ["a blank more on the card", { text: `${card()} `, order: { sha256: sha(card()) } }, "card does not match the order"],
    ["other line ends", { text: card().replaceAll("\n", "\r\n"), order: { sha256: sha(card()) } }, "card does not match the order"],
  ]), []));
test("N3-2 the card is changed after the start: error, the files stay", () =>
  deepStrictEqual(inFolder((folder) => { start(folder); const before = bytes(folder); put(folder, "card.md", card({ lines: "M1. Other." })); return [refusal(program, folder, "card does not match the order"), JSON.stringify(bytes(folder)) === JSON.stringify(before)]; }), [{ says: "card does not match the order", there: RESULT }, true]));
test("N4-1 card and order are both changed after the start: error, the files stay", () =>
  deepStrictEqual(inFolder((folder) => {
    start(folder);
    const before = bytes(folder);
    const text = card({ lines: "M1. Other." });
    put(folder, "card.md", text);
    put(folder, "order.json", JSON.stringify({ sha256: sha(text), orderedBy: "a", answerTo: "b", reader: "c" }));
    return [refusal(program, folder, DIFFERS), JSON.stringify(bytes(folder)) === JSON.stringify(before)];
  }), [{ says: DIFFERS, there: RESULT }, true]));
test("N4-2 one file of the result is there with other content: error that names it, it stays, no other file is written", () =>
  deepStrictEqual(RESULT.map((name) => inFolder((folder) => { put(folder, name, "by hand"); const found = attempt(() => program.start(folder)); return [String(found?.error).startsWith(DIFFERS) && found.error.includes(name), there(folder), sumOf(folder, name) === sha("by hand")]; })), RESULT.map((name) => [true, [name], true])));
test("N6-1 a folder stands where the last file belongs: error, no file is written", () =>
  deepStrictEqual(["kit.mjs", "watch.help.mjs"].map((name) => inFolder((folder) => { putFolder(folder, name); return [typeof attempt(() => program.start(folder))?.error, there(folder)]; })), [["string", ["kit.mjs"]], ["string", ["watch.help.mjs"]]]));
test("N6-2 any one write fails, for example because the disk is full: error and no file of this call, or all of them right", () => {
  const right = inFolder((folder) => { start(folder); return JSON.stringify(whole(folder)); });
  const found = each((folder, number) => {
    let reached = false;
    let writes = 0;
    const answer = attempt(() => under({ hold: (_number, name) => { if (/^(write|append|open|rename|link|copyFile|fsync)/.test(name)) { writes += 1; if (writes === number) { reached = true; throw new Error("no space left"); } } } }, () => program.start(folder)));
    const good = answer?.error ? names(folder).join() === "card.md,order.json" : JSON.stringify(whole(folder)) === right;
    return { reached, wrong: good ? undefined : [answer?.error ?? "no error", names(folder)] };
  });
  deepStrictEqual(found, { tried: true, wrong: [] });
});
test("N6-3 a form that is not as agreed: the error of the form, nothing written", () =>
  deepStrictEqual(refused(program, [
    ["wirtes", { text: card({ form: formWith((chain) => { chain.actions.append.wirtes = []; }) }) }, "fixed form: unknown word chain.actions.append.wirtes"],
    ["no JSON", { text: card({ form: "{" }) }, "fixed form: no JSON"],
    ["two objects, the second one wrong", { text: card({ form: { objects: { chain: FORM.objects.chain, lock: { states: "held" } } } }) }, "fixed form: wrong type lock.states"],
  ]), []));

test("I3-1 no card, no order: error with the folder", () =>
  deepStrictEqual([{ text: null, says: "no card: " }, { order: null, says: "no order: " }].map(({ says, ...given }) => inFolder((folder) => refusal(program, folder, `${says}${folder}`).says === `${says}${folder}`, given)), [true, true]));
test("I3-2 an order that is not as agreed: error with the field, nothing written", () =>
  deepStrictEqual(refused(program, [
    ...["orderedBy", "answerTo", "reader"].flatMap((name) => [...(name === "reader" ? [] : [["missing", undefined]]), ["blank", "  "], ["empty", ""], ["null", null], ["number", 7], ["list", ["the planner"]]].map(([what, value]) => [`${name} ${what}`, { order: { [name]: value } }, `order not as agreed: ${name}`])),
    ...[["missing", undefined], ["null", null], ["too short", sha(card()).slice(1)], ["too long", `${sha(card())}0`], ["capitals", sha(card()).toUpperCase()], ["line break after it", `${sha(card())}\n`], ["inside a list", [sha(card())]]].map(([what, value]) => [`sha256 ${what}`, { order: { sha256: value } }, "order not as agreed: sha256"]),
    ["unknown field", { order: { limit: "3" } }, "order not as agreed: limit"],
    ["no JSON", { order: "{" }, "order not as agreed: no JSON"],
    ["empty file", { order: "" }, "order not as agreed: no JSON"],
    ["null", { order: "null" }, "order not as agreed"],
    ["a list", { order: "[]" }, "order not as agreed"],
  ]), []));
