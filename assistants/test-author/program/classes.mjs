// The common cases of one field, made from a small description. Known patterns: equivalence classes, boundary values.
// Each case: { name, kind, value | missing, accepted }. "kind" is the word under which the description names its card line.

const COMMON = ["type", "also", "compared", "optional", "orNull", "lines", "open", "leave"];
export const WORDS = {
  text: ["min", "max", "oneLine", "orEmpty", "orBlank"],
  name: ["prefix", "max"],
  digest: [],
  time: [],
  whole: ["min", "max"],
  oneOf: ["values"],
  yesNo: [],
  list: ["of", "min", "max", "unique"],
  record: ["fields", "orMore"],
  nullOnly: [],
  json: [],
};

const capitalFirst = (text) => text[0].toUpperCase() + text.slice(1);
const refused = (kind, name, value) => ({ kind, name, value, accepted: false });
const accepted = (kind, name, value) => ({ kind, name, value, accepted: true });
const atEdge = (inside, kind, name, value) => ({ kind, name, value, accepted: inside });

const textBasics = (value, field = {}) => [
  refused("type", "number", 7),
  refused("type", "inside a list", [value]),
  atEdge(Boolean(field.orEmpty), "empty", "empty", ""),
  atEdge(Boolean(field.orBlank), "blank", "blank", "  "),
];
const ofLength = (value, length) => (value.length >= length ? value.slice(0, length) : value + "a".repeat(length - value.length));

const MAKERS = {
  text: (field, value) => [
    ...textBasics(value, field),
    ...(field.oneLine ? [refused("form", "line break", `${value}\n${value}`), refused("form", "carriage return", `${value}\r${value}`)] : []),
    ...(field.min > 1 ? [accepted("edge", `shortest, ${field.min} characters`, ofLength(value, field.min)), refused("edge", `one too short, ${field.min - 1} characters`, ofLength(value, field.min - 1))] : []),
    ...(field.max ? [accepted("edge", `longest, ${field.max} characters`, ofLength(value, field.max)), refused("edge", `one too long, ${field.max + 1} characters`, ofLength(value, field.max + 1))] : []),
  ],
  name: (field, value) => {
    const start = field.prefix ?? "";
    const rest = value.slice(start.length);
    return [
      ...textBasics(value),
      refused("form", "capital letter", start + capitalFirst(rest)),
      refused("form", "blank inside", `${start}a b`),
      refused("form", "path signs", `${start}a/../b`),
      refused("form", "hyphen first", `${start}-${rest}`),
      refused("form", "line break at the end", `${value}\n`),
      ...(start ? [refused("form", "beginning alone", start), refused("form", "without the beginning", rest), refused("form", "something before the beginning", `x-${value}`)] : []),
      ...(field.max ? [accepted("edge", `longest, ${field.max} characters`, start + "a".repeat(field.max)), refused("edge", `one too long, ${field.max + 1} characters`, start + "a".repeat(field.max + 1))] : []),
    ];
  },
  digest: (_field, value) => [
    ...textBasics(value),
    refused("form", "one sign short", value.slice(1)),
    refused("form", "one sign long", `${value}0`),
    refused("form", "wrong letter", `g${value.slice(1)}`),
    refused("form", "capitals", /[a-f]/.test(value) ? value.toUpperCase() : `A${value.slice(1)}`),
    refused("form", "line break at the end", `${value}\n`),
  ],
  time: (_field, value) => [
    ...textBasics(value),
    refused("form", "no milliseconds", value.replace(/\.\d{3}Z$/, "Z")),
    refused("form", "offset for Z", value.replace(/Z$/, "+00:00")),
    refused("form", "impossible day", value.replace(/-\d\d-\d\dT/, "-02-30T")),
    refused("form", "sign after the end", `${value}+`),
    refused("form", "sign before the start", `x${value}`),
    refused("form", "six digits for the year", `+00${value}`),
  ],
  whole: (field, value) => {
    const between = field.min ?? (field.max === undefined ? value : Math.min(value, field.max - 1));
    return [
      refused("type", "text", String(value)),
      refused("type", "inside a list", [value]),
      refused("type", "fraction", between + 0.5),
      ...(field.min === undefined ? [] : [accepted("edge", "smallest", field.min), refused("edge", "one below the smallest", field.min - 1)]),
      ...(field.max === undefined ? [] : [accepted("edge", "largest", field.max), refused("edge", "one above the largest", field.max + 1)]),
    ];
  },
  oneOf: (field, value) => [
    refused("value", "unknown value", `${value}-unknown`),
    ...(/[a-z]/i.test(value) ? [refused("value", "other letter case", capitalFirst(value) === value ? value.toLowerCase() : capitalFirst(value))] : []),
    refused("value", "blank after", `${value} `),
    refused("type", "inside a list", [value]),
    refused("type", "number", 7),
    ...field.values.filter((other) => other !== value).map((other) => accepted("value", `other value ${other}`, other)),
  ],
  yesNo: (_field, value) => [refused("type", "text", String(value)), refused("type", "number", Number(value)), accepted("value", `other value ${!value}`, !value)],
  list: (field, value) => {
    const entry = value[0];
    const another = field.of.type === "record" ? undefined : different(field.of, entry);
    const many = (count) => Array.from({ length: count }, (_, index) => (index ? different(field.of, entry, index) : entry));
    return [
      refused("type", "text", "draft"),
      refused("type", "record", { 0: entry, length: 1 }),
      atEdge(field.min === 0, "empty", "empty list", []),
      ...(field.min > 1 ? [refused("edge", `one too few, ${field.min - 1} entries`, value.slice(0, field.min - 1))] : []),
      ...(field.of.type === "record" ? [refused("type", "null after a good entry", [...value, null])] : fieldCases(field.of, entry).filter((c) => !c.missing && !c.accepted).map((c) => ({ ...c, name: `${c.name} after a good entry`, value: [entry, c.value] }))),
      ...(field.unique && field.of.type !== "record" ? [refused("repeat", "repeated entry", [entry, another, entry])] : []),
      ...(field.max && field.of.type !== "record" ? [accepted("edge", `most, ${field.max} entries`, many(field.max)), refused("edge", `one too many, ${field.max + 1} entries`, many(field.max + 1))] : []),
    ];
  },
  record: (field, value) => [
    refused("type", "text", "a text"),
    refused("type", "inside a list", [value]),
    ...(field.orMore ? [] : [refused("unknown", "unknown field", { ...value, unknownField: "extra" })]),
  ],
  nullOnly: () => [refused("value", "a text", "a text"), refused("empty", "empty", "")],
  json: () => [], // any value JSON can hold, null too
};

