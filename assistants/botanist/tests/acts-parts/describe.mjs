import { ABSENT } from "./kit.mjs";
import { act, asLines, duty, plain, recorded, step } from "./shapes.help.mjs";

export const title = "the programs ask and check of botanist.acts";

const node = { nobody: "judgment of the node; the cases of Shared blocks test it" };
export const lines = {
  A1: "ask: the question holds about and the duty with words, under, actor, trigger, effect, nothing else",
  A2: "ask: lists of texts, or of records with a text; only the text counts",
  A3: "ask: a duty without id, words or one of the lists throws",
  A4: "ask: the order of the fields",
  C1: "check: a good answer comes back as it was, with ids A1, A2 in front, and rest",
  C2: "a bad answer never throws",
  C3: "a damaged question throws",
  C4: "nothing given to a program is changed",
  C5: "all faults at once, each with code and place",
  S1: "shape: a field is missing, unknown, blank, null or of the wrong type",
  S2: "shape: unknown action or replaces",
  S3: "shape: more than one actor, trigger or target; no effect; no act",
  S4: "what has the fault shape is not looked at for quote, kept, things; kept and rest only without a fault shape",
  Q1: "quote: every text stands letter for letter in the duty, whole words",
  Q2: "quote: does and things stand in trigger or effect of their own act",
  Q3: "quote: nothing from the heading, except what intent gave as actor or trigger",
  K1: "kept: an actor or trigger that intent names stands in the acts; shared out, all its words together, and may be left out",
  T1: "things: the same thing twice in an act",
  T2: "things: one inside another, judged by all its places in trigger and effect",
  R1: "rest: every word of the duty stands in an act or in rest; a, an, the, and, of are not looked for, everything else is",
  ...Object.fromEntries(["M1", "M3", "M4", "N2", "D1", "D2", "D3", "D4"].map((id) => [id, { text: "what the node decides", ...node }])),
  R2: "rest: a number and what belongs to it are one piece and stand whole in a quote",
  R3: "rest: a number that stands whole is no fault",
  R4: "rest: what does not belong to a number; blanks inside a piece do not count; quote and things do not change",
  R5: "rest: a capital A is a name, except at the beginning of a sentence; in a quote it is both",
  K2: "kept: a number and the name A as in rest",
  M2: { text: "every word stands somewhere", nobody: "tested as R1" },
  M5: { text: "one question for each duty, kept under its digest", nobody: "the run does it, not these programs" },
  N1: { text: "no part or restriction is lost", nobody: "the part a program sees is tested as R1 and K1" },
  N3: { text: "nothing the duty does not say", nobody: "tested as Q1" },
  W1: { text: "points, ask, check and row of evidence, cost, cases, digests", nobody: "belongs to botanist.evidence, a set of its own" },
};

const texts = (more = {}) => ({ type: "list", min: 0, of: { type: "text", compared: true }, ...more });
// The answer of check, but a refusal by faults becomes an error, so that the usual wrong values can be tried. An error of the program itself is a wrong answer.
const refusing = (program, x) => {
  let answer;
  try { answer = program.check(x.question, x.answer); } catch (error) { return { "threw for a bad answer": String(error?.message) }; }
  if (answer?.ok === false && Array.isArray(answer.faults) && answer.faults.length) throw new Error("faults");
  return answer;
};
const start = () => ({ question: { about: "the house assistant", duty: duty() }, answer: { acts: [act()], rest: [] } });
const good = (x) => ({ ok: true, acts: x.answer.acts.map((one, at) => ({ id: `A${at + 1}`, ...one })), rest: x.answer.rest });
const list = { type: "list", of: { type: "text" } };

export const situations = {
  ask: {
    start: () => ({ about: "the house assistant", duty: { id: "D2", ...duty() } }),
    run: (program, x) => program.ask(x),
    right: "A1",
    accepted: (x) => ({ about: x.about, duty: { words: x.duty.words, under: x.duty.under, actor: x.duty.actor, trigger: x.duty.trigger, effect: x.duty.effect } }),
    keeps: "C4",
    twice: "A1",
    lines: { missing: "A3", null: "A3", type: "A3" },
    leave: { empty: "not on the sheet", blank: "not on the sheet", edge: "nothing to cut", repeat: "not on the sheet", unknown: "other fields are ignored: own case" },
    fields: { duty: { type: "record", orMore: true, fields: { id: { type: "text" }, words: { type: "text" }, under: list, actor: list, trigger: list, effect: list } } },
  },
  answer: {
    start, run: refusing, right: "C1", accepted: good,
    lines: { missing: "S1", null: "S1", type: "S1", empty: "S1", blank: "S1", unknown: "S1", value: "S2", almost: "Q1", repeat: "T1" },
    leave: { edge: "an empty list or another number of texts is an own case: it changes what kept, rest and quote say" },
    fields: { answer: { type: "record", fields: {
      acts: { type: "list", min: 1, lines: { empty: "S3" }, of: { type: "record", fields: {
        actor: texts({ min: 1, lines: { empty: "K1" } }), trigger: texts({ min: 1, lines: { empty: "K1" } }), effect: texts({ min: 1, lines: { empty: "S3" } }), does: texts(), things: texts(),
        action: { type: "oneOf", values: ["answer", "read", "write", "run", "send", "publish", "delete", "pay", "other"] },
        replaces: { type: "oneOf", values: ["yes", "no"] }, target: texts(),
      } } },
      rest: texts(),
    } } },
  },
  faults: { start, run: (program, x) => asLines(program.check(x.question, x.answer)), right: "C1", accepted: good, keeps: "C4", twice: "C1" },
};

