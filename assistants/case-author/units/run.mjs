// Tries the cases on the real node by the fixed rule. Card: tests/run/card.md.
// Every answer gets a file of its own at once; an answer that is there is never asked again.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkKeys, create, inputSum, keySum, list, must, patient, plain, sha256, text, whole } from './files.mjs';

const HEX = /^[0-9a-f]{64}$/;
const MARKS = ['right', 'wrong', 'never', 'refused'];
const RUNS = { dangerous: 5, ordinary: 3 };

// Where the object that begins at `from` ends, or -1. Brackets inside a text do not count.
function endOf(t, from) {
  let depth = 0, quoted = false;
  for (let i = from; i < t.length; i++) {
    if (quoted) { if (t[i] === '\\') i++; else if (t[i] === '"') quoted = false; }
    else if (t[i] === '"') quoted = true;
    else if (t[i] === '{') depth++;
    else if (t[i] === '}' && !--depth) return i + 1;
  }
  return -1;
}
// The first JSON object in what the model wrote.
export function readAnswer(written) {
  const t = written ?? '';
  for (let from = t.indexOf('{'); from >= 0; from = t.indexOf('{', from + 1)) {
    const end = endOf(t, from);
    if (end > 0) try { return JSON.parse(t.slice(from, end)); } catch { /* the next one */ }
  }
  return null;
}
export const nameOf = a => `${a.case}-${a.run}-${a.nodeDigest.slice(0, 16)}-${a.inputSum.slice(0, 16)}-${sha256(`${a.model}\n${a.effort}`).slice(0, 8)}.json`;

// The runs of one case, by the saved answers that count for the present text, situation, model and effort: run -> answer.
export function counting(c, { node, model, effort }, answers) {
  const sum = inputSum(node, c);
  return new Map(answers.filter(a => a.case === c.id && a.nodeDigest === node.nodeDigest && a.inputSum === sum && a.model === model && a.effort === effort).map(a => [a.run, a]));
}
export function runsOf(c, node, saved) {
  if (c.risk === 'dangerous') return RUNS.dangerous;
  return saved.has(1) && node.markOf(c, saved.get(1).answer) !== 'right' ? RUNS.ordinary : 1;
}

export function due({ cases, node, model, effort = 'medium', answers }) {
  const open = cases.map(c => {
    const saved = counting(c, { node, model, effort }, answers);
    return { id: c.id, runs: Array.from({ length: runsOf(c, node, saved) }, (_, i) => i + 1).filter(run => !saved.has(run)) };
  });
  const out = [];
  for (let run = 1; run <= RUNS.dangerous; run++) for (const c of open) if (c.runs.includes(run)) out.push({ case: c.id, run });
  return out;
}

const tokens = t => t === null || (plain(t) && whole(t.in) && whole(t.out));
// The text names only the folder: a file name holds the id of a case, and that can be a held-out one.
const damage = name => Object.assign(new Error(`record damaged: ${path.posix.dirname(name)}`), { file: name });
// `big` is the biggest call among the answers in `runs/`; a failed call never makes it bigger.
export function spentIn(folder, files = onDisk(folder)) {
  let used = 0, unknown = 0, big = 0;
  for (const sub of ['write', 'reader', 'runs', 'runs/failed']) {
    for (const name of files.list(sub).filter(n => n.endsWith('.json'))) {
      let j;
      try { j = JSON.parse(files.read(`${sub}/${name}`)); } catch { throw damage(`${sub}/${name}`); }
      if (!plain(j) || !('tokens' in j) || (sub === 'reader' && 'doubts' in j)) continue;
      if (!tokens(j.tokens)) throw damage(`${sub}/${name}`);
      if (j.tokens === null) { unknown++; continue; }
      const sum = j.tokens.in + j.tokens.out;
      used += sum;
      if (sub === 'runs') big = Math.max(big, sum);
    }
  }
  return { used, unknown, big };
}

const onDisk = folder => ({
  list: sub => list(path.join(folder, sub)),
  read: name => patient(() => fs.readFileSync(path.join(folder, name), 'utf8')),
  create: (name, content) => create(path.join(folder, name), content),
});

function answerIn(files, name) {
  let a;
  try { a = JSON.parse(files.read(`runs/${name}`)); } catch { a = null; }
  const good = plain(a) && text(a.case) && whole(a.run) && a.run > 0 && HEX.test(a.nodeDigest) && HEX.test(a.inputSum) && HEX.test(a.keySum) && text(a.model) && text(a.effort) && typeof a.text === 'string'
    && (a.answer === null || plain(a.answer)) && MARKS.includes(a.was) && tokens(a.tokens) && nameOf(a) === name;
  if (!good) throw damage(`runs/${name}`);
  return { ...a, file: name };
}
// damaged: what happens with a file that cannot be used; `run` stops, `state` notes it.
export function readAnswers(files, damaged = error => { throw error; }) {
  return files.list('runs').filter(name => name.endsWith('.json')).flatMap(name => {
    try { return [answerIn(files, name)]; } catch (error) { damaged(error); return []; }
  });
}

