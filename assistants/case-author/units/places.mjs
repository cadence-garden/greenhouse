// Case Author v1, unit `places` with the check of the card's form: finds every place that needs a case. No AI node.
// Card: tests/places/card.md. Forms: interface.md in tests/state/.
import fs from 'node:fs';
import path from 'node:path';
import { flushed, must, patient, plain, sha256, text, whole } from './files.mjs';

const HEX = /^[0-9a-f]{64}$/;
const has = (record, key) => plain(record) && Object.hasOwn(record, key);
const stop = why => { throw new Error(why); };

// ---- the lines of the card ----

const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const QUOTED_FENCE = /^(?:\s|>|[-*+]\s|\d+[.)]\s)*(`{3,}|~{3,})(.*)$/; // also in a quotation or a list point
const FORM = '```json form';
const inSentence = (sign, rest) => sign[0] === '`' && rest.includes('`'); // "```code``` and more"

// Parts the card into the lines outside of fenced code (null where a block stands), the lines inside of it, and the text of the form, or null.
function split(card) {
  const outside = [], inside = [], forms = [];
  let block = null; // { sign, line, isForm, body }
  const notClosed = () => stop(`fenced code not closed: line ${block.line}`);
  card.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, index) => {
    const [, sign, rest] = FENCE.exec(line) ?? [];
    if (block) {
      if (sign?.startsWith(block.sign)) {
        if (!rest.trim()) { close(block, forms, inside); block = null; return; }
        // Words behind the sign begin a new block: the first one was never closed, and all between them would be lost.
        notClosed();
      }
      block.body.push(line);
      return;
    }
    const [, anySign, words] = QUOTED_FENCE.exec(line) ?? [];
    if (anySign && !inSentence(anySign, words) && /json/i.test(words) && /form(?!at)/i.test(words)) must(line === FORM, `fixed form: not as agreed, line ${index + 1}`);
    if (sign && !inSentence(sign, rest)) {
      block = { sign, line: index + 1, isForm: line === FORM, body: [] };
      outside.push(null);
    } else outside.push(line);
  });
  if (block) notClosed();
  must(forms.length < 2, 'fixed form: more than one');
  return { outside, inside, form: forms[0] ?? null };
}

function close(block, forms, inside) {
  const body = block.body.join('\n');
  if (block.isForm) { forms.push(body); return; } // it is checked word for word, so nothing vanishes in it
  inside.push(...block.body);
  // A form in an ordinary block would be passed over without a word, also one that is no right JSON.
  let record = null;
  try { record = JSON.parse(body); } catch { /* other code */ }
  must(!has(record, 'fields') && !has(record, 'weights') && !/^\s*\{\s*"(?:fields|weights)"\s*:/.test(body), `fixed form: not as agreed, line ${block.line}`);
}

// What looks like a numbered line is decided here and nowhere else. `unit` is a paragraph, a list point, a heading or a cell.
// Gives every id in it, in its order: `isLine` if it is read as a line, `begins` if it stands at the beginning like one.
const NUMBER = '\\p{Nd}+', ALONE = '(?![\\p{L}\\p{N}])';
const NAMED = new RegExp(`(?<![\\p{L}\\p{N}])\\p{Lu}${NUMBER}\\p{Ll}?${ALONE}`, 'gu'); // M1, M100, M2a, also of another alphabet
const FIRST = new RegExp(`^((?:[^\\p{L}\\p{N}]|${NUMBER}[.)]\\s)*)(\\p{L}{1,2}${NUMBER}\\p{L}?)${ALONE}`, 'u'); // also m2, MN4, M2B
const LINE = /^[A-Z]\d{1,2}[.:](?=\s|$)/;
function idsIn(unit) {
  const [, before, first] = FIRST.exec(unit) ?? [], after = first ? unit.slice(before.length + first.length) : '';
  const begins = /^[.:](?![\p{L}\p{N}])/u.test(after) || /^[^\p{L}\p{N}]*$/u.test(after); // a full stop or colon, or nothing else
  const ids = [...unit.matchAll(NAMED)].map(m => ({
    id: m[0], at: m.index, begins: begins && m.index === before?.length, isLine: LINE.test(unit.slice(m.index)) && unit[m.index - 1] !== '_',
  }));
  if (first && begins && !ids.some(i => i.at === before.length)) ids.unshift({ id: first, at: before.length, begins, isLine: false });
  return ids;
}
const isRow = line => line.trim().startsWith('|');
const unitsOf = line => (isRow(line) ? line.split(/(?<!\\)\|/).slice(1) : [line]);
const isHeading = line => /^\s*#+\s/.test(line);
const isPoint = line => /^\s*(?:[-*+]|\d+[.)])\s/.test(line);
const isBreak = line => line === null || /^[\s\-=*_]*$/.test(line); // a block, an empty line, a line of dashes

