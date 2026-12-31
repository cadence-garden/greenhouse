# Known issues of the Botanist, version 1.3.0

**Level:** where it can show. 1: a normal order. 2: something is missing in the order. 3: a crooked order, or a rare form of a sentence. 4: breaks, damaged files, several runs at once, very large briefs. `-`: only for whoever releases.

| Level | Step | What happens | What to do |
|---|---|---|---|
| 1 | `intent` | **Dangerous:** a duty that the AI reads as mere context becomes no rule. Not seen in 121 proved cases; seen once in a real order, with a sentence that says what a complete order holds. A note `context` names every such sentence | Read the notes `context` and `not-ordered` |
| 1 | `intent` | The program checks that every sentence has an entry, not every word. Half a sentence can be missing | Read the notes `left-out`: they name words nobody took over |
| 1 | `intent` | A lost sign or decimal place at a number ("50 %" becomes "50") is not refused and not asked again. `notes` name it under `left-out`, with the sentence | Read the notes `left-out` |
| 1 | `intent`, `acts` | Right answers with numbers: for `intent` a small run was made: 8 answers, all right, none refused. For `acts` duties with numbers were not tried with the real model. This does not show "at most one in twenty" | Tell whoever looks after the Botanist about each blocked duty with a number |
| 1 | `acts` | **Dangerous:** a deletion that the AI calls `write` is not seen by a program. `conflict` is the second look. Not seen in the proved cases | Look at every row with `write` where something is taken away |
| 3 | `acts` | In another language than English a duty whose actor or occasion belongs to several steps is blocked with a question | Write the brief in English, or one step in each sentence |
| 2 | `evidence` | A source that nobody named is not looked for | Name it in `fields.sources` |
| 2 | `evidence` | A place that only a source names needs a yes in the words of that passage, even if a shorter yes is there. One question more, never one too few | Copy the text of the question into `grants` |
| 2 | `evidence` | If neither the sentence nor a source makes clear that a place is public, the AI calls the step `write`, and nobody asks about publishing | Say "publish" in the sentence, or name the place as public |
| 2 | `evidence` | A new source makes every act be asked again, because the sources stand in every question | Name all sources in the first order |
| 1 | `conflict` | The number of pairs grows quickly, and with it the price. Nothing stops the work: a real order with 254 pairs took 508,035 tokens, where 200,000 were expected: 62 % for comparing the pairs, 30 % for finding the evidence, 8 % for the rest. No reader read its pairs | Look at the forecast after the first step. Keep to about 10 duties, or cut the brief |
| 4 | `conflict` | A damaged reading in an earlier record counts as "nobody has read"; the pair is read again | - |
| 4 | all | The second attempt after a refused answer was tried with prepared answers only, not on purpose with the real model | - |
| 1 | all | The results hold only for `claude-opus-5-6` with effort `medium` | Do not change the model without a new proof |
| 1 | all | **The gain from the model's cache is measured only on small invented examples:** 24 calls, 21 % read from the cache instead of 8 %. How much a real request saves is not known. A step with a single call gains nothing | Compare `cache_read_input_tokens` under `usage` in the files of the answers |
| 1 | all | The right answers of the proofs were given to calls in the order of 1.1.3. The words are the same since 1.2.0, but instruction and sources stand in the system text now, and the facts of a pair can stand in two places. In a small look 30 of 30 judgments were the same in both orders; the large proofs were not repeated | Until they are, 1.1.3 is the edition with the larger proof |
| 3 | `evidence` | The sources stand in the system text since 1.2.0. An order hidden in a source could weigh more there. Tried with one plain order in two calls, on easy points: it was not followed. A point that nobody has settled was not tried | Give only sources that you trust, and read the points that are settled by the task |
| 4 | model call | A process that has given its whole answer and then hangs is stopped after ten minutes, and its answer is thrown away. `continue` pays for it again | - |
| 4 | model call | A process that the model command started, and whose parent has already ended, is not stopped at the limit. If the command itself cannot be stopped and has not read a large question, the program does not end by itself | Stop it by hand, by its process number |
| 4 | model call | The time limit was tried on Windows only and has no test in the sets | - |
| 4 | `run` | If the run stops between a paid answer and its saving, this one answer is paid for again | - |
| - | `run` | If a program changes and the `version` of its unit stays the same, a finished request can no longer be read: `record.json: is not what the steps before it give`. Nothing wrong is accepted | For whoever releases: raise `version` with every change of a unit, `acts` and `words.mjs` included. Not needed if only the order of a call changes: then raise `CALL_ORDER` in `call-order.mjs` |
| 4 | command | The lock against two runs at once holds on one computer, and only for `botanist.mjs`. A program that calls `chain` itself can pay twice for an answer on its way | Use the command |
| 4 | `view` | A damaged old record keeps every later order that names it as `previous` on `fault` | Give a new order without `previous`; everything is asked and paid for once more |
| 4 | `chain` | A row in the wrong rule, or a rule with another text than its duty, in the record of `conflict` is not noticed. No program makes such a record | - |
| 3 | `evidence` | A word such as "A-frame" in the middle of a sentence is asked about once without need. Nothing is lost | - |
| 3 | `acts` | A second target can stay in `effect` and out of `target` if the AI does not make an act of its own for it. The text of the step asks for one act each; no program checks it yet | Name one place or person in each sentence |
| 4 | command | If the process that holds the lock hangs, a second call ends after two seconds with "already running, but the process does not answer" and cannot name its number | End the hanging process by hand, then `continue` |
| 4 | `chain` | The notes about a line that no `continue` can move have not been seen in a whole run: with a record changed afterwards, `run` stops with an error first, which is safe | - |
| 1 | `acts` | Something is moved, and the sentence does not say where it was: sometimes the AI makes a second step for the thing itself, and one needless question about a right comes. Nothing is lost, and nothing is allowed too early | Answer the question, or name the place it comes from in the sentence |
| 4 | command | The lock was tried on Windows only. On other systems, after a crash has left the name of a lock behind, two calls that start at the same moment can both go on and pay twice for an answer | There, start one call at a time after a crash |
| 1 | `acts`, `evidence` | A duty uses a word of your own process, such as "park the request", and only a source explains it. The AI may not connect the two, and you are asked what exactly is to happen, although the source says it. Both duties wait until you answer | Answer the question, or write the explained act into the duty itself |
| 1 | `evidence` | A duty names no occasion. The row may then show a whole passage of a source as the occasion, longer than needed | Read it as the place where it was found, or name the occasion in the duty |
| 2 | `conflict` | Two rules can be kept together, but leave no way on, for example "look at a new request" and "while the desk is closed, neither grant nor refuse one". The pair counts as going together, and nobody asks how it goes on | Read the situations of the pairs, and say in the brief when a state such as "closed" ends |
| 1 | `acts` | A state of your own process is ended or saved, such as "close the queue". The AI may call that `publish` or `delete`, and you are asked for a right that does not fit. Nothing is allowed too early | Do not grant what does not fit; say in the duty what is written, and where |
| 1 | `evidence` | The same missing fact is asked for twice in different words, once for each act of a duty | Answer it once, in the brief |
| 1 | `intent` | One sentence with several things, "check it, close it and start again", becomes several duties. The number of pairs grows with each of them | Read the forecast; with `--json` its `severalFrom` names the sentences that gave several duties |
| 2 | `evidence` | Something public is replaced, and only a source names who receives it. No test covers this form | Name the recipient in the duty |
| 1 | `intent` | A sentence that points to another one, "the same is done", "in that step", "it", is cut off from what it means. Each pair with it comes back as a missing fact: in one real order most of 70 undecided pairs out of 254 | Write each sentence so that it stands alone |
| 2 | `conflict` | **Six pairs in a call** were proved on short, clean cases and with two kinds of missing facts. One real order with 254 pairs used it; its lists were not looked at one by one. In a measurement on 55 pairs of another real order, 54 gave the same result as one by one, and the other brought one question more | For long or crooked rules set `fields.perCall` to 1 |
| 2 | small way | A wrong "clear" of the short look is seen by nobody. It was proved on 48 marks from 16 different invented pairs. This program ran one whole invented brief with the real model, and no pair was doubtful there. The close examination of a doubtful pair ran with the real model only in a trial script | Use the chain where a mistake costs more than the tokens |
| 2 | small way | The lists of `acts` and `evidence` were proved on 28 invented everyday cases | - |
| 1 | small way | The forecast leaves out the reading of the brief and is too low: 10,830 against 21,111 and 15,715 real tokens | Count about 5,000 to 10,000 more |
| 1 | small way | In `keeps` of a rule stand only pairs that were examined closely. A limit that is missing there is still in force | Read `limits` |
| 2 | `near` | If a question has several objects and only some have a passage, nothing says that the others were looked for and not found | Read the hint as a hint |
| 2 | `near` | Its use was seen in orders of one brief only | - |
| 2 | `evidence` | A limit that hangs on a missing fact brings no question; only duties are asked for facts. Example: a limit speaks of the version in use, and nobody says where that stands | Name such facts in the brief yourself |
| 2 | `intent`, `conflict` | If two rules together leave a case open, nobody asks about it. Example: "close a request that is empty" and "never close a request twice" do not say what happens to an empty one that was opened again | Go through your conditions once: what holds in the other case? |
| 2 | reader | It sees two rules at a time. A situation made up for the pair can break a third rule, and nobody notices | Before you make tests from situations, read them once against all rules |
| 2 | `answer` | A grant stays when its duty is withdrawn later, and it holds for the same action and text in later orders | Take it out of `grants` in the next packet |
| 1 | `answer` | A `fact` has all acts asked again, because the new source stands in every question | Use `sentence` where that is enough |
| 2 | `answer` | A change that nobody asked about is put in by hand, with two sums. An entry of its own for this is not there yet | See the README, "Answering" |
| 1 | `evidence` | You are asked for a right that a grant already gives, if the grant names only the place and the AI quotes the whole sentence around it | Answer `yes`; the program makes the exact grant |
| 1 | `acts` | An everyday order to somebody outside may be called paying. A yes would allow too much; the question shows the action | Do not say yes to `pay`. Answer with a `sentence` |
| 1 | `intent` | A wish that only says what the assistant is for can become a duty, and a question hangs on it | `withdraw` it |
| 1 | `intent` | Two sentences that clash can come back as an open question of `intent`. The list of contradictions then does not name them | Read the questions, not only the contradictions |
| 1 | signal line | It is written into the folder in which the command runs. If nobody reads that file, nobody sees it | Look at the forecast after the first step |
| 1 | `review` | Not accepted: right in 38 of 44. It may report one finding several times | Use it as a second look, never as an approval |
| 3 | `intent` | A line that begins with `#` always counts as a title, also if nothing stands below it. A demand written as such a line is dropped without a note | Write demands as sentences, titles as titles |
| 2 | `chain` | A question about an undecided sentence is asked only in its own request. If the next order is made by hand and does not repeat the sentence, the result can be `ready`, and no note names it | Answer questions with `answer`; it repeats what is still open |
| 1 | `review` | Exit code 4 means here that no usable answer came. There is nothing to `continue` | Read the message, and call `review` again if you want to pay for it |
| 3 | `conflict` | Nobody notices if somebody takes `joined`, the mark of a pair asked together with others, out of the file of a pair and makes its sum fit again | Do not change the records |
| 1 | all | The known answers behind the numbers in the README are not in this repository. Only the numbers stand there, so nobody can repeat the proof from here | Take the numbers as a report |
| 1 | all | It checks rules and does not describe a program block. In one real order for the rules of a command, the gaps of today's commands came from trying the commands, none from it | For a block write a card for the Test Author |
| 1 | `evidence` | A question can say only "What exactly is to happen here?", without the place it means | Look at the duty that stands beside the question |
| - | `counted.mjs`, `usual.mjs`, `lock.mjs`, the shared copies | They have no set of tests of their own here; they run inside the sets of the programs that use them | For whoever changes one: run all sets |
| - | model call | The real call of the model has no test, because a test must not cost tokens | Look at the first answer of a real order |
| - | tests | Who wrote the older sets, the programs' own author or somebody else, is not known for every set. `call-words` was written by the same session as its program; a fresh reader has looked at it once, see `tests/README.md` in the repository | - |
