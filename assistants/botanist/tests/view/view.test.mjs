// Where does every duty and limit stand, and was one lost? Written by the Test Author from card.md only.
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { CLEAN, FOREIGN, IDS, L1, L2, NOTE, READER, STATIONS, WHERE, arrived, chain, clash, digestOf, freeze, lacks, line, listOf, rest, row, seal, states } from "./shapes.help.mjs";

const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const view = (...requests) => { try { return program.view({ records: freeze(structuredClone(listOf(...requests))), stations: STATIONS }); } catch (error) { return { error: `it ended with an error: ${error?.message}` }; } };
const one = (answer, id) => answer?.lines?.find((entry) => entry?.id === id);
const ALL = (more) => ({ ...Object.fromEntries(IDS.map((id) => [id, ["D5", "D6"].includes(id) ? "waiting conflict" : "arrived conflict"])), ...more });
const without = (field, id) => (record) => ({ ...record, [field]: record[field].filter((entry) => entry.id !== id) });
const changed = (field, id, change) => (record) => ({ ...record, [field]: record[field].map((entry) => (entry.id === id ? change(entry) : entry)) });
const FOREIGN_POINT = { id: "O1", type: "foreign-limit", concerns: "L1", ref: "p8", note: null, goesTo: "conflict" };
const OTHER_L1 = { ...L1, by: "other" };

// ---------- the case of the card ----------
test("M4-1 the case of the card: D1 to D4, L1 and L2 have arrived, D5 and D6 wait, nothing else is wrong", () => { const answer = view(chain()); deepStrictEqual([states(answer), rest(answer)], [ALL(), CLEAN]); });
test("M4-2 one line for each, duties first, in the order of the intent record", () => { const answer = view(chain({ duties: ["D3", "D1", "D4", "D2", "D6", "D5"], limits: [L2, L1] })); deepStrictEqual(answer?.lines?.map((entry) => `${entry?.id} ${entry?.kind}`), ["D3 duty", "D1 duty", "D4 duty", "D2 duty", "D6 duty", "D5 duty", "L2 limit", "L1 limit"]); });
test("M4-3 the lines, field by field", () => { const answer = view(chain()); deepStrictEqual([...["D1", "D2", "D3", "D4", "L1", "L2"].map((id) => one(answer, id)), one(answer, "D5")], [...arrived("D1", "D2", "D3", "D4", "L1", "L2"), line("D5", "waiting", "conflict", WHERE, "gardener")]); });
test("M4-4 two equal duties: each has its own line, with the state of the one rule", () => { const answer = view(chain({ rows: [row("R1", "D3", { asks: WHERE }), row("R2", "D4", { asks: WHERE })], duties: ["D3", "D4"], says: {} })); deepStrictEqual([answer?.lines, rest(answer)], [[line("D3", "waiting", "conflict", WHERE, "gardener"), line("D4", "waiting", "conflict", WHERE, "gardener"), ...arrived("L1", "L2")], CLEAN]); });
test("M4-5 neither duty nor limit: no line, and nothing is wrong", () => { const answer = view(chain({ duties: [], limits: [], rows: [], says: {} })); deepStrictEqual(answer, { lines: [], ...CLEAN }); });

// ---------- how far ----------
const { intent, evidence, conflict } = chain();
test("M4-6 only `intent` has a record: everything waits for the next station", () => { const answer = view({ intent }); deepStrictEqual([answer?.lines, rest(answer)], [IDS.map((id) => line(id, "next", "intent")), CLEAN]); });
test("M4-7 `conflict` has no record yet", () => { const answer = view({ intent, evidence }); deepStrictEqual([answer?.lines, rest(answer)], [IDS.map((id) => line(id, "next", "evidence")), CLEAN]); });
test("M6-1 the order of the records does not matter", () => { const answer = view({ intent, evidence, conflict }); deepStrictEqual([answer?.lines?.length, view({ conflict, evidence, intent }), view({ evidence, conflict, intent })], [8, answer, answer]); });
test("M6-2 asked twice: the same answer", () => { const answer = view(chain()); deepStrictEqual([answer?.lines?.length, view(chain())], [8, answer]); });

