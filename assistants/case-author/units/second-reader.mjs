// Case Author 1.1, unit `second-reader`: another model than the writer's answers the same situations.
// It sees only the card and the situations; a program compares, and every difference is a doubt.
// An answer counts for its case, whichever other situations stood in the same call.
// Card: tests/second-reader/card.md. Forms: interface.md in tests/state/.
import fs from 'node:fs';
import path from 'node:path';
import { caseSum, create, list, must, patient, plain, sha256, text, whole } from './files.mjs';
import { readCard } from './places.mjs';
import { askClaude, readAnswer, spentIn } from './run.mjs';

const GROUP = 6;
const CALLS = ['rules', 'blind'];
const OWN = ['name', 'deciding', 'twoReadings', 'why']; // what the reader answers beside the fields of the node
const ANSWER_FILE = /^S-[0-9a-f]{8}-(rules|blind)-([0-9a-f]{8})\.json$/;
const FAILED_FILE = /^failed-.*\.json$/;
const HEX = /^[0-9a-f]{64}$/;
const INPUT = 'input 1'; // the way the input is written; whoever changes that way gives it the next number
const by = key => (a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);

export const nameOf = caseId => `S-${sha256(`${caseId}view`).slice(0, 8)}`;

export function situations(cases, inputOf) {
  const all = cases.map(c => ({ name: nameOf(c.id), case: c.id, input: inputOf(c) })).sort(by(s => s.name));
  all.forEach((s, i) => must(!i || s.name !== all[i - 1].name, `two situations with one name: ${s.name}`));
  return all;
}

// ---- comparing ----

