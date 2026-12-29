// placesOf: every part of the form gets its place, and what is not as agreed is an error.
import { deepStrictEqual } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { FENCE, FORM, LINES, NO_FORM, PLACES, card, door, errors, formWith, gaps, ids, list, only, others, read, textWith } from "./world.help.mjs";

if (!process.env.SUBJECT) throw new Error("Set SUBJECT to the path of the program (program/start.mjs)");
const program = await import(pathToFileURL(resolve(process.env.SUBJECT)));
const inDoor = (given, kind = "cell") => ids(program, { form: door(given) }, kind);
const bySaving = (id) => /^(stop|repeat|other)\//.test(id);

// The example of the interface with its 16 places is the good example in describe.mjs.
test("M2-2 each place has exactly id, kind and a sentence", () =>
  deepStrictEqual(only(list(program, { form: formWith((chain) => { chain.conditions = ["a question is open"]; delete chain.errors; }) }), (place) => Object.keys(place).sort().join() !== "id,kind,what" || place.kind !== place.id.split("/")[0] || typeof place.what !== "string" || !place.what.trim()), []));
test("M2-3 inner fields of records and of lists of records have places of their own", () =>
  deepStrictEqual(inDoor({ fields: { order: { type: "record", fields: { ref: { type: "name" }, options: { type: "list", of: { type: "record", fields: { kind: { type: "text" }, deep: { type: "record", fields: { end: { type: "yesNo" } } } } } } } }, tags: { type: "list", of: { type: "text" } } } }, "field"),
    ["field/door.order", "field/door.order.ref", "field/door.order.options", "field/door.order.options[].kind", "field/door.order.options[].deep", "field/door.order.options[].deep.end", "field/door.tags"]));
test("M2-4 without variants the last part is missing, named as none or left out", () =>
  deepStrictEqual([{}, { variants: [] }].map((given) => inDoor({ states: ["open", "shut"], actions: { push: { writes: [], ...given } } })), Array(2).fill(["cell/door/open/push", "cell/door/shut/push"])));
test("M2-5 no states: one cell for each action and variant, the state is any", () =>
  deepStrictEqual(inDoor({ actions: { push: { writes: [] }, pull: { writes: [], variants: ["hard", "soft"] } } }), ["cell/door/any/push", "cell/door/any/pull/hard", "cell/door/any/pull/soft"]));
test("M2-6 three states, two actions, one of them with two variants: all nine cells, by state, then action, then variant", () =>
  deepStrictEqual(inDoor({ states: ["open", "shut", "nothing there yet"], actions: { push: { writes: [], variants: ["hard", "soft"] }, look: { writes: [] } } }),
    ["cell/door/open/push/hard", "cell/door/open/push/soft", "cell/door/open/look", "cell/door/shut/push/hard", "cell/door/shut/push/soft", "cell/door/shut/look", "cell/door/nothing there yet/push/hard", "cell/door/nothing there yet/push/soft", "cell/door/nothing there yet/look"]));
test("M2-7 two conditions, two actions, one of them with variants: all six", () =>
  deepStrictEqual(inDoor({ conditions: ["it rains", "a question is open"], actions: { push: { writes: [], variants: ["hard", "soft"] }, look: { writes: [] } } }, "condition"),
    ["condition/door/it rains/push/hard", "condition/door/it rains/push/soft", "condition/door/it rains/look", "condition/door/a question is open/push/hard", "condition/door/a question is open/push/soft", "condition/door/a question is open/look"]));
test("M2-8 two writes: both stops for each, in the order of writing", () =>
  deepStrictEqual(inDoor({ actions: { push: { writes: ["log", "bolt"], key: [] } } }, "stop"), ["stop/door/push/log/half", "stop/door/push/log/after", "stop/door/push/bolt/half", "stop/door/push/bolt/after"]));
test("M2-9 an action that writes nothing: no stop, no repeat, no other content", () =>
  deepStrictEqual(ids(program, { form: door({ fields: { name: { type: "text" } }, actions: { look: { writes: [], key: ["name"] } } }) }), ["line/M1", "line/N5", "field/door.name", "cell/door/any/look"]));