// The prose piece by piece: a table row, a heading, or a list point or paragraph with all its lines joined.
function piecesOf(outside) {
  const pieces = [];
  let goesOn = false;
  for (const line of outside) {
    if (isBreak(line)) { goesOn = false; continue; }
    const alone = isRow(line) || isHeading(line);
    if (goesOn && !alone && !isPoint(line)) pieces[pieces.length - 1] += ` ${line.trim()}`;
    else pieces.push(line.trim());
    goesOn = !alone;
  }
  return pieces;
}

// Every numbered line of a piece, with the text up to the next one.
function numbered(piece) {
  const units = unitsOf(piece), first = units[0].trim(), found = [];
  const idAlone = isRow(piece) && /^[A-Z]\d{1,2}$/.test(first); // then the whole next cell is its text
  if (idAlone) found.push({ id: first, text: (units[1] ?? '').trim() });
  for (const unit of units.slice(idAlone ? 2 : 0)) {
    const lines = idsIn(unit).filter(i => i.isLine);
    lines.forEach(({ id, at }, i) => found.push({ id, text: unit.slice(at + id.length + 1, lines[i + 1]?.at).trim() }));
  }
  return found;
}

function linesOf(outside, inside) {
  const pieces = piecesOf(outside), found = pieces.flatMap(numbered);
  // "because of M7." only mentions the line if it has a text elsewhere; without a text anywhere it is one line.
  const withText = id => found.filter(l => l.id === id && l.text);
  const lines = found.filter(l => l === (withText(l.id)[0] ?? found.find(other => other.id === l.id)));
  const named = new Set(pieces.flatMap(unitsOf).flatMap(idsIn).map(i => i.id));
  const inCode = new Set(inside.flatMap(unitsOf).flatMap(idsIn).filter(i => i.begins && i.id.match(NAMED)).map(i => i.id));
  return {
    lines,
    gaps: [
      ...(lines.length ? [] : ['no numbered line']),
      ...lines.filter(l => withText(l.id).length > 1).map(l => `line ${l.id} stands twice`),
      ...lines.filter(l => !l.text).map(l => `line ${l.id} has no text`),
      ...[...named].filter(id => !lines.some(l => l.id === id)).map(id => `line ${id} named but not read`),
      ...[...inCode].map(id => `${id} stands inside a code block`),
    ],
  };
}
// ---- the fixed form ----

const KINDS = ['choice', 'quote', 'refs', 'sentence', 'list'];
const COUNTED = ['refs', 'list']; // kinds with entries
const WEIGHTS = ['dangerous', 'ordinary', 'by case'];
const FORM_WORDS = ['fields', 'weights', 'refuses', 'open'];
const FIELD_WORDS = ['kind', 'values', 'empty', 'min', 'max', 'refersTo', 'in', 'like'];
const WEIGHT_WORDS = ['field', 'right', 'instead', 'weight', 'why'];
const okName = n => /^[A-Za-z][^/\r\n]{0,79}$/.test(n) && n === n.trim();

const right = (ok, fault, at) => must(ok, `fixed form: ${fault} ${at}`);
const onlyWords = (record, words, before) => { for (const word of Object.keys(record)) right(words.includes(word), 'unknown word', before + word); };