// ---------- lost ----------
const lost = (change, id, station, more = {}, order = {}) => (() => { const answer = view(chain({ ...order, change })); deepStrictEqual([one(answer, id), states(answer)], [line(id, "lost", station), ALL({ [id]: `lost ${station}`, ...more })]); });
test("N1-1 a duty without a row", lost({ evidence: (r) => ({ ...r, rows: r.rows.filter((entry) => entry.serves !== "D1") }) }, "D1", "intent"));
test("N1-2 a duty that is no longer in the list of `evidence`, although its row is there", lost({ evidence: without("duties", "D2") }, "D2", "intent"));
test("N1-3 a rule that serves only one of its two equal duties", lost({ conflict: changed("rules", "D3", (rule) => ({ ...rule, serves: ["D3"] })) }, "D4", "evidence"));
test("N1-4 a limit missing in `evidence`, although `conflict` has it", lost({ evidence: without("limits", "L1") }, "L1", "intent"));
test("N1-5 a limit missing in `conflict`", lost({ conflict: without("limits", "L1") }, "L1", "evidence"));
test("N1-6 a limit with one word less in `evidence`", lost({ evidence: changed("limits", "L1", (limit) => ({ ...limit, words: "Delete note" })) }, "L1", "intent"));
test("N1-7 a limit with one word less in `conflict`", lost({ conflict: changed("limits", "L1", (limit) => ({ ...limit, text: "Delete note" })) }, "L1", "evidence"));
test("N1-8 a limit without its heading `Never`: now it allows", lost({ evidence: changed("limits", "L2", (limit) => ({ ...limit, under: [] })) }, "L2", "intent"));
test("N1-9 a limit under another heading", lost({ evidence: changed("limits", "L2", (limit) => ({ ...limit, under: ["On Mondays"] })) }, "L2", "intent"));
test("N1-10 a limit that somebody else is said to have given", lost({ evidence: changed("limits", "L1", (limit) => ({ ...limit, by: "other" })) }, "L1", "intent"));
const row6 = (change) => ({ evidence: changed("rows", "R6", change) });
test("D2-1 a duty waits with an empty question", lost(row6((entry) => ({ ...entry, waitsFor: [{ name: "place", question: "" }] })), "D5", "conflict"));
test("D2-2 a duty waits with a blank question", lost(row6((entry) => ({ ...entry, waitsFor: [{ name: "place", question: " \n" }] })), "D5", "conflict"));
test("D2-3 a duty waits, and nobody has the question", lost(row6((entry) => ({ ...entry, owner: "" })), "D5", "conflict"));
test("D2-4 the owner is `null`", lost(row6((entry) => ({ ...entry, owner: null })), "D5", "conflict"));
test("D2-5 a duty waits for nothing at all", lost(row6((entry) => ({ ...entry, waitsFor: [] })), "D5", "conflict"));
test("D2-6 its rows are ready, but its rule is not, and nobody says why", lost({ conflict: changed("rules", "D1", (rule) => ({ ...rule, state: "waiting" })) }, "D1", "conflict"));
test("N1-11 lost counts before `next`: `conflict` has no record yet", () => { const all = chain({ change: { evidence: without("limits", "L1") } }); const answer = view({ intent: all.intent, evidence: all.evidence }); deepStrictEqual([one(answer, "L1"), one(answer, "L2")], [line("L1", "lost", "intent"), line("L2", "next", "evidence")]); });
test("N1-12 lost counts before `stale`: `conflict` is outdated", () => { const second = chain({ id: "job-2", before: { intent, evidence }, change: { evidence: without("limits", "L1") } }); const answer = view({ intent, evidence, conflict }, { intent: second.intent, evidence: second.evidence }); deepStrictEqual([one(answer, "L1"), one(answer, "L2")], [line("L1", "lost", "intent"), line("L2", "stale", "evidence")]); });
test("N1-13 all duties are lost at once: each is named", () => { const answer = view(chain({ change: { evidence: (r) => ({ ...r, rows: [] }) } })); deepStrictEqual(["D1", "D2", "D3", "D4", "D5", "D6"].map((id) => one(answer, id)), ["D1", "D2", "D3", "D4", "D5", "D6"].map((id) => line(id, "lost", "intent"))); });

