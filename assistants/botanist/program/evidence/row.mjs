// Makes the row of one act from its accepted answers: what it needs, where it takes hold, whether it may, and what it waits for.
import { isRecord, isText } from "../conflict/common.mjs";
import { compare, rowsOf } from "./check.mjs";
import { dutyOf, refuse } from "./common.mjs";
import { points as pointsOf } from "./points.mjs";

const MARKED = ["delete", "send", "publish", "pay"];
const NEEDS_NO_RIGHT = ["answer", "read"];
const NOTHING_COMES_BACK = ["delete", "pay"];
// These rows fill a field of their own and give no need; their question has fixed words.
const FIXED = { actor: ["actor", "Who does it?"], occasion: ["trigger", "When does it happen?"] };

// The answers with their rows. The rows are laid out once more: one that is missing or changed would leave a gap nobody sees.
function answered({ act, points, answer }) {
  const rows = rowsOf(points);
  const { faults, points: answers } = compare(rows, answer, () => true);
  if (faults.length) refuse(`points and answer do not fit: ${faults[0].place}`);
  const contentOf = ({ id, kind, asks, words, answers: offered }) => JSON.stringify([id, kind, asks, words, offered]);
  const wanted = pointsOf(act).map(contentOf);
  if (rows.length !== wanted.length || rows.some((row, index) => contentOf(row) !== wanted[index])) refuse("points: not the rows of this act");
  return rows.map((row, index) => ({ ...answers[index], kind: row.kind, asks: row.asks, words: row.words }));
}

