# Botanist, Test Author and Case Author

The assistants who build assistants: [Botanist](assistants/botanist/README.md), [Test Author](assistants/test-author/README.md) and [Case Author](assistants/case-author/README.md). New assistants are grown here before they are planted in a garden.

## Install

Each one is an npm package of its own, for Node.js 22.15 or newer. All three stand on [Assistant Base](https://www.npmjs.com/package/@cadence-garden/assistant-base) 0.6; npm brings it along, once for all of them:

| Assistant | Package | Command |
|---|---|---|
| Botanist | `@cadence-garden/botanist` | `npx --package @cadence-garden/botanist cadence-botanist` |
| Test Author | `@cadence-garden/test-author` | `npx --package @cadence-garden/test-author cadence-test-author` |
| Case Author | `@cadence-garden/case-author` | `npx --package @cadence-garden/case-author cadence-case-author`, `npx --package @cadence-garden/case-author cadence-case-author-sum` |

Install it first, for example `npm install --save-dev @cadence-garden/botanist`. **Always name the package, as here.** The short command names do not belong to this project on npm: without the installation, `npx` with the short name alone would load whatever somebody else publishes under it.

What each one needs and does stands in its README.

## Licence

[Apache-2.0](LICENSE). See [NOTICE](NOTICE).
