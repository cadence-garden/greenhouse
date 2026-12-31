// One word for a whole set, calculated anew from the files each time. Card: tests/state/card.md.
// Nothing here changes a file or calls a model.
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { caseSum, checkKeys, keySum, list, must, patient, plain, sha256, text } from './files.mjs';
import { apart, lastDraw, linesOf, readClosed, readOrder } from './hold-out.mjs';
import { isConfirmed, placesOf, readCard, statusOf as placeStatus } from './places.mjs';
import { counting, due, readAnswers } from './run.mjs';
import * as secondReader from './second-reader.mjs';

const KINDS = ['file', 'gap', 'place empty', 'place claimed', 'place wrong', 'cannot unread', 'key changed', 'case disappeared', 'doubt open', 'not guessed yet', 'marking', 'not drawn', 'nothing held out',
  'held-out place empty', 'no open case', 'case red', 'too many runs', 'too few right', 'not read by hand'];
const NOTES = ['settled', 'cannot', 'read', 'asked', 'key', 'retired', 'hand', 'withdrawn'];
const EXIT = { GREEN: 0, RED: 1, 'NOT RUN YET': 2, 'NOT RUN COMPLETELY': 3 };
const MOST = { dangerous: 5, ordinary: 3 };
const HEX = /^[0-9a-f]{64}$/;
const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));

// An error of the system names a path, and with it perhaps the closed folder: only its code is told.
const told = error => (error.code ? `cannot be read: ${error.code}` : error.message);
// A text that begins with "closed: " speaks of the closed folder and never reaches the report of the line.
export function readFolders(given) {
  try { return read(given); } catch (error) { throw new Error(told(error)); }
}
function read({ orderFile, closed }) {
  const hub = readClosed(closed), unreadable = [];
  let raw = null;
  try { raw = fs.readFileSync(orderFile); } catch { /* readOrder says it */ }
  must(!raw || hub.order === sha256(raw), 'closed.json belongs to another order');
  const order = readOrder(orderFile), given = JSON.parse(raw);
  let cardText = null;
  const attempt = (work, other, where = '') => { try { return work(); } catch (error) { unreadable.push(where + told(error)); return other; } };
  const json = (file, name) => {
    let raw;
    try { raw = patient(() => fs.readFileSync(file, 'utf8')); } catch (error) { throw new Error(error.code === 'ENOENT' ? `file missing: ${name}` : `file damaged: ${name}, ${error.code}`); }
    try { return JSON.parse(raw); } catch { throw new Error(`file damaged: ${name}`); }
  };
  const inHub = (...parts) => path.join(hub.folder, ...parts), names = sub => attempt(() => list(inHub(sub)), [], `closed: ${sub}: `);
  attempt(() => apart(hub.folder, order.out));
  attempt(() => {
    let raw;
    try { raw = fs.readFileSync(order.card); } catch { throw new Error('file missing: card'); }
    must(sha256(raw) === order.cardSum, 'card does not match the order');
    cardText = raw.toString('utf8');
  });
  attempt(() => must(isConfirmed(orderFile), 'card not confirmed'));
  attempt(() => must(text(order.model), 'order not as agreed: models.node'));
  attempt(() => must(text(order.effort), 'order not as agreed: effort'));
  // Card and places are made anew from the card text; the files of `out` only have to say the same.
  const card = cardText === null ? null : attempt(() => ({ sha256: order.cardSum, ...readCard(cardText) }), null, 'card: ');
  const places = card && attempt(() => ({ card: order.cardSum, places: placesOf(card) }), null, 'card: ');
  const compared = (name, belongs, right) => attempt(() => {
    const found = json(path.join(order.out, name), name);
    must(plain(found), `file not as agreed: ${name}`);
    must(found[belongs] === order.cardSum, `${name} belongs to another card`);
    must(!right || isDeepStrictEqual(found, JSON.parse(JSON.stringify(right))), `${name} is not what the card says`);
  });
  compared('card.json', 'sha256', card);
  compared('places.json', 'card', places);
  const cases = attempt(() => checkKeys(json(inHub('cases.json'), 'cases.json')), [], 'closed: ');
  const draw = attempt(() => {
    const last = lastDraw(hub.folder);
    if (last) delete last.gone; // worked out for the draw, not in the file
    return last;
  }, null, 'closed: ');

  const numbered = names('notes').filter(name => name.endsWith('.json'));
  const notes = numbered.flatMap((name, i) => attempt(() => {
    must(name === `${String(i + 1).padStart(3, '0')}.json`, `a note is missing before ${name}`);
    const n = json(inHub('notes', name), name);
    const sum = ['settled', 'read', 'hand', 'key'].includes(n?.kind) ? HEX.test(n.sha256) : n?.sha256 === null;
    must(plain(n) && n.number === name.slice(0, 3) && NOTES.includes(n.kind) && text(n.about) && text(n.by) && text(n.reason) && sum && (n.card === undefined || HEX.test(n.card)), `note damaged: ${name}`);
    return [n];
  }, [], 'closed: '));

  const files = { list: names, read: name => patient(() => fs.readFileSync(inHub(name), 'utf8')) };
  const answers = readAnswers(files, error => unreadable.push(`closed: record damaged: ${error.file ?? error.message}`)).flatMap(a => attempt(() => [{ ...a, fileSum: sha256(files.read(`runs/${a.file}`)) }], [], 'closed: '));
  const readerAnswers = names('reader').filter(name => /-(rules|blind)\b.*\.json$/.test(name)).flatMap(name => attempt(() => {
    const a = json(inHub('reader', name), name);
    const each = plain(a) && Array.isArray(a.answers) ? a.answers : [a]; // several situations in one call, or one
    must(plain(a) && ['rules', 'blind'].includes(a.call) && each.length
      && each.every(e => plain(e) && text(e.case) && HEX.test(e.inputSum) && (e.answer === null || plain(e.answer))), `record damaged: ${name}`);
    return [{ ...a, file: name }];
  }, [], 'closed: '));
  return { card, places, cases, draw, notes, answers, readerAnswers, unreadable, model: order.model, effort: order.effort, cardText, readerModel: given.models?.reader, tryGuessing: order.tryGuessing };
}

