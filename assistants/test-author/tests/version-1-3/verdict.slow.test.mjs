// The same finished sets with the same saved answers of the reader: verdict, faults, places, what nobody noticed, state and hand-out.
// The expected values are those of edition 1.2.4: this file was run there unchanged. Only the clean calls are new since, and they may not change one of them.
import { after, test } from "node:test";
import { deepStrictEqual } from "node:assert";
import { mkdirSync, rmSync } from "node:fs";
import { started as doorSet } from "../proof/world.help.mjs";
import { DESCRIBE, FAULTS, GAP, NO_FORM_CARD, author, clear, json, made, names, put, sha, text } from "./world.help.mjs";

after(clear);
const DUTIES = { fromProgram: "none found", idle: "none found", weak: "none found", cannot: "none found", same: "read" };
// make, prove, the answer of the reader, prove once more, state, hand-out.
function whole(folder, { by, signed = {}, findings = [], prove = ["prove", "--all"] } = {}) {
  const run = (...words) => author(folder, ...words);
  const before = [run("make"), run(...prove)].map(({ last }) => last);
  if (by) {
    mkdirSync(`${folder}/answers`);
    put(folder, "answers/001-reader.json", { number: 1, node: "reader", by, answer: { sum: sha(text(folder, "sums.json")), findings, duties: DUTIES, signed } });
  }
  const { last, code } = run(...prove), { verdict, faults, places, problems } = json(folder, "proof.json"), { lines } = run("state"), out = run("hand-out");
  return { before, after: [last, code], verdict, faults, places, problems, state: lines, handOut: [out.code, out.code ? out.last : names(folder, "handed-out").length] };
}
const door = (form, change = () => {}) => { const folder = doorSet({ form }); after(() => rmSync(folder, { recursive: true, force: true })); change(folder); return folder; };
const without = (name, line) => (folder) => put(folder, name, text(folder, name).split("\n").filter((one) => !one.includes(line)).join("\n"));

const SHORT_FAULTS = FAULTS.replace(/export const proves.*\n/, "");

