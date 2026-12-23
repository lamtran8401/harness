---
name: self-review
description: Checks a finished change before the owner reads it, then writes a short report. Use at the end of each change to code.
---

# Self-review

Goal: the owner reads the code once, and fast.

The code below the frame is not committed yet. Undo a change with an edit, never with `git restore`, `git checkout` or `git stash`.

1. Run the type check, the lint and the tests of the repo, and its `verify` skill when it has one. Fix what fails in the code below the frame. Run `ste-check` on each changed Markdown file in English.
2. Compare the types, the main function, the entry point and the scenario names with the commit in `task.md`. A leaf that you wrote in the same file is not a change of the frame. Undo each change that the owner did not accept, or name it in the report. No `it.todo` is left, and each scenario keeps its name.
3. Read the diff as a developer who sees it for the first time. Where you must stop to guess, rename the thing or move it back into the flow. Remove each function, type and comment that says nothing new.
4. Read each part that touches money, data, access or concurrency once more. Ask what happens on a second call, on two calls at once, and for another customer.
5. For each new test, break the code once, see the test fail, and edit the code back.
6. When the change has a frame, start the agent `harness:verifier` once. Give it the path of `task.md` and the commit of the frame. Fix what it finds below the frame, and run the checks again. The fix makes the code simpler, or as simple as before. When a finding needs a new mechanism, such as one more state, flag or wrapper, leave the code and put the finding in the report with the smallest fix that you see: the owner decides if the case is worth it. A finding about the frame goes to the owner too. Start no second round unless the owner asks.

## Report

Write it in the chat, in ten lines or fewer:

- what works now, in one sentence
- what to read first: the frame, then the high-risk parts, with one reason each
- what the verifier found and you did not fix, with the reason
- which checks the repo lacks, in one line, from "Missing checks" in `ARCHITECTURE.md`, so that the owner reads there closer. Write "not known" when it has no such part
- what you did not check, and each guess