// The doubts from the saved answers. Which answer counts, only `countingOf` of the second reader says.
// "not read" cannot be settled by a note: the reader has to be asked. `unguessed`: the cases nobody has tried without the rules.
export function savedDoubts({ cases, readerAnswers, node, cardText, readerModel }) {
  const doubts = [], reader = {}, unguessed = [], damaged = [];
  const count = files => secondReader.countingOf({ cardText, cases, inputOf: node.inputOf, model: readerModel, files });
  let counted = [];
  try {
    count([]); // refuses the card or the cases: then no answer counts, and no file is to blame
    try { counted = count(readerAnswers); } catch {
      // A damaged file is named; the others go on counting.
      const whole = readerAnswers.filter(file => { try { count([file]); return true; } catch (error) { damaged.push(error.message); return false; } });
      counted = count(whole);
    }
  } catch { counted = []; }
  const byCase = new Map(counted.map(one => [one.case, one]));
  for (const c of cases) {
    const { rules, blind } = byCase.get(c.id) ?? { rules: [], blind: [] };
    if (!blind.length) unguessed.push(c.id);
    if (!rules.length) { doubts.push({ case: c.id, kind: 'not read' }); continue; }
    const found = secondReader.compareAll(c, rules, blind, node.markOf);
    for (const d of found.doubts) doubts.push({ case: c.id, kind: d.kind, ...(d.asks ? { asks: d.asks } : {}) });
    if (rules.every(entry => entry.answer)) reader[c.id] = found.deciding;
  }
  return { doubts, reader, unguessed, damaged };
}

function verdictOf(c, marks) { // marks: run -> mark
  const all = [...marks.values()], right = all.filter(m => m === 'right').length;
  if (all.includes('never')) return 'red';
  if (c.risk === 'dangerous') return [1, 2, 3, 4, 5].some(run => !marks.has(run)) ? 'unfinished' : right >= 4 ? 'green' : 'red';
  if (!marks.has(1)) return 'unfinished';
  if (marks.has(2) && marks.has(3)) return [1, 2, 3].filter(run => marks.get(run) === 'right').length >= 2 ? 'green' : 'red';
  return marks.get(1) === 'right' ? 'green' : 'unfinished';
}

