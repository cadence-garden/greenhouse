// Says which tests a run on GitHub needs, and names what it leaves out.
// Start: node scripts/ci-plan.mjs all                  everything: on main and before a release
//        node scripts/ci-plan.mjs since <commit>       only what the changes since then touch: in a pull request
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { PARTS, gaps } from "./sets.mjs";

const SYSTEMS = ["ubuntu-latest", "windows-latest"];
const ALL = ["test-author", "case-author", "package"];
// What a changed file needs, beside the job "check", which always runs. The first line that fits counts; a file that no line names needs everything
const NEEDS = [
  [/^assistants\/(test-author|case-author)\//, (assistant) => [assistant, "package"]],
  [/^assistants\/botanist\//, () => ["package"]],
  [/^(README\.md|scripts\/pack-test\.mjs|scripts\/release\.mjs)$/, () => ["package"]],
  [/^(CONTRIBUTING|AGENTS|CLAUDE)\.md$|^(LICENSE|NOTICE|\.gitignore|\.github\/identity\.json)$|^scripts\/(english-only|identity-check|licence-check)\.cjs$/, () => []],
];

const wrong = gaps();
if (wrong.length) { for (const one of wrong) console.error(`WRONG ${one}`); process.exit(1); }

const [mode, base, ...more] = process.argv.slice(2);
if (more.length || (mode === "all" ? base !== undefined : mode !== "since" || !/^[0-9a-f]{40}$/.test(base ?? ""))) { console.error("usage: all | since <commit, 40 signs>"); process.exit(2); }

const needed = new Set(mode === "all" ? ALL : []), because = [];
if (mode === "since") {
  const files = execFileSync("git", ["diff", "--name-only", "--no-renames", "-z", `${base}...HEAD`], { encoding: "utf8" }).split("\0").filter(Boolean);
  for (const file of files) {
    const [fits, needs] = NEEDS.find(([one]) => one.test(file)) ?? [];
    const found = fits ? needs(...file.match(fits).slice(1)) : ALL;
    for (const one of found) needed.add(one);
    because.push(`- \`${file}\`: ${found.length === ALL.length ? "everything" : found.join(", ") || "only the job `check`"}`);
  }
}

const isIn = ({ assistant }) => needed.has(assistant);
const parts = PARTS.filter(isIn).flatMap(({ part, sets }) => SYSTEMS.map((os) => ({ os, part, sets: sets.join(" ") })));
const left = [...PARTS.filter((one) => !isIn(one)).map(({ part }) => part), ...(needed.has("package") ? [] : ["packing test and rehearsal of the release"])];
const lines = [
  "## Tests of this run", "",
  mode === "all" ? "Everything runs." : `Only what the changes since \`${base.slice(0, 8)}\` touch. The whole set runs on \`main\` and before a release.`, "",
  `**Runs:** ${[...PARTS.filter(isIn).map(({ part }) => part), ...(needed.has("package") ? ["packing test and rehearsal of the release"] : [])].join("; ") || "only the job `check`"}`, "",
  `**Left out:** ${left.join("; ") || "nothing"}`, "",
  ...(because.length ? ["**Because of:**", "", ...because, ""] : []),
];
console.log(lines.join("\n"));
if (left.length && process.env.GITHUB_ACTIONS) console.log(`::notice title=Left out in this run::${left.join("; ")}`);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n"));
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `parts=${JSON.stringify(parts)}\npackage=${needed.has("package")}\n`);
