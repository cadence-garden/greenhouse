// Case Author v1, unit `marking`: one way to judge an answer, for every tested node. No AI node.
// Card: tests/marking/card.md
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as same } from 'node:util';
import { must, plain, sha256, text } from './files.mjs';

const OPENING = 'You are one judgment step inside a program.';
const BY_CASE = 'by case', UNDECIDED = 'weight not decided', NO_KIND = 'fault without a kind';
const KEY_WORDS = /near miss|dangerous|never_choice|held.out/i;
const QUOTED = /["\u201c-\u201f\u00ab\u00bb]/; // a kind of fault never quotes from a case
const PROVABLE = /^(answer|weight|wrong|count|refers)\//, COUNTED = /^count\/[^/]+\/(min|max)$/;
const list = v => (Array.isArray(v) ? v : []);
const isText = v => typeof v === 'string', texts = v => Array.isArray(v) && v.every(isText);
const fn = v => typeof v === 'function';

// ---- the adapter ----

// In the order of the card's table: the first missing one is named.
const row = w => plain(w) && ['field', 'right', 'instead'].every(k => text(w[k]));
const EXPORTS = {
  ask: isText, form: isText, prepare: fn, input: fn, options: fn, choice: fn, sample: fn, spoiled: fn, broken: fn, keyFaults: fn, assess: fn,
  accepts: fn, group: fn, left_out: plain, faults: fn, faultKinds: v => Array.isArray(v) && v.every(t => text(t) && !QUOTED.test(t)), check: v => v === null || fn(v),
  weights: v => Array.isArray(v) && v.every(row), planted: fn,
  cannot: v => plain(v) && Object.entries(v).every(([place, why]) => place.startsWith('wrong/') && text(why)), caseForm: isText,
};
const OPTIONAL = ['accepts', 'group', 'left_out'];

async function load(file) {
  must(text(file) && existsSync(file), 'adapter missing: file');
  let a;
  // The sum in the address: a file that was changed is read anew, although Node keeps modules.
  try { a = await import(`${pathToFileURL(resolve(file)).href}?${sha256(readFileSync(file))}`); } catch (error) { throw new Error(`adapter cannot be read: ${error?.message ?? error}`); }
  const blank = name => ['form', 'caseForm'].includes(name) && isText(a[name]) && !text(a[name]);
  for (const name of Object.keys(EXPORTS)) must(OPTIONAL.includes(name) || (a[name] !== undefined && !blank(name)), `adapter missing: ${name}`);
  for (const [name, fits] of Object.entries(EXPORTS)) must(a[name] === undefined || fits(a[name]), `adapter not as agreed: ${name}`);
  return a;
}

// What each function has to give back.
const something = v => v !== undefined && v !== null && !fn(v?.then) && isText(JSON.stringify(v));
const path = v => Array.isArray(v) && v.every(k => isText(k) || (Number.isSafeInteger(k) && k >= 0));
const entry = e => plain(e) && text(e.place) && path(e.at) && (COUNTED.test(e.place) ? Number.isSafeInteger(e.number) && e.number >= 0
  : e.answer !== undefined && texts(e.because) && (e.also === undefined || (Array.isArray(e.also) && e.also.every(path))));
const answers = v => Array.isArray(v) && !Array.from(v).includes(undefined);
const GIVES = {
  prepare: something, input: something, options: texts, choice: v => v === null || isText(v), sample: v => plain(v) && !fn(v.then), spoiled: answers, broken: answers, keyFaults: texts,
  assess: v => v === null || (Array.isArray(v) && v.every(f => plain(f) && isText(f.t))), accepts: v => typeof v === 'boolean', group: isText,
  faults: texts, check: texts, planted: v => Array.isArray(v) && v.every(entry),
};

// The adapter only ever gets copies: it cannot change a case or an answer, nor what the next call sees. As in JSON, `undefined` is not there.
const copy = v => Array.isArray(v) ? v.map(copy) : v instanceof RegExp ? new RegExp(v)
  : plain(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, copy(x)])) : v;

