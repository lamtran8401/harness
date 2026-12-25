---
name: self-review
description: Checks a finished change before the owner reads it, then writes a short review in the chat. Use when the code of your change is written, whatever its size, before you say that it is done. Not for a change of somebody else.
---

# Self-review

Goal: the owner reads few lines, once, and finds nothing to send back there.

The code below the frame is not committed yet. Undo a change with an edit, never with `git restore`, `git checkout` or `git stash`.

1. Run the type check, the lint and the tests of the repo, and its `verify` skill when it has one. Fix what fails in the code below the frame. Run `ste-check` on each changed Markdown file in English.
2. Read each part that touches money, data, access or concurrency once more. Ask what happens on a second call, on two calls at once, and for another customer.
3. When the task has a `spec.md` with criteria, write below each criterion the titles of its tests on an indented line, as ``Test: `refuses a late return` ``. Then let a script compare them. Write one test report for each repo, with `vitest run --reporter=json --outputFile=<file>` or `jest --json --outputFile=<file>`, outside the repo:

   ```bash
   bun ~/.claude/harness/tools/spec-check/run.mjs <spec.md> <report.json>...
   ```

   With another test tool, compare the titles by hand. A criterion with no green test is not finished. When no test can prove it, write what does as `Proof: <how>` below it, and tell the owner.
4. When the change has a frame, start the agent `harness:verifier` once. Give it the path of `spec.md` and the commit of the frame, one for each repo. It checks the criteria and the tests, compares the code with the frame and reads it as the owner, so do none of these yourself. Fix what it finds below the frame, and run the checks again. The fix makes the code simpler, or as simple as before. When a finding needs a new mechanism, such as one more state, flag or wrapper, leave the code and give the owner the smallest fix that you see: the owner decides if the case is worth it. A finding about the frame goes to the owner too. Start no second round unless the owner asks. When you cannot start an agent, do its checks yourself from `~/.claude/harness/plugins/harness/agents/verifier.md`, and say in the review that nobody else checked the change.
5. When the change has no frame, read the diff yourself as a developer who sees it for the first time, and make the tables "Read" and "Skip" as the part Report of `~/.claude/harness/plugins/harness/agents/verifier.md` says. Rename what makes you guess, and remove each function, type and comment that says nothing new. For a new test that you did not see fail, break the code once, see the test fail, and edit the code back.
6. With a `spec.md`, write each question for the owner in its part Questions, and each thing that nobody checked in Notes. Do this before you write in the chat, because the session can end before the owner answers.

## The review

Write it in the chat, in ten lines or fewer and the tables. Write no review file.

- what works now, in one sentence, and "N of M criteria proved"
- what the owner must decide: each question with your proposal, and each criterion that is broken
- "Read N of M lines", then the table "Read" of the verifier. A part that you changed after the verifier read it goes to this table, unless a test holds it and it can be taken back
- the table "Skip", in one line for each file, with what holds it
- what the verifier found and you did not fix, with the reason
- which checks the repo lacks, in one line, from "Missing checks" in `ARCHITECTURE.md`, so that the owner reads there closer. Write "not known" when it has no such part
- each step that the owner must do by hand, with its file
- what you did not check, and each guess

"Skip" is a proposal. An owner who does not trust it yet reads all, and the tables give the order.

When the owner asks for a pull request, its description takes the result and the tables "Read" and "Skip" from this review. Write it in English, and add why the change was made and how to test it.
