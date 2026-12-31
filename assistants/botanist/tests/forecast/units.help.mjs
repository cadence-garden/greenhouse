// The programs of this edition beside the tested one, found from the folder of this set.
const unit = (name) => import(new URL(`../../program/${name}/index.mjs`, import.meta.url));
export const { execute } = await unit("intent");
export const { ask, join: joinPairs, pairs } = await unit("conflict");