// A good value of the same type that is not the given one.
function different(field, value, number = 1) {
  if (field.type === "digest") return String(number).padStart(64, "0");
  if (field.type === "whole") return value + number;
  if (field.type === "name") return `${value.slice(0, 40)}-${number + 1}`;
  if (field.type === "oneOf") return field.values.filter((other) => other !== value)[number - 1] ?? value;
  if (field.type === "time") return new Date(Date.parse(value) + number).toISOString();
  return number === 1 ? `${value} and another` : `${value} and another ${number}`;
}

export function fieldCases(field, value) {
  if (!Object.hasOwn(WORDS, field.type)) throw new Error(`unknown type "${field.type}"; known: ${Object.keys(WORDS).join(", ")}`);
  const unknown = Object.keys(field).filter((word) => !COMMON.includes(word) && !WORDS[field.type].includes(word));
  if (unknown.length) throw new Error(`type "${field.type}" does not know: ${unknown.join(", ")}; it knows: ${[...COMMON, ...WORDS[field.type]].join(", ")}`);
  return [
    { kind: "missing", name: "missing", missing: true, accepted: Boolean(field.optional) },
    ...(field.type === "nullOnly" ? [] : [atEdge(Boolean(field.orNull) || field.type === "json", "null", "null", null)]),
    ...MAKERS[field.type](field, value),
  ];
}

// Values that are good in themselves but not the same as on the other side. One side only.
export function almostEqual(field, value) {
  const near = (name, other) => ({ kind: "almost", name, value: other, accepted: false });
  if (field.type === "whole") return [near("one more", value + 1)];
  if (field.type === "time") return [near("one millisecond later", new Date(Date.parse(value) + 1).toISOString())];
  if (field.type === "digest") return [near("last character differs", value.slice(0, -1) + (value.endsWith("0") ? "1" : "0"))];
  if (field.type === "name") return [near("last character differs", value.slice(0, -1) + (value.endsWith("x") ? "y" : "x"))];
  if (field.type === "yesNo") return [near("the other value", !value)];
  if (field.type === "text") {
    if (value.toUpperCase() === value) throw new Error(`the example "${value}" needs a small letter, otherwise letter case cannot be tested`);
    return [near("last character differs", value.slice(0, -1) + (value.endsWith("x") ? "y" : "x")), near("blank after", `${value} `), near("capitals", value.toUpperCase())];
  }
  return [];
}
