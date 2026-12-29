# Contributing

Thank you for helping. This repository is part of [Cadence](https://github.com/cadence-garden)
and is licensed under Apache-2.0. Contributions are accepted under the same licence.

## Layout

- `assistants/<name>/` holds one assistant, delivered as source with its own
  checksums in `integrity.json`. Read its README before a change.
- `scripts/` holds the checks of the whole repository.

## Test

Use Node.js 22.15 or newer. At the top of the repository:

```
npm test
```

One set of tests alone: `node scripts/run-tests.mjs <assistant>/<set>`, for example
`node scripts/run-tests.mjs test-author/start`.

## Conventions

- English only. No machine-specific paths, credentials or tokens in any file.
- The checksums cover the exact bytes: keep the line endings.
- A released version never changes. A change needs a new version, new checksums
  (`node scripts/verify.mjs --write`) and green tests.
- Never put a held-out case or its place into this repository.