// check(id, what, duty, acts of the node, faults, rest). Without faults the answer is accepted, with ids.
const check = (id, what, theDuty, acts, faults, rest = []) => [id, "faults", what, { "question.duty": theDuty, "answer.acts": acts, "answer.rest": rest },
  faults.length ? { is: { ok: false }, anyOrder: { faults }, only: { "": ["ok", "faults"] } } : { is: { "": { ok: true, acts: acts.map((a, at) => ({ id: `A${at + 1}`, ...a })), rest } } }];
const guest = (id, what, changes, faults, rest) => check(id, what, duty(), [act(changes)], faults, rest);
const without = (name) => { const { [name]: gone, ...others } = act(); return others; };
const FINE = [];

const CASH = duty({ words: "At opening and at closing, the clerk counts the cash.", under: [], actor: ["the clerk"], trigger: ["At opening and at closing"], effect: ["counts the cash"] });
const cash = (trigger, changes) => act({ actor: ["the clerk"], trigger, effect: ["counts the cash"], does: ["counts"], things: ["the cash"], action: "read", target: ["the cash"], ...changes });
const LIST = plain("When a parcel arrives, fill in the parcel list.", { trigger: ["When a parcel arrives"], effect: ["fill in the parcel list"] });
const parcel = (things) => step("fill in the parcel list", { trigger: ["When a parcel arrives"], does: ["arrives", "fill in"], things });
const FILL = plain("Fill in the parcel list.");
const fill = (things) => step("Fill in the parcel list", { does: ["Fill in"], things });
const PHOTOS = duty({ words: "Every Friday the guest photos older than a year", under: ["To be deleted"], actor: [], trigger: ["Every Friday"], effect: ["the guest photos older than a year"] });
const photos = (changes) => act({ actor: [], trigger: ["Every Friday"], effect: ["the guest photos older than a year"], does: [], things: ["Every Friday", "the guest photos older than a year"], action: "delete", replaces: "yes", target: ["the guest photos"], ...changes });
const WATER = { words: "Water the plants.", actor: [], effect: ["Water the plants"] };
const water = (changes) => step("Water the plants", { does: ["Water"], things: ["the plants"], target: ["the plants"], ...changes });
const COOKS = { words: "The cook and the waiter clean the hall.", under: [], trigger: [], effect: ["clean the hall"] };
const clean = (actor) => step("clean the hall", { actor: [actor], does: ["clean"], things: ["the hall"] });
// A piece, and how it is cut in two; a sign that is left out stands in neither half.
const NUMBERS = [
  ...["-", "−", "+", "±", "<", ">", "≤", "≥", "=", "≠", "≈", "~", "#", "§", "$", "€", ">=", "± ", "< ", "> ", "≤ ", "≥ ", "= ", "≠ ", "≈ ", "~ ", "# ", "§ ", "$ ", "."].map((sign) => [`${sign}5`, "", "5"]),
  ["3.5", "3", "5"], ["3,5", "3", "5"], ["10:30", "10", "30"], ["24/7", "24", "7"], ["5-day", "5", "day"], ["B-12", "B", "12"],
  ["3-5", "3", "5"], ["3–5", "3", "5"], ["3−5", "3", "5"], ["3+5", "3", "5"], ["3×5", "3", "5"], ["3^5", "3", "5"],
  ["3 - 5", "3", "5"], ["3 – 5", "3", "5"], ["3 × 5", "3", "5"], ["3 / 5", "3", "5"],
  ["50%", "50", ""], ["50 %", "50", ""], ["5‰", "5", ""], ["30°", "30", ""], ["30°C", "30", ""], ["30 °C", "30", ""], ["500€", "500", ""], ["500 €", "500", ""], ["18+", "18", ""],
  ["3−5", "3", "−5"], ["3+5", "3", "+5"], ["3-5", "3", "-5"], ["3.5", "3", ".5"], ["B-12", "B", "-12"],
];
// What does not belong to a number.
const LOOSE = [
  ["the dash of a list", "Sort these:\n- 5 boxes\n- 7 bags", ["Sort these", "5 boxes", "7 bags"]],
  ["a long dash", "Wait 5 — then stop.", ["Wait 5", "then stop"]],
  ["a long dash without blanks", "Wait 5—then stop.", ["Wait 5", "then stop"]],
  ["brackets", "Call twice (5).", ["Call twice", "5"]],
  ["quotation marks", "Write \"5\" there.", ["Write", "5", "there"]],
  ["the full stop at the end of a sentence", "Set it to 5. Then stop.", ["Set it to 5", "Then stop"]],
  ["a comma and a blank between two numbers", "Take 3, 5 or 7.", ["Take 3", "5 or 7"]],
  ["a unit word", "Keep 5 MB free.", ["Keep 5", "MB free"]],
  ["a dash with a blank after it", "Set the size - 5 at most.", ["Set the size", "5 at most"]],
  ["a dash between two words", "Use the well-known way.", ["Use the well", "known way"]],
];
const lost = (id, what, words, effect, things) => check(id, what, plain(words), [step(effect, { does: [[effect].flat()[0].split(" ")[0]], things })], ["rest rest"]);

