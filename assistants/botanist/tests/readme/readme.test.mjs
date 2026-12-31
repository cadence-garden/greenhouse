// The README of the Botanist, read by somebody who knows nothing else: what it shows and lists has to work as written.
import { deepStrictEqual } from "node:assert";
import { test } from "node:test";
import { README, asUser, cell, exampleValue, inTicks, lineWith, namesIn, only, ticketOf } from "./user.help.mjs";

const FIRST = "h1-notes-1";
const SECOND = "h1-notes-2";
// Values for every field the README may name; which of them an entry has, the README says.
const VALUES = {
  "fields.sources": (user) => ({ id: "s1", kind: "decision", place: "docs/places.md", revision: "1", sha256: user.put("docs/places.md", "Meeting notes live in docs/notes.\n").sha256 }),
  grants: () => ({ id: "g1", action: "write", target: "docs/notes", source: "docs/places.md@1" }),
  denies: () => ({ id: "n1", action: "send", target: "a note", source: "docs/places.md@1" }),
  "fields.facts": () => ({ id: "f1", text: "Notes are never private.", source: "docs/places.md@1" }),
};
// The README may say of `denies` only: "in the form of `grants`".
const namesOf = (field) => namesIn(cell(field === "denies" && cell(field).includes("in the form of `grants`") ? "grants" : field));

async function make(user, id, { fields = [], route = "create", baseline = null, base = null, previous = null, attachments = [] } = {}) {
  const more = { denies: [] };
  const inFields = { reader: "The Checker" };
  for (const field of fields) {
    const list = [only(namesOf(field), VALUES[field](user))];
    if (field.startsWith("fields.")) inFields[field.slice(7)] = list; else more[field] = list;
  }
  const brief = user.put(`docs/${id}-brief.json`, exampleValue("brief.json"));
  const order = {
    requestId: id, goalId: "archivist", original: "Describe the Archivist.", source: "chat", revision: "1", outcome: "Checked rules", criteria: ["All sentences are named"], exclusions: ["Changing other assistants"],
    authority: "Read only", scope: "The Archivist", returnRoute: "gardener", maxHandoffs: 3, options: [{ route, kind: "k", recipient: "Botanist", assignment: "chat", baseline, delivery: "d" }],
    attachments: [brief, ...attachments], fields: inFields, ...more,
  };
  const ticket = ticketOf(order, route);
  user.put(`docs/${id}.json`, only(namesIn(lineWith("**The packet**")), { requestId: id, revision: "1", ticket }));
  user.put(`${id}.json`, only(namesIn(lineWith("`order.json` holds")), { handoff: `docs/${id}.json`, about: "The Archivist", brief: brief.path, base, previous }));
}
const reached = ({ code, err, asked }) => ({ code, err, asked });
const ARRIVED = { code: 4, err: [], asked: 1 };
const field = (...fields) => asUser(async (user) => { await make(user, FIRST, { fields }); deepStrictEqual(reached(await user.run(true, "start", `${FIRST}.json`)), ARRIVED); });

test("R1-1 the example brief, with packet and order as listed: read up to the first call of the model", field());
test("R1-2 a source with exactly the listed fields", field("fields.sources"));
test("R1-3 a grant with exactly the listed fields", field("grants"));
test("R1-4 a deny in the form the README names", field("denies"));
test("R1-5 a fact with exactly the listed fields", field("fields.facts"));
test("R2-1 the second order by the table: base, attachments, route, baseline", asUser(async (user) => {
  await make(user, FIRST);
  await user.run(false, "start", `${FIRST}.json`);
  const base = inTicks(cell("base")).replace(/<[^>]*>/, FIRST);
  const digest = inTicks(cell("baseline")).split(".").reduce((value, name) => value?.[name], JSON.parse(user.read(base)));
  const both = /brief \*\*and\*\* this record/.test(cell("attachments"));
  await make(user, SECOND, { route: inTicks(cell("route")), baseline: digest, base, previous: FIRST, attachments: both ? [user.put(base, user.read(base))] : [] });
  deepStrictEqual(reached(await user.run(true, "start", `${SECOND}.json`)), ARRIVED);
}));
test("R3-1 the example brief, then the example readings.json with the copied digest: taken, and the state is ready", asUser(async (user) => {
  await make(user, FIRST, { fields: ["fields.sources"] });
  const { code } = await user.run(false, "start", `${FIRST}.json`);
  const { out } = await user.run(false, "read", FIRST, "--json");
  const { toRead } = JSON.parse(out[0]);
  const digestOf = (one) => toRead.find(({ a, b }) => a === one.a && b === one.b)?.questionDigest ?? "no such pair";
  user.put("readings.json", exampleValue("readings.json").map((one) => (one.questionDigest === "<copied>" ? { ...one, questionDigest: digestOf(one) } : one)));
  const { code: after, err } = await user.run(false, "read", FIRST, "readings.json");
  deepStrictEqual({ code, after, err }, { code: 3, after: 0, err: [] });
}));
test("R4-1 the command knows every call in the README", asUser(async (user) => {
  await make(user, FIRST);
  await user.run(true, "start", `${FIRST}.json`);
  const calls = [...README.matchAll(/^\| `node botanist\.mjs ([^`]+)`/gm)].map((match) => match[1]);
  const wrong = [];
  for (const one of calls) {
    const words = one.replace("<request ID>", FIRST).replace("<order.json>", `${FIRST}.json`).replace(/<([^>]+)>/g, "$1").split(" ");
    const { err } = await user.run(true, ...words);
    if (/commands:|node botanist\.mjs/.test(err.join())) wrong.push(one);
  }
  deepStrictEqual([calls.length >= 5, wrong], [true, []]);
}));