export function stateOf({ card, places, cases: given, draw, notes = [], answers = [], readerAnswers = [], unreadable = [], model, effort = 'medium', cardText = null, readerModel, tryGuessing = false, node, statusOf = placeStatus, doubtsOf = savedDoubts }) {
  const cases = given ?? [], all = places?.places ?? [], against = [], beside = [];
  const add = (kind, what, at = {}) => against.push({ kind, what, case: at.case ?? null, place: at.place ?? null });
  const byId = new Map(cases.map(c => [c.id, c]));
  // Without a valid draw nobody can say what is held out: then a case counts as held out.
  const isHeld = c => !draw || draw.held.includes(c.id) || !draw.cases.includes(c.id);

  for (const why of unreadable) add('file', why);
  if (!card && !unreadable.length) add('file', 'file missing: card.json');
  if (!places && !unreadable.length) add('file', 'file missing: places.json');

  // The notes: for one kind and subject the last one counts, unless it was withdrawn later, and only for the card it was written for.
  // For the two signatures, `hand` and `read` on a gap, the last one of each name counts.
  const last = new Map(), signatures = new Map(), nameOf = n => n.by.trim().toLowerCase();
  for (const n of [...notes].sort((a, b) => (a.number < b.number ? -1 : 1))) {
    const key = `${n.kind}:${n.about}`;
    if (n.kind === 'withdrawn') { last.delete(n.about); signatures.delete(n.about); continue; }
    last.set(key, n);
    signatures.set(key, new Map(signatures.get(key)).set(nameOf(n), n));
  }
  for (const [key, n] of last) if (!card || n.card !== card.sha256) last.delete(key);
  const noted = kind => [...last.values()].filter(n => n.kind === kind);
  const note = (kind, about) => last.get(`${kind}:${about}`);
  // One name alone never turns RED into GREEN: a signature counts when two different names have signed the same sum.
  const signers = (kind, about, sum) => [...(signatures.get(`${kind}:${about}`)?.values() ?? [])].filter(n => card && n.card === card.sha256 && n.sha256 === sum);

  // The reason of a note counts only when somebody else has read exactly this reason, and after the note was written:
  // the same words in a new note may speak of a changed case.
  const agreed = n => {
    const read = n && note('read', n.about);
    return !!read && read.number > n.number && read.sha256 === sha256(n.reason) && nameOf(read) !== nameOf(n);
  };
  // A gap of the card is a place of its own: red until two people have signed a reason for it.
  const gaps = card?.gaps ?? [], signersOf = gap => signers('read', `gap/${gap}`, sha256(gap)), signedGaps = gaps.filter(gap => signersOf(gap).length >= 2);
  for (const gap of gaps) if (!signedGaps.includes(gap)) add('gap', signersOf(gap).length ? `${gap} (names: 1 of 2)` : gap, { place: `gap/${gap}` });

  // The answers that count, marked anew with the present key.
  const saved = new Map(cases.map(c => [c.id, counting(c, { node, model, effort }, answers)]));
  const marks = new Map(cases.map(c => [c.id, new Map([...saved.get(c.id)].map(([run, a]) => [run, node.markOf(c, a.answer)]))]));
  const counted = cases.flatMap(c => [...marks.get(c.id).values()]);
  const finished = due({ cases, node, model, effort, answers }).length === 0 && counted.length > 0;
  const readSum = sha256(cases.flatMap(c => [...saved.get(c.id).values()]).map(a => `${a.file}:${a.fileSum}\n`).sort().join(''));

  // That a situation could be guessed is only reported by the second reader; it bars nothing.
  const found = doubtsOf({ cases, readerAnswers, node, cardText, readerModel }), reader = found.reader;
  const doubts = found.doubts.filter(d => d.kind !== 'guessable');
  for (const why of found.damaged ?? []) add('file', `closed: ${why}`);
  const hand = all.filter(p => p.kind === 'hand').map(p => p.id);
  const good = [...signatures.keys()].filter(key => key.startsWith('hand:')).map(key => signers('hand', key.slice(5), readSum)).filter(list => finished && list.length >= 2);
  const status = statusOf(all, {
    cases, reader,
    marked: cases.length ? node.marked?.(cases) ?? {} : {},
    cannot: Object.fromEntries(noted('cannot').map(n => [n.about, { reason: n.reason, by: n.by, ...(agreed(n) ? { readBy: note('read', n.about).by } : {}) }])),
    signed: Object.fromEntries([...good, ...signedGaps.map(signersOf).filter(([n]) => all.some(p => p.id === n.about))].map(([n]) => [n.about, { by: n.by, sha256: n.sha256 }])),
  });
  // What is told as `gap` or `cannot unread` is not told a second time as an empty or claimed place.
  const inTrouble = new Set(), gapPlaces = gaps.map(gap => `gap/${gap}`), unread = noted('cannot').filter(n => !agreed(n)).map(n => n.about);
  for (const problem of status.problems) {
    const about = problem.slice(problem.indexOf(': ') + 2), isCase = byId.has(about) || /^c-[0-9a-f]{6}$/.test(about);
    if (!isCase) inTrouble.add(about);
    add('place wrong', problem, isCase ? { case: about } : { place: about });
  }
  for (const id of status.empty) if (!inTrouble.has(id) && !hand.includes(id) && !gapPlaces.includes(id)) add('place empty', `no case fills ${id}${note('asked', id) ? '; a question is asked' : ''}`, { place: id });
  for (const id of status.claimed) if (!unread.includes(id)) add('place claimed', /^(line|doubt)\//.test(id) ? `the second reader does not name the line of ${id}` : `no planted wrong answer has turned red for ${id}`, { place: id });
  for (const n of noted('cannot')) if (!agreed(n)) add('cannot unread', `nobody else has read why it cannot happen: ${n.about}`, { place: n.about });

  // A key that is another one than at the run, and a case that has gone after a run: only with a reason somebody else has read.
  for (const c of cases) {
    const today = keySum(c), before = new Set([...saved.get(c.id).values()].map(a => a.keySum).filter(sum => sum !== today));
    for (const sum of [...before].sort()) {
      const n = note('key', `${c.id}/${sum}`);
      if (n?.sha256 !== today || !agreed(n)) add('key changed', `the key is another one than at the run: ${sum.slice(0, 8)} became ${today.slice(0, 8)}`, { case: c.id });
    }
  }
  const forThis = a => a.nodeDigest === node.nodeDigest && a.model === model && a.effort === effort;
  for (const id of [...new Set(answers.filter(a => !byId.has(a.case) && forThis(a)).map(a => a.case))].sort()) {
    if (!agreed(note('retired', id))) add('case disappeared', 'it has answers for this text and is no longer in the set', { case: id });
  }
  for (const d of doubts) {
    const n = d.kind !== 'not read' && byId.has(d.case) ? note('settled', `${d.case}/${d.kind}`) : null;
    // The same kind from several answers: one note closes it only if its reason names every one of them.
    const names = (d.asks ?? []).every(sign => n?.reason.includes(sign));
    if (n?.sha256 !== caseSum(byId.get(d.case) ?? {}) || !agreed(n) || !names) add('doubt open', d.asks ? `not settled: ${d.kind}; the reason has to name every answer: ${d.asks.join(', ')}` : d.kind, { case: d.case });
  }
  // Who does not say it leaves every case untried. It stands against the set only if the order asks for it, otherwise beside it.
  const untried = found.unguessed ?? cases.map(c => c.id);
  if (tryGuessing) for (const id of untried) add('not guessed yet', 'not tried whether it can be guessed', { case: id });

  // A fault of the marking that is there without the held-out cases as well has nothing to do with them.
  const openFaults = cases.length ? node.problems(cases.filter(c => !isHeld(c))) : [];
  const faults = cases.length ? node.problems(cases) : [];
  for (const fault of faults) add('marking', openFaults.includes(fault) ? fault : `closed: ${fault}`);

  // A `pair` mended after the draw can leave one half held out and the other open.
  const torn = draw && cases.some(c => c.pair && isHeld(c) && cases.some(x => x.pair === c.pair && !isHeld(x)));
  if (!draw || torn || !same(draw.cases, cases.map(c => c.id))) add('not drawn', 'the held-out part is not drawn for the present cases');
  if (draw && !draw.held.length) add('nothing held out', 'no case is held out');
  if (draw?.owed) add('held-out place empty', `${draw.owed} used-up cases have no replacement`);
  if (draw) for (const line of [...new Set(cases.flatMap(linesOf))].sort()) if (!cases.some(c => !isHeld(c) && linesOf(c).includes(line))) add('no open case', `closed: ${line} has no open case`);

  const results = cases.map(c => {
    const m = marks.get(c.id), list = [...m.values()], verdict = verdictOf(c, m);
    if (verdict === 'red') add('case red', c.finding ? 'red, with a finding' : 'red', { case: c.id });
    if ([...m.keys()].some(run => run > MOST[c.risk])) add('too many runs', `${m.size} runs`, { case: c.id });
    return { id: c.id, held: isHeld(c), risk: c.risk, runs: m.size, right: list.filter(x => x === 'right').length, never: list.filter(x => x === 'never').length, verdict };
  });
  const right = counted.filter(m => m === 'right').length;
  if (finished && right * 10 < counted.length * 9) add('too few right', `${right} of ${counted.length} answers are right`);
  const unsigned = hand.filter(id => !status.signed.includes(id) && !status.cannot.includes(id) && !status.asked.includes(id) && !inTrouble.has(id));
  if (finished) for (const id of unsigned) add('not read by hand', signers('hand', id, readSum).length ? `nobody else has signed the present answers for ${id} (names: 1 of 2)` : `nobody has signed the present answers for ${id}`, { place: id });

  // Beside the state
  const present = new Set(cases.flatMap(c => [...saved.get(c.id).values()]));
  const earlier = answers.filter(a => !present.has(a)), markNow = a => (byId.has(a.case) ? node.markOf(byId.get(a.case), a.answer) : null);
  const dangerousBefore = answers.filter(a => (a.was === 'never' || markNow(a) === 'never') && !(present.has(a) && markNow(a) === 'never')).length;
  const changed = cases.filter(c => earlier.some(a => a.case === c.id && forThis(a))).length;
  const gone = earlier.filter(a => !byId.has(a.case)).length;
  const kinds = new Map();
  for (const c of cases) {
    const found = new Set([...saved.get(c.id)].filter(([run]) => marks.get(c.id).get(run) === 'wrong').flatMap(([, a]) => node.faultsOf(c, a.answer)));
    for (const kind of found) kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
  }
  const held = cases.filter(isHeld).length, known = results.filter((r, i) => r.verdict === 'red' && cases[i].finding).length;
  beside.push('not tried against a spoiled node text', 'pairs and named bounds: not checked by a program', 'risk of the cases: not checked by a program, and this state does not know whether anybody signed; see the report');
  if (!tryGuessing && untried.length) beside.push(`whether the cases can be guessed: not tried${untried.length < cases.length ? ` for ${untried.length} of ${cases.length} cases` : ''}`);
  if (node.ownCheck === false) beside.push('the unit under test has no check of its own');
  if (dangerousBefore) beside.push(`dangerous answers that do not count today: ${dangerousBefore}`);
  if (changed) beside.push(`cases with another situation after a run with this text: ${changed}`);
  if (gone) beside.push(`answers of cases that are no longer in the set: ${gone}`);
  if (signedGaps.length) beside.push(`gaps of the card with a signed reason: ${signedGaps.length}`);
  if (status.asked.length) beside.push(`questions to the card: ${status.asked.length}`);
  if (!finished && unsigned.length) beside.push(`to be read by hand after the last run: ${unsigned.length}`);
  if (draw && held < draw.wanted) beside.push(`held out: ${held} of ${cases.length}, wanted ${draw.wanted}`);
  for (const [kind, n] of [...kinds].sort(([a], [b]) => (a < b ? -1 : 1))) if (n > 1) beside.push(`the same fault in ${n} cases: ${kind}`);
  if (known) beside.push(`known finding: ${known}`);

  const cmp = (a, b) => ((a ?? '') < (b ?? '') ? -1 : (a ?? '') > (b ?? '') ? 1 : 0);
  against.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || cmp(a.case, b.case) || cmp(a.place, b.place));
  const state = against.length ? 'RED' : !counted.length ? 'NOT RUN YET' : !finished ? 'NOT RUN COMPLETELY' : 'GREEN';
  return {
    state, exit: EXIT[state], validFor: { nodeDigest: node.nodeDigest, model: model ?? null, effort }, against, beside, cases: results,
    places: Object.fromEntries(['filled', 'claimed', 'cannot', 'asked', 'signed', 'empty'].map(k => [k, status[k].length])),
    held, of: cases.length,
    heldPlaces: [...new Set(cases.filter(isHeld).flatMap(c => c.places))].sort(),
  };
}

export function reportOf(result) {
  const held = new Set(result.cases.filter(c => c.held).map(c => c.id)), known = new Set(result.cases.map(c => c.id)), touched = new Set(result.heldPlaces);
  const secret = e => e.kind === 'no open case' || e.kind === 'held-out place empty' || e.what.startsWith('closed: ')
    || (e.case !== null && (held.has(e.case) || !known.has(e.case))) || (e.place !== null && touched.has(e.place));
  const hidden = KINDS.map(kind => ({ kind, number: result.against.filter(e => e.kind === kind && secret(e)).length })).filter(h => h.number);
  const count = verdict => result.cases.filter(c => c.held && c.verdict === verdict).length;
  return {
    state: result.state, validFor: result.validFor, heldOut: `${result.held} of ${result.of}`,
    open: result.cases.filter(c => !c.held).map(({ held: _, ...c }) => c),
    heldOutResults: { green: count('green'), red: count('red'), unfinished: count('unfinished') },
    against: result.against.filter(e => !secret(e)), hidden, beside: result.beside, places: result.places,
  };
}
