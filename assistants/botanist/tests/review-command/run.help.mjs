import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const NOTICE = ["not accepted", "may report one finding several times"].join(": ");

export const question = () => ({
  about: "the build of the newsletter",
  duties: [
    { ref: "D1", under: ["Pictures"], text: "Keep the captions." },
    { ref: "D2", under: ["Dates"], text: "Send it every day." },
  ],
  built: [
    { ref: "B1", under: [], text: "Call the office first." },
    { ref: "B2", under: ["Pictures"], text: "Keep the captions." },
    { ref: "B3", under: ["Dates"], text: "Send it every week." },
    { ref: "B4", under: ["Pictures", "You may shorten"], text: "Captions stand below." },
    { ref: "B5", under: ["Pictures", "You may shorten"], text: "Titles stand above." },
  ],
});

export const otherQuestion = () => ({
  about: "another build",
  duties: [{ ref: "D9", under: [], text: "Water the ferns." }],
  built: [{ ref: "B9", under: [], text: "Water the mosses." }],
});

export const checked = () => ({
  inputDigest: "sha256:0123",
  findings: [
    { ref: "D1", result: "kept", places: ["B2"], differences: [], note: "The build says the same." },
    { ref: "D2", result: "changed", places: ["B3"], differences: [{ source: "every day", built: "every week" }], note: "The build sends weekly." },
  ],
  added: [
    { ref: "B5", words: "Titles stand above." },
    { ref: "B1", words: "Call the office first." },
    { ref: "B4", words: "Captions stand below." },
  ],
  plain: ["B2", "B3"],
});

export const nothingFound = () => ({ inputDigest: "sha256:0123", findings: [], added: [], plain: [] });

// Worked out from the card by hand: B1 is the first reported passage in `built`.
export const TEXT = [
  NOTICE,
  'D1 kept: "The build says the same."',
  'D2 changed: "The build sends weekly."',
  '  was "every day", is "every week"',
  "added without a heading: 1",
  '  B1 "Call the office first."',
  'added under "Pictures" > "You may shorten": 2',
  '  B4 "Captions stand below."',
  '  B5 "Titles stand above."',
  "nothing to report at: B2, B3",
].join("\n");

export const GROUPS = [
  { under: [], reports: [{ ref: "B1", words: "Call the office first." }] },
  { under: ["Pictures", "You may shorten"], reports: [{ ref: "B4", words: "Captions stand below." }, { ref: "B5", words: "Titles stand above." }] },
];

const sound = () => ({
  state: "questions", next: "wait for the answers", questions: [], toRead: [], notes: [],
  cost: { calls: 0, repeated: 0, carried: 0, input: 0, output: 0 },
});

const joined = (pieces) => pieces.map((piece) => String(piece).replace(/\r?\n$/, "")).join("\n");

// files: { name: text }. In every call a word "@name" stands for the full path of that file.
// calls: one list of words, or several that run one after the other in the same root.
export const drive = async (program, { files = {}, calls, review = async () => checked() }) => {
  const root = mkdtempSync(join(tmpdir(), "botanist-review-"));
  const seen = { codes: [], counts: [], reviews: [], roots: [], chains: 0, answers: 0 };
  const outs = [];
  const errs = [];
  try {
    for (const [name, text] of Object.entries(files)) writeFileSync(join(root, name), text);
    for (const words of calls) {
      const argv = words.map((word) => (word.startsWith("@") ? join(root, word.slice(1)) : word));
      try {
        seen.codes.push(await program.main({
          argv,
          root,
          out: (text) => { outs.push(text); },
          err: (text) => { errs.push(text); },
          chain: async () => { seen.chains += 1; return sound(); },
          answer: async () => { seen.answers += 1; return sound(); },
          review: (given) => {
            seen.reviews.push(structuredClone(given?.question));
            seen.roots.push(given?.root === root);
            return review(given);
          },
        }));
      } catch {
        seen.codes.push("main threw");
      }
      seen.counts.push(seen.reviews.length);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  const error = joined(errs);
  return { ...seen, code: seen.codes.at(-1), out: joined(outs), error, oneErrorLine: /^botanist: [^\r\n]+$/.test(error) };
};

// What a refused call must look like: exit code 2, one error line, nothing else.
export const brief = ({ code, reviews, chains, out, oneErrorLine }) => ({ code, reviews: reviews.length, chains, out, oneErrorLine });
export const REFUSED = { code: 2, reviews: 0, chains: 0, out: "", oneErrorLine: true };
