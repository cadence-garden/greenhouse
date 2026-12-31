// Requests begun with version 1.1.3, stopped before each of their calls, and finished ones. begun-with-1-1.json holds what 1.1.3 itself wrote and was
// told, recorded once from the released program; it is never made anew with another version.
import { deepStrictEqual } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ID, Project, sum } from "./words.help.mjs";

const { ways } = JSON.parse(readFileSync(new URL("./begun-with-1-1.json", import.meta.url), "utf8"));
const LATER = "2026-12-31T09:30:00.125Z";
const RECORDS = ["intent", "evidence", "conflict"].map((unit) => `.local/botanist/${unit}/${ID}/record.json`);
const asked = ({ step, faults, questions }) => [step, sum(JSON.stringify(questions)), Boolean(faults)];

for (const [way, { files, calls, answer }] of Object.entries(ways)) {
  // As the disk was before call "at": what was there at the calls before it and at this one.
  const begun = async (at, run) => {
    const project = new Project();
    try {
      project.order(way);
      const there = at === calls.length ? Object.keys(files) : calls.slice(0, at + 1).flatMap(({ fresh }) => fresh);
      for (const name of there) project.write(name, files[name]);
      const { call } = project; const said = calls.slice(at).map((one) => one.said);
      project.call = async (given) => { await call(given); return { text: said.shift(), usage: null }; };
      return await run(project, there);
    } finally { project.end(); }
  };
  for (const [at, one] of calls.entries()) {
    test(`O1 ${way}, begun with 1.1.3 and stopped before call ${at + 1}, ${one.asked[0]}: only what is open is asked, the saved files stay, the records are the same`, () => begun(at, async (project, there) => {
      // Without the first file nothing has begun; every stop here lies after it.
      const now = await project.run("continue", { requestId: ID }, LATER); const after = project.files();
      deepStrictEqual(project.calls.map(asked), calls.slice(at).map((other) => other.asked));
      deepStrictEqual(there.filter((name) => after[name] !== files[name]), []);
      deepStrictEqual([now.state, Object.keys(after), RECORDS.map((name) => after[name])], [answer.state, Object.keys(files), RECORDS.map((name) => files[name])]);
    }));
  }
  for (const op of ["continue", "status"]) test(`O2 ${way}, all calls answered with 1.1.3: \`${op}\` gives the same answer, asks nothing and writes nothing`, () => begun(calls.length, async (project) => {
    const now = await project.run(op, { requestId: ID }, LATER);
    deepStrictEqual([JSON.parse(JSON.stringify(now)), project.calls, project.files()], [answer, [], files]);
  }));
}
