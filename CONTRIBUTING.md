# Contributing

Thank you for helping. This repository is part of [Cadence](https://github.com/cadence-garden)
and is licensed under Apache-2.0. Contributions are accepted under the same licence.

## Layout

- `assistants/<name>/` holds one assistant, delivered as source with its own
  checksums in `integrity.json`. Read its README before a change.
- `scripts/` holds the checks of the whole repository.

## On Assistant Base

Each assistant names `@cadence-garden/assistant-base` as its one peer dependency, so that a
project holds one copy. `payload/agents/<name>/` holds its role: a small core, one text for each
operation, and `context-map.json`. `package-manifest.json` lists them with their checksums. The
role pins the revision of the Base Assistant it was checked with. The programs of an assistant
load nothing of the base.

## Test

Use Node.js 22.15 or newer. At the top of the repository:

```
npm test
```

One set of tests alone: `node scripts/run-tests.mjs <assistant>/<set>`, for example
`node scripts/run-tests.mjs test-author/start`.

`npm run test:pack` packs each assistant, installs it in an empty project and starts
its commands there, together with the released Assistant Base, which it takes from npm. It calls
no model.

On GitHub the sets run in parts side by side, on Linux and on Windows. A pull request runs
the tests of what it changes, and the summary of its job `plan` names what is left out;
`main` and a release run everything. A new set belongs into `scripts/sets.mjs`; the plan
stops when one is missing there.

## Release

Each assistant is an npm package of its own, packed from its folder without `tests/`.
Its version stands in `package.json`, `package-manifest.json`, `integrity.json`, the first line
of its README and, where there is one, `sums.json`; `npm run check` compares them. A release on GitHub
with the tag `<assistant>-v<version>`, for example `botanist-v1.1.2`, publishes that one
package from CI with npm trusted publishing and provenance.

## Conventions

- English only. No machine-specific paths, credentials or tokens in any file.
- The checksums cover the exact bytes: keep the line endings.
- A released version never changes. A change needs a new version, new checksums
  (`node scripts/verify.mjs --write`) and green tests.
- Never put a held-out case or its place into this repository.
