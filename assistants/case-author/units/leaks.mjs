// Searches every file a builder can read for ids, texts and the place of held-out cases.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
const flat = t => t.replace(/\\[nrt]/g, '').replace(/[\s\\"'`|]+/g, '').toLowerCase(); // same text in JSON, code or a table
const strings = v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];
const inside = (child, parent) => child === parent || child.startsWith(parent + sep);
// The sentences of a text, also when several stand on one line or one goes on in the next line.
const END = /[.!?\u2026]["'\u201d\u2019\u00bb)\]]*$/;
function sentences(text) {
  const cut = t => {
    const all = t.split(/(?<=[.!?\u2026]["'\u201d\u2019\u00bb)\]]*)\s+|(?<=[\u3002\uff01\uff1f])/).map(s => s.trim()).filter(Boolean);
    return all.length > 1 || END.test(t.trim()) ? all.filter(s => s.split(/\s+/).length >= 3) : []; // one or two words are no finding
  };
  return [text, ...text.split(/[\r\n]+/)].flatMap(cut);
}
// The full stop does not count for a longer sentence: it may go on in the copy with a comma.
const bare = t => { const f = flat(t), short = f.replace(/[.!?\u2026)\]\u201d\u2019\u00bb]+$/, ''); return short.length >= 20 ? short : f; };
// The outermost folder that holds the held-out cases but not the open ones
export function closedRoot(open, held) {
  let dir = resolve(held); const o = resolve(open);
  for (let up = resolve(dir, '..'); !inside(o, up) && up !== dir; up = resolve(dir, '..')) dir = up;
  return dir;
}
export function leaks(root, open, held, openCases, heldCases) {
  const closed = closedRoot(open, held), known = flat(JSON.stringify(openCases)), hits = [];
  // Of a held-out case count: every sentence of its situation, and every longer line of its situation and its reason.
  const longLines = c => [...strings(c.order), c.reason].filter(t => t.length >= 25).flatMap(t => t.split('\n')).filter(t => flat(t).length >= 20);
  const parts = c => [...new Set([...longLines(c).map(flat), ...strings(c.order).flatMap(sentences).map(bare)])].filter(t => !known.includes(t));
  const texts = heldCases.flatMap(c => parts(c).map(t => [c.id, t]));
  const ids = new RegExp('(?<![A-Za-z0-9])(' + heldCases.map(c => c.id).join('|') + ')(?![A-Za-z0-9])'), place = closed.split(sep).pop();
  const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => { const p = join(dir, e.name); return inside(resolve(p), closed) ? [] : e.isDirectory() ? walk(p) : [p]; });
  for (const p of walk(resolve(root))) {
    const raw = readFileSync(p, 'utf8'), f = flat(raw), name = relative(root, p), id = ids.exec(raw);
    if (id) hits.push(`${name}: id ${id[1]}`);
    const t = texts.find(([, t]) => f.includes(t)); if (t) hits.push(`${name}: text of ${t[0]}`);
    if (new RegExp('(^|[/\\\\])' + place.replace(/[^\w-]/g, '.') + '[/\\\\]').test(raw)) hits.push(`${name}: place`);
  }
  return hits;
}
