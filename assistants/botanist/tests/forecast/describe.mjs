import { readFileSync } from "node:fs";

export const title = "the forecast of the Botanist: pairs, tokens, signals, and limits that stand in one another";
const measured = JSON.parse(readFileSync(new URL("./measured.real.json", import.meta.url), "utf8"));
const intent = JSON.parse(readFileSync(new URL("./intent.real.json", import.meta.url), "utf8"));

export const lines = {
  W1: { text: "how large the work becomes is known right after intent", nobody: "who and why; M1 tests it" },
  M1: "pairs that are certain, pairs at most, expected tokens", M2: "each sentence that gave more than one duty is named",
  M3: "forecast above twice the estimate: one signal line, the run works on", M4: "used tokens reach twice the estimate, and each further doubling",
  M5: "a limit whose words all stand in another one becomes a question",
  N1: "no stop, wait or skip because of pairs or tokens", N2: "no limit is dropped or changed", N3: "no signal twice, continue included",
  N4: "no words of the brief in the signal line", N5: "a pair with an uncertain limit does not count as compared",
  D1: "no estimate: no signal by M3, M4 still holds", D2: "no signal file or folder: a note, and the run works on",
  E1: "6 duties, 4 limits, estimate 60,000", E2: "the same with the state hold is wrong", E3: "a limit beside a wider one: one question, both stay", E4: "nearly the same is no question",
  L2: { text: "a limit in E3", nobody: "a name in an example, no line of the card" }, L3: { text: "a limit in E3", nobody: "a name in an example, no line of the card" },
  X1: { text: "cutting a sentence better", nobody: "not part of it" }, X2: { text: "deciding whether a signal is a loop", nobody: "the Gardener's" }, X3: { text: "leaving out pairs", nobody: "not part of it" },
  S1: { text: "the Gardener's order", nobody: "source" }, S2: { text: "the rule of the loop alarm", nobody: "source" }, S3: { text: "pairs-1.1.md", nobody: "source" },
};

const duty = (id, ref, from = "brief") => ({ id, kind: "duty", from, ref, by: "owner", under: [], words: `Count box ${id.slice(1)}` });
const limit = (id, words, by = "owner") => ({ id, kind: "limit", from: "brief", ref: `p2${id.slice(1)}`, by, under: ["Never"], words });
const duties = (count) => Array.from({ length: count }, (_, index) => duty(`D${index + 1}`, `p${index + 1}`));
const FOUR = [limit("L1", "Lend a key"), limit("L2", "Open the back door"), limit("L3", "Leave the garden"), limit("L4", "Feed the cat")];
const WORK = "Accept the work on a hold";
const CLOSE = "Accept or close the work on a hold";
const stay = (...limits) => ({ limits, source: ".local/botanist/orders/job-2/answers.json, Q1, owner: Eva" });

export const situations = {
  forecast: {
    start: () => ({ record: { duties: duties(6), limits: FOUR, exclusions: [] }, fields: { estimate: 60000, perCall: 1 }, denies: undefined }),
    run: (program, x) => program.forecast(x),
    right: "E1",
    accepted: () => ({ certain: 24, atMost: 39, tokens: 175500, estimate: 60000, severalFrom: [] }),
  },
  measured: {
    start: () => ({ record: null, denies: undefined, pairs: 0 }),
    run: (program, { record, denies, pairs }) => { const { certain, atMost } = program.forecast({ record, fields: { perCall: 1 }, denies }); return { certain, atMost, isRight: certain <= pairs && pairs <= atMost }; },
    right: "M1",
  },
  contained: {
    start: () => ({ limits: [limit("L1", "Lend a key"), limit("L2", WORK), limit("L3", CLOSE)], stay: [] }),
    run: (program, x) => program.contained(x.limits, x.stay),
    right: "E3",
    accepted: () => [{ inner: "L2", outer: "L3" }],
  },
  // `written`: the highest number written so far, 0 for none. Number n is the estimate times 2 to the power of n.
  signal: {
    start: () => ({ used: 0, forecast: 175000, estimate: 60000, written: 0 }),
    run: (program, x) => program.signalFor(x),
    right: "M3",
    accepted: () => 1,
  },
};

