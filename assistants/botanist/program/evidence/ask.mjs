// Makes the question about one act: the step, its empty rows, and all sources.
import { isRecord, isText } from "../conflict/common.mjs";
import { dutyOf, refuse, sourcesOf } from "./common.mjs";
import { points } from "./points.mjs";

export function ask(given) {
  if (!isRecord(given)) refuse("about, duty, act and sources are needed");
  const { about, duty, act, sources } = given;
  if (!isText(about)) refuse("about: a text is needed");
  const { words, under } = dutyOf(duty);
  // The node does not see the kind of a row: it would answer the kind and not the step.
  const rows = points(act).map(({ kind: _kind, ...row }) => row);
  const { actor, trigger, effect, action, target } = act;
  return { about, step: { words, under, actor: [...actor], trigger: [...trigger], effect: [...effect], action, target: [...target] }, points: rows, sources: sourcesOf(sources) };
}
