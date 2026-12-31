// The one command of the Case Author. It joins the units and decides nothing itself. Card: tests/command/card.md.
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { create, flushed, inputSum, list, patient, plain, sha256, text } from './units/files.mjs';

const COMMANDS = { // words after the order, options with a value, options alone; closed: its output is not for the line
  start: {}, state: { alone: ['full'] }, run: { closed: true }, next: { closed: true }, give: { words: ['answer.json'], closed: true }, read: { closed: true },
  note: { words: ['note.json'], closed: true }, 'use-up': { words: ['case id'], values: ['why', 'by'], closed: true }, 'hand-out': {}, close: { words: ['folder', 'closed.json'], closed: true },
};
const EXIT = { GREEN: 0, RED: 1, 'NOT RUN YET': 2, 'NOT RUN COMPLETELY': 3 };
const RUNNING = ['not read by hand', 'case red', 'too few right']; // these may stand against a set, and running still makes sense
const GUESSING = ['not guessed yet', ...RUNNING]; // a closed list: any other kind keeps the calls without rules waiting
const BY_HAND = 'write cases.json by hand, see instruction.md'; // version 1.2 has no unit `write` yet
const HIDDEN = 'closed: something is wrong in the closed part';
const stop = why => { throw new Error(why); };

const load = async () => Object.fromEntries(await Promise.all(['places', 'marking', 'second-reader', 'hold-out', 'run', 'state'].map(async name => [name, await import(`./units/${name}.mjs`)])));

function readArgs([command, orderFile, ...rest]) {
  if (!command) stop('missing: command');
  const shape = Object.hasOwn(COMMANDS, command) ? COMMANDS[command] : stop(`unknown command: ${command}`);
  if (!orderFile || orderFile.startsWith('--')) stop('missing: order.json');
  const words = [], options = {}, values = ['closed', ...(shape.values ?? [])];
  for (let i = 0; i < rest.length; i++) {
    const name = rest[i].startsWith('--') ? rest[i].slice(2) : null;
    if (name === null) words.push(rest[i]);
    else if ((shape.alone ?? []).includes(name)) options[name] = true;
    else if (values.includes(name)) options[name] = rest[++i] ?? stop(`missing: --${name}`);
    else stop(`unknown option: ${rest[i]}`);
  }
  for (const [i, word] of (shape.words ?? []).entries()) if (!words[i]) stop(`missing: ${word}`);
  if (words.length > (shape.words ?? []).length) stop(`unknown option: ${words.at(-1)}`);
  for (const name of [...(command === 'start' || command === 'close' ? [] : ['closed']), ...(shape.values ?? [])]) if (!options[name]) stop(`missing: --${name}`);
  return { command, orderFile, words, options };
}

// An error of the system names the file with its full path, and so the closed folder: of it only the code is told.
const ofSystem = error => error?.syscall !== undefined || error?.name === 'SystemError' || /^(E[A-Z0-9]+|ERR_FS_\w+)$/.test(error?.code ?? '');
const told = (error, step) => ofSystem(error) ? `${step}: files cannot be read or written (${/E[A-Z0-9]+$/.exec(error.code ?? '')?.[0] ?? 'unknown'})` : null;

// Does this text name a case or the closed folder? What cannot be read counts as yes.
function shows(said, closedFile) {
  try {
    const folder = path.resolve(path.dirname(path.resolve(closedFile)), JSON.parse(fs.readFileSync(closedFile, 'utf8')).folder), cases = path.join(folder, 'cases.json');
    const ids = fs.existsSync(cases) ? [...fs.readFileSync(cases, 'utf8').matchAll(/"id"\s*:\s*"([^"]+)"/g)].map(m => m[1]) : [], flat = x => x.replaceAll('\\', '/').toLowerCase();
    return [folder, path.basename(folder), ...ids].some(x => flat(said).includes(flat(x)));
  } catch { return true; }
}

