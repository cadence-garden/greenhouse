// The small way: several questions in a call, one short look at all pairs, and only the marked ones are examined. Nobody reads.
// Here is what several units need to know of it.
export const MOST_PAIRS = 45;
export const ACTS_IN_A_CALL = 7;
export const PROOFS_IN_A_CALL = 3;

export function wayOf({ way }, refuse) {
  if (way !== undefined && way !== "small" && way !== "chain") refuse('packet: fields.way is "small" or "chain"');
  return way;
}
// What an earlier version began goes on as the chain: it did not know the field and did not save it.
export const isWanted = ({ fields, began }) => fields.way === "small" && began !== "1";
