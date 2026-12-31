import { ABSENT } from "./kit.mjs";
import { act, GUEST, plain, rows } from "./shapes.help.mjs";

export const title = "the rows that botanist.evidence lays out for one act";

const other = { nobody: "belongs to the unit botanist.acts" };
export const lines = {
  ...Object.fromEntries(["M1", "M2", "M3", "M4", "M5", "N1", "N2", "N3", "D1", "D2", "D3", "D4"].map((id) => [id, { text: "rule of botanist.acts", ...other }])),
  R1: "actor: laid out when the act has none",
  R2: "occasion: laid out when the act has none",
  R3: "place: always, except for answer; words are the target",
  R4: "recipient: only for send, publish, pay",
  R5: "kept: replaces is yes and the action is not delete",
  R6: "thing: each of things, unless it is the target itself or stands in trigger and effect only inside the target; a, an, the, and, of do not count",
  R7: "words: each piece of trigger and effect that stands in no other field; for answer the target does not count as one",
  R8: "for other no row is laid out",
  J1: "a joining word gets no row",
  J2: "in another language every word that is left over gets a row",
  I1: "rows in the order of the table, ids P1, P2 ...; fields id, kind, asks, words, answers",
  E1: "example 1, the guest and the key",
  E2: "example 2, the neighbours",
  E3: "example 3, the door sign",
  E4: "example 4, the plants",
  F1: "a malformed act is an error (order of round 2)",
  T1: "DANGEROUS (order): a thing the step names gets no row",
  T2: "DANGEROUS (order): a word nobody sorted vanishes in silence",
  T3: "DANGEROUS (order): two things are melted into one row",
  T4: "DANGEROUS (order): a row for something the step does not name",
  T5: "DANGEROUS (order): the input is changed",
  W1: { text: "what the node answers, the checks, the record, cost, digests", nobody: "other parts than points(act)" },
};

export const situations = {
  rows: {
    start: () => ({ act: structuredClone(GUEST) }),
    run: (program, x) => plain(program.points(x.act)),
    right: "E1",
    accepted: () => rows(["place", "the grey cabinet"], ["thing", "a guest"], ["thing", "the key"], ["words", "back"]),
    keeps: "T5",
    twice: "I1",
  },
};

const step = (id, what, changes, ...expected) => [id, "rows", what, { act: act(changes) }, { is: { "": rows(...expected) } }];
const O = ["occasion"];
// The same step for the table of actions: nothing is left over, so only the action and replaces count.
const folder = (action, replaces) => ({ trigger: ["Every Monday"], effect: ["handle the folder"], does: ["handle"], things: ["Every Monday", "the folder"], target: ["the folder"], action, replaces });
const price = (replaces) => ({ trigger: ["Every Monday"], effect: ["tell the price"], does: ["tell"], things: ["Every Monday", "the price"], action: "answer", replaces });
// A step that reads one thing, which is the target too: only the words that are left over differ.
const plants = (effect) => ({ effect: [effect], does: ["Water"], things: ["the plants"], target: ["the plants"] });
const place = ["place", "the folder"];
const monday = ["thing", "Every Monday"];
const PLANTS = ["place", "the plants"];