export function row(given) {
  if (!isRecord(given)) refuse("duty, act, points, answer and grants are needed");
  const { act, grants } = given;
  const duty = dutyOf(given.duty);
  if (!isText(act?.id)) refuse("act: the id is missing");
  if (!Array.isArray(grants) || !Array.from(grants).every((grant) => isRecord(grant) && isText(grant.id))) refuse("grants: a list of records with an id is needed");
  const answers = answered(given);
  const one = (kind) => answers.find((answer) => answer.kind === kind);
  const [placeRow, recipientRow, kept] = ["place", "recipient", "kept"].map(one);
  const isOther = act.action === "other";
  // Nobody proves that the earlier version is kept: then overwriting is a deletion.
  const isOverwriting = kept?.by === "nobody";
  const action = isOverwriting ? "delete" : act.action;
  const isMarked = MARKED.includes(action);
  // Something public gets a new version, whether the earlier one is kept or lost.
  const isPublicAgain = Boolean(kept) && act.action === "publish";

  const inDuty = (text) => ({ text, ref: duty.id });
  const proofsOf = ({ proofs }) => proofs.map(({ text, ref }) => ({ text, ref: ref === "duty" ? duty.id : ref }));
  const fieldOf = (texts, kind) => (texts.length ? texts.map(inDuty) : one(kind)?.by === "source" ? proofsOf(one(kind)) : []);

  // Place and recipient are one matter if nobody knows either, or the same proof or provider answers both.
  const isSame = placeRow && recipientRow && placeRow.by === recipientRow.by && (placeRow.by === "nobody"
    || (placeRow.by === "source" && JSON.stringify(placeRow.proofs) === JSON.stringify(recipientRow.proofs))
    || (placeRow.by === "task" && placeRow.provider === recipientRow.provider));
  // Where reading takes hold changes nothing, so a missing place holds nothing up there.
  const isIdle = (answer) => answer.by === "nobody" && (answer.kind === "kept" || (answer.kind === "place" && action === "read"));
  const matters = answers.filter((answer) => !(answer === recipientRow && isSame) && !isIdle(answer));
  const nameOf = ({ kind, words }) => (kind === "place" ? "target" : FIXED[kind]?.[0] ?? words[0] ?? kind);
  const needs = matters.filter(({ kind, by }) => !FIXED[kind] && kind !== "kept" && by !== "duty").map((answer) => ({
    name: nameOf(answer), when: answer.by === "task" ? "runtime" : "design", provider: answer.provider, from: answer.by === "source" ? proofsOf(answer) : [],
  }));

  function placeOf() {
    if (!placeRow || placeRow.by === "nobody") return null;
    if (placeRow.by === "task") return { text: "", ref: "", from: "runtime" };
    if (placeRow.by === "duty") return { ...(act.target.length ? inDuty(act.target[0]) : proofsOf(placeRow)[0]), from: "duty" };
    return placeRow.proofs.length === 1 ? { ...placeRow.proofs[0], from: "source" } : null;
  }
  const place = placeOf();
  const recipients = recipientRow?.by === "source" ? recipientRow.proofs : [];

  // What a right is needed for: {action, texts, where}. A grant has to name one of the texts letter for letter; "where" is asked for.
  function matterOfPlace() {
    // For something marked the words of the sentence are enough only where no source chooses the place.
    const isByWords = !isMarked || !placeRow || placeRow.by === "task";
    return { action, texts: [place?.text, ...(isByWords ? act.target : [])].filter(isText), where: [place?.text, act.target[0]].find(isText) };
  }
  function mattersOfRight() {
    const isPlaceNamed = isOverwriting || !recipients.length || placeRow?.by === "source";
    const list = isPlaceNamed ? [matterOfPlace()] : [];
    // Overwriting something public loses the earlier version and publishes the new one. The place needs a right for each.
    if (isOverwriting && isPublicAgain && (!recipients.length || placeRow?.by === "source")) list.push({ ...matterOfPlace(), action: act.action });
    // Who gets it is a matter of its own if a source says it. Overwriting is about the place, so here the action of the sentence counts.
    if (recipients.length) list.push({ action: act.action, texts: recipients.map(({ text }) => text), where: recipients[0].text });
    return list.filter((one, index) => list.findIndex((other) => JSON.stringify(other) === JSON.stringify(one)) === index);
  }
  // As long as it is open who gets it, no grant can name that.
  const isRecipientOpen = recipientRow?.by === "nobody" || recipients.length > 1;
  const rights = mattersOfRight().map((one) => ({ ...one, grant: isRecipientOpen ? undefined : grants.find((grant) => grant.action === one.action && one.texts.includes(grant.target)) }));
  function rightOf() {
    if (NEEDS_NO_RIGHT.includes(action)) return { scope: "not-needed", grant: [] };
    if (isOther) return { scope: "none", grant: [] };
    if (rights.every(({ grant }) => grant)) return { scope: "granted", grant: [...new Set(rights.map(({ grant }) => grant.id))] };
    // The owner named the target. Where a source says the place or the recipient of something marked, the owner did not name that.
    // Nor did the owner name a deletion that only this program made of "update", or a publication by saying "replace".
    const isFromSource = placeRow?.by === "source" || recipientRow?.by === "source";
    const isSaid = duty.by === "owner" && act.target.length > 0 && !isOverwriting && !isPublicAgain && !(isMarked && isFromSource);
    return { scope: isSaid ? "owner-said" : "none", grant: [] };
  }
  const { scope, grant } = rightOf();

  // A right for a target that only the running task will know. Whoever builds the assistant has to see what it checks then.
  function checksOf() {
    const hasRight = scope === "granted" || scope === "owner-said";
    if (!hasRight || (placeRow?.by !== "task" && recipientRow?.by !== "task")) return [];
    const checks = [`The target is known only at run time. The assistant that is built from this checks at run time that the target fits these words: ${act.target[0] ?? act.effect[0]}`];
    if (NOTHING_COMES_BACK.includes(action)) checks.push("Each time it needs a yes for the exact target, because what is deleted or paid does not come back. A general grant does not replace it.");
    return checks;
  }

  const isDisputed = ({ by, proofs }) => by === "source" && proofs.length > 1;
  function questionOf(answer) {
    const start = answer.words[0] ?? answer.asks;
    if (isDisputed(answer)) return `${start}: the sources say different things. Which holds?`;
    if (FIXED[answer.kind]) return FIXED[answer.kind][1];
    const [first, second] = answer.readings.map((reading) => reading.replace(/\.\s*$/, ""));
    return `${start}: ${first}, or ${second}?`;
  }
  const isOpen = (answer) => answer.by === "nobody" || isDisputed(answer);
  const facts = matters.filter(isOpen);
  const waitsFor = isOther ? [{ name: "effect", question: "What exactly is to happen here?" }] : facts.map((answer) => ({ name: nameOf(answer), question: questionOf(answer) }));
  // Whether it may do it can only be asked when it is known where, and to whom.
  const isWhereKnown = !facts.includes(placeRow) && !facts.includes(recipientRow);
  const lacking = !isOther && scope === "none" && isWhereKnown ? rights.filter(({ grant: found }) => !found) : [];
  // Both rights for the same place are asked for in one question.
  const publishing = isOverwriting && lacking[0]?.action === "delete" ? lacking.find((one) => one.action === "publish" && one.where === lacking[0].where) : undefined;
  function questionOfRight({ action: asked, where }) {
    // Without any words for the place no grant could name it. Then the sentence itself has to be said more clearly.
    if (!where) return { name: "target", question: `The sentence names no place. Where may it ${act.action}?` };
    if (publishing && asked === "delete") return { name: "grant", question: `May it replace ${where}? The earlier version is lost, and the new one is public at once.` };
    if (isOverwriting && asked === "delete") return { name: "grant", question: `Shall it keep the earlier version of ${where}, or may it overwrite it?` };
    return { name: "grant", question: `May it ${asked} ${where}?` };
  }
  waitsFor.push(...lacking.filter((one) => one !== publishing).map(questionOfRight));
  const isForIntent = isOther || lacking.some(({ where }) => !where);
  const isReady = waitsFor.length === 0 && scope !== "none";
  const state = answers.some(isDisputed) ? "blocked" : isReady ? "ready" : "waiting";
  return {
    id: `${duty.id}.${act.id}`, serves: duty.id, kind: "duty", under: duty.under,
    actor: fieldOf(act.actor, "actor"), trigger: fieldOf(act.trigger, "occasion"), effect: act.effect.map(inDuty), action, target: act.target.map(inDuty),
    place, needs, grant, scope, marked: isMarked, atRunTime: checksOf(), state, waitsFor,
    owner: isReady ? "" : "gardener", resumeAt: isReady ? "" : isForIntent ? "intent" : facts.length ? "evidence" : "grant",
  };
}
