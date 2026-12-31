// Two calls at once: the first one is held inside the stand-in for `chain` until the test lets it go on.
import { ANSWERS, NOW, clear, newFolder } from "./world.help.mjs";

// The form of the packet is question 13: the ID stands in each place where it could be meant.
export const packet = (requestId) => JSON.stringify({ requestId, ticket: { requestId, workOrder: { requestId } } });
export const FILES = { "packet.json": packet("job-1"), "order.json": '{"handoff":"packet.json","about":"gärtner","brief":"b.md","base":null,"previous":null}', "readings.json": "[]" };
export const RUNNING = "botanist: job-1: already running since <time>, process <this>";
const TIME = /since \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z, process (\d+)$/;
export const evened = (line, pid = process.pid) => String(line).replace(TIME, (_all, number) => `since <time>, process ${Number(number) === pid ? "<this>" : number}`);

const within = (promise, word) => {
  let clock;
  return Promise.race([promise, new Promise((done) => { clock = setTimeout(() => done(word), 20_000); })]).finally(() => clearTimeout(clock));
};
export const WORKED = { code: 0, err: [], calls: 1 };
export const REFUSED = { code: 2, err: [RUNNING], calls: 0 };

// Gives `test` a function `begin(argv, options)`; what it gives has `reached` (it stands in chain), `go()` and `end()`.
export const inProject = (program, body) => async () => {
  const roots = [];
  const project = () => { const root = newFolder(FILES); roots.push(root); return root; };
  const all = [];
  const begin = (argv, { root = roots[0], throws, held = true } = {}) => {
    const err = [];
    let calls = 0;
    let go;
    let arrive;
    const open = new Promise((done) => { go = done; });
    const arrived = new Promise((done) => { arrive = done; });
    if (!held) go();
    const chain = async () => { calls += 1; arrive(true); await open; if (throws) throw new Error("botanist.chain: no"); return ANSWERS.ready; };
    const ended = (async () => {
      try { return await program.main({ argv, root, now: NOW, out: () => {}, err: (line) => { err.push(evened(line)); }, chain }); } catch (error) { return `main threw ${error?.name}`; }
    })();
    const one = { reached: () => within(Promise.race([arrived, ended.then(() => false)]), "never"), go, end: async () => ({ code: await within(ended, "no answer"), err, calls }) };
    all.push(one);
    return one;
  };
  // The first call stands in chain while the second one runs from its beginning to its end; then the first goes on.
  const both = async (first, second, options = {}) => {
    const one = begin(first);
    const reached = await one.reached();
    const two = await begin(second, { held: false, ...options }).end();
    one.go();
    return { reached, second: two, first: await one.end() };
  };
  project();
  try { await body({ begin, both, project, root: roots[0] }); } finally {
    for (const one of all) one.go();
    await Promise.all(all.map((one) => one.end()));
    roots.forEach(clear);
  }
};