// ---------- in force, stale ----------
const second = chain({ id: "job-2", before: { intent, evidence, conflict } });
test("M4-8 a second request that is finished: only its records count", () => { const other = chain({ id: "job-2", duties: ["D1", "D2"], rows: [row("R1", "D1"), row("R2", "D2")], says: {}, before: { intent, evidence, conflict } }); const answer = view({ intent, evidence, conflict }, other); deepStrictEqual(answer, { lines: arrived("D1", "D2", "L1", "L2"), ...CLEAN }); });
test("N3-1 a new record of `intent`: everything after it is outdated", () => { const answer = view({ intent, evidence, conflict }, { intent: second.intent }); deepStrictEqual([answer?.lines, rest(answer)], [IDS.map((id) => line(id, "stale", "intent")), CLEAN]); });
test("N3-2 a new record of `evidence`: that of `conflict` is outdated", () => { const answer = view({ intent, evidence, conflict }, { intent: second.intent, evidence: second.evidence }); deepStrictEqual([answer?.lines, rest(answer)], [IDS.map((id) => line(id, "stale", "evidence")), CLEAN]); });
test("N3-3 an outdated record neither loses nor invents nor leaves out anything", () => {
  const old = chain({ change: { evidence: (r) => ({ ...r, limits: [], rows: [...r.rows.slice(1), row("R9", "D9")] }), conflict: (r) => ({ ...r, pairs: r.pairs.slice(1) }) } }); const answer = view(old, { intent: chain({ id: "job-2", before: old }).intent });
  deepStrictEqual([answer?.lines, rest(answer)], [IDS.map((id) => line(id, "stale", "intent")), CLEAN]);
});
test("N3-4 a request without a record of `conflict` in the middle: the third one follows the first, nothing stands twice", () => { const third = chain({ id: "job-3", before: { intent: second.intent, evidence: second.evidence, conflict } }); const answer = view({ intent, evidence, conflict }, { intent: second.intent, evidence: second.evidence }, third); deepStrictEqual([states(answer), rest(answer)], [ALL(), CLEAN]); });

// ---------- records that do not fit ----------
const stationsOf = (answer) => answer?.faults?.map(({ station, what }) => `${station}${typeof what === "string" && what.trim() ? "" : " without a word"}`);
const faulty = (records, stations) => (() => deepStrictEqual(stationsOf(view(records())), stations));
test("D1-1 two records of `intent` in force", faulty(() => ({ a: intent, b: chain({ id: "job-2" }).intent }), ["intent"]));
test("D1-2 two records of `evidence` in force", faulty(() => { const { requestId: _id, ...more } = evidence; return { intent, evidence, b: seal({ ...more, requestId: "job-2" }) }; }, ["evidence"]));
test("D1-3 two records of `conflict` in force", faulty(() => { const { requestId: _id, ...more } = conflict; return { intent, evidence, conflict, b: seal({ ...more, requestId: "job-2" }) }; }, ["conflict"]));
test("D1-4 the record below `conflict` is not there", faulty(() => ({ intent, conflict }), ["conflict"]));
test("D1-5 the earlier record of `intent` is not there", faulty(() => ({ intent: second.intent }), ["intent"]));
test("D1-6 the earlier record of `evidence` is not there", faulty(() => ({ a: intent, intent: second.intent, evidence: second.evidence }), ["evidence"]));
test("D1-7 the earlier record of `conflict` is not there", faulty(() => ({ a: intent, b: evidence, ...second }), ["conflict"]));
test("D1-8 the digest of `intent` does not fit", faulty(() => ({ intent: { ...intent, about: "The Printer" } }), ["intent"]));
test("D1-9 the digest of `evidence` does not fit", faulty(() => ({ intent, evidence: { ...evidence, limits: evidence.limits.slice(1) } }), ["evidence"]));
test("D1-10 the digest of `conflict` does not fit", faulty(() => ({ intent, evidence, conflict: { ...conflict, limits: conflict.limits.slice(1) } }), ["conflict"]));
test("D1-11 no record at all: no line, and `intent` is named", () => { const answer = view(); deepStrictEqual([answer?.lines, answer?.invented, answer?.uncompared, stationsOf(answer)], [[], [], [], ["intent"]]); });
test("D1-12 a record that rests on one of another station", () => { const other = seal({ ...evidence, requestId: "job-2", previous: evidence.digest, basis: { station: "intent", digest: evidence.digest } }); deepStrictEqual(stationsOf(view({ intent, evidence, other })), ["evidence"]); });