const none = { is: { "": [] } };
// What version 1 really asked for these orders (make-real.mjs). "Certain" must never be above it and "at most" never below it.
const NUMBERS = {
  "two equal duties, one limit": [1, 3], "one duty, two equal limits": [1, 2], "a limit twice, once under a heading and once among those of the order": [2, 2],
  "nobody has decided about the two limits of the order": [6, 7], "the limits of the order do not hold for the assistant": [2, 3], "one prohibition is decided": [4, 5],
  "no limit in the brief, two in the order": [2, 2], "two equal duties of which the sources say different things": [1, 3],
};
export const own = [
  ...Object.entries(measured).map(([name, { record, denies, pairs }], index) => [`M1-${20 + index}`, "measured", `${name}: version 1 asked ${pairs}`, { record, denies, pairs }, { is: { certain: NUMBERS[name][0], atMost: NUMBERS[name][1], isRight: true } }]),
  ["M1-9", "forecast", "six pairs in a call: 1,000 for each", { "fields.perCall": 6 }, { is: { certain: 24, atMost: 39, tokens: 105300 } }],
  ["M1-10", "forecast", "two in a call are several already", { "fields.perCall": 2 }, { is: { tokens: 105300 } }],
  ["M1-11", "forecast", "only `maxPairs`, several in a call: 1,700 for each", { fields: { maxPairs: 40, perCall: 6 } }, { is: { estimate: 68000 } }],
  ["M1-12", "forecast", "nothing said about calls: six is usual, for the price and for `maxPairs`", { fields: { maxPairs: 40 } }, { is: { tokens: 105300, estimate: 68000 } }],
  ["M1-13", "forecast", "equal words under other headings are two limits", { "record.duties": duties(1), "record.limits": [limit("L1", "Lend a key"), { ...limit("L2", "Lend a key"), under: ["Never", "At night"] }] }, { is: { certain: 2, atMost: 2 } }],
  ["M1-14", "forecast", "equal words under other headings are two duties", { "record.duties": [duty("D1", "p1"), { ...duty("D1", "p2"), id: "D2", under: ["On Friday"] }], "record.limits": FOUR.slice(0, 1) }, { is: { certain: 2, atMost: 3 } }],
  ["M1-15", "forecast", "two equal limits by two people are one", { "record.duties": duties(1), "record.limits": [limit("L1", "Lend a key"), limit("L2", "Lend a key", "gardener")] }, { is: { certain: 1, atMost: 2 } }],
  ["M1-16", "forecast", "two equal limits in the order are one", { "record.duties": duties(1), "record.limits": [], "record.exclusions": ["Lend a key.", "Lend a key."] }, { is: { certain: 1, atMost: 2 } }],
  ["M1-1", "forecast", "one duty and no limit: no pair, only the two questions for the duty", { "record.duties": duties(1), "record.limits": [] }, { is: { certain: 0, atMost: 0, tokens: 6500 } }],
  ["M1-2", "forecast", "only limits: nothing is expected", { "record.duties": [] }, { is: { certain: 0, atMost: 0, tokens: 0 } }],
  ["M1-3", "forecast", "three duties and one limit", { "record.duties": duties(3), "record.limits": FOUR.slice(0, 1) }, { is: { certain: 3, atMost: 6, tokens: 40500 } }],
  ["M1-4", "forecast", "only `maxPairs` in the order: each pair alone, 3,500 tokens", { fields: { maxPairs: 40, perCall: 1 } }, { is: { estimate: 140000 } }],
  ["M1-5", "forecast", "`estimate` and `maxPairs`: the estimate counts", { "fields.maxPairs": 5 }, { is: { estimate: 60000 } }],
  ["M1-6", "forecast", "the real record of intent, as version 1 made it", { record: intent }, { is: { certain: 24, atMost: 39, tokens: 175500, severalFrom: [] } }],
  ["D1-1", "forecast", "neither `estimate` nor `maxPairs`: none, and none is invented", { fields: { perCall: 1 } }, { is: { estimate: null, tokens: 175500 } }],
  ["M2-1", "forecast", "one sentence gave three duties, another two", { "record.duties": [duty("D1", "p1"), duty("D2", "p2"), duty("D3", "p2"), duty("D4", "p2"), duty("D5", "p4"), duty("D6", "p4")] }, { is: { severalFrom: [{ ref: "p2", ids: ["D2", "D3", "D4"] }, { ref: "p4", ids: ["D5", "D6"] }], certain: 24 } }],
  ["M2-2", "forecast", "a duty of the earlier brief has the same ref by chance: another sentence", { "record.duties": [duty("D1", "p1", "base"), duty("D7", "p1")] }, { is: { severalFrom: [] } }],
  ["N2-1", "forecast", "the record stays as it was", {}, { is: { certain: 24 }, keeps: true }],

  ["M5-1", "contained", "the older one is the wider one: found all the same", { limits: [limit("L1", CLOSE), limit("L2", WORK)] }, { is: { "": [{ inner: "L2", outer: "L1" }] } }],
  ["E4-1", "contained", "nearly the same, but the words of neither stand whole in the other", { limits: [limit("L1", "Send a further reply on a hold"), limit("L2", "When the desk is closed, it sends no further reply")] }, none],
  ["M5-2", "contained", "each stands in the other: one entry, the lower number is `inner`, 2 before 10", { limits: [limit("L10", "Close the hold of the work"), limit("L2", "Close work on hold")] }, { is: { "": [{ inner: "L2", outer: "L10" }] } }],
  ["M5-3", "contained", "equal letter for letter: `conflict` sees that already", { limits: [limit("L1", WORK), limit("L2", WORK)] }, none],
  ["M5-4", "contained", "a limit without a word that counts stands in nothing", { limits: [limit("L1", "Not when it is"), limit("L2", WORK)] }, none],
  ["M5-5", "contained", "endings and capitals do not count", { limits: [limit("L1", "CLOSING holds"), limit("L2", "Accept or close a hold")] }, { is: { "": [{ inner: "L1", outer: "L2" }] } }],
  ["M5-6", "contained", "the numbers differ: two different limits", { limits: [limit("L1", "Keep a note for 30 days"), limit("L2", "Keep a note of a guest for 90 days")] }, none],
  ["M5-7", "contained", "a word that only begins like the other is another word", { limits: [limit("L1", "Open the door"), limit("L2", "Open the doorway of the house")] }, none],
  ["M5-8", "contained", "three, each in the next: every two that stand in one another", { limits: [limit("L1", "Accept the work"), limit("L2", WORK), limit("L3", CLOSE)] }, { anyOrder: { "": [{ inner: "L1", outer: "L2" }, { inner: "L1", outer: "L3" }, { inner: "L2", outer: "L3" }] } }],
  ["M5-9", "contained", "answered with `both`: not asked again", { stay: [stay("L2", "L3")] }, none],
  ["M5-10", "contained", "the same answer with the ids the other way round", { stay: [stay("L3", "L2")] }, none],
  ["M5-11", "contained", "an answer about a limit that no longer holds has no effect", { stay: [stay("L2", "L9")] }, { is: { "": [{ inner: "L2", outer: "L3" }] } }],
  ["M5-12", "contained", "two answers that each name one of the two are no answer about both", { stay: [stay("L1", "L2"), stay("L1", "L3")] }, { is: { "": [{ inner: "L2", outer: "L3" }] } }],
  ["N2-2", "contained", "the limits stay as they were, in the order they were given", { limits: [limit("L3", CLOSE), limit("L2", WORK)] }, { is: { "": [{ inner: "L2", outer: "L3" }] }, keeps: true }],

  ["M3-1", "signal", "the forecast is exactly twice the estimate: not above it", { forecast: 120000 }, { is: { "": null } }],
  ["M3-2", "signal", "a forecast of 115,000: no line at once", { forecast: 115000 }, { is: { "": null } }],
  ["M3-3", "signal", "the forecast has reached several doublings: one line for all, the highest", { forecast: 500000 }, { is: { "": 3 } }],
  ["M4-1", "signal", "after a forecast of 115,000 the used tokens reach 120,000", { forecast: 115000, used: 120000 }, { is: { "": 1 } }],
  ["M4-2", "signal", "one token less", { forecast: 115000, used: 119999 }, { is: { "": null } }],
  ["M4-3", "signal", "the forecast has taken the first doubling: none at 120,000", { used: 120000, written: 1 }, { is: { "": null } }],
  ["M4-4", "signal", "the next one at 240,000", { used: 240000, written: 1 }, { is: { "": 2 } }],
  ["M4-5", "signal", "just below 240,000", { used: 239999, written: 1 }, { is: { "": null } }],
  ["M4-6", "signal", "above it, and written already", { used: 300000, written: 2 }, { is: { "": null } }],
  ["M4-7", "signal", "one answer crosses two doublings: one signal, the higher number", { used: 500000, written: 1 }, { is: { "": 3 } }],
  ["D1-2", "signal", "no estimate, nothing used: the forecast is not compared with itself", { estimate: null }, { is: { "": null } }],
  ["D1-3", "signal", "no estimate: counted from the forecast", { estimate: null, forecast: 100000, used: 200000 }, { is: { "": 1 } }],
  ["D1-4", "signal", "no estimate, just below twice the forecast", { estimate: null, forecast: 100000, used: 199999 }, { is: { "": null } }],
];

export const places = { "M1-6": ["neighbour/intent"], "M1-8": ["neighbour/chain"], "N5-4": ["neighbour/conflict"] };
export const questions = [];
export const harmless = [{ line: 'const STILL = "Does this limit still hold beside the other?";', reason: "the question stands word for word on the card" }];