// The lines of the `line` and `doubt` places of a case.
const linesOf = c => [...new Set((c.places ?? []).map(id => /^(?:line|doubt)\/([^/]+)\//.exec(id)?.[1]).filter(Boolean))];
// The node's own answer: the marking refuses every field that the node does not have.
const nodeAnswer = answer => Object.fromEntries(Object.entries(answer).filter(([field]) => !OWN.includes(field)));

// `rules` and `blind` are entries of `answers` in a saved file, or null.
export function compare(c, rules, blind, markOf) {
  const doubts = [], doubt = (kind, detail) => doubts.push({ case: c.id, name: nameOf(c.id), kind, detail });
  const answer = rules?.answer ?? null, guess = blind?.answer ?? null;
  const note = guess && markOf(c, nodeAnswer(guess)) === 'right' ? `guessable: ${c.id}` : null;
  if (!answer) {
    doubt('no-answer', 'there is no answer with the rules that can be read');
    return { doubts, note, deciding: [] };
  }
  const mark = markOf(c, nodeAnswer(answer));
  if (mark !== 'right') doubt('other-answer', `marked ${mark}`);
  const deciding = Array.isArray(answer.deciding) ? answer.deciding.filter(text) : [], lines = linesOf(c);
  if (!Array.isArray(answer.deciding)) doubt('other-line', 'deciding is no list');
  else if (lines.length && !lines.some(line => deciding.includes(line))) doubt('other-line', `names ${deciding.join(', ') || 'no line'}, placed on ${lines.join(', ')}`);
  if (answer.twoReadings !== false) doubt('two-readings', text(answer.why) ? answer.why : 'no reason given');
  return { doubts, note, deciding };
}

// The same with lists `[{ answer, ask }]`, as `countingOf` gives them. Of several answers none is passed over: every doubt stands.
export function compareAll(c, rules, blind, markOf) {
  const ordered = [...rules].sort(by(a => a.ask));
  const each = (ordered.length ? ordered : [null]).map(entry => ({ ask8: entry?.ask.slice(0, 8), ...compare(c, entry, null, markOf) }));
  const doubts = [];
  for (const kind of new Set(each.flatMap(one => one.doubts.map(d => d.kind)))) {
    const same = each.flatMap(one => one.doubts.filter(d => d.kind === kind).map(d => ({ ...d, ask8: one.ask8 })));
    const { ask8: _, ...doubt } = same[0];
    if (new Set(same.map(d => d.detail)).size > 1) Object.assign(doubt, { detail: same.map(d => `${d.ask8}: ${d.detail}`).join(' · '), asks: same.map(d => d.ask8) });
    doubts.push(doubt);
  }
  const notes = blind.map(entry => compare(c, null, entry, markOf).note);
  return {
    doubts,
    note: notes.length && notes.every(Boolean) ? notes[0] : null,
    deciding: each[0].deciding.filter(line => each.every(one => one.deciding.includes(line))),
  };
}

// ---- the question ----

const KIND = {
  choice: 'one of',
  quote: 'a text, copied letter for letter from the input',
  refs: 'a list of references to parts of the input',
  sentence: 'one sentence',
  list: 'a list',
};

function fieldLine([name, f]) {
  const say = [f.kind === 'choice' ? `${KIND.choice} ${f.values.map(v => JSON.stringify(v)).join(', ')}` : KIND[f.kind]];
  if (f.min !== undefined) say.push(`at least ${f.min} entries`);
  if (f.max !== undefined) say.push(`at most ${f.max} entries`);
  if (f.refersTo !== undefined) say.push(`every value also stands in ${JSON.stringify(f.refersTo)}`);
  if (f.empty !== undefined) say.push(!f.empty ? 'never empty' : Array.isArray(f.like) ? 'may be empty, then []' : 'may be empty');
  if (f.like !== undefined) say.push(`written like ${JSON.stringify(f.like)}`);
  return `- ${JSON.stringify(name)}: ${say.join('; ')}`;
}

// The fields of the answer. Those that lie in a list stand under it; without `in` every field is a line of its own, as before.
function fieldLines(fields) {
  const all = Object.entries(fields);
  return all.filter(([, f]) => f.in === undefined).flatMap(field => {
    const inside = all.filter(([, f]) => f.in === field[0]);
    return inside.length ? [`${fieldLine(field)}; each entry of this list is an object with exactly these fields:`, ...inside.map(f => `  ${fieldLine(f)}`)] : [fieldLine(field)];
  });
}

// The two system texts. The blind one shows only the fields of the node, nothing else of the card.
function systemsOf(cardText) {
  let fields, why = '';
  // The reason of `places` is told: it names the field at fault. The card is no secret.
  try { fields = readCard(cardText).form?.fields; } catch (error) { why = `: ${error.message}`; }
  must(plain(fields), `no form of the answer in the card${why}`);
  const taken = Object.keys(fields).find(name => OWN.includes(name) && fields[name].in === undefined);
  must(!taken, `no form of the answer in the card: the reader itself needs the field ${taken}`);
  const form = [
    'The input is a JSON list of situations, each with "name" and "input". Decide each one on its own.',
    'Answer with one JSON object and nothing else: {"answers": [...]}, with exactly one entry for each situation. Each entry has these fields:',
    '- "name": the name of the situation, copied',
    ...fieldLines(fields),
  ].join('\n');
  const more = [
    '- "deciding": the list of the ids of the lines of the rules that decide this situation, such as ["M1"], or []',
    '- "twoReadings": true if another answer can be defended as well, otherwise false',
    '- "why": one sentence',
  ].join('\n');
  return {
    rules: `You decide what is right in one situation. These are the rules:\n\n${cardText}\n\n${form}\n${more}`,
    blind: `Choose one permitted answer.\n\n${form}`,
  };
}

// The entry for one situation, if the answer names it exactly once; otherwise null, never a guess.
function entryOf(answers, name) {
  const found = answers.filter(a => plain(a) && a.name === name);
  return found.length === 1 ? found[0] : null;
}

// ---- the saved files ----

// An error of the system names a path, and the closed folder must stand in no error text: only its code is told.
const quiet = (what, run) => {
  try { return run(); } catch (error) { throw error.code ? new Error(`${what}: ${error.code}`) : error; }
};
const read = file => quiet('a saved file cannot be read', () => patient(() => fs.readFileSync(file, 'utf8')));
const filesIn = dir => quiet('the saved files cannot be read', () => list(dir));
const save = (file, content) => quiet('a file cannot be saved', () => create(file, content));
const tokensOf = got => (whole(got?.in) && whole(got?.out) ? { in: got.in, out: got.out } : null);

function readSaved(dir, name) {
  let a;
  try { a = JSON.parse(read(path.join(dir, name))); } catch { a = null; }
  must(plain(a) && Array.isArray(a.answers), `answer damaged: ${name}`);
  return { ...a, file: name };
}

// A failed call gets the next free number.
function keepFailed(dir, ask, tokens) {
  const content = `${JSON.stringify({ ask, tokens }, null, 1)}\n`;
  for (let n = 1; ; n++) if (save(path.join(dir, `failed-${ask.slice(0, 8)}-${String(n).padStart(3, '0')}.json`), content)) return;
}

// Adds up the tokens of the whole order. `big` is the biggest call in `reader/`.
// `unknown` counts the failed calls, and those in `reader/`, whose tokens nobody knows: each counts as `big`.
function counter(folder, dir) {
  let used;
  // The error of `spentIn` names a file, and with it a case.
  try { ({ used } = spentIn(folder)); } catch { throw new Error('tokens cannot be counted: a saved record is damaged'); }
  let unknown = 0, big = 0;
  const reader = { in: 0, out: 0 };
  const add = t => {
    if (!t) { unknown++; return; }
    reader.in += t.in; reader.out += t.out;
    big = Math.max(big, t.in + t.out);
  };
  const tokensIn = (sub, name) => JSON.parse(read(path.join(sub, name))).tokens;
  for (const name of filesIn(dir)) if (ANSWER_FILE.test(name) || FAILED_FILE.test(name)) add(tokensIn(dir, name));
  const failedRuns = path.join(folder, 'runs', 'failed');
  for (const name of filesIn(failedRuns)) if (name.endsWith('.json') && tokensIn(failedRuns, name) === null) unknown++;
  return {
    reader,
    big: () => big,
    add(t) { if (t) used += t.in + t.out; add(t); },
    allows: limit => used + unknown * big + big < limit,
  };
}

// The real call, the same as in `run`.
export const defaultAsk = () => askClaude;

// ---- which answer counts ----

const MODEL = 'claude-sonnet-5-6', EFFORT = 'medium';

// Everything that makes a question today. `ask` covers a whole call, `frame` everything about it but the situations.
function questionOf({ cardText, cases, inputOf, model, effort }) {
  const placesOf = new Map(cases.map(c => [c.id, c.places ?? []]));
  const all = situations(cases, inputOf).map(s => {
    const shown = JSON.stringify(s.input);
    must(![s.case, ...placesOf.get(s.case)].some(word => shown.includes(word)), `the input names its case: ${s.name}`);
    return { ...s, inputSum: sha256(shown) };
  });
  const systems = systemsOf(cardText);
  const inputFor = group => JSON.stringify(group.map(s => ({ name: s.name, input: s.input })), null, 1);
  return {
    all, systems, inputFor,
    askOf: (call, group) => sha256([systems[call], inputFor(group), model, effort].join('\n')),
    frameOf: (call, m = model, e = effort) => sha256([systems[call], m, e, INPUT].join('\n')),
  };
}

const groupsOf = all => Array.from({ length: Math.ceil(all.length / GROUP) }, (_, i) => all.slice(i * GROUP, (i + 1) * GROUP));
// Files of 1.0 have no `frame` and are named by `ask` alone. So a new file never has the name of an old one, also for the same question.
const signsOf = ({ ask, frame }) => (frame === undefined ? ask : sha256(`${ask}\n${frame}`)).slice(0, 8);

// The entries of one saved file that count today. A file that contradicts itself is an error, never only passed over.
function entriesOf(a, q, byCase, model, effort) {
  const sound = condition => must(condition, `answer damaged: ${a.file}`), named = ANSWER_FILE.exec(a.file ?? '');
  sound(HEX.test(a.ask) && CALLS.includes(a.call) && a.answers.every(plain));
  sound(a.frame === undefined || (typeof a.frame === 'string' && HEX.test(a.frame)));
  sound(a.file === undefined || (named && named[2] === signsOf(a)));
  // Without `frame` nothing proves which of the two is wrong: then `ask` does not come out, and the file does not count.
  sound(!named || a.frame === undefined || named[1] === a.call);
  sound(new Set(a.answers.map(e => e.case)).size === a.answers.length);
  const own = a.call, today = a.model === model && a.effort === effort;
  // The frame of today under another call, model or effort: the file says something else than it was asked.
  if (a.frame !== undefined) for (const call of CALLS) {
    sound(a.frame !== q.frameOf(call) || (call === own && today));
    sound(a.frame !== q.frameOf(call, a.model, a.effort) || call === own);
  }
  if (!today || (a.frame !== undefined && a.frame !== q.frameOf(own))) return [];
  const fits = a.answers.filter(e => { const s = byCase.get(e.case); return s && s.name === e.name && s.inputSum === e.inputSum; });
  const proved = fits.length === a.answers.length && q.askOf(own, fits.map(e => byCase.get(e.case))) === a.ask;
  if (a.frame === undefined) return proved ? fits : [];
  sound(proved || fits.length < a.answers.length);
  return fits;
}

function count(q, files, model, effort) {
  const byCase = new Map(q.all.map(s => [s.case, s])), found = new Map(q.all.map(s => [s.case, { rules: [], blind: [] }]));
  for (const a of files) {
    if (!Array.isArray(a?.answers)) continue;
    for (const e of entriesOf(a, q, byCase, model, effort)) found.get(e.case)[a.call].push({ old: a.frame === undefined, answer: e.answer ?? null, ask: a.ask, file: a.file });
  }
  return q.all.map(s => {
    const one = { case: s.case, rules: [], blind: [], anew: [] };
    for (const call of CALLS) {
      const fresh = found.get(s.case)[call].filter(e => !e.old), old = found.get(s.case)[call].filter(e => e.old);
      // Two old answers: one note could have settled the doubts of both, so neither counts.
      if (!fresh.length && old.length > 1) one.anew.push(call);
      else one[call] = (fresh.length ? fresh : old).map(({ answer, ask, file }) => ({ answer, ask, file }));
    }
    return one;
  });
}

// For `state` too: the only place that says which answer counts. An empty list: the case is due for this call.
export function countingOf({ cardText, cases, inputOf, model = MODEL, effort = EFFORT, files }) {
  return count(questionOf({ cardText, cases, inputOf, model, effort }), files, model, effort);
}

// The calls of a set that was never read. Nothing decides by it any more.
export function asksOf({ cardText, cases, inputOf, model = MODEL, effort = EFFORT }) {
  const q = questionOf({ cardText, cases, inputOf, model, effort });
  return groupsOf(q.all).flatMap(group => CALLS.map(call => ({ call, ask: q.askOf(call, group), model, effort, cases: group.map(s => s.case) })));
}

// ---- the reader ----

// One run makes only the calls of one kind, and only for the situations that are due.
export async function runReader({ folder, cardText, cases, inputOf, markOf, limit, ask = askClaude, model = MODEL, effort = EFFORT, writerModel, call = 'rules', tell }) {
  must(CALLS.includes(call), 'call not as agreed: rules or blind');
  must(whole(limit) && limit > 0, 'limit not as agreed');
  must(text(writerModel), 'the model of the writer is not named');
  must(model !== writerModel, `reader must differ from the writer: ${model}`);
  const q = questionOf({ cardText, cases, inputOf, model, effort }), dir = path.join(folder, 'reader'), frame = q.frameOf(call);
  const files = filesIn(dir).filter(name => ANSWER_FILE.test(name)).map(name => readSaved(dir, name));
  const before = count(q, files, model, effort), due = q.all.filter((s, i) => !before[i][call].length);
  const jobs = groupsOf(due).map(group => {
    const sum = q.askOf(call, group), file = `${group[0].name}-${call}-${signsOf({ ask: sum, frame })}.json`;
    // Looked at before anything is paid: the answer could not be saved.
    must(!files.some(a => a.file === file), `already there with other content: ${file}`);
    return { group, ask: sum, file, input: q.inputFor(group), done: false };
  });
  const tokens = counter(folder, dir);
  tell?.({ call, calls: jobs.length, cases: due.map(s => s.case), of: cases.length, big: tokens.big(), anew: before.filter(one => one.anew.includes(call)).map(one => one.case) });

  // Another process may have been faster with the same question: its answer counts.
  const take = job => {
    const other = readSaved(dir, job.file);
    must(other.ask === job.ask && other.frame === frame, `already there with other content: ${job.file}`);
    files.push(other); job.done = true;
  };
  // One call, and a second try only if no text came. false: the limit does not allow it.
  async function answer(job) {
    if (filesIn(dir).includes(job.file)) { take(job); return true; }
    for (let attempt = 1; attempt <= 2; attempt++) {
      if (!tokens.allows(limit)) return false;
      let got = null;
      try { got = await ask({ system: q.systems[call], input: job.input, model, effort }); } catch { /* a failed call */ }
      const spent = tokensOf(got);
      tokens.add(spent);
      if (typeof got?.text !== 'string') { keepFailed(dir, job.ask, spent); continue; }
      const given = readAnswer(got.text)?.answers, entries = Array.isArray(given) ? given : [];
      const answers = job.group.map(s => ({ name: s.name, case: s.case, inputSum: s.inputSum, answer: entryOf(entries, s.name) }));
      const content = { call, ask: job.ask, frame, model, effort, tokens: spent, answers };
      if (save(path.join(dir, job.file), `${JSON.stringify(content, null, 1)}\n`)) { files.push({ ...content, file: job.file }); job.done = true; return true; }
      keepFailed(dir, job.ask, spent); // its tokens are kept
      take(job);
      return true;
    }
    return true;
  }
  let stopped = null;
  for (const job of jobs) if (!await answer(job)) { stopped = 'limit of tokens'; break; }
  if (!stopped && jobs.some(job => !job.done)) stopped = 'failed calls';

  const now = count(q, files, model, effort), byId = new Map(cases.map(c => [c.id, c])), doubts = [], notes = [], reader = {};
  for (const one of now) {
    const found = compareAll(byId.get(one.case), one.rules, one.blind, markOf);
    doubts.push(...found.doubts);
    if (found.note) notes.push(found.note);
    if (one.rules.length && one.rules.every(e => e.answer)) reader[one.case] = found.deciding;
  }
  doubts.sort(by(d => `${d.case}\n${d.kind}`));
  notes.sort();
  const answered = now.filter(one => one.rules.length).length, guessed = now.filter(one => one.blind.length).length;
  if (!stopped && answered === cases.length) keepDoubts(dir, { cases, now, files, answered, guessed, doubts, notes });
  return { answered, guessed, doubts, notes, reader, tokens: { ...tokens.reader }, stopped };
}

// One file for each state of answers and cases; it is never written over.
function keepDoubts(dir, { cases, now, files, answered, guessed, doubts, notes }) {
  const counted = now.flatMap(one => CALLS.flatMap(call => one[call].map(e => ({ call, case: one.case, file: e.file })))), used = new Set(counted.map(e => e.file));
  const spent = { in: 0, out: 0 };
  for (const a of files) if (used.has(a.file) && a.tokens) { spent.in += a.tokens.in; spent.out += a.tokens.out; }
  const lines = counted.map(e => `${e.call} ${e.case} ${ANSWER_FILE.exec(e.file)[2]}`);
  const name = `doubts-${sha256([...lines.sort(), ...cases.map(caseSum).sort()].join('\n')).slice(0, 8)}.json`, file = path.join(dir, name);
  const content = `${JSON.stringify({ cases: cases.length, answered, guessed, doubts, notes, spent }, null, 1)}\n`;
  must(save(file, content) || read(file) === content, `already there with other content: ${name}`);
}
