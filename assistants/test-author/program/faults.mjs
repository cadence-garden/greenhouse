// Plants the usual faults into a program text. Known pattern: mutation testing. Each fault is one small change.
// It reads the text as a row of words and signs, so nothing inside texts, comments and regular expressions is mistaken for code.

const SIGNS = ["===", "!==", "**=", "...", "&&=", "||=", "??=", ">>>", "=>", "==", "!=", "<=", ">=", "&&", "||", "??", "?.", "++", "--", "+=", "-=", "*=", "/=", "%=", "**", "<<", ">>"];
const KEYWORDS = new Set(["return", "typeof", "case", "in", "of", "delete", "void", "throw", "new", "else", "do", "await", "yield", "instanceof", "if", "for", "while", "switch", "function", "const", "let", "var", "class", "import", "export", "default", "try", "catch", "finally", "break", "continue"]);
const OPEN = { "(": ")", "[": "]", "{": "}", "${": "}" };

export function words(source) {
  const row = [];
  const braces = [];
  let i = 0;
  const add = (type, end) => { row.push({ type, text: source.slice(i, end), start: i, end }); i = end; };
  const template = () => {
    let end = i + 1;
    while (end < source.length && source[end] !== "`" && !(source[end] === "$" && source[end + 1] === "{")) end += source[end] === "\\" ? 2 : 1;
    if (source[end] === "`") return add("text", end + 1);
    add("text", end);
    braces.push("${");
    return add("sign", end + 2);
  };
  while (i < source.length) {
    const rest = source.slice(i, i + 200);
    const space = /^\s+/.exec(source.slice(i));
    if (space) { i += space[0].length; continue; }
    if (rest.startsWith("//") || (i === 0 && rest.startsWith("#!"))) { const end = source.indexOf("\n", i); i = end < 0 ? source.length : end; continue; }
    if (rest.startsWith("/*")) { i = source.indexOf("*/", i) + 2; continue; }
    const sign = source[i];
    if (sign === "'" || sign === '"') {
      let end = i + 1;
      while (source[end] !== sign) end += source[end] === "\\" ? 2 : 1;
      add("text", end + 1);
      continue;
    }
    if (sign === "`") { template(); continue; }
    if (sign === "/" && !endsValue(row.at(-1))) {
      let end = i + 1;
      let inClass = false;
      while (source[end] !== "/" || inClass) {
        if (source[end] === "\\") end += 1;
        else if (source[end] === "[") inClass = true;
        else if (source[end] === "]") inClass = false;
        end += 1;
      }
      end += /^\/[a-z]*/.exec(source.slice(end))[0].length;
      add("regex", end);
      continue;
    }
    const word = /^[\p{L}_$#][\p{L}\p{N}_$]*/u.exec(rest);
    if (word) { add("word", i + word[0].length); continue; }
    const number = /^\d[\w.]*/.exec(rest);
    if (number) { add("number", i + number[0].length); continue; }
    if (sign === "{") braces.push("{");
    if (sign === "}" && braces.pop() === "${") { add("sign", i + 1); i -= 1; template(); row.at(-1).start += 1; row.at(-1).text = row.at(-1).text.slice(1); continue; }
    add("sign", i + (SIGNS.find((s) => rest.startsWith(s)) ?? sign).length);
  }
  const stack = [];
  row.forEach((word, index) => {
    if (word.type !== "sign") return;
    if (OPEN[word.text]) stack.push(index);
    else if ([")", "]", "}"].includes(word.text)) { const open = stack.pop(); if (open !== undefined) { word.pair = open; row[open].pair = index; } }
  });
  return row;
}

function endsValue(word) {
  if (!word) return false;
  if (word.type === "word") return !KEYWORDS.has(word.text);
  return word.type !== "sign" || [")", "]", "}"].includes(word.text);
}

const CHAIN = ["&&", "||", "??"];
const STOPS = [",", ";", "?", ":", "=>", "=", "+=", "-=", "&&=", "||=", "??=", "...", ...CHAIN];
const DROPPED_CALLS = ["trim", "trimEnd", "trimStart", "sort", "reverse", "toSorted", "toReversed", "toLowerCase", "toUpperCase", "slice", "filter"];
const EXCHANGED = { every: "some", some: "every", find: "findLast", findLast: "find", max: "min", min: "max", startsWith: "endsWith", endsWith: "startsWith" };
const TURNED = { "===": "!==", "!==": "===", "==": "!=", "!=": "==" };
const MOVED = { "<": "<=", "<=": "<", ">": ">=", ">=": ">" };

export function plant(source) {
  const row = words(source);
  const faults = new Map();
  const change = (kind, start, end, text) => {
    const made = source.slice(0, start) + text + source.slice(end);
    if (made === source || faults.has(made)) return;
    const lineStart = source.lastIndexOf("\n", start - 1) + 1;
    const lineEnd = made.indexOf("\n", start + text.length);
    const now = made.slice(lineStart, lineEnd < 0 ? undefined : lineEnd).trim();
    const taken = source.slice(start, end).replace(/\s+/g, " ").trim();
    const what = text === "" && taken.length > 1 ? `[${taken}]${now.replace(/[;\s})]/g, "") ? ` left out of: ${now}` : ""}` : now;
    faults.set(made, { kind, line: source.slice(0, start).split("\n").length, now, what, source: made, places: [[start, end]] });
  };
  const is = (index, ...texts) => row[index]?.type === "sign" && texts.includes(row[index].text);
  const newLine = (index) => index > 0 && index < row.length && source.slice(row[index - 1].end, row[index].start).includes("\n");
  // A new statement begins here although no semicolon stands before it.
  const newStatement = (index) => newLine(index) && endsValue(row[index - 1]) && row[index].type === "word" && !["in", "of", "instanceof"].includes(row[index].text);
  const left = (index, stops = STOPS) => {
    let at = index;
    while (at > 0) {
      const before = at - 1;
      if (row[before].pair !== undefined && row[before].pair < before) { at = row[before].pair; if (newStatement(at)) break; continue; }
      if (row[before].pair !== undefined || is(before, ...stops) || ["return", "throw", "case", "else"].includes(row[before].text)) break;
      at = before;
      if (newStatement(at)) break;
    }
    return at;
  };
  const right = (index, stops = STOPS) => {
    let at = index;
    while (at < row.length) {
      if (row[at].pair !== undefined && row[at].pair < at) break;
      if (is(at, ...stops) || (at > index && newStatement(at))) break;
      at = row[at].pair !== undefined ? row[at].pair + 1 : at + 1;
    }
    return at - 1;
  };
  const beginsStatement = (index) => {
    if (index === 0 || is(index - 1, ";", "{", "}") || newStatement(index) || row[index - 1].text === "else") return true;
    return is(index - 1, ")") && ["if", "for", "while"].includes(row[row[index - 1].pair - 1]?.text);
  };
  const entries = (open) => {
    const parts = [];
    let from = open + 1;
    for (let at = open + 1; at <= row[open].pair; at += 1) {
      if (at === row[open].pair || is(at, ",")) { if (at > from) parts.push([from, at - 1]); from = at + 1; }
      else if (row[at].pair > at) at = row[at].pair;
    }
    return parts;
  };
  const leaveEntriesOut = (kind, open) => {
    const parts = entries(open);
    parts.forEach(([first, last], number) => {
      if (number === parts.length - 1) change(kind, number ? row[parts[number - 1][1]].end : row[first].start, row[last].end, "");
      else change(kind, row[first].start, row[last + 1].end, "");
    });
  };

  row.forEach((word, index) => {
    const { type, text, start, end } = word;
    if (type === "sign") {
      if (TURNED[text]) change("comparison turned round", start, end, TURNED[text]);
      if (MOVED[text]) change("edge moved", start, end, MOVED[text]);
      if (text === "&&" || text === "||") {
        change("and / or exchanged", start, end, text === "&&" ? "||" : "&&");
        change("one part left out", row[left(index)].start, row[index + 1].start, "");
        change("one part left out", row[index - 1].end, row[right(index + 1)].end, "");
      }
      if (text === "!") change("not left out", start, end, "");
      if (text === "?") {
        const first = row[left(index, STOPS.filter((s) => !CHAIN.includes(s)))].start;
        for (const always of ["true", "false"]) change("condition always the same", first, row[index - 1].end, always);
      }
      if ((text === "+" || text === "-") && (row[index - 1]?.type === "number" || row[index + 1]?.type === "number") && endsValue(row[index - 1])) change("plus / minus exchanged", start, end, text === "+" ? "-" : "+");
      const pattern = word.pair > index && (is(word.pair + 1, "=") || row[word.pair + 1]?.text === "of");
      if (text === "[" && word.pair > index && !endsValue(row[index - 1]) && !pattern) leaveEntriesOut("entry left out", index);
      if (text === "{" && word.pair > index && !pattern && (is(index - 1, "(", ",", "=", ":", "[", "?", "&&", "||", "??") || row[index - 1]?.text === "return")) leaveEntriesOut("field left out", index);
    }
    if (type === "number" && /^\d+$/.test(text)) {
      change("number moved", start, end, String(Number(text) + 1));
      if (Number(text) > 0) change("number moved", start, end, String(Number(text) - 1));
    }
    if (type === "regex") {
      const cut = text.lastIndexOf("/");
      const [body, flags] = [text.slice(1, cut), text.slice(cut + 1)];
      const put = (newBody, newFlags = flags) => change("form loosened", start, end, `/${newBody}/${newFlags}`);
      if (body.startsWith("^")) put(body.slice(1));
      if (body.endsWith("$") && !body.endsWith("\\$")) { put(body.slice(0, -1)); if (!flags.includes("m")) put(body, `${flags}m`); }
      if (/[a-z]/i.test(body.replace(/\\./g, "").replace(/a-zA-Z|A-Za-z/g, ""))) put(body, flags.includes("i") ? flags.replace("i", "") : `${flags}i`);
      for (const found of body.matchAll(/\{(\d+)(,?)(\d*)\}/g)) {
        const swap = (textNow) => put(body.slice(0, found.index) + textNow + body.slice(found.index + found[0].length));
        const [low, comma, high] = [Number(found[1]), found[2], found[3]];
        if (high) { swap(`{${low},${Number(high) + 1}}`); if (Number(high) > low) swap(`{${low},${Number(high) - 1}}`); }
        if (!comma) { swap(`{${low + 1}}`); if (low > 0) swap(`{${low - 1}}`); }
        swap("*");
      }
    }
    if (type !== "word") return;
    if (text === "true" || text === "false") change("yes / no exchanged", start, end, text === "true" ? "false" : "true");
    if (text === "if" && is(index + 1, "(")) {
      for (const always of ["true", "false"]) change("condition always the same", row[index + 1].end, row[row[index + 1].pair].start, always);
    }
    if (text === "throw") change("check left out", start, row[right(index + 1, [";"])].end, "");
    if (text === "return" && !is(index + 1, ";", "}") && !newLine(index + 1)) change("answer left out", end, row[right(index + 1, [";"])].end, "");
    if (is(index - 1, ".", "?.") && is(index + 1, "(")) {
      if (DROPPED_CALLS.includes(text)) change("step left out", row[index - 1].start, row[row[index + 1].pair].end, "");
      if (["max", "min"].includes(text) && entries(index + 1).length > 1) leaveEntriesOut("argument left out", index + 1);
      if (Object.hasOwn(EXCHANGED, text)) change("step exchanged", start, end, EXCHANGED[text]);
    }
    if (!KEYWORDS.has(text) || text === "await") {
      if (!beginsStatement(index)) return;
      let at = index;
      while (row[at + 1] && (row[at + 1].type === "word" || is(at + 1, ".", "?.")) && !newStatement(at + 1)) at += 1;
      if (!is(at + 1, "(")) return;
      const last = right(at + 1, [";"]);
      if (is(row[at + 1].pair + 1, "{", "=>") || is(last + 1, ",", ":")) return;
      change("check left out", start, row[last].end, "");
    }
  });
  return [...faults.values()];
}
