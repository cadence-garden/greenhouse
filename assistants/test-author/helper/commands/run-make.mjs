// node run-make.mjs: "make" of this version for the current folder.
import { join } from "node:path";
import { V1, here, limited, tell } from "./limits.mjs";
tell(limited([join(V1, "author.mjs"), "make", here]));