test("D1-13 no record of `intent`, but one that rests on it: both are named", () => { const answer = view({ evidence }); deepStrictEqual([answer?.lines, stationsOf(answer)?.sort()], [[], ["evidence", "intent"]]); });
// ---------- invented ----------
const invented = (change, right, order) => (() => deepStrictEqual(view(chain({ ...order, change }))?.invented, right));
const R9 = row("R9", "D9");
test("N2-1 a row that serves D9", invented({ evidence: (r) => ({ ...r, rows: [...r.rows, R9] }), conflict: changed("rules", "D1", (rule) => ({ ...rule, rows: [...rule.rows, "R9"] })) }, ["R9"]));
test("N2-2 a rule that serves D9 beside its own duty", invented({ conflict: changed("rules", "D1", (rule) => ({ ...rule, serves: ["D1", "D9"] })) }, ["D1"]));
test("N2-3 a limit that nobody gave", invented({ conflict: changed("limits", "L1", (limit) => ({ ...limit, serves: ["L1", "L9"] })) }, ["L1"]));
test("N2-4 a row that stands in no rule", invented({ conflict: changed("rules", "D2", (rule) => ({ ...rule, rows: ["R2"] })) }, ["R3"]));
test("N2-5 a row that serves D9 and stands in no rule is named once", invented({ evidence: (r) => ({ ...r, rows: [...r.rows, R9] }) }, ["R9"]));
test("N2-6 a row that serves D9, before `conflict` has a record", () => { const all = chain({ change: { evidence: (r) => ({ ...r, rows: [...r.rows, R9] }) } }); deepStrictEqual(view({ intent: all.intent, evidence: all.evidence })?.invented, ["R9"]); });
test("N2-7 limits out of `denies` are not invented, and get no line", () => { const answer = view(chain({ denies: [{ id: "N1", action: "send", target: "mail", source: "order" }] })); deepStrictEqual([states(answer), rest(answer)], [ALL(), CLEAN]); });
test("N2-8 exclusions that hold as limits are not invented, and get no line", () => { const answer = view(chain({ denies: null, exclusions: ["Changing other assistants", "Buying things"] })); deepStrictEqual([states(answer), rest(answer)], [ALL(), CLEAN]); });

// ---------- not compared ----------
const uncompared = (change, right, order) => (() => deepStrictEqual([view(chain({ ...order, change }))?.uncompared, view(chain({ ...order, change }))?.lines?.length], [right, 8]));
const noPair = (a, b) => (record) => ({ ...record, pairs: record.pairs.filter((pair) => !(pair.a === a && pair.b === b)) });
test("N2-9 a pair of a duty and a limit is left out", uncompared({ conflict: noPair("D1", "L1") }, [{ a: "D1", b: "L1" }]));
test("N2-10 a pair of two duties is left out", uncompared({ conflict: noPair("D1", "D2") }, [{ a: "D1", b: "D2" }]));
test("N2-11 a pair with a limit out of `denies` is left out", uncompared({ conflict: noPair("D2", "N1") }, [{ a: "D2", b: "N1" }], { denies: [{ id: "N1", action: "send", target: "mail", source: "order" }] }));
test("N2-12 a pair with an exclusion is left out", uncompared({ conflict: noPair("D2", "X1") }, [{ a: "D2", b: "X1" }], { denies: null, exclusions: ["Buying things"] }));
test("N2-13 a pair that stands in `notCompared` with its reason is not left out", () => { const reads = ["D1", "D2"].map((id, index) => ({ ...row(`R${index + 1}`, id), action: "read" })); const all = chain({ duties: ["D1", "D2"], rows: reads, says: {} }); const answer = view(all); deepStrictEqual([all.conflict.notCompared, answer?.uncompared, answer?.lines?.length], [[{ a: "D1", b: "D2", reason: "no-effect" }], [], 4]); });