// What `read` says before it pays. The first line names no case and no file, so it can go into a report.
function asks({ call, calls, cases, of, big, anew }) {
  const kind = call === 'rules' ? 'with the rules' : 'without the rules', so = big ? `; the biggest call so far had ${big.toLocaleString('en-US')} tokens` : '';
  return [`asks: ${calls} ${calls === 1 ? 'call' : 'calls'} ${kind} for ${cases.length} of ${of} cases${so}`, `cases: ${cases.join(', ')}`, ...anew.map(id => `asked anew: ${id}, two old answers`)];
}
const countKinds = against => [...new Set(against.map(a => a.kind))].map(kind => `${kind} ${against.filter(a => a.kind === kind).length}`).join(', ');

const alive = pid => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };

// One writing command at a time for one order. A lock of a process that has ended is taken over.
function lock(folder, command, now, printError) {
  const file = path.join(folder, 'lock.json'), mine = JSON.stringify({ command, pid: process.pid, id: randomUUID(), at: now() });
  for (let left = 3; left; left--) {
    if (create(file, mine)) return () => { if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === mine) patient(() => fs.rmSync(file, { force: true })); };
    let old = null;
    try { old = JSON.parse(patient(() => fs.readFileSync(file, 'utf8'))); } catch { /* gone meanwhile, or damaged */ }
    if (old && alive(old.pid)) stop(`busy: ${old.command} since ${old.at}`);
    if (old) printError(`lock of a process that has ended taken over: ${old.command} since ${old.at}`);
    patient(() => fs.rmSync(file, { force: true }));
  }
  stop('busy: another command since just now');
}

function replaceWhole(file, content) {
  const tmp = path.join(path.dirname(file), `${randomUUID()}.tmp`);
  try { flushed(tmp, content); patient(() => fs.renameSync(tmp, file)); } finally { fs.rmSync(tmp, { force: true }); }
}

