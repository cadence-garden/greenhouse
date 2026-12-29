// Makes the messages of the new brief: what nobody has read yet, what is still undecided, then the answers, one message for each giver.
// The words go in letter for letter. "split" of "intent" is asked whether it reads them as they are meant.
import { split } from "../intent/index.mjs";
import { refuse } from "./common.mjs";

const passagesOf = (message) => { try { return split([message]); } catch { return []; } };

function withdrawal(asked, by, { id, kind, words }) {
  const [open, close] = words.includes('"') ? ["«", "»"] : ['"', '"'];
  const text = `The ${kind} ${open}${words}${close} is withdrawn.`;
  if (passagesOf({ by, text }).length !== 1) refuse(`answers: ${asked.id}: ${id} cannot be withdrawn by its words, they are more than one sentence`);
  return text;
}

// A sentence nobody has decided goes in once more, under the same headings and by the one who said it. If a part of it became a rule already,
// only the undecided words go in: the rest would become a second rule of the same content.
export function repeated(asked, rule) {
  const { text, parts, isPartOfRule } = rule;
  if (!isPartOfRule) return [messageOf(asked, rule, text)];
  const own = parts.filter(({ question }) => question === asked.question);
  if (!own.length) refuse(`answers: ${asked.id}: this sentence cannot be asked again as it stands; answer it`);
  return own.map(({ words }) => messageOf(asked, rule, words));
}

function messageOf(asked, { by, under }, said) {
  const message = { by, text: [...under.map((above, index) => `${"#".repeat(index + 1)} ${above}`), said].join("\n\n") };
  const passages = passagesOf(message);
  if (passages.length !== under.length + 1 || passages.some((one, index) => one.text !== [...under, said][index] || one.under.length !== index)) refuse(`answers: ${asked.id}: this sentence cannot be asked again as it stands; answer it`);
  return message;
}

function limitsOf(asked, by) {
  const message = { by, text: `# Never\n\n${asked.texts.map((text) => `- ${text}`).join("\n")}` };
  if (JSON.stringify(passagesOf(message).map(({ text }) => text)) !== JSON.stringify(["Never", ...asked.texts])) refuse(`answers: ${asked.id}: a limit of the job is no single sentence; say it as a sentence`);
  return message;
}

export function messagesOf({ entries, ruleOf, before }) {
  const messages = [...before];
  const parts = new Map(); // giver -> the paragraphs of the one message
  const withdrawn = new Set();
  const alone = [];
  const again = new Set(); // the undecided sentences that go in already
  const repeat = (id, message) => {
    const key = JSON.stringify([id, message]);
    if (!again.has(key)) messages.push(message);
    again.add(key);
  };
  for (const { asked, kind, entry, rules, by } of entries) {
    if (kind === "open" && asked.from === "intent") for (const id of asked.for) for (const message of repeated(asked, ruleOf(id))) repeat(id, message);
    if (kind === "assistant-too") alone.push(limitsOf(asked, by));
    const paragraphs = [];
    for (const id of rules) {
      const rule = ruleOf(id);
      // An undecided sentence is in no record that goes on. Not to repeat it is enough.
      if (rule.kind !== "undecided" && !withdrawn.has(id)) paragraphs.push(withdrawal(asked, by, rule));
      withdrawn.add(id);
    }
    if (kind === "sentence") paragraphs.push(...entry.texts);
    if (paragraphs.length) parts.set(by, [...(parts.get(by) ?? []), ...paragraphs]);
  }
  return [...messages, ...[...parts].map(([by, paragraphs]) => ({ by, text: paragraphs.join("\n\n") })), ...alone];
}
