# Botanist delegate interface

- Responsibility: turn the brief of an assistant into checked rules, open questions and the contradictions between them.
- Inputs: for an order, the brief, the packet and `order.json` as the README describes them, who answers the questions, who reads the pairs, and the tokens that the order covers. For a reading, only the list `toRead`. A missing field returns the order before anything is paid.
- Output: the state, `rules`, `limits`, `questions`, `notes` and the tokens used; for a reading, `readings.json`.
- Where it stands: `core.md` always applies; `botanist.order` or `botanist.read-pairs` is added for the work at hand.
- Execution: the command `cadence-botanist` in the folder of the project. It calls the model through the command `claude`, which has to be signed in.
- Escalation: questions about the brief go to whoever ordered; `fault` and an answer that the model did not give go back with the exact message.
- Boundaries: writes only below `.local/botanist/`, the order files and, if the project has it, the file for signals. It sends and publishes nothing.

This is a contract, not a registration in a project and no claim that a program enforces it.
