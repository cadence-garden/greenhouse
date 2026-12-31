// Short ways to write a duty, an act, the rows with their answers, and what comes out.
const FREE = ["task", "source", "nobody", "duty"];
const CLOSED = ["source", "nobody"];
const TABLE = {
  actor: ["who does it", CLOSED],
  occasion: ["when it happens", CLOSED],
  place: ["the exact place or thing it takes hold of", FREE],
  recipient: ["who gets it, or where it goes", FREE],
  kept: ["a passage that says the earlier version is kept", CLOSED],
  thing: ["which one, or what exactly", FREE],
  words: ["where exactly the line is", FREE],
};

// A row with its answer: [kind, words, by, detail]. The detail is the provider for task, the text for duty, a list of [text, ref] for source, the readings for nobody.
export const pointsOf = (rows) => rows.map(([kind, words], at) => ({ id: `P${at + 1}`, kind, asks: TABLE[kind][0], words: words ? [words] : [], answers: [...TABLE[kind][1]] }));
export const withoutKind = (points) => points.map(({ kind, ...point }) => point);
export const answersOf = (rows) => rows.map(([, , by, detail], at) => ({
  id: `P${at + 1}`, by,
  proofs: by === "duty" ? [{ text: detail, ref: "duty" }] : by === "source" ? detail.map(([text, ref]) => ({ text, ref })) : [],
  provider: by === "task" ? detail : "",
  readings: by === "nobody" ? [...(detail ?? [])] : [],
}));

// The example of the card: the guest, the key and the cabinet.
export const GUEST = { words: "When a guest leaves, put the key back into the grey cabinet.", under: ["House rules"], actor: ["The Doorman"], trigger: ["When a guest leaves"], effect: ["put the key back into the grey cabinet"] };
export const duty = (changes = {}) => ({ id: "D2", kind: "duty", from: "s0", ref: "p4", by: "owner", ...structuredClone(GUEST), scope: "job", ...changes });
export const act = (changes = {}) => ({
  id: "A1", actor: ["The Doorman"], trigger: ["When a guest leaves"], effect: ["put the key back into the grey cabinet"], does: ["leaves", "put"],
  things: ["a guest", "the key", "the grey cabinet"], action: "write", replaces: "no", target: ["the grey cabinet"], ...changes,
});
export const NOTICE = "the notice that a guest leaves";
export const ROOM = "The grey cabinet stands in room 4";
export const rows = (place = ["source", [[ROOM, "s1"]]]) => [["place", "the grey cabinet", ...place], ["thing", "a guest", "task", NOTICE], ["thing", "the key", "task", NOTICE], ["words", "back", "duty", "put the key back"]];

// A case names only the rows it is about; every other row the act needs is answered by duty, which adds no need and no question.
const complete = ({ action, things, target, effect }, list) => {
  if (action === "other") return list;
  const of = (kind) => list.filter((row) => row[0] === kind);
  const given = (kind, words) => list.find((row) => row[0] === kind && row[1] === words) ?? [kind, words, "duty", words];
  const asked = action === "answer" ? things : things.filter((thing) => thing !== target[0]);
  const loose = effect.some((text) => /\bback\b/.test(text)) ? ["back"] : [];
  return [...["actor", "occasion", "place", "recipient", "kept"].flatMap(of), ...asked.map((thing) => given("thing", thing)), ...loose.map((piece) => given("words", piece))];
};
// The input of row
export const job = ({ theDuty = duty(), theAct = act(), list: named = rows(), grants = [] } = {}, list = complete(theAct, named)) => ({ duty: theDuty, act: theAct, points: pointsOf(list), answer: answersOf(list), grants });
export const design = (name, ...from) => ({ name, when: "design", provider: "", from: from.map(([text, ref]) => ({ text, ref })) });
export const runtime = (name, provider) => ({ name, when: "runtime", provider, from: [] });

// The question for check, written by hand, so that check is tested without ask.
export const question = (list = rows(), { step = {}, sources = [{ id: "s1", text: `Rooms. ${ROOM}. The spare cabinet stands in room 5.` }, { id: "s2", text: "The grey cabinet stands in room 7." }] } = {}) => ({
  about: "the house assistant", step: { ...structuredClone(GUEST), action: "write", target: ["the grey cabinet"], ...step }, points: withoutKind(pointsOf(list)), sources,
});

// One line for each fault, "quote points[0].proofs[0]"; codes and places also by themselves, for faults whose place or code the card leaves open.
export const asLines = (answer) => (answer && Array.isArray(answer.faults)
  ? { ...answer, faults: answer.faults.map((fault) => `${fault?.code} ${fault?.place}`), codes: [...new Set(answer.faults.map((fault) => fault?.code))] } : answer);
