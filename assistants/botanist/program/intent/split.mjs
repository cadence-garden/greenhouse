// Cuts the messages of a brief into numbered passages. No word is changed or lost, and each passage
// names everything that introduces or encloses it.
import { isRecord, isText, refuse, onlyFields, SPEAKERS } from "./common.mjs";

const TAB = 4;
const FENCE = /^\s*(`{3,}|~{3,})/;
const HEADING = /^\s*(#+)(?:\s+|$)/;
const ITEM = /^\s*(?:[-*+•]|\d+[.)])(?:\s+|$)/;
const TABLE = /^\s*\|/;
const DASH_CELL = /^:?-+:?$/;
const SENTENCE_END = /(\.{3}|[.!?…])["'”’»)\]]*(?=\s+\p{Lu})/gu;
const LAST_SENTENCE_END = /(\.{3}|[.!?…])["'”’»)\]]*\s*$/u;

const isBlank = (line) => line.trim() === "";
// Every cell holds only dashes, with or without colons. The last cell may lack its closing sign.
function isDashes(line) {
  if (!TABLE.test(line)) return false;
  const cells = line.trim().split("|").slice(1);
  if (cells.length > 1 && cells.at(-1) === "") cells.pop();
  return cells.every((cell) => DASH_CELL.test(cell.trim()));
}
const inOneLine = (text) => text.replace(/\s+/g, " ").trim();

function indentation(line) {
  let width = 0;
  for (const sign of /^\s*/.exec(line)[0]) width = sign === "\t" ? (Math.floor(width / TAB) + 1) * TAB : width + 1;
  return width;
}

// Only a line feed ends a line. Every other blank, a carriage return too, is a blank inside it.
function linesOf(text) {
  let start = 0;
  return text.split("\n").map((content) => {
    const line = { content, start, end: start + content.length };
    start = line.end + 1;
    return line;
  });
}

// After a word of at most three letters a full stop ends nothing: "e.g.", "No.", also "now.".
function endsSentence(text, found) {
  if (found[1] !== ".") return true;
  let start = found.index;
  while (start > 0 && !isBlank(text[start - 1])) start -= 1;
  return (text.slice(start, found.index).match(/[\p{L}\p{N}]/gu) ?? []).length > 3;
}

// The sentences of a paragraph or item, as places in the text.
function sentencesOf(text, start, end) {
  const part = text.slice(start, end);
  const cuts = [...part.matchAll(SENTENCE_END)].filter((found) => endsSentence(part, found)).map((found) => found.index + found[0].length);
  return [0, ...cuts].map((from, index) => [start + from, start + (cuts[index] ?? part.length)]);
}

function splitMessage(text, add) {
  const lines = linesOf(text);
  let headings = []; // {level, ref}
  let introduction = [];
  let items = []; // the open items: {indent, refs, paragraph}
  let block = null; // the paragraph or item being read
  let table = null;
  let fence = null;

  const headingRefs = () => headings.map(({ ref }) => ref);
  const standingUnder = () => [...headingRefs(), ...introduction, ...items.flatMap(({ refs, paragraph }) => [...refs, ...paragraph])];
  const closeItems = (indent) => { items = items.filter((item) => item.indent < indent); };

  function endBlock() {
    if (!block) return;
    const refs = sentencesOf(text, block.start, block.end).map(([start, end]) => add(start, end, block.under, inOneLine)).filter(Boolean);
    if (block.isItem) items.push({ indent: block.indent, refs, paragraph: [] });
    else if (items.length) items.at(-1).paragraph = refs;
    else introduction = refs;
    block = null;
  }
  function endFence() {
    add(fence.start, fence.end, fence.under, (code) => code);
    fence = null;
  }
  // A line without indentation that begins with a capital letter, after a finished sentence, leaves the item.
  const leavesItem = (line, before) => {
    if (!block.isItem || !/^\p{Lu}/u.test(line.content)) return false;
    const soFar = text.slice(Math.max(block.start, before.start), block.end);
    const found = LAST_SENTENCE_END.exec(soFar);
    return found !== null && endsSentence(soFar, found);
  };

  lines.forEach((line, number) => {
    const { content } = line;
    if (fence) {
      fence.end = line.end;
      const closing = content.trim();
      if (closing.startsWith(fence.sign) && [...closing].every((sign) => sign === fence.sign[0])) endFence();
      return;
    }
    if (isBlank(content)) {
      endBlock();
      if (table) table.gap = true;
      return;
    }
    const opening = FENCE.exec(content);
    if (opening) {
      endBlock();
      table = null;
      fence = { start: line.start, end: line.end, sign: opening[1], under: standingUnder() };
      return;
    }
    const heading = HEADING.exec(content);
    if (heading) {
      endBlock();
      table = null;
      items = [];
      introduction = [];
      const level = heading[1].length;
      const closing = /(?:^|\s)#+\s*$/.exec(content.slice(heading[0].length));
      const end = closing ? line.start + heading[0].length + closing.index : line.end;
      headings = headings.filter((above) => above.level < level);
      const ref = add(line.start + heading[0].length, end, headingRefs(), inOneLine);
      if (ref) headings.push({ level, ref });
      return;
    }
    if (TABLE.test(content)) {
      endBlock();
      const followedByDashes = lines[number + 1] !== undefined && isDashes(lines[number + 1].content);
      if (!table || (table.gap && followedByDashes)) table = { rows: 0, first: [], under: standingUnder() };
      table.gap = false;
      table.rows += 1;
      if (table.rows === 2 && isDashes(content)) return;
      const ref = add(line.start, line.end, [...table.under, ...table.first], inOneLine);
      if (table.rows === 1) table.first = [ref];
      return;
    }
    table = null;
    const mark = ITEM.exec(content);
    const indent = indentation(content);
    if (mark) {
      endBlock();
      closeItems(indent);
      block = { isItem: true, indent, start: line.start + mark[0].length, end: line.end, under: standingUnder() };
      return;
    }
    if (block && !leavesItem(line, lines[number - 1])) {
      block.end = line.end;
      return;
    }
    endBlock();
    closeItems(indent);
    const replaced = items.length ? items.at(-1).paragraph : [];
    const under = items.length ? standingUnder().filter((ref) => !replaced.includes(ref)) : headingRefs();
    block = { isItem: false, indent, start: line.start, end: line.end, under };
  });
  endBlock();
  if (fence) endFence();
}

export function split(messages) {
  if (!Array.isArray(messages) || messages.length === 0) refuse("messages: at least one is needed");
  const passages = [];
  Array.from(messages).forEach((message, index) => {
    const at = index + 1;
    if (!isRecord(message)) refuse(`message ${at}: not a record`);
    onlyFields(message, ["by", "text"], `message ${at}`);
    if (!SPEAKERS.includes(message.by)) refuse(`message ${at}: unknown speaker`);
    if (!isText(message.text)) refuse(`message ${at}: no text`);
    const { by, text } = message;
    const before = passages.length;
    // The places only go forward, so each part of the text is counted once.
    let counted = { sign: 0, byte: 0 };
    const bytes = (sign) => {
      counted = { sign, byte: counted.byte + Buffer.byteLength(text.slice(counted.sign, sign)) };
      return counted.byte;
    };
    // Blanks at both ends belong neither to the text nor to the range. Nothing left: no passage.
    const add = (from, to, under, view) => {
      const raw = text.slice(from, to);
      const start = from + raw.length - raw.trimStart().length;
      const end = from + raw.trimEnd().length;
      if (end <= start) return null;
      const ref = `p${passages.length + 1}`;
      passages.push({ ref, at, by, under: [...new Set(under)], text: view(text.slice(start, end)), start: bytes(start), end: bytes(end) });
      return ref;
    };
    splitMessage(text, add);
    if (passages.length === before) refuse(`message ${at}: no passage`);
  });
  return passages;
}