test("M2-10 an action that writes and has no key: a repeat, no other content", () =>
  deepStrictEqual(ids(program, { form: door({ actions: { push: { writes: ["log"], key: [] } } }) }), ["line/M1", "line/N5", "cell/door/any/push", "stop/door/push/log/half", "stop/door/push/log/after", "repeat/door/push"]));
test("M2-11 two objects with the same names: each complete, one after the other", () =>
  deepStrictEqual(ids(program, { form: { objects: { ...door({ fields: { name: { type: "text" } }, conditions: ["dark"], actions: { push: { writes: ["log"], key: ["name"] } }, errors: ["stuck"] }, "gate").objects, ...door({ fields: { name: { type: "text" } }, actions: { push: { writes: [] } }, errors: ["stuck"] }).objects } } }),
    ["line/M1", "line/N5", "field/gate.name", "cell/gate/any/push", "condition/gate/dark/push", "stop/gate/push/log/half", "stop/gate/push/log/after", "repeat/gate/push", "other/gate/push", "error/gate/stuck", "field/door.name", "cell/door/any/push", "error/door/stuck"]));
test("M2-12 the text of an error is free: long, with a slash, beginning with a digit", () =>
  deepStrictEqual(inDoor({ errors: ["404 a/b", "x".repeat(200)] }, "error"), ["error/door/404 a/b", `error/door/${"x".repeat(200)}`]));
test("M2-13 a name may have 80 characters, blanks inside and any sign but a slash", () =>
  deepStrictEqual(inDoor({ states: ["s".repeat(80), "Open: half (G) v1.2 [x]"], actions: { push: { writes: [] } } }), [`cell/door/${"s".repeat(80)}/push`, "cell/door/Open: half (G) v1.2 [x]/push"]));