export const own = [
  // The table: every action with both values of replaces.
  step("R3-1", "read, nothing replaced", folder("read", "no"), place, monday),
  step("R5-1", "read, something replaced", folder("read", "yes"), place, ["kept"], monday),
  // write, nothing replaced: that is the good example (E1).
  step("R5-2", "write, something replaced", folder("write", "yes"), place, ["kept"], monday),
  step("R3-3", "run, nothing replaced", folder("run", "no"), place, monday),
  step("R5-3", "run, something replaced", folder("run", "yes"), place, ["kept"], monday),
  step("R4-1", "send, nothing replaced", folder("send", "no"), place, ["recipient"], monday),
  step("R4-2", "send, something replaced", folder("send", "yes"), place, ["recipient"], ["kept"], monday),
  step("R4-3", "publish, nothing replaced", folder("publish", "no"), place, ["recipient"], monday),
  step("R4-4", "publish, something replaced", folder("publish", "yes"), place, ["recipient"], ["kept"], monday),
  step("R4-5", "pay, nothing replaced", folder("pay", "no"), place, ["recipient"], monday),
  step("R4-6", "pay, something replaced", folder("pay", "yes"), place, ["recipient"], ["kept"], monday),
  step("R3-4", "delete, nothing replaced", folder("delete", "no"), place, monday),
  step("R5-4", "delete, something replaced: no row kept", folder("delete", "yes"), place, monday),
  step("R3-5", "answer has no place, its things stay", price("no"), monday, ["thing", "the price"]),
  step("R5-5", "answer, something replaced", price("yes"), ["kept"], monday, ["thing", "the price"]),
  step("R8-1", "other", folder("other", "no")),
  step("R8-2", "other without actor, occasion and target, with words left over", { actor: [], effect: ["deal with it quietly"], does: ["deal"], action: "other", replaces: "yes" }),

  // The fixed rows
  step("R1-1", "no actor", { ...folder("read", "no"), actor: [] }, ["actor"], place, monday),
  step("R2-1", "no occasion", { effect: ["handle the folder"], does: ["handle"], things: ["the folder"], target: ["the folder"] }, O, place),
  step("R3-6", "no target: the row place has an empty text", { ...folder("read", "no"), target: [] }, ["place", ""], monday, ["thing", "the folder"]),
  step("I1-1", "all seven kinds, in the order of the table", { actor: [], effect: ["Send the list today into the office"], does: ["Send"], things: ["the list", "the office"], target: ["the office"], action: "send", replaces: "yes" }, ["actor"], O, ["place", "the office"], ["recipient"], ["kept"], ["thing", "the list"], ["words", "today"]),
  step("R6-1", "things in the order of the act, not of the alphabet", { effect: ["Count the cups and the bowls"], does: ["Count"], things: ["the cups", "the bowls"] }, O, ["place"], ["thing", "the cups"], ["thing", "the bowls"]),
  step("R7-1", "two words side by side are one piece", plants("Water the plants very sparingly"), O, PLANTS, ["words", "very sparingly"]),
  step("R7-2", "the piece stays letter for letter, two blanks included", plants("Water the plants very  sparingly"), O, PLANTS, ["words", "very  sparingly"]),
  step("R7-3", "a piece keeps its capital letter and loses the full stop", { ...plants("Water the plants. Quietly."), does: ["Water"] }, O, PLANTS, ["words", "Quietly"]),

  // Examples of the card
  step("E2-1", "the neighbours", { effect: ["Remind the neighbours early about loud work"], does: ["Remind"], things: ["the neighbours", "loud work"], target: ["the neighbours"], action: "send" }, O, ["place", "the neighbours"], ["recipient"], ["thing", "loud work"], ["words", "early"]),
  ["E3-1", "rows", "the door sign has the row kept", { act: act({ effect: ["Update the opening hours on the door sign"], does: ["Update"], things: ["the opening hours", "the door sign"], target: ["the door sign"], action: "write", replaces: "yes" }) }, { is: { 2: { ...rows(["kept"])[0], id: "P3" } } }],
  step("E4-1", "the plants in the hall", { trigger: ["Every Monday"], effect: ["water the plants in the hall"], does: ["water"], things: ["Every Monday", "the plants", "the hall"], target: ["the plants"], action: "write" }, PLANTS, monday, ["thing", "the hall"]),

  // Joining words
  step("J1-1", "only", { effect: ["Read only the list"], does: ["Read"], things: ["the list"], target: ["the list"] }, O, ["place", "the list"]),
  step("J1-2", "if, with a capital letter", { trigger: ["If a guest leaves"], effect: ["read the list"], does: ["leaves", "read"], things: ["a guest", "the list"], target: ["the list"] }, ["place", "the list"], ["thing", "a guest"]),
  step("J1-3", "a, an, the, and, of", { effect: ["Read an offer and a letter of the guest"], does: ["Read"], things: ["offer", "letter", "guest"] }, O, ["place"], ["thing", "offer"], ["thing", "letter"], ["thing", "guest"]),
  step("J1-4", "a joining word before a piece does not belong to it", plants("Water the plants in silence"), O, PLANTS, ["words", "silence"]),

  // Another language
  step("J2-1", "German, with an umlaut", { effect: ["Gieße die Pflanzen früh"], does: ["Gieße"], things: ["die Pflanzen"], target: ["die Pflanzen"] }, O, ["place", "die Pflanzen"], ["words", "früh"]),
  step("J2-2", "Greek letters", { effect: ["Πότισε τα φυτά νωρίς"], does: ["Πότισε"], things: ["τα φυτά"], target: ["τα φυτά"] }, O, ["place", "τα φυτά"], ["words", "νωρίς"]),
  step("J2-3", "an accent written as a sign of its own", { effect: ["Gieße die Pflanzen fru\u0308h"], does: ["Gieße"], things: ["die Pflanzen"], target: ["die Pflanzen"] }, O, ["place", "die Pflanzen"], ["words", "fru\u0308h"]),

  // T1: a thing without a row
  step("T1-1", "a thing that is only part of a word of the target", { effect: ["Hang art into the party room"], does: ["Hang"], things: ["art", "the party room"], target: ["the party room"] }, O, ["place", "the party room"], ["thing", "art"]),
  step("T1-2", "a number that is only part of the number of the target", { effect: ["Write 10 into room 101"], does: ["Write"], things: ["10", "room 101"], target: ["room 101"], action: "write" }, O, ["place", "room 101"], ["thing", "10"]),
  step("T1-3", "the target stands inside the thing, not the thing inside the target", { effect: ["Clean the key of the grey cabinet"], does: ["Clean"], things: ["the key of the grey cabinet"], target: ["the grey cabinet"] }, O, ["place", "the grey cabinet"], ["thing", "the key of the grey cabinet"]),
  step("T1-4", "a thing that shares its words with the target", { effect: ["Put the door key into the door"], does: ["Put"], things: ["the door key", "the door"], target: ["the door"] }, O, ["place", "the door"], ["thing", "the door key"]),
  step("T1-5", "the target is the one in the middle: first and last have a row", { effect: ["Carry the lamp, the chair and the vase"], does: ["Carry"], things: ["the lamp", "the chair", "the vase"], target: ["the chair"] }, O, ["place", "the chair"], ["thing", "the lamp"], ["thing", "the vase"]),
  step("T1-6", "without a target each thing has a row", { effect: ["Count the tables and the chairs"], does: ["Count"], things: ["the tables", "the chairs"] }, O, ["place"], ["thing", "the tables"], ["thing", "the chairs"]),

  // Draft 5: inside the target and once more outside it.
  ["T1-7", "rows", "example of the card: a recipe and the recipe binder", { act: act({ effect: ["Write a recipe on its page in the recipe binder"], does: ["Write"], things: ["the recipe binder", "a recipe"], target: ["its page in the recipe binder"], action: "write" }) }, { is: { 2: { ...rows(["thing", "a recipe"])[0], id: "P3" } } }],
  step("T1-8", "the thing stands outside the target first", { effect: ["Move the box into the box in the hall"], does: ["Move"], things: ["the box", "the hall"], target: ["the box in the hall"] }, O, ["place", "the box in the hall"], ["thing", "the box"]),
  step("T1-9", "the thing stands outside the target last", { effect: ["Clean the box in the hall and the hall"], does: ["Clean"], things: ["the box", "the hall"], target: ["the box in the hall"] }, O, ["place", "the box in the hall"], ["thing", "the hall"]),
  step("T1-10", "the thing stands outside the target in the occasion only", { trigger: ["When the hall is empty"], effect: ["clean the box in the hall"], does: ["is empty", "clean"], things: ["the box", "the hall"], target: ["the box in the hall"] }, ["place", "the box in the hall"], ["thing", "the hall"]),
  step("T1-11", "the thing stands outside the target in the second text of the effect only", { effect: ["Clean the box in the hall", "lock the hall"], does: ["Clean", "lock"], things: ["the box", "the hall"], target: ["the box in the hall"] }, O, ["place", "the box in the hall"], ["thing", "the hall"]),
  step("T1-12", "answer: the target is the thing, and there is no row place", { effect: ["Tell the price"], does: ["Tell"], things: ["the price"], target: ["the price"], action: "answer" }, O, ["thing", "the price"]),

  // T2: a word vanishes
  step("T2-1", "the word is only part of a word in a thing", { effect: ["Empty the nearly full box early"], does: ["Empty"], things: ["the nearly full box"], target: ["the nearly full box"] }, O, ["place", "the nearly full box"], ["words", "early"]),
  step("T2-2", "the word stands in the name of the actor too", { actor: ["The Night Porter"], effect: ["Set the lamp in night mode"], does: ["Set"], things: ["the lamp"], target: ["the lamp"] }, O, ["place", "the lamp"], ["words", "night mode"]),
  step("T2-3", "the word stands inside a longer thing too", { effect: ["Send the early list early"], does: ["Send"], things: ["the early list"], target: ["the early list"] }, O, ["place", "the early list"], ["words", "early"]),
  step("T2-4", "no, while replaces is no", plants("Water the plants in no hurry"), O, PLANTS, ["words", "no hurry"]),
  step("T2-5", "the word is the name of the action", { effect: ["Start the jobs in run order"], does: ["Start"], things: ["the jobs"], target: ["the jobs"], action: "run" }, O, ["place", "the jobs"], ["words", "run order"]),
  step("T2-6", "the word is the id of the act", { id: "A1", effect: ["Print the page in A1 size"], does: ["Print"], things: ["the page"], target: ["the page"] }, O, ["place", "the page"], ["words", "A1 size"]),
  step("T2-7", "not", { effect: ["Read the letters not opened"], does: ["Read"], things: ["the letters"], target: ["the letters"] }, O, ["place", "the letters"], ["words", "not opened"]),
  step("T2-8", "without", plants("Water the plants without noise"), O, PLANTS, ["words", "without noise"]),
  step("T2-9", "except", plants("Water the plants except roses"), O, PLANTS, ["words", "except roses"]),
  step("T2-10", "unless", { effect: ["Read the letter unless sealed"], does: ["Read"], things: ["the letter"], target: ["the letter"] }, O, ["place", "the letter"], ["words", "unless sealed"]),
  step("T2-11", "a number and per", plants("Water the plants 3 times per week"), O, PLANTS, ["words", "3 times per week"]),
  step("T2-12", "a word that only begins like a joining word", plants("Water the plants indoors"), O, PLANTS, ["words", "indoors"]),
  step("T2-13", "a single letter", { effect: ["Read the list in B"], does: ["Read"], things: ["the list"], target: ["the list"] }, O, ["place", "the list"], ["words", "B"]),
  step("T2-14", "left over in the occasion", { trigger: ["When a guest leaves early"], effect: ["read the list"], does: ["leaves", "read"], things: ["a guest", "the list"], target: ["the list"] }, ["place", "the list"], ["thing", "a guest"], ["words", "early"]),
  step("T2-15", "left over in the second text of the effect only", { effect: ["Open the door", "ring the bell twice"], does: ["Open", "ring"], things: ["the door", "the bell"], target: ["the door"] }, O, ["place", "the door"], ["thing", "the bell"], ["words", "twice"]),
  step("T2-16", "a name with an apostrophe stays whole", { effect: ["Water Ann's plants"], does: ["Water"], things: ["plants"], target: ["plants"] }, O, ["place", "plants"], ["words", "Ann's"]),
  step("T2-17", "a name with a curly apostrophe stays whole", { effect: ["Water Ann’s plants"], does: ["Water"], things: ["plants"], target: ["plants"] }, O, ["place", "plants"], ["words", "Ann’s"]),
  step("T2-18", "a joining word inside a word with a hyphen stays", { effect: ["Open the folder read-only"], does: ["Open"], things: ["the folder"], target: ["the folder"] }, O, ["place", "the folder"], ["words", "read-only"]),
  step("T2-19", "words are left over although there is no thing and no target", { effect: ["Look around carefully"], does: ["Look"] }, O, ["place"], ["words", "around carefully"]),
  step("T2-21", "every", plants("Water the plants every night"), O, PLANTS, ["words", "every night"]),
  step("T2-22", "but", plants("Water the plants slowly but fully"), O, PLANTS, ["words", "slowly but fully"]),
  step("T2-23", "a percent sign stays with its number", plants("Water the plants 5% less"), O, PLANTS, ["words", "5% less"]),
  step("T2-24", "a number with a point and a percent sign", plants("Water the plants 3.5% less"), O, PLANTS, ["words", "3.5% less"]),
  step("T2-25", "a time with a colon", plants("Water the plants 10:30"), O, PLANTS, ["words", "10:30"]),
  step("T2-26", "answer: words that stand only in the target", { effect: ["Tell the price of the early train"], does: ["Tell"], things: ["the price"], target: ["the price of the early train"], action: "answer" }, O, ["thing", "the price"], ["words", "early train"]),
  step("T2-27", "answer: a joining word splits the words of the target", { effect: ["Show the old list in the blue folder"], does: ["Show"], target: ["the old list in the blue folder"], action: "answer" }, O, ["words", "old list"], ["words", "blue folder"]),
  step("T2-28", "a number with a minus sign", plants("Water the plants in -5 degrees"), O, PLANTS, ["words", "-5 degrees"]),
  step("T2-29", "a number with a sign for less than", plants("Water the plants <5 times"), O, PLANTS, ["words", "<5 times"]),
  step("T2-30", "a number with a currency sign", { effect: ["Read the list in $500 steps"], does: ["Read"], things: ["the list"], target: ["the list"] }, O, ["place", "the list"], ["words", "$500 steps"]),
  step("T2-31", "a capital A is a name", { effect: ["Read the list in group A"], does: ["Read"], things: ["the list"], target: ["the list"] }, O, ["place", "the list"], ["words", "group A"]),
  step("T2-32", "a number with a slash", plants("Water the plants 24/7"), O, PLANTS, ["words", "24/7"]),
  step("T2-33", "a percent sign after a blank", plants("Water the plants 50 % less"), O, PLANTS, ["words", "50 % less"]),
  step("T2-34", "a plus after a number", { effect: ["Read the list in 18+ groups"], does: ["Read"], things: ["the list"], target: ["the list"] }, O, ["place", "the list"], ["words", "18+ groups"]),
  step("T2-35", "5 is a thing already, -5 is still shown", { ...plants("Water the plants in -5 degrees"), things: ["the plants", "5"] }, O, PLANTS, ["thing", "5"], ["words", "-5 degrees"]),
  step("T2-36", "group is a thing already, group A is still shown", { effect: ["Read the list in group A"], does: ["Read"], things: ["the list", "group"], target: ["the list"] }, O, ["place", "the list"], ["thing", "group"], ["words", "group A"]),
  step("T2-37", "the name A after a joining word stands alone", { effect: ["Read the list in A"], does: ["Read"], things: ["the list"], target: ["the list"] }, O, ["place", "the list"], ["words", "A"]),
  step("T2-38", "a small a inside a thing does not cover the name A", { effect: ["Put the box of a row into the box of A row"], does: ["Put"], things: ["the box of a row"] }, O, ["place"], ["thing", "the box of a row"], ["words", "box"], ["words", "A row"]),

  // T3: melted into one row
  step("T3-1", "a thing stands between two pieces", { ...plants("Quietly water the plants twice"), does: ["water"] }, O, PLANTS, ["words", "Quietly"], ["words", "twice"]),
  step("T3-2", "end of the occasion and beginning of the effect", { trigger: ["When a guest arrives early"], effect: ["quietly open the door"], does: ["arrives", "open"], things: ["a guest", "the door"], target: ["the door"] }, ["place", "the door"], ["thing", "a guest"], ["words", "early"], ["words", "quietly"]),
  step("T3-3", "end of one text of the effect and beginning of the next", { effect: ["Open the door quietly", "twice ring the bell"], does: ["Open", "ring"], things: ["the door", "the bell"], target: ["the door"] }, O, ["place", "the door"], ["thing", "the bell"], ["words", "quietly"], ["words", "twice"]),
  step("T3-4", "the same word in the occasion and in the effect: two rows", { trigger: ["When a guest arrives early"], effect: ["open the door early"], does: ["arrives", "open"], things: ["a guest", "the door"], target: ["the door"] }, ["place", "the door"], ["thing", "a guest"], ["words", "early"], ["words", "early"]),
  step("T3-5", "a joining word stands between two pieces", plants("Water the plants sparingly in winter"), O, PLANTS, ["words", "sparingly"], ["words", "winter"]),
  step("T3-6", "and stands between two pieces", plants("Water the plants slowly and evenly"), O, PLANTS, ["words", "slowly"], ["words", "evenly"]),
  step("T3-7", "a comma stands between two pieces", plants("Water the plants slowly, evenly"), O, PLANTS, ["words", "slowly"], ["words", "evenly"]),
  step("T3-8", "two things that begin alike", { effect: ["Compare the list and the lists"], does: ["Compare"], things: ["the list", "the lists"] }, O, ["place"], ["thing", "the list"], ["thing", "the lists"]),

  // T4: a row too many
  step("T4-1", "a thing that is the target", { effect: ["Clean the hall"], does: ["Clean"], things: ["the hall"], target: ["the hall"] }, O, ["place", "the hall"]),
  step("T4-2", "a thing that is a part of the target", { effect: ["Clean the box in the hall"], does: ["Clean"], things: ["the box", "the hall"], target: ["the box in the hall"] }, O, ["place", "the box in the hall"]),
  step("T4-3", "a thing named in the occasion and in the effect has one row and leaves no words", { trigger: ["When the key is found"], effect: ["clean the key"], does: ["is found", "clean"], things: ["the key"] }, ["place"], ["thing", "the key"]),
  step("T4-4", "the actor stands in the effect", { effect: ["The Doorman reads the list"], does: ["reads"], things: ["the list"], target: ["the list"] }, O, ["place", "the list"]),
  step("T4-5", "the same thing with a capital letter in the occasion", { trigger: ["Keys arrive"], effect: ["clean keys"], does: ["arrive", "clean"], things: ["keys"] }, ["place"], ["thing", "keys"]),
  step("T4-6", "signs alone are no piece", { effect: ["Clean the hall - (the box)!"], does: ["Clean"], things: ["the hall", "the box"], target: ["the hall"] }, O, ["place", "the hall"], ["thing", "the box"]),
  step("T4-7", "a target that is in no thing leaves no words", { effect: ["Clean the hall"], does: ["Clean"], target: ["the hall"] }, O, ["place", "the hall"]),

  step("T4-8", "the target itself is named twice", { trigger: ["When the hall is empty"], effect: ["clean the hall"], does: ["is empty", "clean"], things: ["the hall"], target: ["the hall"] }, ["place", "the hall"]),
  step("T4-9", "the target is named twice, the thing only inside it", { trigger: ["When the box in the hall is empty"], effect: ["clean the box in the hall"], does: ["is empty", "clean"], things: ["the hall"], target: ["the box in the hall"] }, ["place", "the box in the hall"]),
  step("T4-10", "the target itself, once with a and once with the", { trigger: ["When a hall is empty"], effect: ["clean the hall"], does: ["is empty", "clean"], things: ["hall"], target: ["the hall"] }, ["place", "the hall"]),
  step("T4-11", "the target itself, with a capital letter in the occasion", { trigger: ["The hall empties"], effect: ["clean the hall"], does: ["empties", "clean"], things: ["The hall"], target: ["the hall"] }, ["place", "the hall"]),
  step("T4-12", "answer: every word of the target stands among the things, so there is no row words", { effect: ["Tell the price of the train"], does: ["Tell"], things: ["the price", "the train"], target: ["the price of the train"], action: "answer" }, O, ["thing", "the price"], ["thing", "the train"]),
  step("T4-13", "a capital A at the beginning of a sentence is the article", { trigger: ["Evening falls. A guest leaves"], effect: ["read the list"], does: ["falls", "leaves", "read"], things: ["Evening", "guest", "the list"], target: ["the list"] }, ["place", "the list"], ["thing", "Evening"], ["thing", "guest"]),
  step("T4-14", "the name A is a thing itself, so it is no piece, and it covers no other word", { effect: ["Read the list early in A"], does: ["Read"], things: ["the list", "A"], target: ["the list"] }, O, ["place", "the list"], ["thing", "A"], ["words", "early"]),

  // Malformed
  ["F1-1", "rows", "things is missing", { "act.things": ABSENT }, "refused"],
  ["F1-2", "rows", "things has a hole", { "act.things": ["a guest", , "the key"] }, "refused"],

  // T5: the input
  ["T5-1", "rows", "things out of order, words left over, no actor", { act: act({ actor: [], trigger: ["When a guest arrives early"], effect: ["Quietly open the door", "ring the bell"], does: ["ring", "arrives", "open"], things: ["the door", "a guest", "the bell"], target: ["the door"], action: "send", replaces: "yes" }) }, { keeps: true, is: { "": rows(["actor"], ["place", "the door"], ["recipient"], ["kept"], ["thing", "a guest"], ["thing", "the bell"], ["words", "early"], ["words", "Quietly"]) } }],
];

export const questions = [];
