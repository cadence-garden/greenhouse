// Signs of more than one byte in front of a demand: card.md, N1, N2 and N6. Written from the card only. All sentences are made up.
// How the dangerous fault shows itself: `split` tells the places of a passage in bytes. A program that cuts the text there without counting anew looks
// too far to the right. If a real title begins at that spot, the demand counts as a title and is dropped in silence; and a real title counts as a sentence.
// So each text here is made so that the wrong place falls exactly behind the "#" of a title. `landing` checks this before anything runs.
import { deepStrictEqual } from "node:assert";
import { NEXT, inChain, notes, stopped } from "./chain.help.mjs";
import { box, entry } from "./shapes.help.mjs";

// ---------- the words of the card ----------
const noted = (ref, words) => ({ type: "not-ordered", for: [ref], text: `Said by somebody else and only noted, not ordered: ${words}` });
const explained = (ref, words) => ({ type: "context", for: [ref], text: `Taken for explanation, no rule was made of it: ${words}` });

// ---------- the signs ----------
const FACE = "\u{1F642}"; // four bytes, two units, one character
// A Russian sentence, "The shelf stands by the window here and there", as numbers, because this file is English.
const RUSSIAN = "\u041f\u043e\u043b\u043a\u0430 \u0441\u0442\u043e\u0438\u0442 \u0443 \u043e\u043a\u043d\u0430 \u0437\u0434\u0435\u0441\u044c \u0438 \u0442\u0430\u043c";
const latin = (letter) => String.fromCharCode((/\p{Lu}/u.test(letter) ? 65 : 97) + (letter.charCodeAt(0) % 26));
// The same text with plain signs. Each unit becomes one unit, so all places in the text stay the same.
const plain = (text) => text.replaceAll(FACE, ":)").replace(/[\u201c\u201d]/g, "\"").replace(/\u2019/g, "'").replace(/\u2014/g, "-").replace(/[\u0400-\u04ff]/g, latin).normalize("NFD").replace(/\p{M}/gu, "");
const isPlain = (text) => /^[\x00-\x7f]*$/.test(text);

// ---------- the sentences ----------
const DUTY = box(3); // only reads, so nothing else is asked and the answer is `ready`
const LIST = "Send Dana the list";
const KEY = "Send Dana a key";
const PAPER = "Order new paper for the printer";
const DOORS = "The doors are called \u201cred\u201d, \u201cblue\u201d, \u201cgreen\u201d, \u201cold\u201d, \u201cnew\u201d and \u201cback\u201d";
const SHELVES = "The shelves are one \u2014 two \u2014 three \u2014 four \u2014 five \u2014 six \u2014 seven \u2014 eight \u2014 nine \u2014 ten \u2014 eleven \u2014 twelve \u2014 thirteen";
const GUESTS = "The guests are Zo\u00e9, Ren\u00e9, Andr\u00e9, L\u00e9a, No\u00e9mie, C\u00e9line, H\u00e9l\u00e8ne, J\u00e9r\u00f4me, Fran\u00e7ois, Am\u00e9lie, Ad\u00e8le, \u00c9milie, Agn\u00e8s, B\u00e9a, Th\u00e9o, Cl\u00e9o, L\u00e9o, Chlo\u00e9, \u00c9va, M\u00e9lanie, Val\u00e9rie and Ir\u00e8ne";
const FACES = `The note ends with ${Array(12).fill(FACE).join(" ")}`;
const MANY = `Zo\u00e9 wrote \u201cred\u201d \u2014 not \u201cblue\u201d \u2014 on the caf\u00e9 door \u2014 ${FACE} ${FACE} ${FACE} ${FACE}`;
const MORE = `Then Ren\u00e9 wrote \u201cold\u201d \u2014 and \u201cnew\u201d ${FACE}`;
const INSIDE = `Hang \u201cclosed\u201d \u2014 or \u201cback at 5\u201d \u2014 on Zo\u00e9\u2019s caf\u00e9 door ${FACE} ${FACE} ${FACE} ${FACE}`;
const TEN = "The doors are \u201cred\u201d \u2014 \u201cblue\u201d \u2014 \u201cold\u201d \u2014 or green \u2014 and all are shut";

