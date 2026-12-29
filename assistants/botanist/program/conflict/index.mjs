// The programs around the AI node of botanist.conflict.
import { questionOf, readRules } from "./rules.mjs";

export { pairs } from "./pairs.mjs";
export { check } from "./check.mjs";
export { join } from "./join.mjs";
export { checkLook, tableOf } from "./look.mjs";
export const ask = ({ evidence, order, a, b }) => questionOf(readRules(evidence, order), a, b);
