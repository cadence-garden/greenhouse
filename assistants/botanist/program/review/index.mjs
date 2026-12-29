// Shows the reports of "review", sorted by the headings they stand under. It joins none and hides none.
export const NOTICE = "not accepted: may report one finding several times";

function refuse(reason) {
  throw new Error(`botanist.review: ${reason}`);
}

// Gives the place of every passage of the build. Whoever reads the lines must be able to trust a ref, so it has to fit into one.
function placesOf(built) {
  const places = new Map();
  for (const [at, { ref, under }] of built.entries()) {
    if (typeof ref !== "string" || ref.trim() === "" || /[\p{Cc}\u2028\u2029]/u.test(ref)) refuse(`the ref of passage ${at + 1} of the build is empty or holds a control character`);
    if (places.has(ref)) refuse(`${ref} stands in the build twice`);
    places.set(ref, { at, under });
  }
  return places;
}

export function group({ built }, { added }) {
  const places = placesOf(built);
  const unknown = added.find(({ ref }) => !places.has(ref));
  if (unknown) refuse(`a report names ${JSON.stringify(unknown.ref)}, which is not in the build`);
  const groups = new Map();
  for (const { ref, words } of [...added].sort((one, other) => places.get(one.ref).at - places.get(other.ref).at)) {
    const { under } = places.get(ref);
    const key = JSON.stringify(under);
    if (!groups.has(key)) groups.set(key, { under: [...under], reports: [] });
    groups.get(key).reports.push({ ref, words });
  }
  return [...groups.values()];
}

const quoted = (text) => JSON.stringify(text);

export function show(question, answer) {
  const groups = group(question, answer);
  if ((question.duties ?? []).some(({ ref }) => typeof ref !== "string" || ref.trim() === "" || /[\p{Cc}\u2028\u2029]/u.test(ref))) refuse("the ref of a rule is empty or holds a control character");
  const lines = [NOTICE];
  for (const { ref, result, differences, note } of answer.findings) {
    lines.push(`${ref} ${result}: ${quoted(note)}`, ...differences.map(({ source, built }) => `  was ${quoted(source)}, is ${quoted(built)}`));
  }
  for (const { under, reports } of groups) {
    lines.push(under.length ? `added under ${under.map(quoted).join(" > ")}: ${reports.length}` : `added without a heading: ${reports.length}`);
    lines.push(...reports.map(({ ref, words }) => `  ${ref} ${quoted(words)}`));
  }
  if (!groups.length) lines.push("added: 0");
  lines.push(`nothing to report at: ${answer.plain.length ? answer.plain.join(", ") : "-"}`);
  return lines.join("\n");
}
