---
name: yolo
description: Only for an owner message that contains the word "yolo". Carries the named work to a checked result with no stop for approval, and records findings, questions and guesses in `progress.md`.
---

# yolo

A `yolo` run starts with an owner message that contains the word "yolo". Without that word, this skill does not apply: work as usual. The run lasts until its work is done or the owner ends it. An answer of the owner to one of its stops continues the run.

Goal: the named work is done and checked, and the owner accepts the result. The result is the change, evidence that could have failed, and `works/in-progress/<id>/progress.md` with its Review part from the `harness:verifier` agent.

## Scope

The scope is the words of the owner and the files of the item, as `~/.claude/rules/harness/work-items.md` lists them for its size. When the work needs a part that the item lacks, write that part in the shape of `~/.claude/rules/harness/work-items.md`. Work with no item gets a new `works/in-progress/<slug>/` with an `intent.md`, and an item in `works/backlog/<id>/` moves to `works/in-progress/<id>/` first, as `~/.claude/rules/harness/work-items.md` says. Write only the files of its size. When the work needs another file, change the size, record a guess, then write the file.

## Record

Write each point in the "Questions and guesses" part of `progress.md` when it happens, not at the end.

| Record | Holds |
|---|---|
| Finding | What you saw, and what you did about it |
| Question | The open point, your recommended answer, and whether it blocks |
| Guess | What you chose, the alternative, and the impact: low or high |

## Stops

A `yolo` run stops only for:

- a question that blocks the work
- a step that is hard to undo, or a high-impact guess
- scope that grows past what the owner asked
- an ask of the Safety part of the rule `workflow`, such as a commit, a push, or a path outside the workspace
- the start of an app, a server, a container or a deploy

At each other point, take the recommended answer, record it, and go on.

## The end

Start the `verifier` agent as the Done part of the rule `workflow` says, then fix each important finding and each nit. Report what you did, the evidence, and each question and guess that waits for the owner.

## Gotchas

- A reply with no tool call ends the run. Keep the open parts as a checklist in `progress.md`, and put each status note in the same message as the next tool call.
- Four endings stop a run too early. Take the next step in their place:
  - a summary that announces the next step
  - an offer to go on unless the owner objects
  - a list of decisions that block nothing
  - a report because the turn is long
- A running `harness:verifier` is open work. Wait for its report before you end.