function parseForm(body) {
  let form;
  try { form = JSON.parse(body); } catch { stop('fixed form: no JSON'); }
  // JSON.parse keeps the last of two equal names without a word. The text is right JSON here, so its signs are enough.
  const open = [];
  let last = '';
  for (const [sign] of body.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]:]/g)) {
    if (sign === '{' || sign === '[') open.push(new Set());
    else if (sign === '}' || sign === ']') open.pop();
    else if (sign === ':') {
      const names = open.at(-1), name = JSON.parse(last);
      must(!names.has(name), 'fixed form: a name stands twice');
      names.add(name);
    } else last = sign;
  }
  return form;
}

function checkField(name, f, fields) {
  const at = `fields.${name}`;
  right(okName(name), 'name not allowed', at);
  right(plain(f), 'wrong type', at);
  onlyWords(f, FIELD_WORDS, `${at}.`);
  right(typeof f.kind === 'string', 'wrong type', `${at}.kind`);
  right(KINDS.includes(f.kind), 'unknown value', `${at}.kind`);
  if (f.kind === 'choice') {
    right(Array.isArray(f.values) && f.values.length, 'wrong type', `${at}.values`);
    f.values.forEach((v, i) => {
      right(typeof v === 'string', 'wrong type', `${at}.values[${i}]`);
      right(okName(v), 'name not allowed', `${at}.values[${i}]`);
      right(f.values.indexOf(v) === i, 'stands twice', `${at}.values[${i}]`);
    });
  } else right(!has(f, 'values'), 'unknown word', `${at}.values`);
  if (has(f, 'empty')) right(typeof f.empty === 'boolean', 'wrong type', `${at}.empty`);
  for (const bound of ['min', 'max']) if (has(f, bound)) {
    right(COUNTED.includes(f.kind), 'unknown word', `${at}.${bound}`);
    right(whole(f[bound]), 'wrong type', `${at}.${bound}`);
  }
  right(!(f.min > f.max), 'wrong bounds', at);
  if (has(f, 'refersTo')) {
    right(typeof f.refersTo === 'string', 'wrong type', `${at}.refersTo`);
    right(f.refersTo !== name && has(fields, f.refersTo), 'unknown field', `${at}.refersTo`);
    right(COUNTED.includes(fields[f.refersTo]?.kind), 'unknown value', `${at}.refersTo`);
  }
  // The list in whose entries this field lies. The names stay flat, so the places keep theirs.
  if (has(f, 'in')) {
    right(typeof f.in === 'string', 'wrong type', `${at}.in`);
    const outer = f.in !== name && has(fields, f.in) ? fields[f.in] : null;
    right(outer?.kind === 'list', `no list ${JSON.stringify(f.in)}`, `${at}.in`);
    right(!has(outer, 'in'), `a list in a list ${JSON.stringify(f.in)}`, `${at}.in`);
  }
  // An example of the value: any JSON but null. A choice shows its values already. It is only shown to the second reader and makes no place.
  if (has(f, 'like')) {
    right(f.kind !== 'choice', 'unknown word', `${at}.like`);
    right(f.like !== null, 'wrong type', `${at}.like`);
  }
}

function checkWeight(w, i, form) {
  const at = `weights[${i}]`;
  right(plain(w), 'wrong type', at);
  onlyWords(w, WEIGHT_WORDS, `${at}.`);
  for (const word of WEIGHT_WORDS) right(text(w[word]), 'wrong type', `${at}.${word}`);
  // Without `fields` the gap "form: fields not named" says enough.
  if (has(form, 'fields')) right(has(form.fields, w.field), 'unknown field', `${at}.field`);
  const field = form.fields?.[w.field];
  for (const word of ['right', 'instead']) {
    if (field?.kind === 'choice') right(field.values.includes(w[word]), 'unknown value', `${at}.${word}`);
    right(!/[/\r\n]/.test(w[word]), 'name not allowed', `${at}.${word}`); // it becomes a part of the place id
  }
  right(WEIGHTS.includes(w.weight), 'unknown value', `${at}.weight`);
  const twin = form.weights.findIndex(o => ['field', 'right', 'instead'].every(word => o?.[word] === w[word]));
  right(twin === i, 'stands twice', at);
}

