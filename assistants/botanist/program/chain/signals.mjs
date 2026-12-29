// Keeps the forecast of a request and writes its signal lines, each once. A signal stops nothing: the caller works on.
import fs from "node:fs";
import { join } from "node:path";
import { forecast, partsOf, signalFor } from "../forecast/index.mjs";
import { open } from "../run/state.mjs";

const UNIT = "1";
const PLACE = [".local", "loop-alarm", "signals.md"];

export function signalsOf(root, requestId) {
  const files = open(root, "chain", requestId);
  const kept = () => files.names().filter((name) => /^signal-\d+$/.test(name)).map((name) => files.read(name)).sort((one, other) => one.number - other.number);
  const isThere = () => fs.statSync(join(root, ...PLACE), { throwIfNoEntry: false })?.isFile() ?? false;

  // Whatever is not reached or stands there already gives nothing. "cost" are the paid and taken over answers so far.
  function signal({ used, done, now, isForecast }) {
    const { tokens, estimate, parts } = files.read("forecast");
    const written = kept().at(-1)?.number ?? 0;
    const number = signalFor({ used, forecast: tokens, estimate, written });
    if (number === null) return;
    const line = `- ${now.slice(0, 16).replace("T", " ")} UTC: SIGNAL botanist ${requestId}: ${isForecast ? tokens : used} of ${estimate ?? tokens} tokens, ${done} of ${Math.max(done, parts)} parts`;
    // Saved first: after a stop in between a line can be missing, but none stands there twice.
    const isWritten = isThere();
    files.keep(`signal-${number}`, { unit: UNIT, number, line, isWritten });
    if (!isWritten) return;
    const path = join(root, ...PLACE);
    const before = fs.readFileSync(path, "utf8");
    fs.appendFileSync(path, `${before === "" || before.endsWith("\n") ? "" : "\n"}${line}\n`);
  }

  return {
    // Right after intent is accepted, before anything else is paid for.
    begin({ record, fields, denies, now }) {
      if (files.read("forecast") !== null) return;
      const found = forecast({ record, fields, denies });
      files.keep("forecast", { unit: UNIT, ...found, parts: partsOf({ duties: record.duties.length, atMost: found.atMost, fields }) });
      signal({ used: 0, done: 1, now, isForecast: true });
    },
    // Before each new answer and at the end of a call. Tokens that nobody knows are not guessed.
    look({ calls, carried, input, output }, now) {
      if (files.read("forecast") === null || input === null || output === null) return;
      signal({ used: input + output, done: calls + carried, now, isForecast: false });
    },
    shown() {
      const saved = files.read("forecast");
      if (saved === null) return { forecast: null, notes: [] };
      const { unit: _unit, parts: _parts, ...rest } = saved;
      const all = kept();
      return {
        forecast: { ...rest, signals: all.filter(({ isWritten }) => isWritten).map(({ line }) => line) },
        notes: all.filter(({ isWritten }) => !isWritten).map(({ line }) => ({ type: "signal", for: [], text: line })),
      };
    },
  };
}
