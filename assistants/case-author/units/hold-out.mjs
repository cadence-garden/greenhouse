// Draws the held-out part and makes the copy for the builder. Card: tests/hold-out/card.md.
// No answer and no error text names a held-out case or the closed folder.
import { randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { checkCases, create, flushed, inside, list, must, patient, plain, real, sha256, text, whole } from './files.mjs';
import { leaks } from './leaks.mjs';

const ONE_LINE = 'import { readFileSync } from "node:fs"; export default JSON.parse(readFileSync(new URL("cases.json", import.meta.url), "utf8"));\n';
const number = n => String(n).padStart(3, '0');
// An error of the system names a path, and the closed folder must stand in no error text: only its code is told.
const quiet = (what, run) => {
  try { return run(); } catch (error) { throw error.code ? new Error(`${what}: ${error.code}`) : error; }
};
export const linesOf = c => [...new Set(c.places.map(p => /^(?:line|doubt)\/([^/]+)\//.exec(p)?.[1]).filter(Boolean))];

// The calculation alone. Whatever was in an earlier draw and is not held out stays open for ever.
export function chooseHeld({ cases, word, before }) {
  checkCases(cases);
  const byId = new Map(cases.map(c => [c.id, c]));
  const old = before ?? { cases: [], held: [], used: [], owed: 0 };
  const known = new Set([...old.cases, ...old.used.map(u => u.case), ...(old.gone ?? [])]);
  const held = new Set(old.held.filter(id => byId.has(id)));
  const came = held.size; // with what is owed, the number that is wanted at least

  const groups = new Map();
  for (const c of cases) {
    const key = c.pair === null ? `alone ${c.id}` : `pair ${c.pair}`;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  const fresh = [];
  for (const group of groups.values()) {
    // One half was open once: the pair is open. Otherwise a new half goes to the side of the old one.
    if (group.some(c => known.has(c.id) && !held.has(c.id))) group.forEach(c => held.delete(c.id));
    else if (group.some(c => held.has(c.id))) group.forEach(c => held.add(c.id));
    else fresh.push(group);
  }
  const lost = old.held.filter(id => byId.has(id) && !held.has(id)).length, start = held.size;
  const all = [...new Set(cases.flatMap(linesOf))].sort();
  const uncovered = () => all.filter(line => !cases.some(c => !held.has(c.id) && linesOf(c).includes(line)));

  const wanted = Math.max(Math.floor((cases.length * 4 + 5) / 10), came + old.owed);
  const rank = group => sha256(`${word}\n${group.map(c => c.id).sort().join('\n')}`);
  for (const group of fresh.map(g => [rank(g), g]).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, g]) => g)) {
    if (held.size + group.length > wanted) continue;
    const bare = uncovered().length;
    group.forEach(c => held.add(c.id));
    if (uncovered().length > bare) group.forEach(c => held.delete(c.id));
  }
  return { held: [...held].sort(), wanted, owed: Math.max(0, old.owed + lost - (held.size - start)), uncovered: uncovered() };
}

const json = (file, missing, broken) => {
  let raw;
  try { raw = patient(() => fs.readFileSync(file, 'utf8')); } catch (error) { throw new Error(error.code === 'ENOENT' ? missing : broken); }
  try { return JSON.parse(raw); } catch { throw new Error(broken); }
};

export function readClosed(file) {
  const closed = json(file, 'no closed file', 'closed file not as agreed: no JSON');
  must(plain(closed), 'closed file not as agreed: no JSON');
  must(/^[0-9a-f]{64}$/.test(closed.order), 'closed file not as agreed: order');
  must(text(closed.folder), 'closed file not as agreed: folder');
  must(/^[0-9a-f]{32}$/.test(closed.word), 'closed file not as agreed: word');
  return { ...closed, folder: quiet('closed folder cannot be read', () => real(path.resolve(path.dirname(path.resolve(file)), closed.folder))) };
}

const ids = v => Array.isArray(v) && v.every(text) && new Set(v).size === v.length;
function readDraw(folder, n) {
  const damaged = `draw damaged: ${n}`, d = json(path.join(folder, 'draws', `${n}.json`), damaged, damaged);
  must(plain(d) && d.number === n && ids(d.cases) && ids(d.held) && ids(d.uncovered) && whole(d.wanted) && whole(d.owed)
    && d.held.every(id => d.cases.includes(id)) && Array.isArray(d.used) && d.used.every(u => plain(u) && text(u.case)), damaged);
  return d;
}
// Every draw is checked, not only the last: they all say which cases were open once.
export function lastDraw(folder) {
  const names = quiet('draws cannot be read', () => list(path.join(folder, 'draws'))).filter(name => /^\d{3}\.json$/.test(name));
  if (!names.length) return null;
  const last = names.at(-1).slice(0, 3);
  must(Number(last) === names.length, `draw damaged: ${last}`);
  const all = names.map(name => readDraw(folder, name.slice(0, 3))), d = all.at(-1);
  // Ids of earlier draws that have gone since: if one comes back, it was open once.
  return { ...d, gone: [...new Set(all.flatMap(x => x.cases))].filter(id => !d.cases.includes(id)) };
}

function readCases(folder) {
  const cases = checkCases(json(path.join(folder, 'cases.json'), 'no cases', 'cases not as agreed: no JSON'));
  must(cases.length, 'no cases');
  return cases;
}
const numbers = d => ({ held: d.held.length, of: d.cases.length, wanted: d.wanted, missing: Math.max(0, d.wanted - d.held.length), owed: d.owed, uncovered: d.uncovered.length });
// One half is held out and the other is open; a `pair` mended after the draw can do that.
const torn = (cases, held) => cases.some(c => c.pair !== null && held.includes(c.id) && cases.some(x => x.pair === c.pair && !held.includes(x.id)));
const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));

