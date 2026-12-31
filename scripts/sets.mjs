// The sets of tests, and the parts in which they run side by side on GitHub.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const home = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assistants");
// The program that each set tests, seen from the folder of the assistant; null: the set finds it by itself
export const SETS = {
  "test-author/start": "program/start.mjs",
  "test-author/start-files": "program/start.mjs",
  "test-author/hand-out": "program/hand-out.mjs",
  "test-author/make-blank": "program/make.mjs",
  "test-author/prove-blank": "program/prove.mjs",
  "test-author/proof": "author.mjs",
  "test-author/version-1-1": null,
  "test-author/version-1-2": null,
  "test-author/version-1-3": null,
  "test-author/version-1-4": null,
  "case-author/places": "units/places.mjs",
  "case-author/marking": "units/marking.mjs",
  "case-author/hold-out": "units/hold-out.mjs",
  "case-author/run": "units/run.mjs",
  "case-author/second-reader": "units/second-reader.mjs",
  "case-author/state": "units/state.mjs",
  "case-author/sum": "sum.mjs",
  "case-author/command": "author.mjs",
  "case-author/no-adapter": "author.mjs",
  "case-author/wrong-keys": "author.mjs",
  "botanist/chain": "program/chain/index.mjs",
  "botanist/not-ordered": "program/chain/index.mjs",
  "botanist/not-ordered-signs": "program/chain/index.mjs",
  "botanist/forecast": "program/chain/index.mjs",
  "botanist/near": "program/chain/near.mjs",
  "botanist/run": "program/run/index.mjs",
  "botanist/per-call": "program/run/index.mjs",
  "botanist/small-way": "program",
  "botanist/answer": "program/answer/index.mjs",
  "botanist/command": "program/botanist.mjs",
  "botanist/review-command": "program/botanist.mjs",
  "botanist/review-show": "program/review/index.mjs",
  "botanist/readme": "README.md",
  "botanist/intent-execute": "program/intent/index.mjs",
  "botanist/intent-state": "program/intent/state.mjs",
  "botanist/view": "program/chain/view.mjs",
  "botanist/acts-parts": "program/acts/index.mjs",
  "botanist/evidence-parts": "program/evidence/index.mjs",
  "botanist/evidence-rows": "program/evidence/index.mjs",
  "botanist/conflict-parts": "program/conflict/index.mjs",
  "botanist/intent-parts": "program/intent/index.mjs",
  "botanist/call-words": "program",
};
export const folderOf = (set) => { const [assistant, name] = set.split("/"); return path.join(home, assistant, "tests", name); };
export const filesOf = (set) => fs.readdirSync(folderOf(set)).filter((file) => file.endsWith(".test.mjs")).sort();

// Each part is one machine. The two files of "proof" take longer than all other sets together, so each has a part of its own
const PROOF = "test-author/proof";
// The sets of the Botanist, in parts of about the same length
const BOTANIST = [
  ["chain", "chain"],
  ["run and intent", "run", "intent-execute", "intent-state"],
  ["answer, small way and command", "answer", "small-way", "command"],
  ["calls, forecast and the rest", "per-call", "forecast", "not-ordered", "not-ordered-signs", "near", "readme", "review-command", "review-show"],
  ["single functions and the words of a call", "evidence-parts", "evidence-rows", "conflict-parts", "intent-parts", "acts-parts", "view", "call-words"],
];
const of = (assistant) => Object.keys(SETS).filter((set) => set.startsWith(`${assistant}/`) && set !== PROOF);
export const PARTS = [
  ...filesOf(PROOF).map((file) => ({ assistant: "test-author", part: `test-author, proof, ${file.split(".")[0]}`, sets: [`${PROOF}:${file}`] })),
  { assistant: "test-author", part: "test-author, all other sets", sets: of("test-author") },
  { assistant: "case-author", part: "case-author, all sets", sets: of("case-author") },
  ...BOTANIST.map(([what, ...sets]) => ({ assistant: "botanist", part: `botanist, ${what}`, sets: sets.map((set) => `botanist/${set}`) })),
];

// Everything below tests/ whose name looks like a test, wherever it lies and whatever its ending: <assistant>/<set>:<file>
const looksLikeTest = () => fs.readdirSync(home).flatMap((assistant) => {
  const tests = path.join(home, assistant, "tests");
  if (!fs.existsSync(tests)) return [];
  return fs.readdirSync(tests, { recursive: true, withFileTypes: true }).filter((one) => !one.isDirectory() && /\.test\./.test(one.name))
    .map((one) => path.relative(tests, path.join(one.parentPath, one.name)).split(path.sep)).map(([first, ...rest]) => (rest.length ? `${assistant}/${first}:${rest.join("/")}` : `${assistant}/tests/${first}`));
});

// No set may be forgotten: every folder with tests is in SETS, and every file that looks like a test is in exactly one part
export function gaps() {
  const wrong = [];
  for (const assistant of fs.readdirSync(home)) {
    const tests = path.join(home, assistant, "tests");
    if (!fs.existsSync(tests)) continue;
    for (const one of fs.readdirSync(tests, { withFileTypes: true })) if (one.isDirectory() && !Object.hasOwn(SETS, `${assistant}/${one.name}`)) wrong.push(`${assistant}/${one.name}: a folder of tests that is no set`);
  }
  const planned = PARTS.flatMap(({ sets }) => sets).flatMap((name) => { const [set, file] = name.split(":"); return file ? [name] : filesOf(set).map((one) => `${set}:${one}`); });
  for (const name of new Set([...looksLikeTest(), ...planned])) {
    const times = planned.filter((one) => one === name).length;
    if (times !== 1) wrong.push(`${name}: in ${times} parts`);
  }
  return wrong;
}
