// Written by the Test Author from card.md only: the part `view`. The cases stand in view.test.mjs. The part `chain` has a set of its own.
import { CLEAN, STATIONS, arrived, chain, freeze, listOf, rest, row } from "./shapes.help.mjs";

export const title = "`view`: where every duty and limit stands, and whether one was lost";
const inChain = (text) => ({ text, nobody: "tested in the set for `chain`" });
export const lines = {
  M1: inChain("one call runs the units in order"), M2: inChain("one state and one next step"), M3: inChain("all questions in one list"), M4: "every duty and limit in force has exactly one line, with its station and what it waits for", M5: inChain("what it cost"), M6: "the same records give the same answer, in any order",
  N1: "a lost line is never shown as arrived or waiting", N2: "what is invented or not compared is named", N3: "an outdated record never counts", N4: inChain("`view` or `status` writes something"), N5: inChain("the unit asks nobody itself"), N6: inChain("no limit is missing in the answer"),
  L2: { text: "a limit of the example", nobody: "a name in the case of the card, no line" },
  D1: "records that do not fit each other are named in `faults`", D2: "a waiting line without a question or without an owner is lost",
};
const answerOf = (answer) => ({ lines: answer?.lines, ...rest(answer) });
export const situations = {
  whole: {
    start: () => ({ records: freeze(listOf(chain({ duties: ["D1", "D2"], rows: [row("R1", "D1"), row("R2", "D2")], says: {} }))), stations: freeze([...STATIONS]) }),
    end: () => {}, run: (program, input) => program.view(input), refused: null, look: answerOf, accepted: () => ({ lines: arrived("D1", "D2", "L1", "L2"), ...CLEAN }), right: "M4", lines: {}, fields: {},
  },
};
export const own = [];
export const questions = [
  "`waitsFor` of a contradiction has no words on the card. The cases ask only for a text that is not empty, and for the owner `gardener`; for a missing fact the text has to hold the note of the pair.",
  "A limit of somebody else that contradicts a duty: the pair asks which of the two holds, so the line of the limit is `arrived` and it is not asked about a second time (M4-18). The card says it for the questions, not for the line.",
];