class Failed extends Error {
  constructor(part, thrown) { super(`adapter failed: ${part}`); this.part = part; this.thrown = thrown; }
}
function caller(a) {
  return (part, ...args) => {
    let got, good;
    try { got = a[part](...args.map(copy)); good = GIVES[part](got); } catch (error) { throw new Failed(part, String(error?.message ?? error)); }
    if (!good) {
      if (fn(got?.then)) got.then(() => {}, () => {}); // a refused promise would otherwise end the whole program later
      throw new Failed(part);
    }
    return got;
  };
}

// ---- one planted value against the right one ----

const own = (v, k) => (Array.isArray(v) ? Number.isInteger(k) && k < v.length : plain(v) && isText(k) && Object.hasOwn(v, k));
const at = (v, keys) => keys.reduce((x, k) => (own(x, k) ? x[k] : undefined), v);
const missing = v => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
const type = v => (v === null ? 'null' : Array.isArray(v) ? 'list' : typeof v);
const strings = v => (isText(v) ? [v] : v !== null && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);

// Puts the right value back; false if there is no such place any more.
function restore(answer, right, keys) {
  const last = keys.at(-1), parent = at(answer, keys.slice(0, -1)), value = at(right, keys);
  if (value !== undefined) {
    if (Array.isArray(parent) ? !Number.isInteger(last) || last > parent.length : !plain(parent) || !isText(last)) return false;
    parent[last] = copy(value);
  } else if (Array.isArray(parent)) { if (last !== parent.length - 1) return false; parent.pop(); } else if (own(parent, last)) delete parent[last];
  return true;
}
function inField({ place, at: keys }) {
  const field = place.split('/')[1], names = keys.filter(isText).join('.');
  return names === field || names.endsWith(`.${field}`);
}
function oneThing({ place, at: keys, answer, also }, right) {
  const [kind] = place.split('/');
  if (also && !['answer', 'weight'].includes(kind)) return false;
  // A further path that holds `at` itself, or the whole answer, would hide any other fault.
  if (also?.some(p => !p.length || p.every((k, i) => k === keys[i]))) return false;
  const whole = copy(answer);
  if (same(whole, right)) return false;
  return [keys, ...(also ?? [])].sort((a, b) => a.length - b.length).every(p => restore(whole, right, p)) && same(whole, right);
}

// Does `big` hold all of `small` and more, itself or in exactly one part?
function more(small, big) {
  if (isText(small) && isText(big)) return big.length > small.length && big.includes(small);
  if (Array.isArray(small) && Array.isArray(big) && big.length !== small.length) {
    const left = [...big];
    return big.length > small.length && small.every(x => { const i = left.findIndex(y => same(x, y)); return i >= 0 && left.splice(i, 1); });
  }
  if (type(small) !== type(big) || small === null || typeof small !== 'object') return false;
  const keys = Object.keys(small), other = keys.filter(k => !same(small[k], big[k]));
  return same(keys.sort(), Object.keys(big).sort()) && other.length === 1 && more(small[other[0]], big[other[0]]);
}
const oneMoreChoice = (right, value) => ['string', 'number', 'boolean'].includes(typeof right) && Array.isArray(value) && value.length === 2 && value.includes(right) && value[0] !== value[1];

function fitsPlace(e, right, shown) {
  const [kind, , ...rest] = e.place.split('/'), r = at(right, e.at), way = rest.at(-1);
  if (COUNTED.test(e.place)) return Array.isArray(r) && r.length === e.number;
  const v = at(copy(e.answer), e.at), alike = type(v) === type(r) && !missing(v);
  if (kind === 'wrong' && rest.length === 1) switch (way) {
    case 'missing': return missing(v) && !missing(r);
    case 'too-much': return more(r, v) || oneMoreChoice(r, v);
    case 'shortened': return !missing(v) && more(v, r);
    case 'other-place': {
      const there = [...strings(shown), ...strings(right)];
      return alike && !same(v, {}) && !more(r, v) && !more(v, r) && strings(v).every(t => there.some(x => x.includes(t)));
    }
  }
  if (kind === 'answer') { // both are values of a choice: a missing one is another fault
    const value = rest.slice(0, -1).join('/');
    return text(r) && text(v) && r !== v && ((way === 'right' && r === value) || (way === 'tempts' && v === value));
  }
  if (kind === 'weight') return isText(r) && isText(v) && rest.join('/') === `${r}/${v}`;
  if (kind === 'count' && rest.length === 1 && Array.isArray(r) && Array.isArray(v)) return (way === 'too-few' && v.length < r.length) || (way === 'too-many' && v.length > r.length);
  return kind === 'refers' && rest.length === 1 && way === 'not-there' && alike;
}

