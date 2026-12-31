// The AI nodes: their frozen texts, how they are asked, and how their text becomes an answer. The texts are those of the runs that proved them;
// where each part stands in a call says call-order.mjs.
import { readFileSync } from "node:fs";
import { callFor, callForAll } from "../call-order.mjs";
import { digest, refuse } from "./common.mjs";

const PROVED = {
  acts: "728d03e9c928f627ced7b6e26c1ab5f68c1b785e53e90452cf1bb76505d9c3e3",
  evidence: "02ceaa7590842a06b85c573101efa83ed696864edae838b3e6ef0738d399ca85",
  conflict: "0e1fa39a189d1984e92f1c166924bb1e46a61885039944fb759d801da06c4516",
};

// The same nodes asked with several questions in one call: the proved text and form, and a frame around them.
// Each was proved with its own frame.
const TOGETHER = {
  acts: "e47703749c87422b25f1bbddd57b7051b4cc20447bbbb141c41188f5c945b11c",
  evidence: "46c2905a29e835e232380d16638e3926d41935072acb5cd41892e779faad54d4",
  conflict: "95354de83e4cdd79cb9f45e915fa7a6cd454300db58d25203ae72846e074aad0",
};
const FRAME = { acts: "list.frame", evidence: "list.frame", conflict: "conflict.together" };
const LOOK = "636cbd6c9f6eceb4062f1c577ef5933aecf0145f8e813a40a5005a46e4071316";

export function nodeOf(name) {
  const id = { model: "claude-opus-5-6", effort: "medium", nodeDigest: PROVED[name] ?? refuse(`there is no AI node "${name}"`) };
  const file = (part) => readFileSync(new URL(`./nodes/${name}.${part}.txt`, import.meta.url), "utf8");
  return {
    id,
    // What the model is given. Its texts are byte for byte those of the files. Faults come only with the second question.
    wordsFor(question, faults) {
      const [text, form] = [file("text"), file("form")];
      if (digest({ text, form }) !== id.nodeDigest) refuse(`the text of the AI node "${name}" is not the proved one`);
      return {
        ...callFor(name, { instruction: `You are one judgment step inside a program. ${form}`, ask: text, question, faults }),
        model: id.model,
        effort: id.effort,
      };
    },
    together: TOGETHER[name] && {
      id: { ...id, nodeDigest: TOGETHER[name] },
      wordsFor(questions) {
        const [frame, text, form] = [readFileSync(new URL(`./nodes/${FRAME[name]}.txt`, import.meta.url), "utf8"), file("text"), file("form")];
        if (digest({ frame, text, form }) !== TOGETHER[name]) refuse(`the text of the AI node "${name}" for several questions is not the right one`);
        return {
          ...callForAll(name, { instruction: `${frame}${form}`, ask: text, questions, refuse }),
          model: id.model,
          effort: id.effort,
        };
      },
    },
  };
}

// The look at all pairs of the small way. Its text is the whole system text. It is one call in a request, so nothing of the table is moved there.
export const lookNode = {
  id: { model: "claude-opus-5-6", effort: "medium", nodeDigest: LOOK },
  wordsFor(table) {
    const text = readFileSync(new URL("./nodes/look.text.txt", import.meta.url), "utf8");
    if (digest({ text }) !== LOOK) refuse("the text of the look is not the proved one");
    return { system: text, prompt: JSON.stringify(table, null, 1), model: this.id.model, effort: this.id.effort };
  },
};

// One answer for each question of a call, in the order asked, or null. A list with a gap, a repeat, a stranger or another order is
// refused as a whole: nobody can tell then which answer belongs to which question.
export function answersIn(text, number) {
  const answers = answerIn(text)?.answers;
  if (!Array.isArray(answers) || answers.length !== number) return null;
  return answers.every((one, index) => one?.pair === index + 1 && one.answer !== null && typeof one.answer === "object") ? answers.map(({ answer }) => answer) : null;
}

// From the first "{" to the last "}"; what is no JSON there is no answer.
export function answerIn(text) {
  const from = text.indexOf("{");
  if (from < 0) return null;
  try { return JSON.parse(text.slice(from, text.lastIndexOf("}") + 1)); } catch { return null; }
}