// card: the sum of the confirmed card. A note belongs to one card; whoever hands it in does not give it.
function addNote({ file, folder, now, world, card }) {
  let n = null;
  try { n = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { stop('note not as agreed: no JSON'); }
  const field = (ok, name) => ok || stop(`note not as agreed: ${name}`);
  field(plain(n), 'no JSON');
  for (const k of Object.keys(n)) field(['kind', 'about', 'by', 'reason', 'sha256'].includes(k), k);
  field(['settled', 'cannot', 'read', 'asked', 'key', 'retired', 'hand', 'withdrawn'].includes(n.kind), 'kind');
  for (const k of ['about', 'by', 'reason']) field(text(n[k]), k);
  const summed = ['settled', 'read', 'key', 'hand'].includes(n.kind);
  field(summed ? /^[0-9a-f]{64}$/.test(n.sha256) : (n.sha256 ?? null) === null, 'sha256');
  let read = null; // the note that a `read` answers
  if (n.kind === 'read' && !n.about.startsWith('gap/')) {
    read = [...world.notes].reverse().find(o => ['settled', 'cannot', 'key', 'retired'].includes(o.kind) && o.about === n.about);
    if (!read || read.card !== card) stop('note not as agreed: about');
    if (read.by.trim().toLowerCase() === n.by.trim().toLowerCase()) stop(`read by the same: ${n.by}`);
    field(sha256(read.reason) === n.sha256, 'sha256');
  }
  // The same note again changes nothing, unless it was withdrawn or replaced in between. A `read` older than the note it answers says nothing about it,
  // and a `withdrawn` nothing about what was written after it.
  const last = [...world.notes].reverse().find(o => (o.kind === n.kind && o.about === n.about) || (o.kind === 'withdrawn' && o.about === `${n.kind}:${n.about}`) || (n.kind === 'withdrawn' && n.about === `${o.kind}:${o.about}`));
  if (last && last.card === card && !(read && Number(last.number) < Number(read.number)) && ['kind', 'about', 'by', 'reason'].every(k => last[k] === n[k]) && (last.sha256 ?? null) === (n.sha256 ?? null)) return { number: last.number, kind: n.kind, about: n.about };
  for (let i = list(path.join(folder, 'notes')).length + 1; ; i++) {
    const number = String(i).padStart(3, '0');
    if (create(path.join(folder, 'notes', `${number}.json`), JSON.stringify({ number, kind: n.kind, about: n.about, by: n.by, reason: n.reason, sha256: summed ? n.sha256 : null, card, at: now() }, null, 2))) return { number, kind: n.kind, about: n.about };
  }
}

export async function main(args, { print = t => console.log(t), printError = t => console.error(t), now = () => new Date().toISOString(), ask, units } = {}) {
  let given = null, release = null, unit = '';
  const could = args[0] === 'run' || args[0] === 'state' ? 4 : 2;
  const from = (name, work) => { unit = name; const done = work(); if (done instanceof Promise) return done.then(v => { unit = ''; return v; }); unit = ''; return done; };
  try {
    given = readArgs(args);
    const { command, orderFile, words, options } = given, closed = options.closed;
    if (COMMANDS[command].closed || options.full) printError('closed: not for the line');
    if (['next', 'give'].includes(command)) stop('not in version 1.2');
    const u = units ?? await load();
    if (!fs.existsSync(orderFile)) stop('missing: order.json');
    if (closed && !fs.existsSync(closed)) stop('missing: closed.json');
    if (command === 'note' && !fs.existsSync(words[0])) stop('missing: note.json');
    const order = from('order', () => u['hold-out'].readOrder(orderFile)), raw = JSON.parse(fs.readFileSync(orderFile, 'utf8'));

    if (command === 'start') {
      fs.mkdirSync(order.out, { recursive: true });
      if (!['card.json', 'places.json'].every(name => fs.existsSync(path.join(order.out, name)))) release = lock(order.out, command, now, printError);
      const made = from('places', () => u.places.start(orderFile));
      print(JSON.stringify(made, null, 2));
      printError(`next: ${BY_HAND}`);
      return made.gaps.length ? 1 : 0;
    }
    if (command === 'close') {
      from('hold-out', () => u['hold-out'].makeClosed({ orderFile, folder: words[0], file: words[1] }));
      print(JSON.stringify({ closed: words[1] }));
      printError('next: start');
      return 0;
    }

    const { folder } = from('hold-out', () => u['hold-out'].readClosed(closed));
    if (!fs.existsSync(path.join(order.out, 'places.json'))) stop('not started');
    if (!text(raw.node)) stop('order not as agreed: node');
    const node = await from('marking', () => u.marking.nodeOf(path.resolve(path.dirname(path.resolve(orderFile)), raw.node)));
    const world = () => from('state', () => u.state.readFolders({ orderFile, closed }));
    const full = () => from('state', () => u.state.stateOf({ ...world(), node }));
    const report = result => replaceWhole(path.join(order.out, 'report.json'), JSON.stringify(u.state.reportOf(result), null, 2));

    // The first step that fits. Only reads: `state` must not change anything, so an answer that was broken off counts as open.
    const step = result => {
      const has = kind => result.against.some(a => a.kind === kind), waits = result.against.filter(a => a.kind === 'doubt open'), w = world();
      if (has('place empty') || has('held-out place empty') || waits.some(a => !a.what.startsWith('not read'))) return BY_HAND;
      if (waits.length || has('not drawn') || (has('not guessed yet') && result.against.every(a => GUESSING.includes(a.kind)))) return 'read';
      if (['place claimed', 'place wrong', 'marking', 'no open case', 'nothing held out'].some(has)) return BY_HAND; // only another case helps
      const base = path.join(order.out, 'handed-out'), last = fs.existsSync(base) ? fs.readdirSync(base).filter(n => /^\d{3}$/.test(n)).sort().at(-1) : null;
      const open = w.cases.filter(c => !w.draw?.held.includes(c.id));
      if (!last || JSON.stringify(JSON.parse(fs.readFileSync(path.join(base, last, 'cases.json'), 'utf8'))) !== JSON.stringify(open)) return 'hand-out';
      if (!result.cases.some(c => c.never) && u.run.due({ cases: w.cases, node, model: w.model, effort: w.effort, answers: w.answers }).length && !result.against.some(a => !RUNNING.includes(a.kind))) return 'run';
      return ['not read by hand', 'cannot unread', 'gap', 'key changed', 'case disappeared'].some(has) ? 'note' : ['file', 'too many runs'].some(has) ? BY_HAND : 'nothing';
    };

    if (command === 'state') {
      const result = full();
      print(JSON.stringify(options.full ? result : u.state.reportOf(result), null, 2));
      printError(`next: ${step(result)}`);
      return EXIT[result.state];
    }

    release = lock(folder, command, now, printError);
    let out, code = 0;
    if (command === 'note') out = addNote({ file: words[0], folder, now, world: world(), card: raw.card.sha256 });
    if (command === 'use-up') out = from('hold-out', () => u['hold-out'].useUp({ closed, caseId: words[0], why: options.why, by: options.by, now }));
    if (command === 'hand-out') { out = from('hold-out', () => u['hold-out'].handOut({ closed, orderFile })); report(full()); }
    if (command === 'read') {
      const w = world();
      if (!w.cases.length) stop('no cases');
      // The reader itself takes off the limit what the other steps have used, and says what is due.
      const call = (kind, tell) => from('second-reader', () => u['second-reader'].runReader({ folder, cardText: fs.readFileSync(order.card, 'utf8'), cases: w.cases, inputOf: node.inputOf, markOf: node.markOf, limit: raw.limitTokens, ask: ask ?? u['second-reader'].defaultAsk(), model: raw.models?.reader, writerModel: raw.models?.writer, call: kind, tell }));
      let asked = false, waiting = false;
      const say = facts => { if (facts.calls) { asked = true; asks(facts).forEach(line => printError(line)); } };
      let got = await call('rules', say);
      const draw = got.answered === w.cases.length ? from('hold-out', () => u['hold-out'].draw({ closed, now })) : undefined;
      const { against } = full(), untried = got.guessed < w.cases.length, wanted = order.tryGuessing && untried, open = against.filter(a => !GUESSING.includes(a.kind));
      if (asked && !got.stopped && wanted && open.length) printError(`not tried yet whether they can be guessed, first clear up: ${countKinds(open)}`);
      if (!asked) {
        if (wanted && !open.length) got = await call('blind', say);
        else {
          waiting = wanted;
          printError(`asks: nothing, every case is read${wanted ? `; not tried yet whether they can be guessed, first clear up: ${countKinds(open)}` : untried ? '; the order does not ask whether they can be guessed' : ' and tried'}`);
          for (const a of against) if (a.kind === 'file') printError(`file: ${a.what.replace(/^closed: /, '')}`);
        }
      }
      out = { answered: got.answered, guessed: order.tryGuessing || got.guessed ? got.guessed : null, of: w.cases.length, doubts: got.doubts, notes: got.notes, stopped: got.stopped ?? null, ...(draw === undefined ? {} : { draw }) };
      if (got.stopped) printError(`stopped: ${got.stopped}`); // not everything that was announced has been read
      code = got.stopped || waiting || full().against.some(a => a.kind === 'doubt open') ? 1 : 0; // a doubt settled by a note is no finding any more
    }
    if (command === 'run') {
      const before = full(), against = before.against.filter(a => !RUNNING.includes(a.kind));
      if (against.length) stop(`not ready to run: ${countKinds(against)}`);
      const w = world(), ran = await from('run', () => u.run.runRounds({ folder, cases: w.cases, node, limit: raw.limitTokens, model: w.model, effort: w.effort, now, stop: true, ...(ask ? { ask } : {}) }));
      const after = full();
      report(after);
      out = { ...ran, state: after.state, report: u.state.reportOf(after) };
      code = EXIT[after.state];
    }
    print(JSON.stringify(out, null, 2));
    printError(`next: ${step(full())}`);
    return code;
  } catch (error) {
    const said = told(error, unit || (given?.command ?? 'command')) ?? (unit ? `${unit}: ${error.message}` : error.message), forLine = given && ['start', 'state'].includes(given.command) && !given.options.full;
    // An error of a unit that works in the closed folder could show something of it to the line.
    // That the file of the adapter is not there shows nothing of it.
    const own = !unit || error.message === 'adapter missing: file' || (given?.command === 'start' && ['order', 'places'].includes(unit)) || unit === 'order';
    printError((forLine && !own) || (given?.command === 'hand-out' && unit && shows(said, given.options.closed)) ? HIDDEN : said);
    if (!given) printError(`commands: ${Object.keys(COMMANDS).join(', ')}`);
    return could;
  } finally {
    try { release?.(); } catch (error) { printError(told(error, 'lock') ?? 'lock: cannot be taken away'); }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) process.exitCode = await main(process.argv.slice(2));