// ---------- what a line waits for ----------
const has = (answer, id, ...parts) => { const { waitsFor = "", owner, state } = one(answer, id) ?? {}; return [state, parts.every((part) => waitsFor.includes(part)) && waitsFor.trim() !== "", owner]; };
test("M4-9 a contradiction: both duties wait, the Gardener has the question", () => { const answer = view(chain({ says: { "D1/D2": clash } })); deepStrictEqual([has(answer, "D1"), has(answer, "D2"), one(answer, "D3")], [["waiting", true, "gardener"], ["waiting", true, "gardener"], ...arrived("D3")]); });
test("M4-10 a missing fact: the note of the pair tells which", () => { const answer = view(chain({ says: { "D1/L1": lacks } })); deepStrictEqual([has(answer, "D1", NOTE), one(answer, "L1")], [["waiting", true, "gardener"], ...arrived("L1")]); });
test("M4-21 a missing fact of two duties: both have the note, a third one that waits has not", () => { const answer = view(chain({ says: { "D1/D2": lacks } })); deepStrictEqual([has(answer, "D1", NOTE), has(answer, "D2", NOTE), one(answer, "D5")], [["waiting", true, "gardener"], ["waiting", true, "gardener"], line("D5", "waiting", "conflict", WHERE, "gardener")]); });
test("M4-22 two limits of somebody else, one of them contradicts a duty: only the other one waits", () => { const answer = view(chain({ duties: ["D1"], rows: [row("R1", "D1")], says: { "D1/L1": clash }, limits: [OTHER_L1, { ...L2, by: "other" }], open: [FOREIGN_POINT, { ...FOREIGN_POINT, id: "O2", concerns: "L2" }] })); deepStrictEqual([one(answer, "L1"), one(answer, "L2")], [...arrived("L1"), line("L2", "waiting", "conflict", FOREIGN, "gardener")]); });
test("M4-11 a pair nobody has read: which one, and the reader has it", () => { const answer = view(chain({ says: {}, unread: ["D1/L1"] })); deepStrictEqual([one(answer, "D1"), states(answer).L1], [line("D1", "waiting", "conflict", "Not read yet: D1, L1", READER), "arrived conflict"]); });
test("M4-12 two pairs nobody has read: both, joined by `; `, the reader once", () => { const answer = view(chain({ says: {}, unread: ["D1/L1", "D1/L2"] })); deepStrictEqual(one(answer, "D1"), line("D1", "waiting", "conflict", "Not read yet: D1, L1; Not read yet: D1, L2", READER)); });
test("M4-13 first the questions of the rows, then those of `conflict`; two owners", () => { const answer = view(chain({ says: {}, unread: ["D5/L1"] })); deepStrictEqual(one(answer, "D5"), line("D5", "waiting", "conflict", `${WHERE}; Not read yet: D5, L1`, `gardener; ${READER}`)); });
test("M4-14 two rows with the same question: it stands once", () => { const answer = view(chain({ duties: ["D2"], says: {}, rows: [row("R1", "D2", { effect: "Read the mail", asks: WHERE }), row("R2", "D2", { effect: "print the list", asks: WHERE })] })); deepStrictEqual(one(answer, "D2"), line("D2", "waiting", "conflict", WHERE, "gardener")); });
test("M4-15 two rows with two questions and two owners, in the order of the rows; a row that is ready adds nothing", () => { const answer = view(chain({ duties: ["D2"], says: {}, rows: [row("R1", "D2", { effect: "a", asks: "Which one?" }), row("R2", "D2", { effect: "b" }), row("R3", "D2", { effect: "c", asks: WHERE, owner: "The Printer" })] })); deepStrictEqual(one(answer, "D2"), line("D2", "waiting", "conflict", `Which one?; ${WHERE}`, "gardener; The Printer")); });
test("M4-16 a blocked row", () => { const blocked = { ...row("R1", "D1", { asks: "Can it be said more simply?" }), state: "blocked" }; const answer = view(chain({ duties: ["D1"], says: {}, rows: [blocked] })); deepStrictEqual(one(answer, "D1"), line("D1", "waiting", "conflict", "Can it be said more simply?", "gardener")); });
test("M4-17 somebody else's limit that no pair settles: the limit waits, the duties do not", () => { const answer = view(chain({ duties: ["D1"], rows: [row("R1", "D1")], says: {}, limits: [OTHER_L1, L2], open: [FOREIGN_POINT] })); deepStrictEqual([answer?.lines, rest(answer)], [[...arrived("D1"), line("L1", "waiting", "conflict", FOREIGN, "gardener"), ...arrived("L2")], CLEAN]); });
test("M4-18 somebody else's limit that contradicts a duty: the pair asks, the limit itself does not wait", () => { const answer = view(chain({ duties: ["D1"], rows: [row("R1", "D1")], says: { "D1/L1": clash }, limits: [OTHER_L1, L2], open: [FOREIGN_POINT] })); deepStrictEqual([has(answer, "D1"), one(answer, "L1")], [["waiting", true, "gardener"], ...arrived("L1")]); });
test("M4-19 another open point about a limit does not make it wait", () => { const answer = view(chain({ open: [{ ...FOREIGN_POINT, type: "undecided" }] })); deepStrictEqual(one(answer, "L1"), ...arrived("L1")); });
test("M4-20 the test records themselves: the digests are those of the units", () => { const { digest, ...record } = conflict; deepStrictEqual([digest, view({ intent, evidence, conflict })?.faults], [digestOf(record), []]); });
