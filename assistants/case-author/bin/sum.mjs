#!/usr/bin/env node
// Starts the sums of the Case Author from an installed package. The program itself is unchanged: it sees its own path, as if it had been called directly.
import { fileURLToPath } from "node:url";

process.argv[1] = fileURLToPath(new URL("../sum.mjs", import.meta.url));
await import("../sum.mjs");