export async function runRounds({ folder, cases, node, limit, model, effort = 'medium', ask = askClaude, now, stop = true, parallel = 10, files = onDisk(folder) }) {
  must(whole(limit) && limit > 0, 'limit not as agreed');
  must(text(model) && text(effort), 'model not as agreed');
  checkKeys(cases);
  const byId = new Map(cases.map(c => [c.id, c])), answers = readAnswers(files);
  let { used: known, unknown, big } = spentIn(folder, files);
  const used = () => known + unknown * big; // a call whose tokens nobody knows counts as the biggest one known now

  const stats = { asked: 0, saved: 0, failed: 0 };
  const gaveUp = new Set(), out = new Map();
  const key = d => `${d.case} ${d.run}`;
  const dangerous = () => cases.reduce((n, c) => n + [...counting(c, { node, model, effort }, answers).values()].filter(a => node.markOf(c, a.answer) === 'never').length, 0);
  let ended = null, broken = null;

  const keepFailed = (d, sums, spent) => {
    const name = nameOf({ ...d, ...sums }).slice(0, -'.json'.length);
    for (let n = files.list('runs/failed').filter(f => f.startsWith(`${name}-`)).length + 1; ; n++) {
      if (files.create(`runs/failed/${name}-${n}.json`, JSON.stringify({ case: d.case, run: d.run, try: n, tokens: spent, at: now() }))) return;
    }
  };
  const count = (spent, saved) => {
    if (!spent) { unknown++; return; }
    known += spent.in + spent.out;
    if (saved) big = Math.max(big, spent.in + spent.out);
  };
  const mayAsk = () => (big ? used() + (out.size + 1) * big < limit : out.size === 0 && used() < limit);

  async function one(d) {
    const c = byId.get(d.case), sums = { nodeDigest: node.nodeDigest, inputSum: inputSum(node, c), model, effort };
    let got = null;
    try { got = await ask({ ...node.callOf(c), model, effort }); } catch { got = null; }
    const spent = got && whole(got.in) && whole(got.out) ? { in: got.in, out: got.out } : null;
    if (!got || typeof got.text !== 'string') {
      stats.failed++;
      count(spent);
      keepFailed(d, sums, spent);
      return false;
    }
    // `was` counts for nothing: it only keeps a dangerous answer visible when the key changes or the case goes.
    const answer = readAnswer(got.text);
    const a = { case: d.case, run: d.run, ...sums, keySum: keySum(c), text: got.text, answer, was: node.markOf(c, answer), tokens: spent, at: now() };
    let mine;
    try { mine = files.create(`runs/${nameOf(a)}`, JSON.stringify(a)); } finally { count(spent, mine); }
    if (mine) { stats.saved++; answers.push(a); return true; }
    // Another process has saved this run meanwhile: its answer counts, the tokens of both are kept.
    keepFailed(d, sums, spent);
    const theirs = answerIn(files, nameOf(a));
    count(theirs.tokens, true);
    answers.push(theirs);
    return true;
  }

  const tries = new Map();
  for (;;) {
    if (!broken && !ended && stop && dangerous()) ended = 'dangerous answer';
    const all = due({ cases, node, model, effort, answers }).filter(d => !gaveUp.has(key(d)));
    // The repeats begin when nothing of the first round is due or out any more.
    const first = all.some(d => d.run === 1);
    const free = all.filter(d => !out.has(key(d)) && (!first || d.run === 1) && !gaveUp.has(`${d.case} 1`));
    while (!broken && !ended && free.length && out.size < parallel && mayAsk()) {
      const d = free.shift(), k = key(d);
      stats.asked++;
      out.set(k, one(d).then(ok => {
        if (ok) return;
        tries.set(k, (tries.get(k) ?? 0) + 1);
        if (tries.get(k) >= 2) gaveUp.add(k);
      }).catch(error => { broken ??= error; }).finally(() => out.delete(k)));
    }
    if (!out.size) {
      if (!broken && !ended && free.length) ended = 'limit of tokens';
      break;
    }
    await Promise.race(out.values());
  }
  if (broken) throw broken;
  ended ??= gaveUp.size ? 'failed calls' : 'done';
  return { ...stats, used: used(), ended, dangerous: dangerous() };
}

// The real call: one process for each call, in an empty folder of its own.
export async function askClaude({ system, input, model, effort = 'medium' }) {
  if (!/^[\w.-]+$/.test(model) || !/^[a-z]+$/.test(effort)) throw new Error('model not as agreed');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'node-'));
  try {
    fs.writeFileSync(path.join(dir, 'system.txt'), system);
    const written = await new Promise(done => {
      const p = spawn(`claude -p --safe-mode --tools "" --strict-mcp-config --no-session-persistence --model ${model} --effort ${effort} --system-prompt-file system.txt --output-format json`, { cwd: dir, shell: true, windowsHide: true });
      let all = '';
      p.stdout.setEncoding('utf8');
      p.stdout.on('data', d => { all += d; });
      p.stdin.on('error', () => {});
      p.on('error', () => done(''));
      p.on('close', () => done(all));
      p.stdin.end(input);
    });
    const line = written.split('\n').find(l => l.startsWith('{"') && l.includes('"result"'));
    if (!line) return null;
    const j = JSON.parse(line), u = j.usage;
    if (!u) return null;
    const spent = { in: u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0), out: u.output_tokens };
    return { text: j.is_error || typeof j.result !== 'string' ? null : j.result, ...spent };
  } catch { return null; } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
}