function save(folder, before, next, now) {
  const n = number(Number(before?.number ?? 0) + 1);
  const d = { number: n, ...next, at: now() };
  const written = quiet('draw cannot be written', () => create(path.join(folder, 'draws', `${n}.json`), JSON.stringify(d, null, 2)));
  must(written, 'another call has just drawn: call again');
  return numbers(d);
}

export function draw({ closed, now }) {
  const { folder, word } = readClosed(closed), cases = readCases(folder), before = lastDraw(folder);
  // The same cases: nothing new, unless a pair is torn.
  if (before && !torn(cases, before.held) && same(before.cases, cases.map(c => c.id))) return numbers(before);
  const { held, wanted, owed, uncovered } = chooseHeld({ cases, word, before });
  const used = [...(before?.used ?? [])];
  for (const id of before?.held ?? []) {
    if (cases.some(c => c.id === id) && !held.includes(id)) used.push({ case: id, why: 'its other half was open once', by: 'hold-out', at: now() });
  }
  return save(folder, before, { cases: cases.map(c => c.id), held, used, wanted, owed, uncovered }, now);
}

export function useUp({ closed, caseId, why, by, now }) {
  const { folder } = readClosed(closed), cases = readCases(folder), before = lastDraw(folder);
  must(before, 'no draw yet');
  must(before.held.includes(caseId), 'not held out');
  must(text(why) && text(by), 'name why the case is used up, and by whom');
  const pairOf = id => cases.find(c => c.id === id)?.pair ?? null, pair = pairOf(caseId);
  const out = before.held.filter(id => id === caseId || (pair !== null && pairOf(id) === pair));
  const held = before.held.filter(id => !out.includes(id)), at = now();
  const open = cases.filter(c => before.cases.includes(c.id) && !held.includes(c.id)).flatMap(linesOf);
  return save(folder, before, {
    cases: before.cases, held, used: [...before.used, ...out.map(id => ({ case: id, why, by, at }))],
    wanted: before.wanted, owed: before.owed + out.length, uncovered: before.uncovered.filter(line => !open.includes(line)),
  }, now);
}

