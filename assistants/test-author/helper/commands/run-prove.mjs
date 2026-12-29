// node run-prove.mjs: "prove --short" of this version for the current folder, at most 9 minutes. Its good end is GREEN.
import { join } from "node:path";
import { V1, here, limited, tell } from "./limits.mjs";
tell(limited([join(V1, "author.mjs"), "prove", here, "--short"], { children: true, minutes: 9 }));
