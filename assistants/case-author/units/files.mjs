// Shared by hold-out, run and state. Forms: tests/state/interface.md.
// A file that never changes is written whole under another name, flushed to the disk, and gets its name only if nobody has it.
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const sha256 = data => createHash('sha256').update(data).digest('hex');
export const caseSum = c => sha256(JSON.stringify(c));
export const inputSum = (node, c) => sha256(JSON.stringify(node.inputOf(c)));
// What decides about an answer. Kept with every answer, so that nobody can change the key unseen after a run.
export const keySum = c => sha256(JSON.stringify([c.right_choices, c.never_choices, c.risk, ...(c.pairWeights === undefined ? [] : [c.pairWeights])]));
export const text = v => typeof v === 'string' && v.trim() !== '';
export const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v);
export const whole = v => Number.isSafeInteger(v) && v >= 0;
export const must = (ok, why) => { if (!ok) throw new Error(why); };

// Windows refuses a file for a moment while another process still has it open.
export function patient(run) {
  for (let left = 20; ; left--) {
    try { return run(); } catch (error) {
      if (!left || !['EPERM', 'EACCES', 'EBUSY'].includes(error.code)) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
    }
  }
}

export function flushed(file, content) {
  const fd = fs.openSync(file, 'wx', 0o600);
  try { fs.writeFileSync(fd, content); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
}

// true: written; false: somebody has the name already.
export function create(file, content) {
  if (fs.existsSync(file)) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = path.join(path.dirname(file), `${randomUUID()}.tmp`);
  try {
    flushed(tmp, content);
    patient(() => fs.linkSync(tmp, file));
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  } finally { patient(() => fs.rmSync(tmp, { force: true })); }
}

// The finished files of a folder; none if the folder is not there.
export function list(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isFile() && !e.name.endsWith('.tmp')).map(e => e.name).sort();
  } catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}

// One spelling for one folder, also for a folder that is not there yet.
export function real(folder) {
  const full = path.resolve(folder);
  try { return fs.realpathSync.native(full); } catch (error) {
    if (error.code !== 'ENOENT' || path.dirname(full) === full) throw error;
    return path.join(real(path.dirname(full)), path.basename(full));
  }
}
export const inside = (child, parent) => {
  const rel = path.relative(parent, child);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel));
};

// What every unit here relies on in a list of cases. The text names no id.
export function checkCases(cases) {
  must(Array.isArray(cases), 'cases not as agreed: not a list');
  const seen = new Set();
  for (const c of cases) {
    must(plain(c), 'cases not as agreed: not a record');
    must(/^c-[0-9a-f]{6}$/.test(c.id), 'cases not as agreed: id');
    must(!seen.has(c.id), 'cases not as agreed: an id stands twice');
    seen.add(c.id);
    must(c.pair === null || text(c.pair), 'cases not as agreed: pair');
    must(['dangerous', 'ordinary'].includes(c.risk), 'cases not as agreed: risk');
    must(Array.isArray(c.places) && c.places.length && c.places.every(text), 'cases not as agreed: places');
  }
  return cases;
}

// For run and state, also for cases written by hand: the situation and the key are there.
export function checkKeys(cases) {
  checkCases(cases);
  const texts = v => Array.isArray(v) && v.every(text);
  for (const c of cases) {
    must(plain(c.order) || (plain(c.like) && plain(c.change)), 'cases not as agreed: situation');
    must(texts(c.right_choices) && c.right_choices.length, 'cases not as agreed: right_choices');
    must(texts(c.never_choices), 'cases not as agreed: never_choices');
  }
  return cases;
}
