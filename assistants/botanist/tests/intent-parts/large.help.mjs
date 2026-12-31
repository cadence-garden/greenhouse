// Large briefs, each with the passages that are right for it, and the clock for them.
// The passages are written by the rules of the card, not taken from a program.

export const SIGNS = 440_000; // the length named on the card
export const LONGEST = 5; // seconds of computing time; a good program needs a small part of it
const STEPS = [16, 8, 4, 2, 1]; // first a sixteenth of the brief, last the whole: a slow program is stopped early

const number = (value) => String(value).padStart(5, "0");

// Collects a text and its passages: skip(signs between the passages), say(words of a passage, what it stands under).
function writer() {
  const parts = [];
  const passages = [];
  let bytes = 0;
  const skip = (between) => { parts.push(between); bytes += Buffer.byteLength(between); };
  const say = (words, under = []) => {
    const ref = `p${passages.length + 1}`;
    const start = bytes;
    skip(words);
    passages.push({ ref, at: 1, by: "owner", under, text: words, start, end: bytes });
    return ref;
  };
  return { skip, say, bytes: () => bytes, brief: () => ({ text: parts.join(""), passages }) };
}
// Writes one block after the other until the brief is long enough.
function blocks(length, block, to = writer()) {
  for (let count = 0; to.bytes() < length; count += 1) block(to, number(count));
  return to;
}

export const sentences = (signs) => blocks(signs, ({ say, skip }, count) => { say(`Keep note ${count} safe.`); skip("\n"); }).brief();
export const oneLine = (signs) => blocks(signs, ({ say, skip }, count) => { say(`Keep nóte ${count} safe.`); skip(" "); }).brief();
// One sentence in one line: every full stop stands after a short word.
export const longSentence = (signs) => {
  const to = writer();
  to.say(`Ask ${"e.g. Dana or Dr. Smith, ".repeat(Math.round(signs / 24))}please`);
  return to.brief();
};
export const lists = (signs) => blocks(signs, ({ say, skip }, count) => {
  skip("- ");
  const outer = say(`Never ${count}`);
  skip("\n  - ");
  const middle = say("With old notes", [outer]);
  skip("\n    - ");
  say("Delete one", [outer, middle]);
  skip("\n    - ");
  say("Print one", [outer, middle]);
  skip("\n");
}).brief();
// Quoted sentences in one half; in the other a row of quotation marks that ends no sentence, and one that does.
export const quotes = (signs) => {
  const to = blocks(signs / 2, ({ say, skip }, count) => { say(`Say "note ${count}" and "please."`); skip(" "); });
  const row = '"'.repeat(Math.round(signs / 4));
  to.say(`Then wait.${row} and rest.${row}`);
  to.skip(" ");
  to.say("Then stop.");
  return to.brief();
};
export const mixed = (signs) => blocks(signs, ({ say, skip }, count) => {
  skip("# ");
  const heading = say(`Rule ${count}`);
  skip("\n");
  const intro = say("Never dó this:", [heading]);
  skip("\n\n");
  say("```\nrm notes\n```", [heading, intro]);
  skip("\n");
  const first = say("| what | whose |", [heading, intro]);
  skip("\n|---|---|\n");
  say("| delete | notes |", [heading, intro, first]);
  skip("\n\n");
}).brief();
export const rows = (signs) => {
  const to = writer();
  const first = to.say("| never | why |");
  to.skip("\n|---|---|");
  return blocks(signs, ({ say, skip }, count) => { skip("\n"); say(`| delete ${count} | lost |`, [first]); }, to).brief();
};

// Computing time of this process in seconds. Other programs on the computer change it far less than the time on the clock.
function timed(work) {
  const before = process.cpuUsage();
  const answer = work();
  const { user, system } = process.cpuUsage(before);
  return { answer, seconds: (user + system) / 1e6 };
}

// "none", or the first difference. Comparing the whole lists at once would itself take long when they differ.
export function firstDifference(found, right) {
  if (!Array.isArray(found)) return { found: typeof found, right: "a list" };
  if (found.length !== right.length) return { count: found.length, right: right.length };
  const asText = (one) => JSON.stringify(Object.entries(one ?? {}).sort(([key], [other]) => (key < other ? -1 : 1)));
  const index = right.findIndex((one, place) => asText(found[place]) !== asText(one));
  return index < 0 ? "none" : { found: found[index], right: right[index] };
}

// Tries the brief in growing lengths. Tells the first one that takes too long or gives something else; "in time and right" if there is none.
export function grow(shape, run, differs) {
  for (const part of STEPS) {
    let brief;
    try { brief = shape(Math.round(SIGNS / part)); } catch (error) { return `an error before the call that is timed: ${error?.message}`; }
    const signs = brief.text.length;
    let tried;
    try { tried = timed(() => run(brief)); } catch (error) { return `an error with ${signs} signs: ${error?.message}`; }
    if (process.env.SHOW_TIMES) process.stderr.write(`${signs} signs: ${tried.seconds.toFixed(2)} s\n`);
    if (tried.seconds > LONGEST) return `${tried.seconds.toFixed(1)} seconds with ${signs} signs, allowed are ${LONGEST}`;
    const difference = differs(tried.answer, brief);
    if (difference !== "none") return `wrong with ${signs} signs: ${JSON.stringify(difference).slice(0, 400)}`;
  }
  return "in time and right";
}
