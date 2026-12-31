// Puts the answers of the program into a short form. Nothing here knows what is right.

// One passage as one line: "p3 < p1 p2: text".
export const asLine = ({ ref, under, text }) => `${ref}${under.length ? ` < ${under.join(" ")}` : ""}: ${text}`;
export const asRange = ({ start, end }) => `${start}-${end}`;
export const withoutRange = ({ start: _start, end: _end, ...rest }) => rest;
// An answer that is no list comes back as it is, so that the case sees it.
export const each = (list, view) => (Array.isArray(list) ? list.map(view) : list);

// The answer of check. "faults" are texts "code place" in the order given.
export function inWords(answer) {
  if (answer?.ok !== false || !Array.isArray(answer.faults)) return answer;
  return { ok: false, faults: answer.faults.map((fault) => `${fault?.code} ${fault?.place}`) };
}

// Is one of the faults `shape` at the place where this answer differs from the good one?
// The place is the entry of the list, or the field for a plain text or a wrong list; for a field too many the record that holds it, "answer" for the answer itself.
export function namesTheChange(answer, good, now) {
  const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const shapes = answer?.ok === false && Array.isArray(answer.faults) ? answer.faults.filter((fault) => fault?.code === "shape").map((fault) => String(fault.place)) : [];
  const at = (place, key) => (place ? `${place}.${key}` : key);
  const toEntry = (place) => place.replace(/((?:actor|trigger|effect|beneficiary|goal|replaces)\[\d+\]).*$/, "$1");
  const search = (one, other, place) => {
    if (isRecord(one) && isRecord(other)) {
      const added = Object.keys(other).filter((key) => !Object.hasOwn(one, key));
      if (added.length) return shapes.includes(place ? toEntry(place) : "answer");
      const key = Object.keys(one).find((name) => JSON.stringify(one[name]) !== JSON.stringify(other[name]));
      return key !== undefined && search(one[key], other[key], at(place, key));
    }
    if (Array.isArray(one) && Array.isArray(other) && one.length === other.length) {
      const index = one.findIndex((entry, number) => JSON.stringify(entry) !== JSON.stringify(other[number]));
      return index >= 0 && search(one[index], other[index], `${place}[${index}]`);
    }
    return shapes.some((shape) => (place ? shape.startsWith(toEntry(place)) : true));
  };
  return search(good, now, "");
}
