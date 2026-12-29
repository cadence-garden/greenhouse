// Compares every file of the assistants with integrity.json, and looks whether links and imports stay inside the assistant.
// Start: node scripts/verify.mjs [--write]     --write renews the checksums after a change
import { createHash } from "node:crypto";
import fs from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const top = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const home = path.join(top, "assistants");
const write = process.argv.includes("--write");
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const problems = [];
// This line belongs to a file of tests that the program writes, not to the program
const WRITTEN = { "test-author/program/make.mjs": "./describe.mjs" };

function filesIn(folder, at = "") {
  return fs.readdirSync(path.join(folder, at), { withFileTypes: true }).flatMap((one) => {
    if (one.isDirectory()) return filesIn(folder, `${at}${one.name}/`);
    if (!one.isFile()) { problems.push(`${at}${one.name}: a link or no regular file`); return []; }
    return [at + one.name];
  });
}

const totalOf = (files) => sha(Object.keys(files).sort().map((file) => `${file}:${files[file]}`).join("\n"));
const isInside = (folder, target) => { const way = path.relative(folder, target); return way !== ".." && !way.startsWith(`..${path.sep}`) && !path.isAbsolute(way); };

// Links of a page that lead to a file; code is left out
function linksOf(page) {
  const text = page.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  return [...text.matchAll(/\]\(([^)\s]+)\)/g)].map(([, link]) => link.split("#")[0]).filter((link) => link && !/^[a-z]+:/i.test(link));
}

for (const name of fs.readdirSync(home).sort()) {
  const folder = path.join(home, name);
  const manifest = JSON.parse(fs.readFileSync(path.join(folder, "integrity.json"), "utf8"));
  const found = Object.fromEntries(filesIn(folder).filter((file) => file !== "integrity.json").sort().map((file) => [file, sha(fs.readFileSync(path.join(folder, file)))]));
  if (write) {
    fs.writeFileSync(path.join(folder, "integrity.json"), `${JSON.stringify({ ...manifest, files: found, total: totalOf(found) }, null, 2)}\n`);
    manifest.files = found;
    manifest.total = totalOf(found);
  }
  if (manifest.format !== "assistant-source-v1" || manifest.name !== name) problems.push(`${name}: integrity.json has another form or name`);
  for (const file of new Set([...Object.keys(found), ...Object.keys(manifest.files)])) {
    if (!manifest.files[file]) problems.push(`${name}/${file}: not in integrity.json`);
    else if (!found[file]) problems.push(`${name}/${file}: is missing`);
    else if (found[file] !== manifest.files[file]) problems.push(`${name}/${file}: changed`);
  }
  if (manifest.total !== totalOf(manifest.files)) problems.push(`${name}: the total does not fit the list`);

  for (const file of Object.keys(found)) {
    const place = path.join(folder, file);
    if (file.endsWith(".md")) {
      for (const link of linksOf(fs.readFileSync(place, "utf8"))) {
        const target = path.resolve(path.dirname(place), decodeURIComponent(link));
        if (!isInside(folder, target) || !fs.existsSync(target)) problems.push(`${name}/${file}: the link ${link} leads nowhere in this assistant`);
      }
    }
    if (/\.[cm]?js$/.test(file) && !file.startsWith("tests/")) {
      for (const [, wanted] of fs.readFileSync(place, "utf8").matchAll(/^(?:import\s*|(?:import|export)\b[^"'`;=]*?\bfrom\s*)["']([^"'\n]+)["']/gm)) {
        if (wanted.startsWith("node:") || builtinModules.includes(wanted)) continue;
        if (WRITTEN[`${name}/${file}`] === wanted) continue;
        const target = path.resolve(path.dirname(place), wanted);
        if (!wanted.startsWith(".") || !isInside(folder, target) || !fs.existsSync(target)) problems.push(`${name}/${file}: imports ${wanted}`);
      }
    }
  }
  console.log(`${name} ${manifest.version}: ${Object.keys(found).length} files, total ${manifest.total}`);
}

if (problems.length) {
  for (const one of problems) console.error(`WRONG ${one}`);
  process.exitCode = 1;
} else console.log("All files are as listed.");