test("M2-14 every type with its words is accepted", () =>
  deepStrictEqual(inDoor({ fields: {
    a: { type: "text", min: 1, max: 9, oneLine: true, orEmpty: true, orBlank: true, optional: true, orNull: true, compared: true, also: ["b"] }, b: { type: "name", prefix: "x-", max: 9 }, c: { type: "digest" }, d: { type: "time" },
    e: { type: "whole", min: 0, max: 3 }, f: { type: "oneOf", values: ["x", "y"] }, g: { type: "yesNo" }, h: { type: "list", of: { type: "text" }, min: 0, max: 4, unique: true }, i: { type: "record", fields: {}, orMore: true }, j: { type: "nullOnly" }, k: { type: "json", optional: true },
  } }, "field"), ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k"].map((name) => `field/door.${name}`)));
test("M2-15 a card without the form: its numbered lines, nothing else, and it says so", () =>
  deepStrictEqual([ids(program, { form: null }), gaps(program, { form: null })], [["line/M1", "line/N5"], [NO_FORM]]));
test("M2-16 the same form as text in any layout gives the same places", () =>
  deepStrictEqual([ids(program, { form: JSON.stringify(FORM) }), ids(program, { form: `\n${JSON.stringify(FORM, null, "\t")}\n\n` })], [PLACES, PLACES]));
test("M1-11 a card without a numbered line keeps the places of its form", () => deepStrictEqual(ids(program, { lines: "Nothing." }), PLACES.slice(2)));
test("M1-12 a line that stands twice has one place", () => deepStrictEqual(ids(program, { lines: `${LINES}\n\nM1. Again.` }), PLACES));

test("M3-8 writes left out: the same other places, and a red one for the gap", () =>
  deepStrictEqual(only(ids(program, { form: formWith((chain) => { delete chain.actions.append.writes; }) }), (id) => !bySaving(id)), [...PLACES.filter((id) => !bySaving(id)), "gap/chain.append: writes not named"]));
test("M3-9 key left out: stops and repeat stay, and a red place for the gap", () =>
  deepStrictEqual(ids(program, { form: formWith((chain) => { delete chain.actions.append.key; }) }), [...PLACES.filter((id) => !id.startsWith("other/")), "gap/chain.append: key not named"]));
test("M3-10 each word of an object left out: a red place for it", () =>
  deepStrictEqual(others(["fields", "states", "conditions", "actions", "errors"].map((word) => [word, formWith((chain) => { delete chain[word]; }), [`gap/chain: ${word} not named`]]), (form) => ids(program, { form }, "gap")), []));
test("M3-11 states left out: the cells have the state any, and the gap stays", () =>
  deepStrictEqual(only(ids(program, { form: formWith((chain) => { delete chain.states; }) }), (id) => /^(cell|gap)\//.test(id)), ["cell/chain/any/append/same value as the successor", "cell/chain/any/append/other value", "gap/chain: states not named"]));
test("M3-13 two objects, the first one with gaps: every gap stands after all other places", () =>
  deepStrictEqual(ids(program, { form: { objects: { gate: { fields: {}, states: [], conditions: [], actions: { push: {} } }, ...door({ actions: { look: { writes: [] } } }).objects } } }),
    ["line/M1", "line/N5", "cell/gate/any/push", "cell/door/any/look", "gap/gate.push: writes not named", "gap/gate: errors not named"]));
// Table: the word, the sign for "none", and the places that are left.
test("M3-14 [] and {} both mean none, for every word of an object and of an action: no error, no gap", () =>
  deepStrictEqual(others([[], {}].flatMap((none) => [
    ...["fields", "states", "conditions", "errors"].map((word) => [`${word} ${JSON.stringify(none)}`, door({ actions: { look: { writes: [] } }, [word]: none }), ["cell/door/any/look"]]),
    [`actions ${JSON.stringify(none)}`, door({ actions: none, errors: ["stuck"] }), ["error/door/stuck"]],
    [`variants ${JSON.stringify(none)}`, door({ actions: { look: { variants: none, writes: [] } } }), ["cell/door/any/look"]],
    [`writes ${JSON.stringify(none)}`, door({ actions: { look: { writes: none, key: [] } } }), ["cell/door/any/look"]],
    [`key ${JSON.stringify(none)}`, door({ actions: { push: { writes: ["log"], key: none } } }), ["cell/door/any/push", "stop/door/push/log/half", "stop/door/push/log/after", "repeat/door/push"]],
  ]), (form) => { const found = ids(program, { form }); return Array.isArray(found) ? found.slice(2).concat(gaps(program, { form })) : found; }), []));
test("M3-15 fields left out: a key cannot be compared, only the gap is told", () =>
  deepStrictEqual(gaps(program, { form: formWith((chain) => { delete chain.fields; }) }), ["chain: fields not named"]));
test("M3-16 a point without a number gives no place", () => deepStrictEqual(ids(program, { lines: `${LINES}\n\nThe door opens.` }), PLACES));
test("M3-12 a gap outside a form is no place", () => deepStrictEqual(ids(program, { lines: "M1. One. M1. Two.", face: "", form: null }), ["line/M1"]));
test("N5-1 writes left out: no stop, repeat or other content is guessed", () =>
  deepStrictEqual(only(ids(program, { form: formWith((chain) => { delete chain.actions.append.writes; }) }), bySaving), []));

test("D1-1 the block is no JSON: error, not a card without a form", () =>
  deepStrictEqual(errors(program, [["half", "{ \"objects\": {", "fixed form: no JSON"], ["empty", "", "fixed form: no JSON"], ["remark", `// form\n${JSON.stringify(FORM)}`, "fixed form: no JSON"], ["comma", textWith("]}}}", ",]}}}"), "fixed form: no JSON"]]), []));
test("D1-2 two forms on one card: error", () =>
  deepStrictEqual(errors(program, [["twice the same", `${JSON.stringify(FORM)}\n${FENCE}\n\n${FENCE}json form\n${JSON.stringify(FORM)}`, "fixed form: more than one"]]), []));
test("N1-1 a name stands twice in the JSON, where one would be lost: error", () =>
  deepStrictEqual(errors(program, [
    ["action", textWith("\"actions\":{", "\"actions\":{\"append\":{\"writes\":[]},"), "fixed form: a name stands twice"],
    ["field", textWith("\"value\":{", "\"previous\":{\"type\":\"text\"},\"value\":{"), "fixed form: a name stands twice"],
    ["word of the object", textWith("\"conditions\":[],", "\"conditions\":[],\"conditions\":[\"dark\"],"), "fixed form: a name stands twice"],
    ["object", textWith("{\"chain\":{", "{\"chain\":{\"fields\":{}},\"chain\":{"), "fixed form: a name stands twice"],
    ["written otherwise", textWith("\"value\":{", "\"\\u0070revious\":{\"type\":\"text\"},\"value\":{"), "fixed form: a name stands twice"],
    ["blank before the colon", textWith("\"value\":{", "\"previous\" : {\"type\":\"text\"},\"value\":{"), "fixed form: a name stands twice"],
  ]), []));
test("N1-2 the same name in two records, or a text that looks like a name, is no double", () =>
  deepStrictEqual(inDoor({ fields: { push: { type: "record", fields: { push: { type: "text" } } } }, actions: { push: { writes: ["push"], key: ["push"] } }, errors: ["\"push\": {", "push"] }, "error"), ["error/door/\"push\": {", "error/door/push"]));
test("N1-3 an unknown word is an error that names it, not a gap", () =>
  deepStrictEqual(errors(program, [
    ["wirtes for writes", formWith((chain) => { chain.actions.append.wirtes = ["record"]; delete chain.actions.append.writes; }), "fixed form: unknown word chain.actions.append.wirtes"],
    ["state for states", formWith((chain) => { chain.state = chain.states; delete chain.states; }), "fixed form: unknown word chain.state"],
    ["a word too many", formWith((chain) => { chain.parts = []; }), "fixed form: unknown word chain.parts"],
    ["beside objects", formWith((_chain, form) => { form.object = {}; }), "fixed form: unknown word object"],
    ["orNul in a field", formWith((chain) => { chain.fields.previous.orNul = true; }), "fixed form: unknown word chain.fields.previous.orNul"],
    ["min for a digest", formWith((chain) => { chain.fields.previous.min = 3; }), "fixed form: unknown word chain.fields.previous.min"],
  ]), []));
test("D1-3 a wrong type is an error that names the place", () =>
  deepStrictEqual(errors(program, [
    ["writes is a text", formWith((chain) => { chain.actions.append.writes = "record"; }), "fixed form: wrong type chain.actions.append.writes"],
    ["writes is null", formWith((chain) => { chain.actions.append.writes = null; }), "fixed form: wrong type chain.actions.append.writes"],
    ["key is a text", formWith((chain) => { chain.actions.append.key = "previous"; }), "fixed form: wrong type chain.actions.append.key"],
    ["variants is a text", formWith((chain) => { chain.actions.append.variants = "other"; }), "fixed form: wrong type chain.actions.append.variants"],
    ["states is a text", formWith((chain) => { chain.states = "free"; }), "fixed form: wrong type chain.states"],
    ["states is null", formWith((chain) => { chain.states = null; }), "fixed form: wrong type chain.states"],
    ["a number among the states", formWith((chain) => { chain.states = ["free", 7]; }), "fixed form: wrong type chain.states"],
    ["conditions is yes", formWith((chain) => { chain.conditions = true; }), "fixed form: wrong type chain.conditions"],
    ["errors by state, as in the first draft", formWith((chain) => { chain.errors = { "previous unknown": "unknown previous" }; }), "fixed form: wrong type chain.errors"],
    ["null among the errors", formWith((chain) => { chain.errors = [null]; }), "fixed form: wrong type chain.errors"],
    ["an action is null", formWith((chain) => { chain.actions.append = null; }), "fixed form: wrong type chain.actions.append"],
    ["an action is a list", formWith((chain) => { chain.actions.append = ["record"]; }), "fixed form: wrong type chain.actions.append"],
    ["actions is a list of names", formWith((chain) => { chain.actions = ["append"]; }), "fixed form: wrong type chain.actions"],
    ["fields is a list of names", formWith((chain) => { chain.fields = ["previous"]; }), "fixed form: wrong type chain.fields"],
    ["a field is the name of its type", formWith((chain) => { chain.fields.value = "json"; }), "fixed form: wrong type chain.fields.value"],
    ["a field is null", formWith((chain) => { chain.fields.value = null; }), "fixed form: wrong type chain.fields.value"],
    ["min is a text", formWith((chain) => { chain.fields.size = { type: "whole", min: "3" }; }), "fixed form: wrong type chain.fields.size.min"],
    ["optional is a text", formWith((chain) => { chain.fields.previous.optional = "yes"; }), "fixed form: wrong type chain.fields.previous.optional"],
    ["prefix is a number", formWith((chain) => { chain.fields.ref = { type: "name", prefix: 7 }; }), "fixed form: wrong type chain.fields.ref.prefix"],
    ["values is a text", formWith((chain) => { chain.fields.kind = { type: "oneOf", values: "a" }; }), "fixed form: wrong type chain.fields.kind.values"],
    ["an object is null", formWith((_chain, form) => { form.objects.chain = null; }), "fixed form: wrong type chain"],
    ["objects is a list", { objects: [FORM.objects.chain] }, "fixed form: wrong type objects"],
    ["the whole is a list", [FORM], "fixed form: "],
    ["the whole is null", "null", "fixed form: "],
  ]), []));
test("D1-4 no object at all: error, not a complete form", () =>
  deepStrictEqual(errors(program, [["objects is empty", { objects: {} }, "fixed form: "], ["objects is missing", {}, "fixed form: "]]), []));
test("D1-5 a name that is not allowed is an error that names the place", () =>
  deepStrictEqual(errors(program, [
    ["slash in a state", formWith((chain) => { chain.states.push("open/shut"); }), "fixed form: name not allowed chain.states"],
    ["blank after a state", formWith((chain) => { chain.states.push("open "); }), "fixed form: name not allowed chain.states"],
    ["blank before a state", formWith((chain) => { chain.states.push(" open"); }), "fixed form: name not allowed chain.states"],
    ["empty state", formWith((chain) => { chain.states.push(""); }), "fixed form: name not allowed chain.states"],
    ["81 characters", formWith((chain) => { chain.states.push("s".repeat(81)); }), "fixed form: name not allowed chain.states"],
    ["line break in a condition", formWith((chain) => { chain.conditions.push("a\nb"); }), "fixed form: name not allowed chain.conditions"],
    ["variant begins with a digit", formWith((chain) => { chain.actions.append.variants.push("2 at once"); }), "fixed form: name not allowed chain.actions.append.variants"],
    ["slash in a write", formWith((chain) => { chain.actions.append.writes.push("a/b"); }), "fixed form: name not allowed chain.actions.append.writes"],
    ["slash in an action", formWith((chain) => { chain.actions["a/b"] = { writes: [] }; }), "fixed form: name not allowed chain.actions"],
    ["slash in a field", formWith((chain) => { chain.fields["a/b"] = { type: "text" }; }), "fixed form: name not allowed chain.fields"],
    ["slash in an inner field", formWith((chain) => { chain.fields.deep = { type: "record", fields: { "a/b": { type: "text" } } }; }), "fixed form: name not allowed chain.fields.deep"],
    ["slash in an object", formWith((_chain, form) => { form.objects["a/b"] = form.objects.chain; }), "fixed form: name not allowed"],
    ["blank error text", formWith((chain) => { chain.errors.push("  "); }), "fixed form: name not allowed chain.errors"],
    ["error text on two lines", formWith((chain) => { chain.errors.push("a\nb"); }), "fixed form: name not allowed chain.errors"],
  ]), []));
test("N1-7 a key that names no field is an error, an inner field is allowed", () =>
  deepStrictEqual([errors(program, [
    ["written wrongly", formWith((chain) => { chain.actions.append.key = ["previos"]; }), "fixed form: unknown word chain.actions.append.key.previos"],
    ["the second one", formWith((chain) => { chain.actions.append.key = ["previous", "valu"]; }), "fixed form: unknown word chain.actions.append.key.valu"],
    ["there are no fields", formWith((chain) => { chain.fields = {}; }), "fixed form: unknown word chain.actions.append.key.previous"],
  ]), inDoor({ fields: { order: { type: "record", fields: { ref: { type: "name" } } } }, actions: { push: { writes: ["log"], key: ["order.ref"] } } }, "other")], [[], ["other/door/push"]]));
test("N1-4 an entry repeated in a list is an error, not one place less", () =>
  deepStrictEqual(errors(program, [
    ["state", formWith((chain) => { chain.states.push("previous free"); }), "fixed form: stands twice chain.states"],
    ["condition", formWith((chain) => { chain.conditions = ["dark", "dark"]; }), "fixed form: stands twice chain.conditions"],
    ["variant", formWith((chain) => { chain.actions.append.variants.push("other value"); }), "fixed form: stands twice chain.actions.append.variants"],
    ["write", formWith((chain) => { chain.actions.append.writes = ["record", "index", "record"]; }), "fixed form: stands twice chain.actions.append.writes"],
    ["error text", formWith((chain) => { chain.errors.push("unknown previous"); }), "fixed form: stands twice chain.errors"],
  ]), []));
test("N5-2 a field that lacks a part, or has an unknown type, is a wrong type", () =>
  deepStrictEqual(errors(program, [
    ["no type", formWith((chain) => { delete chain.fields.previous.type; }), "fixed form: wrong type chain.fields.previous"],
    ["unknown type", formWith((chain) => { chain.fields.previous.type = "digset"; }), "fixed form: wrong type chain.fields.previous"],
    ["type is a word of every record", formWith((chain) => { chain.fields.previous = { type: "constructor" }; }), "fixed form: wrong type chain.fields.previous"],
    ["unknown type inside a record", formWith((chain) => { chain.fields.deep = { type: "record", fields: { end: { type: "digset" } } }; }), "fixed form: wrong type chain.fields."],
    ["unknown type inside a list", formWith((chain) => { chain.fields.many = { type: "list", of: { type: "record", fields: { end: { type: "digset" } } } }; }), "fixed form: wrong type chain.fields."],
    ["list without of", formWith((chain) => { chain.fields.many = { type: "list" }; }), "fixed form: wrong type chain.fields.many"],
    ["record without fields", formWith((chain) => { chain.fields.deep = { type: "record" }; }), "fixed form: wrong type chain.fields.deep"],
    ["oneOf without values", formWith((chain) => { chain.fields.kind = { type: "oneOf" }; }), "fixed form: wrong type chain.fields.kind"],
  ]), []));
// "a.b" beside a record "a" with "b" would be two fields with one id.
test("N1-5 a dot or a bracket in the name of a field, an object or an action is an error", () =>
  deepStrictEqual(errors(program, [
    ["field a.b beside a with b", door({ fields: { a: { type: "record", fields: { b: { type: "text" } } }, "a.b": { type: "text" } } }), "fixed form: name not allowed door.fields"],
    ["field a[]", door({ fields: { "a[]": { type: "text" } } }), "fixed form: name not allowed door.fields"],
    ["inner field", door({ fields: { a: { type: "record", fields: { "b]": { type: "text" } } } } }), "fixed form: name not allowed door.fields.a"],
    ["action", door({ actions: { "push.hard": { writes: [] } } }), "fixed form: name not allowed door.actions"],
    ["object", door({}, "front.door"), "fixed form: name not allowed"],
  ]), []));
test("N1-6 a form inside a longer fence is an example, not the form", () =>
  deepStrictEqual([ids(program, { form: null, more: `\n${FENCE}${"`"}md\n${FENCE}json form\n${JSON.stringify(FORM)}\n${FENCE}\n${FENCE}${"`"}\n` }), read(program, card({ more: `\n${FENCE}${"`"}md\n${FENCE}json form\n{}\n${FENCE}\n${FENCE}${"`"}\n` }))?.form], [["line/M1", "line/N5"], FORM]));
