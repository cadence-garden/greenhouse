// The check of the form of an answer of `review`: every duty has one finding, and no passage of the build is left out.
// It does not say whether an answer is right, and it gives no reason for a refusal. It calls no model.
import { createHash } from 'node:crypto';

const results = ['kept', 'changed', 'missing', 'unclear'];
const filled = t => typeof t === 'string' && t.trim() !== '';

// The question as the node got it, with its digest over exactly these three fields in this order.
export const question = s => { const q = { about: s.about, duties: s.duties, built: s.built }; return { ...q, inputDigest: createHash('sha256').update(JSON.stringify(q)).digest('hex') }; };

// The model writes text; the first JSON object in it is the answer.
export function read(text) {
  const m = /\{[\s\S]*\}/.exec(text ?? '');
  try { return m ? JSON.parse(m[0]) : null; } catch { return null; }
}

// true: the answer has the right form for this question; false: it is refused.
export function check(s, a) {
  const ids = s.built.map(t => t.ref), refs = x => Array.isArray(x) && x.every(r => ids.includes(r)) && new Set(x).size === x.length;
  if (a?.inputDigest !== question(s).inputDigest) return false;
  if (!Array.isArray(a?.findings) || !Array.isArray(a.added) || !refs(a.plain) || a.findings.length !== s.duties.length) return false;
  for (const [i, e] of a.findings.entries()) {
    if (e?.ref !== s.duties[i].ref || !results.includes(e.result) || !refs(e.places) || !Array.isArray(e.differences) || !filled(e.note)) return false;
    if ((e.result === 'missing') !== !e.places.length || (e.result === 'changed') !== e.differences.length > 0) return false;
    if (e.differences.some(x => !filled(x?.source) || !filled(x?.built))) return false;
  }
  if (a.added.some(x => !ids.includes(x?.ref) || !filled(x.words))) return false;
  const used = [...a.findings.flatMap(e => e.places), ...a.added.map(x => x.ref), ...a.plain]; if (ids.some(r => !used.includes(r))) return false;
  return true;
}