export function readOrder(orderFile) {
  let raw, order;
  try { raw = fs.readFileSync(orderFile); } catch { throw new Error(`no order: ${orderFile}`); }
  try { order = JSON.parse(raw); } catch { throw new Error('order not as agreed: no JSON'); }
  must(plain(order), 'order not as agreed: no JSON');
  must(!Object.keys(order).some(key => /^held.?out$/i.test(key)), 'order not as agreed: heldOut');
  must(plain(order.card) && text(order.card.path), 'order not as agreed: card');
  must(text(order.out), 'order not as agreed: out');
  must([undefined, true, false].includes(order.tryGuessing), 'order not as agreed: tryGuessing');
  const base = path.dirname(path.resolve(orderFile));
  return { sum: sha256(raw), card: path.resolve(base, order.card.path), cardSum: order.card.sha256, out: real(path.resolve(base, order.out)), model: order.models?.node, effort: order.effort ?? 'medium', tryGuessing: order.tryGuessing === true };
}
export const apart = (folder, out) => must(!inside(folder, out) && !inside(out, folder), 'the closed folder and out lie in each other');

export function makeClosed({ orderFile, folder, file, word = randomBytes(16).toString('hex') }) {
  const order = readOrder(orderFile), place = quiet('closed folder cannot be read', () => real(folder));
  apart(place, order.out);
  must(!inside(real(file), order.out), 'closed file not as agreed: it lies in out');
  must(/^[0-9a-f]{32}$/.test(word), 'closed file not as agreed: word');
  quiet('closed folder cannot be made', () => fs.mkdirSync(place, { recursive: true }));
  const written = quiet('closed file cannot be written', () => create(path.resolve(file), JSON.stringify({ order: order.sum, folder: place, word }, null, 2)));
  must(written, 'closed file is there already');
}

