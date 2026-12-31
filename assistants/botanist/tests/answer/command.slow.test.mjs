// The command as a process of its own: node botanist.mjs answer <request ID> <answers.json>. The file botanist.mjs
// stands beside the folder of SUBJECT. The PATH holds only Node, so no model can be reached, even if the program tried to start the order.
import { deepStrictEqual } from "node:assert";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { dirname, resolve } from "node:path";
import { HALL } from "./chain.help.mjs";
import { FOLDER, inRequest } from "./real.help.mjs";

const run = (w, ...words) => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toLowerCase() !== "path"));
  return spawnSync(process.execPath, ["--no-warnings", resolve(process.env.SUBJECT, "../../botanist.mjs"), ...words], { cwd: w.root, env: { ...env, PATH: dirname(process.execPath) }, encoding: "utf8", timeout: 60000 });
};
const filled = (w, answers) => { w.write("docs/answers.json", JSON.stringify(answers)); return new Map(w.all_files()); };
const place = (w) => w.all({ question: w.q("the usual place"), kind: "sentence", replaces: ["D3"], texts: [`${HALL}.`] });

test("M7-1 it writes the order, prints the command that starts it and names what stays open: exit code 0", inRequest("main", (w) => {
  filled(w, place(w));
  const { status, stdout } = run(w, "answer", "job-1", "docs/answers.json");
  deepStrictEqual([status, /botanist\.mjs"? start \S*/.exec(stdout.replaceAll("\\", "/"))?.[0].includes(`${FOLDER}/order.json`), ["May it replace", "Which of these two holds?"].map((one) => stdout.includes(w.q(one)))], [0, true, [true, true]], stdout);
  deepStrictEqual(w.json("order.json").previous, "job-1");
}));
test("M7-2 the order is not started: every new file lies in the new folder", inRequest("main", (w) => {
  const before = filled(w, place(w));
  const { status } = run(w, "answer", "job-1", "docs/answers.json");
  deepStrictEqual([status, w.all_files().map(([name]) => name).filter((name) => !before.has(name) && !name.startsWith(FOLDER))], [0, []]);
}));
test("M7-3 a question is missing: exit code 2, one line that names it, no private word, nothing written", inRequest("main", (w) => {
  const all = place(w);
  const before = filled(w, { ...all, answers: all.answers.slice(1) });
  const { status, stderr } = run(w, "answer", "job-1", "docs/answers.json");
  deepStrictEqual([status, stderr.trim().split("\n").length, stderr.includes(`answers: ${w.q("the usual place")}: missing`), /meeting|\bhall\b|kitchen/i.test(stderr), JSON.stringify(w.all_files()) === JSON.stringify([...before])], [2, 1, true, false, true], stderr);
}));
