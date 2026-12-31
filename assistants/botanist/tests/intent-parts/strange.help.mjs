// Values that JSON cannot hold, put into an answer. Nothing here knows what is right.

// Puts the named value at this place of the answer; "" is the answer itself. "circle" is the answer once more, inside itself.
export function putStrange(answer, at, name) {
  if (name === "") return answer;
  if (name === "BigInt here and in the goal") return putStrange(putStrange(answer, at, "BigInt"), "goal.0.text", "BigInt");
  const value = { BigInt: 7n, NaN: Number.NaN, undefined, function: () => "p1", "function that throws": () => { throw new Error("no JSON"); }, circle: answer }[name];
  if (at === "") return value;
  const keys = at.split(".");
  const last = keys.pop();
  const holder = keys.reduce((inner, key) => inner[key], answer);
  if (name === "hole") delete holder[last];
  else if (name === "getter that throws") Object.defineProperty(holder, last, { enumerable: true, configurable: true, get() { throw new Error("not to be read"); } });
  else holder[last] = value;
  return answer;
}

// Is the answer refused with `shape` at this place, or at a record or list that holds it?
export function shapeAround(found, place) {
  const holders = [...place.matchAll(/[.[]/g)].map(({ index }) => place.slice(0, index));
  return found?.ok === false && Array.isArray(found.faults) && found.faults.some((fault) => fault?.code === "shape" && ["answer", place, ...holders].includes(fault.place));
}
