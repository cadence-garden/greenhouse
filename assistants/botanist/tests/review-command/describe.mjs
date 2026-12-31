import { REFUSED, TEXT, brief, drive, question } from "./run.help.mjs";

export const title = "the command review: only when asked for, always with the notice";

const own_set = { nobody: "has a set of its own" };

export const lines = {
  G1: { text: "same headings, one group", ...own_set },
  G2: { text: "reports without a heading", ...own_set },
  G3: { text: "every report in exactly one group", ...own_set },
  G4: { text: "order of the groups", ...own_set },
  G5: { text: "nothing added", ...own_set },
  G6: { text: "a ref that is not in built", ...own_set },
  S1: { text: "the notice is the first line", ...own_set },
  S2: { text: "one line for each finding", ...own_set },
  S3: { text: "one line for each difference", ...own_set },
  S4: { text: "the groups as text", ...own_set },
  S5: { text: "no group", ...own_set },
  S6: { text: "the last line", ...own_set },
  S7: { text: "never says accepted", ...own_set },
  S8: { text: "show throws for an empty ref or one with a control character", nobody: "left to the lead: the module of the command need not give out show" },
  C1: "review calls review once, prints the text and ends with 0",
  C2: "no other command ever calls review",
  C3: "--json prints one object with notice, groups and answer",
  C4: "a file that cannot be used: exit code 2, review is not called",
  C5: "review throws: exit code 4, no report, only the name of the error",
  C6: "the help names review and says not accepted",
  O1: { text: "where the form check comes from", nobody: "context" },
  O2: { text: "where the question comes from", nobody: "context" },
};

export const situations = {
  review: {
    start: () => ({ file: "question.json" }),
    run: async (program, x) => brief(await drive(program, {
      files: { "question.json": JSON.stringify(question()) },
      calls: [Object.hasOwn(x, "file") ? ["review", `@${x.file}`] : ["review"]],
    })),
    right: "C1",
    accepted: () => ({ code: 0, reviews: 1, chains: 0, out: TEXT, oneErrorLine: false }),
    refused: REFUSED,
    lines: { missing: "C4" },
    leave: {
      null: "a word of a command line is always a text",
      type: "a word of a command line is always a text",
      empty: "the card names a missing file only",
      blank: "the card names a missing file only",
      unknown: "words of a command line have no names; a second file is C4-104",
    },
    fields: { file: { type: "text" } },
  },
};

export const own = [];

export const questions = [
  "Input: --json twice. Error with exit code 2, or taken as once? Proposal: exit code 2, review is not called.",
  "Input: the checked answer names a ref in added that is not in built, so show throws. Which exit code? Proposal: 4, one error line, no report.",
  "Input: review throws. Does the command call it once more, or does review itself make the second call? Proposal: the command calls it once.",
  "Input: a relative file name. Seen from root, or from the current folder? Proposal: the current folder.",
  "Input: duties or built is there but is not a list, or about is not a text. Exit code 2? Proposal: yes, review is not called.",
  "Input: a call without a command. Does the help go to out or to err, and which exit code? Proposal: out, 0.",
];