// ---------- the texts ----------
// A wrong place counted in bytes falls further right than the right one; one counted in whole characters further left.
const shift = { bytes: (text) => Buffer.byteLength(text) - text.length, characters: (text) => [...text].length - text.length };
function landing(text, demand, kind) {
  const at = text.indexOf(demand); const wrong = at + shift[kind](text.slice(0, at));
  if (at < 0 || wrong === at || !/^#+ $/.test(text.slice(0, wrong).split("\n").at(-1))) throw new Error(`the text of this case is not made right: "${demand}" at ${at} would be looked for at ${wrong}, there stands ${JSON.stringify(text.slice(wrong - 5, wrong + 5))}`);
}
const TITLE = "title";
const ORDER = "duty";
const duty = (ref) => { const [occasion, effect] = DUTY.split(/, (.*)/); return entry(ref, "duty", DUTY, { actor: [{ text: "The Archivist", ref: "about" }], trigger: [{ text: occasion, ref }], effect: [{ text: effect, ref }] }); };

// `parts` are the passages in their order: what the node quotes, and TITLE or ORDER. Without an ORDER the gardener gives one in a message before.
// `lands` names the demands whose wrong place falls on a title. `look` says what of the two answers is compared with the card.
function signs({ text, parts, lands, by = "other", look }) {
  for (const [demand, kind] of lands) landing(text, demand, kind);
  if (isPlain(text) || !isPlain(plain(text)) || plain(text).length !== text.length) throw new Error("the plain text is not the same text with plain signs");
  const isAlone = parts.some(([, kind]) => kind === ORDER); const first = isAlone ? 1 : 2; const ref = (index) => `p${index + first}`;
  const answerTo = (w, program, turn) => {
    const reading = [...(isAlone ? [] : [duty("p1")]), ...parts.map(([words, kind], index) => (kind === ORDER ? duty(ref(index)) : entry(ref(index), "context", turn(words))))];
    const say = ({ inputDigest }) => ({ inputDigest, reading, beneficiary: [], goal: [] }); w.say["intent "] = [say, say];
    return w.whole(program, { brief: { messages: [...(isAlone ? [] : [{ by: "gardener", text: `${DUTY}.` }]), { by, text: turn(text) }] } });
  };
  const right = (turn) => parts.flatMap(([words, kind], index) => (kind ? [] : [(by === "other" ? noted : explained)(ref(index), turn(words))]));
  const told = (answer) => notes(answer, "not-ordered", "context");
  const same = (value) => (typeof value === "string" ? plain(value) : Array.isArray(value) ? value.map(same) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([field, one]) => [field, same(one)])) : value);
  // Without `files`: their sums are those of other texts.
  const rest = ({ files: _files, ...answer }) => same(answer);
  return async (program) => {
    const seen = {};
    for (const [name, turn] of [["signs", (one) => one], ["plain", plain]]) await inChain(async (w) => {
      const answer = await answerTo(w, program, turn); seen[name] = answer;
      if (look === TITLE) { const titles = parts.flatMap(([, kind], index) => (kind === TITLE ? [ref(index)] : [])); deepStrictEqual([name, stopped(answer), answer?.questions, told(answer)?.filter((one) => one.for.some((passage) => titles.includes(passage)))], [name, ["ready", NEXT.ready], [], []]); }
      else deepStrictEqual([name, stopped(answer), answer?.questions, told(answer)], [name, ["ready", NEXT.ready], [], right(turn)]);
    })();
    if (look !== TITLE) deepStrictEqual(rest(seen.signs), rest(seen.plain));
  };
}

// First what stands in front, then the demand, then a title with another demand below it. Both ways of the fault show themselves in each.
const before = (front, more) => signs({ text: `${front}.\n\n${LIST}.\n\n## Later\n\n${PAPER}.`, parts: [[front], [LIST], ["Later", TITLE], [PAPER]], lands: [[LIST, "bytes"]], ...more });
// The brief with such signs: one message by the owner.
const OWNERS = { by: "owner", text: `# Doors\n\n${TEN}.\n\n${KEY}.\n\n# Boxes\n\n${DUTY}.`, parts: [["Doors", TITLE], [TEN], [KEY], ["Boxes", TITLE], [DUTY, ORDER]], lands: [[KEY, "bytes"]] };
export const cases = [
  ["A1 the owner: a title, a sentence with ten curly quotes and dashes, a demand, a second title, a duty: the demand is named", signs(OWNERS)],
  ["A2 the same brief: its titles stay titles, no note for them", signs({ ...OWNERS, look: TITLE })],
  ["B1 curly quotes in front of the demand", before(DOORS)],
  ["B2 a long dash in front of the demand", before(SHELVES)],
  ["B3 accented letters in front of the demand", before(GUESTS)],
  ["B4 Cyrillic in front of the demand", before(RUSSIAN)],
  ["B5 emoji in front of the demand", before(FACES)],
  ["B6 all of them in front of two demands", signs({
    text: `${MANY}.\n\n${LIST}.\n\n## Later\n\n${MORE}.\n\n${PAPER}.\n\n## Last\n\n${LIST} again.`,
    parts: [[MANY], [LIST], ["Later", TITLE], [MORE], [PAPER], ["Last", TITLE], [`${LIST} again`]], lands: [[LIST, "bytes"], [PAPER, "bytes"]],
  })],
  ["B7 signs inside the demand itself: its words letter for letter, and the demand behind it is named too", before(INSIDE)],
  ["B8 curly quotes in front of a sentence by the gardener that became no rule", before(DOORS, { by: "gardener" })],
  ["C1 one emoji, then a \"#\" with nothing behind it, then the demand", signs({ text: `The note ends with ${FACE}.\n\n# \n${LIST}.`, parts: [[`The note ends with ${FACE}`], [LIST]], lands: [[LIST, "characters"]] })],
  ["C2 one emoji, then a title and the demand right below it", signs({ text: `The note ends with ${FACE}.\n\n# Wishes\n${LIST}.`, parts: [[`The note ends with ${FACE}`], ["Wishes", TITLE], [LIST]], lands: [] })],
];