// The texts of a file as a reader sees them: of JSON every key and value, once more with line breaks for "\n".
const inJson = v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...inJson(x)]) : [];
function textsOf(raw) {
  let all = [raw];
  try { all = inJson(JSON.parse(raw)); } catch { /* no JSON: the file is one text */ }
  return all.flatMap(t => [t, t.replace(/(?<!\\)\\[nrt]/g, '\n')]);
}
// Does an absolute path in this text lead to the folder, by whatever way? The name alone is an ordinary word, so the disk decides.
// A path may hold blanks: every beginning on the same line is tried, a drive also right after a letter, as in "\\nC:". What cannot be looked up is not the folder, which is there.
function leadsTo(folder, raw) {
  const name = path.basename(folder).replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&'), tried = new Set();
  const same = way => {
    if (tried.has(way)) return false;
    tried.add(way);
    try { return fs.realpathSync.native(way) === folder; } catch { return false; }
  };
  return textsOf(raw).some(t => t.split(/[\r\n]+/).some(line => {
    const flat = line.replace(/[\\/]+/g, '/');
    return [...flat.matchAll(new RegExp(`/${name}(?![\\p{L}\\p{N}]|[_-]+[\\p{L}\\p{N}])`, 'giu'))].some(hit => {
      const before = flat.slice(0, hit.index), end = hit.index + hit[0].length;
      return [...flat.slice(0, hit.index + 1).matchAll(/(?=[a-z]:\/)|(?<!(?<![a-z])[a-z]:)(?=\/)/gi)].some(({ index }) => {
        // In "open/closed" or "./closed" the slash begins no path.
        if (index === hit.index && !/(^|[\s"'`(<[=:,;|])$/.test(before)) return false;
        const way = flat.slice(index, end);
        // Shells on Windows also write /c/folder for C:\folder.
        return same(way) || (process.platform === 'win32' && /^\/[a-z]\//i.test(way) && same(`${way[1]}:${way.slice(2)}`));
      });
    });
  }));
}

// The search for held-out parts, and before it the place in every other spelling.
function search(copy, folder, open, held, card) {
  const spell = t => t.replace(/[\\/]+/g, '/').toLowerCase(), place = spell(folder);
  const named = new RegExp(`(^|[^\\w-])${path.basename(place).replace(/[^\w-]/g, '\\$&')}/`);
  for (const name of list(copy)) {
    const raw = fs.readFileSync(path.join(copy, name), 'utf8'), shown = spell(raw);
    must(!shown.includes(place) && !named.test(shown) && !leadsTo(folder, raw), `the copy shows a held-out case: ${name}, place`);
  }
  if (!held.length) return;
  const full = c => ({ ...c, order: c.order ?? { ...c.like, ...c.change } });
  // A neighbour of the closed folder as "open": then the tool searches for the name of exactly this folder.
  // Shared by right are only the card, the situations of open cases, and a whole reason that stands in a held-out case (D3).
  const bare = v => JSON.stringify(v).replace(/\\[nrt]|[\s\\"]+/g, ''), secret = held.map(c => bare([full(c).order, c.reason]));
  const shared = [card, ...open.map(c => full(c).order), ...open.map(c => c.reason).filter(reason => secret.some(t => t.includes(bare(reason))))];
  const [hit] = leaks(copy, path.join(path.dirname(folder), 'open'), folder, shared, held.map(full));
  if (hit) {
    const [, name, kind] = /^(.*): (id|text|place)/.exec(hit);
    throw new Error(`the copy shows a held-out case: ${name}, ${kind}`);
  }
}

export function handOut({ closed, orderFile }) {
  const order = readOrder(orderFile), { folder, order: belongs } = readClosed(closed);
  must(belongs === order.sum, 'closed.json belongs to another order');
  apart(folder, order.out);
  const cases = readCases(folder), last = lastDraw(folder);
  must(last, 'no draw yet');
  must(same(last.cases, cases.map(c => c.id)), 'cases changed since the draw: draw again');
  must(!torn(cases, last.held), 'pair torn: draw again');
  const held = cases.filter(c => last.held.includes(c.id)), open = cases.filter(c => !last.held.includes(c.id));
  const heldOut = `${held.length} of ${cases.length}`;
  const get = (file, what) => { try { return fs.readFileSync(file, 'utf8'); } catch { throw new Error(`no ${what}`); } };
  const card = get(order.card, 'card');
  must(sha256(fs.readFileSync(order.card)) === order.cardSum, 'card does not match the order');
  const files = {
    'card.md': card,
    'card.json': get(path.join(order.out, 'card.json'), 'card.json'),
    'places.json': get(path.join(order.out, 'places.json'), 'places.json'),
    'cases.json': JSON.stringify(open, null, 2),
    'cases.mjs': ONE_LINE,
    'README.md': `# Cases for the builder\n\nThe open cases stand in \`cases.json\`; \`cases.mjs\` hands them on. The rules stand in \`card.md\`.\n\nheld out: ${heldOut}\n`,
  };
  files['sums.json'] = JSON.stringify(Object.fromEntries(Object.entries(files).map(([name, content]) => [name, sha256(content)])), null, 2);

  const base = path.join(order.out, 'handed-out');
  fs.mkdirSync(base, { recursive: true });
  const newest = fs.readdirSync(base).filter(name => /^\d{3}$/.test(name)).sort().at(-1);
  const answer = n => ({ number: n, folder: path.join(base, n), heldOut, files: Object.keys(files).length });
  if (newest && same(fs.readdirSync(path.join(base, newest)), Object.keys(files))
    && Object.entries(files).every(([name, content]) => fs.readFileSync(path.join(base, newest, name), 'utf8') === content)) return answer(newest);

  const beside = path.join(base, `${randomUUID()}.tmp`), next = number(Number(newest ?? 0) + 1);
  fs.mkdirSync(beside);
  try {
    for (const [name, content] of Object.entries(files)) flushed(path.join(beside, name), content);
    search(beside, folder, open, held, card);
    must(!fs.existsSync(path.join(base, next)), 'another call has just made a copy: call again');
    patient(() => fs.renameSync(beside, path.join(base, next)));
  } finally { fs.rmSync(beside, { recursive: true, force: true }); }
  return answer(next);
}