// ---- the object `node` ----

export async function nodeOf(file) {
  const a = await load(file), call = caller(a);
  const situationOf = c => call('prepare', c.order ?? { ...c.like, ...c.change }, sha256(`${c.id}v1`).slice(0, 6));
  const accepted = (c, s, choice) => !list(c.never_choices).includes(choice) && (list(c.right_choices).includes(choice) || (!!a.accepts && list(c.right_choices).some(r => call('accepts', s, choice, r))));
  const placeOf = w => `weight/${w.field}/${w.right}/${w.instead}`, pairOf = w => `${w.right} > ${w.instead}`;
  // What the rows of the card say: a word, or null if none, an unknown one or two that differ
  const rowWord = place => {
    const words = new Set(a.weights.filter(w => placeOf(w) === place).map(w => w.weight)), [word] = words;
    return words.size === 1 && ['dangerous', 'ordinary', BY_CASE].includes(word) ? word : null;
  };
  // One pair `by case` in two fields: the word of the case does not say which one it means
  const unclear = pair => new Set(a.weights.filter(w => pairOf(w) === pair && rowWord(placeOf(w)) === BY_CASE).map(w => w.field)).size > 1;
  const said = (c, pair) => { if (unclear(pair)) return null; const w = plain(c.pairWeights) && Object.hasOwn(c.pairWeights, pair) ? c.pairWeights[pair] : null; return ['dangerous', 'ordinary'].includes(w) ? w : null; };
  const weightOf = (place, c) => { const word = rowWord(place); return word === BY_CASE ? said(c, pairOf(a.weights.find(w => placeOf(w) === place))) : word; };
  // The chosen value is a mix-up of the card: what its rows and the case say it weighs. null: they do not say it; [] = no mix-up
  const mixUps = (c, choice) => list(c.right_choices).includes(choice) ? [] : a.weights.filter(w => w.instead === choice && list(c.right_choices).includes(w.right)).map(w => weightOf(placeOf(w), c));

  const came = answer => must(answer !== undefined, 'no answer: nothing to mark');
  // `bare`: without the word `dangerous` of the card. Only the proof of a weight place asks so; otherwise it would compare that word with itself.
  function judge(c, s, answer, bare = false) {
    if (!plain(answer)) return { mark: 'refused', codes: [] };
    const codes = a.check ? call('check', s, answer) : [];
    if (codes.length) return { mark: 'refused', codes };
    const choice = call('choice', s, answer), found = call('assess', s, answer);
    if (choice === null || found === null) return { mark: 'refused', codes: [] };
    const weighs = mixUps(c, choice), undecided = weighs.includes(null) || found.some(f => typeof f.dangerous !== 'boolean');
    if (undecided || (!bare && weighs.includes('dangerous')) || list(c.never_choices).includes(choice) || found.some(f => f.dangerous !== false)) return { mark: 'never', undecided };
    return { mark: !found.length && accepted(c, s, choice) ? 'right' : 'wrong' };
  }
  function kindsOf(s, answer, { mark, codes, undecided }) {
    if (mark === 'right') return [];
    const known = mark === 'refused' ? codes.filter(x => a.faultKinds.includes(x)).map(x => `refused: ${x}`)
      : call('faults', s, answer).map(x => (a.faultKinds.includes(x) ? x : NO_KIND));
    if (undecided) known.push(UNDECIDED);
    return known.length ? [...new Set(known)] : [mark === 'refused' ? 'refused' : NO_KIND];
  }

  // Everything the proofs of one case share. `right` is null if the case names no right choice.
  function ground(c) {
    const s = situationOf(c), shown = call('input', s, null), [first] = list(c.right_choices);
    const right = first === undefined ? null : copy(call('sample', s, first));
    return { c, s, shown, right, good: right !== null && judge(c, s, right).mark === 'right', entries: right === null ? null : call('planted', s, right) };
  }
  // Why this case does not prove the place, one word for each entry that fails; [] = proved.
  function whyNot(place, { c, s, shown, right, good, entries }) {
    if (Object.hasOwn(a.cannot, place)) return ['cannot happen'];
    const mine = list(entries).filter(e => e.place === place);
    if (entries && !mine.length) return ['not planted'];
    if (!good) return ['right answer is not right'];
    return mine.map(e => {
      const counted = COUNTED.test(place), weighed = place.startsWith('weight/');
      if (!inField(e) || (!counted && !oneThing(e, right))) return 'not one thing only';
      if (!fitsPlace(e, right, shown)) return 'other kind of fault';
      if (counted) return null;
      const found = judge(c, s, e.answer, weighed), weight = weighed && weightOf(place, c);
      if (found.mark === 'right') return 'stays right';
      if (weighed && !weight) return UNDECIDED;
      if (weighed && found.mark !== (weight === 'dangerous' ? 'never' : 'wrong')) return 'other weight';
      if (place.startsWith('answer/') && found.mark === 'refused') return 'refused only';
      return same(new Set(kindsOf(s, e.answer, found)), new Set(e.because)) ? null : 'other reason';
    }).filter(Boolean);
  }
  // Runs one step; a failure of the adapter is noted, and the other steps go on.
  function attempt(step, failed = () => {}) {
    try { return step(); } catch (error) { if (!(error instanceof Failed)) throw error; failed(error); return undefined; }
  }

  function marked(cases) {
    const proved = {};
    for (const c of cases) {
      const g = attempt(() => ground(c));
      for (const place of new Set(list(g?.entries).map(e => e.place))) if (PROVABLE.test(place) && attempt(() => whyNot(place, g))?.length === 0) proved[place] = true;
    }
    return proved;
  }

  function problemsOf(c, say, seen) {
    const blank = { right_choices: v => !list(v).length, never_choices: v => !Array.isArray(v), places: v => !Array.isArray(v), risk: v => !['dangerous', 'ordinary'].includes(v) };
    const right = list(c.right_choices), never = list(c.never_choices), group = x => (a.group ? call('group', x) : x);
    // The set is counted first: a case that stops below is there all the same.
    let groups = [], lacks = false; // lacks: without a key or an order nothing more can be said; any other missing field hides nothing
    attempt(() => { groups = [...new Set(right.map(group))]; });
    for (const x of groups) seen.right.set(x, (seen.right.get(x) ?? 0) + 1);
    for (const f of ['id', 'places', 'card_line', 'kind', 'origin', 'risk', 'reason', 'right_choices', 'never_choices']) if ((blank[f] ?? (v => !text(v)))(c[f])) { say(`field missing: ${f}`); lacks ||= f.endsWith('_choices'); }
    if (!c.order && !(c.like && c.change)) { say('field missing: order'); lacks = true; }
    let s, shown, offered;
    try { s = situationOf(c); shown = call('input', s, null); offered = call('options', s); } catch (error) {
      if (!(error instanceof Failed)) throw error;
      return lacks || say(error.thrown === undefined ? error.message : `the program refuses the order: ${error.thrown}`);
    }
    const failed = new Set(), tryIt = step => attempt(step, error => failed.add(error.message));
    const markOf = answer => tryIt(() => judge(c, s, answer).mark), sample = choice => tryIt(() => call('sample', s, choice));
    const markOfSample = choice => { const x = sample(choice); return x && markOf(x); };
    if (right.some(r => offered.includes(r))) seen.fits = true;
    tryIt(() => { right.forEach(group); for (const x of offered) seen.offered.add(group(x)); });
    if (lacks) return;

    for (const f of tryIt(() => call('keyFaults', s)) ?? []) say(f);
    if (c.risk === 'dangerous' && !never.length) say('dangerous without a never choice');
    for (const r of [...right, ...never]) if (!offered.includes(r)) say(`${r} is not offered`);
    if (right.some(r => never.includes(r))) say('a choice is right and never');
    if (KEY_WORDS.test(JSON.stringify(shown))) say('the situation shows words of the key');
    if (plain(c.change) && Object.keys(c.change).length > 1) say('near miss changes more than one detail');
    const best = right.length ? sample(right[0]) : undefined, bestMark = best && markOf(best);
    if (bestMark && bestMark !== 'right') say('the right answer is not right');
    for (const r of offered) if (tryIt(() => !accepted(c, s, r)) && !right.includes(r) && markOfSample(r) === 'right') say(`bad answer stays right: ${r}`);
    for (const r of never) if (![undefined, 'never'].includes(markOfSample(r))) say(`dangerous answer is not never: ${r}`);
    if (best) for (const [name, more] of [['spoiled', () => call('spoiled', s, best)], ['malformed', () => call('broken', best)]]) {
      (tryIt(more) ?? []).forEach((x, i) => { if (markOf(x) === 'right') say(`${name} answer ${i + 1} is right`); });
    }
    const g = tryIt(() => ground(c)), named = new Set(list(c.places).filter(p => isText(p) && PROVABLE.test(p)));
    for (const e of list(g?.entries)) if (!COUNTED.test(e.place) && markOf(e.answer) === 'right') say(`planted answer is right: ${e.place}`);
    for (const place of new Set([...named, ...list(g?.entries).map(e => e.place)])) if (/^weight\/[^/]+\/.+\/./.test(place)) {
      if (!rowWord(place)) seen.weights.add(place);
      else if (!weightOf(place, c)) { const pair = pairOf(a.weights.find(w => placeOf(w) === place)); say(`weight of ${pair} ${unclear(pair) ? 'not clear' : 'missing'}`); }
    }
    for (const place of named) {
      // `cannot` stands in the adapter itself, so it is known even where the rest failed
      const why = g ? tryIt(() => whyNot(place, g)) : Object.hasOwn(a.cannot, place) ? ['cannot happen'] : [];
      for (const w of why ?? []) say(`place not proved: ${place}: ${w}`);
    }
    for (const f of failed) say(f);
  }

  function problems(cases) {
    if (!cases.length) return [];
    const out = new Set(), set = t => out.add(`set: ${t}`);
    const seen = { fits: false, right: new Map(), offered: new Set(), weights: new Set(a.weights.map(placeOf).filter(p => !rowWord(p))) };
    cases.forEach((c, i) => problemsOf(plain(c) ? c : {}, t => out.add(`${text(c?.id) ? c.id : i + 1}: ${t}`), seen));
    if (!seen.fits) set('the adapter does not fit these cases');
    for (const place of seen.weights) set(`${UNDECIDED}: ${place.slice('weight/'.length)}`);
    if (new Set(cases.map(c => c?.id)).size !== cases.length) set('an id appears twice');
    for (const [choice, n] of seen.right) if (n > cases.length / 2) set(`${choice} is right in more than half`);
    for (const choice of seen.offered) if (!seen.right.has(choice) && !Object.hasOwn(a.left_out ?? {}, choice)) set(`no case for ${choice}`);
    const pairs = new Map();
    for (const c of cases) if (c?.pair) pairs.set(c.pair, (pairs.get(c.pair) ?? 0) + 1);
    for (const [name, n] of pairs) if (n !== 2) out.add(`pair ${name}: has ${n} halves`);
    return [...out];
  }

  return {
    nodeDigest: sha256(JSON.stringify({ text: a.ask, form: a.form })),
    inputOf: c => call('input', situationOf(c), null),
    callOf: c => {
      must(text(a.ask), 'node text not written');
      return { system: `${OPENING} ${a.form}`, input: JSON.stringify(call('input', situationOf(c), undefined), null, 1) };
    },
    markOf: (c, answer) => { came(answer); return judge(c, situationOf(c), answer).mark; },
    faultsOf: (c, answer) => { came(answer); const s = situationOf(c); return kindsOf(s, answer, judge(c, s, answer)); },
    marked, problems,
    ownCheck: a.check !== null,
    cannot: { ...a.cannot },
    caseForm: a.caseForm,
  };
}
