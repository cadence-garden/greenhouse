// The programs of this edition beside the tested one, found from the folder of this set.
const unit = (name) => import(new URL(`../../program/${name}/index.mjs`, import.meta.url));
export const { execute, split } = await unit("intent");
// The requests that are answered here were made by version 1.0 and stand in real.json. The new orders begin with the units of this edition.
export const { chain: newChain } = await unit("chain");
