// Calculates the sums a note needs. Changes nothing. If something it depends on is missing or damaged, there is no sum.
// node sum.mjs text "<reason or gap>"
// node sum.mjs case <order.json> <closed.json> <case id>
// node sum.mjs hand <order.json> <closed.json>
import fs from 'node:fs';
import path from 'node:path';
import { caseSum, inputSum, keySum, sha256 } from './units/files.mjs';
import { nodeOf } from './units/marking.mjs';
import { readFolders } from './units/state.mjs';

const [what, first, closed, id, ...more] = process.argv.slice(2);
const stop = why => { throw new Error(why); };
const json = (file, name) => {
  let value = null;
  try { value = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* said below */ }
  return value && typeof value === 'object' && !Array.isArray(value) ? value : stop(`${name} is missing or damaged`);
};
try {
  if (what === 'text') {
    if (!first?.trim()) stop('text: the text is missing');
    if (closed !== undefined) stop('text: put the whole text in quotation marks, otherwise the blanks between the words are lost');
    console.log(sha256(first));
  } else {
    if (!['case', 'hand'].includes(what) || !first || !closed || (what === 'case') !== !!id || more.length) stop('usage: text "<text>" | case <order.json> <closed.json> <case id> | hand <order.json> <closed.json>');
    const order = json(first, 'the order'); json(closed, 'closed.json');
    const w = readFolders({ orderFile: first, closed });
    if (!w.cases.length) stop('cases.json is missing, damaged or empty');
    if (what === 'case') {
      const found = w.cases.filter(c => c.id === id);
      if (found.length !== 1) stop(found.length ? 'two cases have this id' : 'unknown case');
      console.log(JSON.stringify({ case: caseSum(found[0]), key: keySum(found[0]) }, null, 1));
    } else {
      // Whoever signs has read all answers. With one that cannot be read, nobody has.
      if (w.unreadable.some(u => /^closed: (runs: |record damaged|cannot be read)/.test(u))) stop('an answer in runs/ or reader/ is damaged or cannot be read');
      const node = await nodeOf(path.resolve(path.dirname(path.resolve(first)), order.node)), sums = new Map(w.cases.map(c => [c.id, inputSum(node, c)]));
      const read = w.answers.filter(a => sums.get(a.case) === a.inputSum && a.nodeDigest === node.nodeDigest && a.model === w.model && a.effort === w.effort);
      if (!read.length) stop('no answer counts today, so there is nothing to sign');
      console.log(JSON.stringify({ answers: read.length, sha256: sha256(read.map(a => `${a.file}:${a.fileSum}\n`).sort().join('')) }, null, 1));
    }
  }
} catch (error) {
  console.error(error.code ? `files cannot be read (${error.code})` : error.message);
  process.exitCode = 2;
}
