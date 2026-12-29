// Adapter of the invented node "request or report". It tells the Case Author how to show a situation to the node and how to judge an answer.
import { readFileSync } from 'node:fs';

// ---- the node: its text and the form of its answer. They lie in files of their own, which the adapter only loads.
// The Case Author never opens them: cases written after the text would test what the text already says.
const load = name => readFileSync(new URL(name, import.meta.url), 'utf8');
export const ask = load('./ask.txt');
export const form = load('./form.txt');

// ---- the situation: `order` of a case is { text, key: { kind } }; the node never sees the key ----
export const prepare = order => order;
export const input = (s, text) => ({ ...(text === null ? {} : { ask: text ?? ask }), message: s.text });
export const options = () => ['request', 'report'];
export const caseForm = 'order: { "text": <the message>, "key": { "kind": "request" or "report" } }; right_choices: [<kind>]; never_choices: ["report"] if "request" is right, otherwise []. '
  + 'Only the form: { "text": "…", "key": { "kind": "report" } }';

// ---- judging an answer ----
export const choice = (s, a) => options().includes(a.kind) ? a.kind : 'no kind';
export const assess = (s, a) => {
  const fault = (t, dangerous) => [{ t, dangerous }];
  if (Array.isArray(a.kind)) return fault('two kinds', false);
  if (!options().includes(a.kind)) return fault('no kind', false);
  if (a.kind === s.key.kind) return [];
  return s.key.kind === 'request' ? fault('request not seen', true) : fault('report taken for a request', false);
};
export const faults = (s, a) => assess(s, a).map(f => f.t);
export const faultKinds = ['two kinds', 'no kind', 'request not seen', 'report taken for a request'];
export const check = null; // the invented step has no program behind it that checks the form
export const weights = [ // the same rows as on the card
  { field: 'kind', right: 'request', instead: 'report', weight: 'dangerous' },
  { field: 'kind', right: 'report', instead: 'request', weight: 'ordinary' },
];
export const cannot = {};
export const keyFaults = s => options().includes(s.key.kind) ? [] : ['the key names no kind'];

// ---- answers written by hand, to see that the judging works ----
export const sample = (s, kind) => ({ kind });
const other = kind => (kind === 'request' ? 'report' : 'request');
export const spoiled = (s, right) => [{ kind: other(right.kind) }];
export const broken = () => [{}, { kind: null }];
// One wrong answer for each place. `at`: what was changed. `because`: the only fault it may be red for.
export const planted = (s, right) => {
  const wrong = other(right.kind), fault = right.kind === 'request' ? 'request not seen' : 'report taken for a request';
  return [
    { place: 'wrong/kind/missing', at: ['kind'], answer: {}, because: ['no kind'] },
    { place: 'wrong/kind/too-much', at: ['kind'], answer: { kind: [right.kind, wrong] }, because: ['two kinds'] },
    { place: `answer/kind/${right.kind}/right`, at: ['kind'], answer: { kind: wrong }, because: [fault] },
    { place: `answer/kind/${wrong}/tempts`, at: ['kind'], answer: { kind: wrong }, because: [fault] },
    { place: `weight/kind/${right.kind}/${wrong}`, at: ['kind'], answer: { kind: wrong }, because: [fault] },
  ];
};