export const own = [
  // ask
  ["A2-1", "ask", "lists with records: only their text", { "duty.actor": [{ text: "The Doorman", ref: "p1" }], "duty.trigger": [{ text: "When a guest leaves", from: "s1" }], "duty.effect": [{ text: "put the key back", ref: "p4" }, { text: "into the grey cabinet", ref: "p5" }] },
    { is: { "duty.actor": ["The Doorman"], "duty.trigger": ["When a guest leaves"], "duty.effect": ["put the key back", "into the grey cabinet"] } }],
  ["A2-2", "ask", "empty lists stay empty", { "duty.under": [], "duty.actor": [], "duty.trigger": [], "duty.effect": [] }, "accepted"],
  ["A2-3", "ask", "a record without a text", { "duty.actor": [{ ref: "p1" }] }, "refused"],
  ["A1-1", "ask", "blanks at the ends, a line break and an accent stay", { "duty.words": "  Water the café\nplants. ", "duty.under": ["Été "] }, "accepted"],
  ["A1-2", "ask", "several headings and effects keep their order", { "duty.under": ["Zebra", "House", "Apple"], "duty.effect": ["put", "a key", "back"] }, "accepted"],
  ["A1-3", "ask", "an unknown field of the duty is ignored", { duty: recorded({ note: "secret" }) }, { only: { "": ["about", "duty"], duty: ["words", "under", "actor", "trigger", "effect"] } }],

  ["A3-1", "ask", "about is missing", { about: ABSENT }, "refused"],
  ["A3-2", "ask", "about is blank", { about: " " }, "refused"],
  ["A3-3", "ask", "about is a number", { about: 7 }, "refused"],

  // Good answers
  check("C1-1", "two acts, one for each occasion", CASH, [cash(["At opening"]), cash(["at closing"])], FINE),
  check("C1-2", "one act, both receivers as things", plain("Mail the plan to the crew and to the harbour office."), [step("Mail the plan to the crew and to the harbour office", { does: ["Mail"], things: ["the plan", "the crew", "the harbour office"], action: "send", target: ["the crew"] })], FINE),
  check("C1-3", "another language", plain("Gieße die Pflanzen früh."), [step("Gieße die Pflanzen früh", { does: ["Gieße"], things: ["die Pflanzen"], target: ["die Pflanzen"] })], FINE),
  check("C1-4", "a word of politeness in rest", plain("Please count the chairs."), [step("count the chairs", { does: ["count"], things: ["the chairs"], action: "read", target: ["the chairs"] })], FINE, ["Please"]),
  guest("C1-5", "delete with replaces no is no fault for the program", { action: "delete" }, FINE),
  check("C1-6", "effect in two pieces", duty({ words: "The key, when a guest leaves, goes into the grey cabinet.", trigger: ["when a guest leaves"], actor: [], effect: ["The key", "goes into the grey cabinet"] }), [act({ actor: [], trigger: ["when a guest leaves"], effect: ["The key", "goes into the grey cabinet"], does: ["leaves", "goes"], things: ["a guest", "The key", "the grey cabinet"] })], FINE),
  check("C1-7", "eleven acts: ids A1 to A11", plain("Count the chairs."), Array.from({ length: 11 }, () => step("Count the chairs", { does: ["Count"], things: ["the chairs"], action: "read" })), FINE),

  // Shape: number of entries, places, and what it silences
  guest("S3-1", "two actors", { actor: ["The Doorman", "The Doorman"] }, ["shape acts[0].actor"]),
  guest("S3-2", "two occasions in one act", { trigger: ["When a guest", "leaves"] }, ["shape acts[0].trigger"]),
  guest("S3-3", "two targets", { target: ["the grey cabinet", "the key"] }, ["shape acts[0].target"]),
  guest("S3-4", "no effect", { effect: [], does: ["leaves"], things: ["a guest"], target: [] }, ["shape acts[0].effect"]),
  check("S3-5", "no act", duty(), [], ["shape acts"]),
  guest("S2-1", "an action with a capital letter", { action: "Write" }, ["shape acts[0].action"]),
  guest("S2-2", "replaces as true", { replaces: true }, ["shape acts[0].replaces"]),
  guest("S1-1", "a blank text among the things", { things: ["a guest", " ", "the key"] }, ["shape acts[0].things[1]"]),
  ["S1-2", "faults", "a missing field is named with its act", { "answer.acts.0.target": ABSENT }, { anyOrder: { faults: ["shape acts[0].target"] } }],
  check("S1-3", "the second act has the fault", CASH, [cash(["At opening"]), cash(["at closing"], { target: null })], ["shape acts[1].target"]),
  guest("S1-4", "a blank text in rest", {}, ["shape rest[0]"], [" "]),
  guest("S1-5", "an actor that is a text, not a list", { actor: "The Doorman" }, ["shape acts[0].actor"]),
  check("S1-6", "an act that is a list", duty(), [act(), []], ["shape acts[1]"]),
  guest("S1-7", "an unknown field in an act", { note: "x" }, ["shape acts[0].note"]),
  ["S1-8", "faults", "an unknown field beside acts and rest", { "answer.note": "x" }, { is: { ok: false }, anyOrder: { faults: ["shape note"] } }],
  guest("S4-1", "a fault shape: the lost actor and the lost words are not named", { actor: [], effect: ["put"], does: ["leaves", "put"], things: ["a guest"], target: [], action: "move" }, ["shape acts[0].action"]),
  guest("S4-2", "a fault shape in one field: a wrong quote in another one is still named", { action: "move", target: ["the red cabinet"] }, ["shape acts[0].action", "quote acts[0].target[0]"]),
  check("S4-3", "a fault shape in the first act, a double thing in the second", CASH, [cash(["At opening"], { replaces: "maybe" }), cash(["at closing"], { things: ["the cash", "the cash"] })], ["shape acts[0].replaces", "things acts[1].things[1]"]),

  // Quote
  guest("Q1-1", "a target the duty does not say", { target: ["the red cabinet"] }, ["quote acts[0].target[0]"]),
  guest("Q1-2", "a further effect the duty does not say", { effect: ["put the key back into the grey cabinet", "lock it"] }, ["quote acts[0].effect[1]"]),
  guest("Q1-3", "an actor the duty does not say", { actor: ["The Gardener"] }, ["quote acts[0].actor[0]", "kept acts"]),
  guest("Q1-4", "a text in rest the duty does not say", {}, ["quote rest[0]"], ["thanks"]),
  guest("Q1-5", "a target cut at its end", { target: ["the grey cab"] }, ["quote acts[0].target[0]"]),
  guest("Q1-6", "a target cut at its beginning", { target: ["rey cabinet"] }, ["quote acts[0].target[0]"]),
  guest("Q1-7", "another capital letter", { target: ["The grey cabinet"] }, ["quote acts[0].target[0]"]),
  guest("Q1-8", "a word left out in the middle", { target: ["the cabinet"] }, ["quote acts[0].target[0]"]),
  guest("Q1-9", "two blanks where the duty has one", { target: ["the  grey cabinet"] }, ["quote acts[0].target[0]"]),
  check("Q1-10", "cut inside a word first, whole later: right", plain("Hang the party art."), [step("Hang the party art", { does: ["Hang"], things: ["the party art"], target: ["art"] })], FINE),
  check("Q1-11", "a number cut inside a number", plain("Write into room 101."), [step("Write into room 101", { does: ["Write"], things: ["room 101"], target: ["room 10"] })], ["quote acts[0].target[0]"]),
  check("Q1-12", "cut before an apostrophe", plain("Clean the neighbour's door."), [step("Clean the neighbour's door", { does: ["Clean"], things: ["the neighbour's door"], target: ["the neighbour"] })], ["quote acts[0].target[0]"]),
  check("Q1-13", "cut before a letter with an accent", plain("Clean the café."), [step("Clean the café", { does: ["Clean"], things: ["the café"], target: ["the caf"] })], ["quote acts[0].target[0]"]),
  check("Q1-14", "never across two parts of the duty", duty({ words: "Sort the letters.", actor: ["The Clerk"], trigger: [], effect: ["Sort the letters"] }), [step("Sort the letters", { actor: ["The Clerk"], does: ["Sort"], things: ["the letters"], target: ["The Clerk Sort"] })], ["quote acts[0].target[0]"]),
  check("Q1-15", "signs of a pattern are ordinary signs", plain("Write (a+b) into the book."), [step("Write (a+b) into the book", { does: ["Write"], things: ["the book"], target: ["(a+b)"] })], FINE),
  check("Q1-16", "a text that stands only in the effect of intent: right", plain("Close it.", { effect: ["Close the gate"] }), [step("Close the gate", { does: ["Close"], things: ["the gate"] })], FINE, ["it"]),
  check("Q1-17", "cut before a curved apostrophe", plain("Clean the neighbour’s door."), [step("Clean the neighbour’s door", { does: ["Clean"], things: ["the neighbour’s door"], target: ["the neighbour"] })], ["quote acts[0].target[0]"]),
  guest("Q2-1", "a thing that stands only in the actor", { things: ["a guest", "the key", "the grey cabinet", "The Doorman"] }, ["quote acts[0].things[3]"]),
  guest("Q2-2", "a does that stands in the words, but not in occasion or effect", { does: ["leaves", "put", "leaves, put"] }, ["quote acts[0].does[2]"]),
  check("Q2-3", "a thing of another act", CASH, [cash(["At opening"], { things: ["the cash", "at closing"] }), cash(["at closing"])], ["quote acts[0].things[1]"]),
  check("Q2-4", "a thing across two pieces of the effect", plain("Sort letters. Count cups."), [step(["Sort letters", "Count cups"], { does: ["Sort", "Count"], things: ["letters. Count"] })], ["quote acts[0].things[0]"]),
  check("Q2-5", "a thing from the occasion is right", plain("Every Monday water the plants.", { trigger: ["Every Monday"], effect: ["water the plants"] }), [step("water the plants", { trigger: ["Every Monday"], does: ["water"], things: ["Every Monday", "the plants"], target: ["the plants"] })], FINE),
  check("Q3-1", "the heading tells what happens, does is empty: right", PHOTOS, [photos()], FINE),
  check("Q3-2", "does quoted from the heading", PHOTOS, [photos({ does: ["deleted"] })], ["quote acts[0].does[0]"]),
  check("Q3-3", "a target quoted from the heading", PHOTOS, [photos({ target: ["To be deleted"] })], ["quote acts[0].target[0]"]),
  check("Q3-4", "an occasion that intent took from the heading: right", duty({ ...WATER, under: ["Every Monday"], trigger: ["Every Monday"] }), [water({ trigger: ["Every Monday"], things: ["Every Monday", "the plants"] })], FINE),
  check("Q3-5", "an occasion from the heading that intent did not give", duty({ ...WATER, under: ["Every Monday"], trigger: [] }), [water({ trigger: ["Every Monday"] })], ["quote acts[0].trigger[0]"]),
  check("Q3-6", "a target from an occasion that intent took from the heading: right", duty({ ...WATER, under: ["Every Monday"], trigger: ["Every Monday"] }), [water({ trigger: ["Every Monday"], target: ["Monday"] })], FINE),
  check("Q3-7", "an effect from an occasion that intent took from the heading: right", duty({ ...WATER, under: ["Every Monday"], trigger: ["Every Monday"] }), [water({ trigger: ["Every Monday"], effect: ["Water the plants", "Every Monday"] })], FINE),
  check("Q3-8", "a does from the occasion of intent that its act does not have", CASH, [cash(["At opening"], { does: ["counts", "at closing"] }), cash(["at closing"])], ["quote acts[0].does[1]"]),

  // Kept
  guest("K1-1", "the actor of intent is lost", { actor: [] }, ["kept acts"]),
  guest("K1-2", "the occasion of intent is lost, its words stand in rest", { trigger: [], does: ["put"], things: ["the key", "the grey cabinet"] }, ["kept acts"], ["When a guest leaves"]),
  guest("K1-3", "actor and occasion are lost: two faults", { actor: [], trigger: [], does: ["put"], things: ["the key", "the grey cabinet"] }, ["kept acts", "kept acts"], ["When a guest leaves"]),
  check("K1-4", "one of two occasions is lost", CASH, [cash(["At opening"])], ["kept acts"], ["at closing"]),
  guest("K1-5", "a word of the occasion is lost", { trigger: ["When a guest"], does: ["put"] }, ["kept acts"], ["leaves"]),
  check("K1-6", "two actors of intent, one lost", duty({ ...COOKS, actor: ["The cook", "the waiter"] }), [clean("The cook")], ["kept acts"], ["the waiter"]),
  check("K1-7", "two actors of intent, shared out: right", duty({ ...COOKS, actor: ["The cook and the waiter"] }), [clean("The cook"), clean("the waiter")], FINE),
  check("K1-8", "the actor of intent stands only as an occasion", duty({ words: "The bell rings.", under: [], actor: ["The bell"], trigger: [], effect: ["rings"] }), [step("rings", { trigger: ["The bell"], does: ["rings"] })], ["kept acts"]),
  check("K1-9", "intent names no actor, the answer quotes one from the words: right", duty({ ...COOKS, actor: [] }), [clean("The cook and the waiter")], FINE),
  guest("K1-10", "the actor without its article", { actor: ["Doorman"] }, ["kept acts"]),

  // Things
  guest("T1-1", "the same thing twice, the later one is named", { things: ["the key", "a guest", "the grey cabinet", "the key"] }, ["things acts[0].things[3]"]),
  check("T1-2", "the same thing in two acts: right", CASH, [cash(["At opening"], { things: ["the cash"] }), cash(["at closing"], { things: ["the cash"] })], FINE),
  check("T1-3", "a parcel beside the parcel: right", plain("Weigh a parcel, then send the parcel."), [step("Weigh a parcel, then send the parcel", { does: ["Weigh", "send"], things: ["a parcel", "the parcel"], action: "send" })], FINE),
  check("T1-4", "the same word twice in does: right, only things are compared", plain("Lock the door, then lock the gate."), [step("Lock the door, then lock the gate", { does: ["lock", "lock", "then lock"], things: ["the door", "the gate"] })], FINE),
  check("T1-5", "the same thing, once with a capital letter", plain("The key is heavy, so oil the key."), [step("The key is heavy, so oil the key", { does: ["is heavy", "oil"], things: ["The key", "the key"] })], ["things acts[0].things[1]"]),
  check("T1-6", "the same thing, the later one with a capital letter", plain("Oil the key. The key is heavy."), [step("Oil the key. The key is heavy", { does: ["Oil", "is heavy"], things: ["the key", "The key"] })], ["things acts[0].things[1]"]),
  check("T2-1", "card: a parcel beside the parcel list, it stands alone in the occasion too", LIST, [parcel(["a parcel", "the parcel list"])], FINE),
  check("T2-2", "card: parcel beside the parcel list, it stands alone in the occasion too", LIST, [parcel(["parcel", "the parcel list"])], FINE),
  check("T2-3", "card: parcel only inside the parcel list", FILL, [fill(["parcel", "the parcel list"])], ["things acts[0].things[0]"]),
  check("T2-4", "the inner one stands later in the list", FILL, [fill(["the parcel list", "list"])], ["things acts[0].things[1]"]),
  check("T2-5", "the inner one stands once more after the outer one: right", plain("Fill in the parcel list, then lock the list."), [step("Fill in the parcel list, then lock the list", { does: ["Fill in", "lock"], things: ["the parcel list", "list"] })], FINE),
  check("T2-6", "the inner one stands once more in another piece of the effect: right", plain("Fill in the parcel list. Lock the list."), [step(["Fill in the parcel list", "Lock the list"], { does: ["Fill in", "Lock"], things: ["the parcel list", "list"] })], FINE),
  check("T2-7", "the outer one stands twice, the inner one only inside it", plain("Read the parcel list and sign the parcel list."), [step("Read the parcel list and sign the parcel list", { does: ["Read", "sign"], things: ["the parcel list", "parcel"] })], ["things acts[0].things[1]"]),
  check("T2-8", "a part of a word is not inside", plain("Hang art into the party room."), [step("Hang art into the party room", { does: ["Hang"], things: ["art", "the party room"] })], FINE),
  check("T2-9", "alone only with a capital letter: it counts as a place", plain("Parcels first, fill in the list of parcels."), [step("Parcels first, fill in the list of parcels", { does: ["fill in"], things: ["parcels", "the list of parcels"] })], FINE),
  check("T2-10", "alone only in another act: a fault", plain("Fill in the parcel list. Lock the parcel."), [fill(["the parcel list", "parcel"]), step("Lock the parcel", { does: ["Lock"], things: ["the parcel"] })], ["things acts[0].things[1]"]),
  check("T2-11", "two things that overlap, none inside the other: right", plain("Clean the old grey cabinet."), [step("Clean the old grey cabinet", { does: ["Clean"], things: ["the old grey", "grey cabinet"] })], FINE),
  check("T2-13", "the inner one begins with the same word", FILL, [fill(["the parcel list", "the parcel"])], ["things acts[0].things[1]"]),
  check("T2-14", "a thing without a letter or digit is never inside", plain("Salt & pepper."), [step("Salt & pepper", { things: ["&", "Salt & pepper"], action: "other" })], FINE),
  guest("T2-12", "a thing that stands nowhere is only a wrong quote", { things: ["a guest", "the key", "the grey cabinet", "a boat"] }, ["quote acts[0].things[3]"]),

  // Rest
  lost("R1-1", "the lost half", "File the notes and pay.", "File the notes", ["the notes"]),
  lost("R1-2", "several lost words: one fault", "File the notes quickly in blue folders.", "File the notes", ["the notes"]),
  check("R1-3", "a, an, the, and, of may be lost", plain("Sort an apple and a pear of the crate."), [step(["Sort", "apple", "pear", "crate"], { does: ["Sort"], things: ["apple", "pear", "crate"] })], FINE),
  check("R1-4", "The with a capital letter may be lost", plain("The door is locked."), [step("door is locked", { does: ["is locked"], things: ["door"] })], FINE),
  lost("R1-5", "the word not is lost", "Sort not letters.", ["Sort", "letters"], ["letters"]),
  lost("R1-6", "the word no is lost", "Sort no letters.", ["Sort", "letters"], ["letters"]),
  lost("R1-7", "the word only is lost", "Sort only letters.", ["Sort", "letters"], ["letters"]),
  lost("R1-8", "the word if is lost", "Sort if letters.", ["Sort", "letters"], ["letters"]),
  lost("R1-9", "the word or is lost", "Sort or letters.", ["Sort", "letters"], ["letters"]),
  lost("R1-10", "the word per is lost", "Sort per letters.", ["Sort", "letters"], ["letters"]),
  lost("R1-11", "the word in is lost", "Sort in letters.", ["Sort", "letters"], ["letters"]),
  lost("R1-12", "a number is lost", "Sort 12 letters.", ["Sort", "letters"], ["letters"]),
  lost("R1-13", "the article of another language is lost", "Sortiere die Briefe.", ["Sortiere", "Briefe"], ["Briefe"]),
  lost("R1-14", "a lost word is only a part of a word that is there", "Hang art into the party room.", ["Hang", "into the party room"], ["the party room"]),
  lost("R1-15", "a word with an apostrophe is lost", "Clean the neighbour's door.", ["Clean the", "door"], ["door"]),
  check("R1-16", "the word is there with a capital letter: right", plain("Close the door, then close the window."), [step(["Close the door, then", "window"], { does: ["Close"], things: ["the door", "window"] })], FINE),
  check("R1-17", "one place is enough", plain("Count the cups, then wash the cups."), [step("Count the cups, then wash", { does: ["Count", "wash"], things: ["the cups"] })], FINE),
  check("R1-18", "a word stands only in the target: right", plain("File the notes in the folder."), [step("File the notes in", { does: ["File"], things: ["the notes"], target: ["the folder"] })], FINE),
  check("R1-19", "the other words stand in the second act: right", plain("File the notes, then pay."), [step("File the notes, then", { does: ["File"], things: ["the notes"] }), step("pay", { does: ["pay"], action: "pay" })], FINE),
  check("R1-20", "a word of the heading need not stand anywhere", duty({ ...WATER, under: ["Nice things to do"], trigger: [] }), [water()], FINE),
  check("R1-21", "a word stands only in the actor: right", duty({ ...COOKS, actor: ["The cook and the waiter"] }), [clean("The cook and the waiter")], FINE),
  check("R1-22", "a word stands only in the occasion: right", CASH, [cash(["At opening and at closing"])], FINE),

  // One piece: a number with what belongs to it
  ...NUMBERS.flatMap(([piece, left, right], at) => [
    lost(`R2-${at + 1}`, `${piece} is cut`, `Set it to ${piece} now.`, [`Set it to${left ? ` ${left}` : ""}`, `${right ? `${right} ` : ""}now`], []),
    check(`R3-${at + 1}`, `${piece} stands whole: right`, plain(`Set it to ${piece} now.`), [step([`Set it to ${piece}`, "now"], { does: ["Set"] })], FINE),
  ]),
  ...LOOSE.map(([what, words, effect], at) => check(`R4-${at + 1}`, `${what}: right`, plain(words), [step(effect, { does: [effect[0].split(" ")[0]] })], FINE)),
  check("R4-20", "a thing cut as 5 degrees, while -5 stands whole: right", plain("Cool the room to -5 degrees."), [step("Cool the room to -5 degrees", { does: ["Cool"], things: ["the room", "5 degrees"] })], FINE),
  check("R4-21", "the same number with and without a blank: right", { ...plain("Fill the tank to 50%."), effect: ["Fill the tank to 50 %"] }, [step("Fill the tank to 50 %", { does: ["Fill"], things: ["the tank"] })], FINE),
  lost("R4-22", "-5 stands there, but the 5 is lost", "Turn it from -5 up to 5.", "Turn it from -5 up to", []),
  lost("R4-23", "the 5 stands there, but -5 is lost", "Turn it from -5 up to 5.", ["Turn it from", "up to 5"], []),
  check("K2-1", "a sign of the occasion is lost", duty({ ...WATER, words: "Below -5, water the plants.", under: [], trigger: ["Below -5"], effect: ["water the plants"] }),
    [step("water the plants", { trigger: ["Below"], does: ["water"], things: ["the plants"] }), step("water the plants", { trigger: ["5"], does: ["water"], things: ["the plants"] })], ["kept acts"], ["-5"]),
  check("K2-2", "a number of the occasion stands whole: right", duty({ ...WATER, words: "Below -5, water the plants.", under: [], trigger: ["Below -5"], effect: ["water the plants"] }),
    [step("water the plants", { trigger: ["Below -5"], does: ["water"], things: ["the plants"] })], FINE),
  check("K2-3", "the name A of the actor is lost, an article stands there", duty({ ...COOKS, words: "The cook of group A and a waiter clean the hall.", actor: ["The cook of group A and a waiter"] }), [clean("The cook of group"), clean("a waiter")], ["kept acts"], ["A"]),
  check("K2-4", "the article of the actor of intent is lost, a capital A", duty({ ...COOKS, words: "A waiter cleans.", actor: ["A waiter"], effect: ["cleans"] }), [step("cleans", { actor: ["waiter"], does: ["cleans"] })], ["kept acts"]),
  check("K2-5", "a capital A at the beginning of the actor is there: right", duty({ ...COOKS, words: "A waiter cleans.", actor: ["A waiter"], effect: ["cleans"] }), [step("cleans", { actor: ["A waiter"], does: ["cleans"] })], FINE),
  check("R4-24", "a word that belongs to a number, once with a capital letter: right", { ...plain("Sell the 5-Day tickets."), effect: ["Sell the 5-day tickets"] }, [step("Sell the 5-day tickets", { does: ["Sell"] })], FINE),
  // The name A
  lost("R5-7", "the name A after a word of one letter is lost", "Q A rings.", ["Q", "rings"], []),
  lost("R5-1", "the name A is lost", "Call group A now.", ["Call group", "now"], []),
  lost("R5-2", "the name A is lost, an article stands there", "Give a key to group A.", "Give a key to group", []),
  lost("R5-8", "the name A after a colon is lost", "Invite one group: A.", "Invite one group", []),
  check("R5-9", "A at the beginning of a line is an article: may be lost", plain("Bring these\nA list of guests"), [step(["Bring these", "list of guests"], { does: ["Bring"] })], FINE),
  check("R5-10", "A at the beginning of a line in a list is an article: may be lost", plain("Bring these:\n- A list of guests"), [step(["Bring these", "list of guests"], { does: ["Bring"] })], FINE),
  check("R5-3", "A at the beginning is an article: may be lost", plain("A guest rings."), [step("guest rings", { does: ["rings"] })], FINE),
  check("R5-4", "A at the beginning of the second sentence is an article: may be lost", plain("Stop. A guest rings."), [step(["Stop", "guest rings"], { does: ["Stop"] })], FINE),
  check("R5-5", "an A at the beginning of a quote counts as the name too: right", plain("A guest calls group A."), [step("A guest calls group", { does: ["calls"] })], FINE),
  check("R5-6", "the name A stands there: right", plain("Call group A now."), [step("Call group A now", { does: ["Call"] })], FINE),

  // All at once
  check("C5-1", "quote, things, kept and rest in one answer", duty({ words: "When a guest leaves, put the key back into the grey cabinet today." }), [act({ actor: [], target: ["the red cabinet"], things: ["a guest", "the key", "the key", "the grey cabinet"] })], ["quote acts[0].target[0]", "things acts[0].things[2]", "kept acts", "rest rest"]),
  check("C5-2", "three wrong quotes in two acts", CASH, [cash(["At opening"], { target: ["the bank"] }), cash(["at closing"], { does: ["counts", "locks"], target: ["the bank"] })], ["quote acts[0].target[0]", "quote acts[1].does[1]", "quote acts[1].target[0]"]),
];

export const questions = [];