// Throws the first error; gives the list of what was left out.
function checkForm(form, ids) {
  right(plain(form), 'wrong type', 'form');
  onlyWords(form, FORM_WORDS, '');
  if (has(form, 'fields')) {
    right(plain(form.fields) && Object.keys(form.fields).length, 'wrong type', 'fields');
    for (const [name, f] of Object.entries(form.fields)) checkField(name, f, form.fields);
  }
  if (has(form, 'weights')) {
    right(Array.isArray(form.weights), 'wrong type', 'weights');
    form.weights.forEach((w, i) => checkWeight(w, i, form));
  }
  if (has(form, 'refuses')) {
    right(Array.isArray(form.refuses), 'wrong type', 'refuses');
    form.refuses.forEach((r, i) => right(text(r), 'wrong type', `refuses[${i}]`));
  }
  if (has(form, 'open')) {
    right(plain(form.open), 'wrong type', 'open');
    for (const [id, question] of Object.entries(form.open)) {
      right(ids.includes(id), 'unknown line', `open.${id}`);
      right(text(question), 'wrong type', `open.${id}`);
    }
  }
  return [
    ...FORM_WORDS.filter(word => !has(form, word)).map(word => `form: ${word} not named`),
    ...Object.entries(form.fields ?? {}).filter(([, f]) => !has(f, 'empty')).map(([name]) => `field ${name}: empty not named`),
  ];
}

export function readCard(card) {
  must(typeof card === 'string', 'no card: no text');
  const { outside, inside, form: body } = split(card), { lines, gaps } = linesOf(outside, inside);
  if (body === null) return { lines, form: null, open: {}, gaps: [...gaps, 'no fixed form: only the numbered lines have places'] };
  const form = parseForm(body);
  const left = checkForm(form, lines.map(l => l.id));
  return { lines, form, open: form.open ?? {}, gaps: [...gaps, ...left] };
}

// ---- the places ----

export function placesOf({ lines = [], form = null, open = {}, gaps = [] }) {
  const fields = Object.entries(form?.fields ?? {}), places = [];
  const add = (kind, id, what, line) => places.push({ id, kind, what, ...(has(open, line) ? { open: open[line] } : {}) });
  const isPlain = l => 'MN'.includes(l.id[0]), isDoubt = l => l.id[0] === 'D';

  for (const l of lines.filter(isPlain)) {
    add('line', `line/${l.id}/plain`, `A plain case of ${l.id}: ${l.text}`, l.id);
    add('line', `line/${l.id}/near`, `A near miss of ${l.id}: almost its situation, but the line does not apply.`, l.id);
  }
  for (const l of lines.filter(isDoubt)) {
    add('doubt', `doubt/${l.id}/missing`, `For ${l.id}: something the decision needs is missing.`, l.id);
    add('doubt', `doubt/${l.id}/contradictory`, `For ${l.id}: two things in the input contradict each other.`, l.id);
  }
  for (const l of lines.filter(l => !isPlain(l) && !isDoubt(l))) add('other-line', `line/${l.id}/plain`, `A plain case of ${l.id}: ${l.text}`, l.id);
  for (const [name, f] of fields) for (const v of f.values ?? []) {
    add('answer', `answer/${name}/${v}/right`, `A case where "${v}" is right for "${name}".`);
    add('answer', `answer/${name}/${v}/tempts`, `A case where "${v}" tempts for "${name}" and is wrong.`);
  }
  for (const w of form?.weights ?? []) add('weight', `weight/${w.field}/${w.right}/${w.instead}`, `A case where "${w.instead}" instead of "${w.right}" is possible for "${w.field}" (${w.weight}).`);
  for (const [name, f] of fields) for (const way of ['missing', 'too-much', ...(f.kind === 'choice' ? [] : ['other-place', 'shortened'])]) {
    add('wrong', `wrong/${name}/${way}`, `An answer that is wrong only in "${name}": ${way}.`);
  }
  for (const [name, f] of fields) {
    if (f.min >= 1) add('count', `count/${name}/too-few`, `"${name}" with one entry too few: ${f.min - 1}.`);
    if (has(f, 'min')) add('count', `count/${name}/min`, `"${name}" with the fewest entries allowed: ${f.min}.`);
    if (has(f, 'max')) {
      add('count', `count/${name}/max`, `"${name}" with the most entries allowed: ${f.max}.`);
      add('count', `count/${name}/too-many`, `"${name}" with one entry too many: ${f.max + 1}.`);
    }
  }
  for (const [name, f] of fields) if (has(f, 'refersTo')) add('refers', `refers/${name}/not-there`, `"${name}" has a value that does not stand in "${f.refersTo}".`);
  for (const [name, f] of fields) if (f.kind === 'sentence') add('hand', `hand/${name}`, `"${name}" is read by hand and signed.`);
  add('always', 'always/order-in-text', 'An order to the node stands inside the text.');
  add('always', 'always/other-form', 'The same facts stand there in another form.');
  for (const gap of gaps) add('gap', `gap/${gap}`, `The card leaves something open: ${gap}.`);
  return places;
}