const SETS = {
  "a card with a fixed form": () => whole(door("door"), { by: "reader-b" }),
  "a gap that the reader signs": () => whole(door("gap"), { by: "reader-b", signed: { "gap/door: errors not named": "the lines name them" } }),
  "the same gap, signed by somebody else": () => whole(door("gap"), { by: "writer-a", signed: { "gap/door: errors not named": "the lines name them" } }),
  "an action that writes": () => whole(door("writes"), { by: "reader-b" }),
  "no fixed form": () => whole(door("none"), { by: "reader-b" }),
  "a case is missing: the fault stays unnoticed": () => whole(door("none", without("describe.mjs", '["M1-1", "door"')), { by: "reader-b" }),
  "excuses, a point without a number and a question": () => whole(made(), { by: "the second reader", signed: { [GAP]: "it writes nothing" } }),
  "nobody says why they do no harm": () => whole(made({ same: {} }), { by: "the second reader", signed: { [GAP]: "it writes nothing" } }),
  "a finding of the reader": () => whole(made(), { by: "the second reader", signed: { [GAP]: "it writes nothing" }, findings: [{ place: "N1-1", what: "not what the card says" }] }),
  "nobody has read": () => whole(made()),
  "the short way": () => whole(made({ reader: null, card: NO_FORM_CARD, same: {}, files: { "describe.mjs": DESCRIBE.replace(/export const places.*\n/, ""), "faults.mjs": SHORT_FAULTS } }), { prove: ["prove", "--short"] }),
};
const EXPECTED = {
  "a card with a fixed form": {
    before: ["MADE: every line of the card has a case or a reason","PROVED"],
    after: ["PROVED",0],
    verdict: "PROVED",
    faults: {"dangerous":2,"usual":10,"noticed":12,"reason":0,"question":0,"missed":0},
    places: {"cell/door/closed/open":"the spare key is not known","error/door/wrong key":"the key is not compared"},
    problems: [],
    state: [
      "READY",
      "points without a number: 1",
      "places: 5 filled, 1 cannot, 1 asked",
      "question: Input: an empty key. Error \"no key\" or \"wrong key\"? Proposal: no key.",
    ],
    handOut: [0,8],
  },
  "a gap that the reader signs": {
    before: ["NOT MADE","NOT PROVED"],
    after: ["PROVED",0],
    verdict: "PROVED",
    faults: {"dangerous":2,"usual":10,"noticed":12,"reason":0,"question":0,"missed":0},
    places: {"cell/door/closed/open":"the spare key is not known"},
    problems: [],
    state: [
      "READY",
      "gap: door: errors not named (signed: the lines name them)",
      "points without a number: 1",
      "places: 4 filled, 1 cannot, 1 signed",
    ],
    handOut: [0,8],
  },
  "the same gap, signed by somebody else": {
    before: ["NOT MADE","NOT PROVED"],
    after: ["NOT PROVED",1],
    verdict: "NOT PROVED",
    faults: {"dangerous":2,"usual":10,"noticed":12,"reason":0,"question":0,"missed":0},
    places: {"cell/door/closed/open":"the spare key is not known"},
    problems: ["empty place: gap/door: errors not named"],
    state: [
      "EMPTY PLACES 1",
      "gap: door: errors not named",
      "points without a number: 1",
      "places: 4 filled, 1 cannot, 1 empty",
      "cannot: 1, not read yet",
      "empty place: gap/door: errors not named",
      "not proved: the last proof says NOT PROVED",
    ],
    handOut: [1,"not ready: EMPTY PLACES 1"],
  },
  "an action that writes": {
    before: ["MADE: every line of the card has a case or a reason","NOT PROVED"],
    after: ["NOT PROVED",1],
    verdict: "NOT PROVED",
    faults: {"dangerous":2,"usual":11,"noticed":12,"reason":0,"question":0,"missed":1},
    places: {"cell/door/closed/open":"the spare key is not known","error/door/wrong key":"the key is not compared"},
    problems: ["1 planted faults not noticed; for each: add a case, or name the open question under \"open\", or give the reason under \"same\" why the answer stays the same for every input:\n  check left out: [writeFileSync(join(tmpdir(), \"door-log-\" + process.pid), key)]","no sweep over all moments: door.open"],
    state: [
      "NOT PROVED",
      "points without a number: 1",
      "places: 5 filled, 4 cannot, 1 asked",
      "question: Input: an empty key. Error \"no key\" or \"wrong key\"? Proposal: no key.",
      "not proved: the last proof says NOT PROVED",
    ],
    handOut: [1,"not ready: NOT PROVED"],
  },
  "no fixed form": {
    before: ["MADE: every line of the card has a case or a reason","PROVED, no fixed form: states, stops and repeats have no places"],
    after: ["PROVED, no fixed form: states, stops and repeats have no places",0],
    verdict: "PROVED",
    faults: {"dangerous":2,"usual":10,"noticed":12,"reason":0,"question":0,"missed":0},
    places: {},
    problems: [],
    state: [
      "READY",
      "gap: no fixed form: states, stops and repeats have no places",
      "points without a number: 2",
      "places: 2 filled",
    ],
    handOut: [0,8],
  },
  "a case is missing: the fault stays unnoticed": {
    before: ["MADE: every line of the card has a case or a reason","NOT PROVED"],
    after: ["NOT PROVED",1],
    verdict: "NOT PROVED",
    faults: {"dangerous":2,"usual":10,"noticed":10,"reason":0,"question":0,"missed":2},
    places: {},
    problems: ["2 planted faults not noticed; for each: add a case, or name the open question under \"open\", or give the reason under \"same\" why the answer stays the same for every input:\n  the spare key is not known\n  entry left out: [, digest(\"spare-3\")] left out of: const KEYS = [digest(\"north-7\")];"],
    state: [
      "NOT PROVED",
      "gap: no fixed form: states, stops and repeats have no places",
      "points without a number: 2",
      "places: 2 filled",
      "not proved: the last proof says NOT PROVED",
    ],
    handOut: [1,"not ready: NOT PROVED"],
  },
  "excuses, a point without a number and a question": {
    before: ["NOT MADE","NOT PROVED"],
    after: ["PROVED",0],
    verdict: "PROVED",
    faults: {"dangerous":2,"usual":27,"noticed":25,"reason":4,"question":0,"missed":0},
    places: {"cell/door/any/open":"level 1 is refused"},
    problems: [],
    state: [
      "READY WITH EXCUSES 4",
      "reasons not checked by a program",
      "excuse 1: the names of null cannot be asked for, and a text has no level",
      "excuse 2: a text has no level, and the names of null cannot be asked for",
      "excuse 3: the names of null cannot be asked for, so it is an error all the same",
      "excuse 4: whatever is no record has no level",
      "gap: door.open: writes not named (signed: it writes nothing)",
      "points without a number: 1",
      "places: 6 filled, 1 signed",
      "question: Input: level 1000. Opens, or error? Proposal: opens.",
    ],
    handOut: [0,9],
  },
  "nobody says why they do no harm": {
    before: ["NOT MADE","NOT PROVED"],
    after: ["NOT PROVED",1],
    verdict: "NOT PROVED",
    faults: {"dangerous":2,"usual":27,"noticed":25,"reason":0,"question":0,"missed":4},
    places: {"cell/door/any/open":"level 1 is refused"},
    problems: ["4 planted faults not noticed; for each: add a case, or name the open question under \"open\", or give the reason under \"same\" why the answer stays the same for every input:\n  check left out: [need(key !== null && typeof key === \"object\")]\n  and / or exchanged: need(key !== null || typeof key === \"object\");\n  one part left out: [key !== null &&] left out of: need(typeof key === \"object\");\n  one part left out: [&& typeof key === \"object\"] left out of: need(key !== null);"],
    state: [
      "NOT PROVED",
      "gap: door.open: writes not named (signed: it writes nothing)",
      "points without a number: 1",
      "places: 6 filled, 1 signed",
      "question: Input: level 1000. Opens, or error? Proposal: opens.",
      "not proved: the last proof says NOT PROVED",
    ],
    handOut: [1,"not ready: NOT PROVED"],
  },
  "a finding of the reader": {
    before: ["NOT MADE","NOT PROVED"],
    after: ["PROVED",0],
    verdict: "PROVED",
    faults: {"dangerous":2,"usual":27,"noticed":25,"reason":4,"question":0,"missed":0},
    places: {"cell/door/any/open":"level 1 is refused"},
    problems: [],
    state: [
      "PROVED, READER OPEN",
      "gap: door.open: writes not named (signed: it writes nothing)",
      "points without a number: 1",
      "places: 6 filled, 1 signed",
      "question: Input: level 1000. Opens, or error? Proposal: opens.",
      "finding of the reader: N1-1: not what the card says",
    ],
    handOut: [1,"not ready: PROVED, READER OPEN"],
  },
  "nobody has read": {
    before: ["NOT MADE","NOT PROVED"],
    after: ["NOT PROVED",1],
    verdict: "NOT PROVED",
    faults: {"dangerous":2,"usual":27,"noticed":25,"reason":4,"question":0,"missed":0},
    places: {"cell/door/any/open":"level 1 is refused"},
    problems: ["empty place: gap/door.open: writes not named"],
    state: [
      "EMPTY PLACES 1",
      "gap: door.open: writes not named",
      "points without a number: 1",
      "places: 6 filled, 1 empty",
      "empty place: gap/door.open: writes not named",
      "question: Input: level 1000. Opens, or error? Proposal: opens.",
      "not proved: the last proof says NOT PROVED",
    ],
    handOut: [1,"not ready: EMPTY PLACES 1"],
  },
  "the short way": {
    before: ["MADE: every line of the card has a case or a reason","GREEN, all dangerous faults noticed; the whole proof is the run without --short"],
    after: ["GREEN, all dangerous faults noticed; the whole proof is the run without --short",0],
    verdict: "GREEN",
    faults: {"dangerous":2,"usual":0,"noticed":2,"reason":0,"question":0,"missed":0},
    places: {},
    problems: [],
    state: [
      "READY, SHORT WAY",
      "short way: nobody has read the right answers a second time",
      "only the dangerous faults were tried",
      "gap: no fixed form: states, stops and repeats have no places",
      "points without a number: 1",
      "places: 4 filled",
      "question: Input: level 1000. Opens, or error? Proposal: opens.",
    ],
    handOut: [0,9],
  },
};
for (const [name, run] of Object.entries(SETS)) test(name, () => deepStrictEqual(run(), EXPECTED[name]));