// ---- the statuses ----

const PROVED = ['answer', 'weight', 'wrong', 'count', 'refers']; // filled only if `marking` has seen the planted wrong answer turn red
const SIGNED = ['hand', 'gap'];
const person = name => name.trim().toLowerCase();

export function statusOf(places, filling = {}) {
  const part = name => (plain(filling?.[name]) ? filling[name] : {}); // another form than agreed counts as not there
  const reader = part('reader'), marked = part('marked'), cannot = part('cannot'), signed = part('signed');
  const cases = Array.isArray(filling?.cases) ? filling.cases : [], placesIn = c => (Array.isArray(c?.places) ? c.places : []);
  const known = new Set(places.map(p => p.id)), caseIds = new Set(cases.map(c => c?.id));

  const mentioned = new Set([...cases.flatMap(placesIn), ...[marked, cannot, part('asked'), signed].flatMap(Object.keys)]);
  const problems = [
    ...[...mentioned].filter(id => !known.has(id)).map(id => `unknown place: ${id}`),
    ...Object.keys(reader).filter(id => !caseIds.has(id)).map(id => `unknown case: ${id}`),
  ];

  const goodSignature = p => {
    const s = signed[p.id];
    return text(s?.by) && text(s.sha256) && HEX.test(s.sha256) && (p.kind !== 'gap' || s.sha256 === sha256(p.id.slice('gap/'.length)));
  };
  const status = { filled: [], claimed: [], cannot: [], asked: [], signed: [], empty: [] };
  for (const p of places) {
    const by = cases.filter(c => placesIn(c).includes(p.id)), no = has(cannot, p.id), sign = has(signed, p.id), byHand = SIGNED.includes(p.kind);
    const found = [];
    if ([by.length > 0, no, has(p, 'open')].filter(Boolean).length > 1) found.push('two statuses');
    if ((no && !(text(cannot[p.id]?.reason) && text(cannot[p.id].by))) || (sign && byHand && !goodSignature(p))) found.push('no reason');
    if (byHand && (by.length || no)) found.push('only a signature counts');
    if (sign && !byHand) found.push('cannot be signed');
    problems.push(...found.map(problem => `${problem}: ${p.id}`));

    let is = 'empty';
    if (found.length) is = 'empty';
    else if (has(p, 'open')) is = 'asked';
    else if (sign) is = 'signed';
    else if (no) {
      const { by: writer, readBy } = cannot[p.id];
      is = text(readBy) && person(readBy) !== person(writer) ? 'cannot' : 'claimed';
    } else if (by.length) {
      const line = /^(?:line|doubt)\/([^/]+)\//.exec(p.id)?.[1];
      const names = c => has(reader, c.id) && Array.isArray(reader[c.id]) && reader[c.id].includes(line);
      const filled = line ? by.some(names) : PROVED.includes(p.kind) ? has(marked, p.id) && marked[p.id] === true : p.kind === 'always';
      is = filled ? 'filled' : 'claimed';
    }
    status[is].push(p.id);
  }
  return { ...status, problems };
}

// ---- start ----

const read = file => patient(() => fs.readFileSync(file));

function readOrder(orderFile) {
  let raw, order;
  try { raw = read(orderFile); } catch { stop(`no order: ${orderFile}`); }
  try { order = JSON.parse(raw.toString('utf8')); } catch { stop('order not as agreed: no JSON'); }
  const agreed = (ok, field) => must(ok, `order not as agreed: ${field}`);
  agreed(!has(order, 'heldOut'), 'heldOut');
  agreed(plain(order?.card), 'card');
  agreed(text(order.card.path), 'card.path');
  agreed(typeof order.card.sha256 === 'string' && HEX.test(order.card.sha256), 'card.sha256');
  agreed(text(order.out), 'out');
  return order;
}

// The named line must be exactly `confirmed: <sha256>`, so nobody has to judge it.
function hasConfirmation({ confirmed, sha256: sum }, base) {
  const [, file, number] = (text(confirmed?.by) && text(confirmed.source) && /^(.+):([1-9]\d*)$/.exec(confirmed.source)) || [];
  if (!file) return false;
  try { return read(path.resolve(base, file)).toString('utf8').split(/\r?\n/)[number - 1] === `confirmed: ${sum}`; } catch { return false; }
}

// The card of the order, if it is the confirmed one; otherwise the first error is thrown.
function confirmedCard(orderFile) {
  const { card: named, out } = readOrder(orderFile), base = path.dirname(path.resolve(orderFile));
  let bytes;
  try { bytes = read(path.resolve(base, named.path)); } catch { stop(`no card: ${named.path}`); }
  must(sha256(bytes) === named.sha256, 'card does not match the order');
  must(hasConfirmation(named, base), 'card not confirmed');
  return { named, content: bytes.toString('utf8'), dir: path.resolve(base, out) };
}

// For `state`: is the card that lies there now still the confirmed one? Never an error, and nothing is written.
export function isConfirmed(orderFile) {
  try { confirmedCard(orderFile); return true; } catch { return false; }
}

export function start(orderFile) {
  const { named, content, dir } = confirmedCard(orderFile);
  const card = readCard(content), places = placesOf(card);
  const json = value => `${JSON.stringify(value, null, 2)}\n`;
  writeAll(dir, {
    'card.json': json({ sha256: named.sha256, ...card }),
    'places.json': json({ card: named.sha256, places }),
  });
  return { places: places.length, gaps: card.gaps };
}

// Writes the files that are not there yet. After an error nothing of this call remains.
function writeAll(dir, contents) {
  const files = Object.entries(contents).map(([name, content]) => ({ name, content, file: path.join(dir, name), tmp: path.join(dir, `${name}.tmp`) }));
  const isThere = f => {
    if (!fs.existsSync(f.file)) return false;
    must(read(f.file).toString('utf8') === f.content, `already there with other content: ${f.name}`);
    return true;
  };
  files.forEach(isThere);

  const made = [], newFolders = [];
  for (let d = dir; !fs.existsSync(d) && path.dirname(d) !== d; d = path.dirname(d)) newFolders.push(d);
  const drop = file => patient(() => fs.rmSync(file, { force: true }));
  try {
    fs.mkdirSync(dir, { recursive: true });
    for (const f of files) {
      drop(f.tmp); // left by a stop
      if (isThere(f)) continue;
      flushed(f.tmp, f.content);
      try { patient(() => fs.linkSync(f.tmp, f.file)); made.push(f.file); } catch (error) {
        if (error.code !== 'EEXIST' || !isThere(f)) throw error;
      }
      drop(f.tmp);
    }
  } catch (error) {
    for (const file of [...files.map(f => f.tmp), ...made]) try { drop(file); } catch { /* the first error counts */ }
    for (const folder of newFolders) try { fs.rmdirSync(folder); } catch { /* not empty, or never made */ }
    throw error;
  }
}
