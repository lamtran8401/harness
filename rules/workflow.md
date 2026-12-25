# How we work

The owner keeps the intent and the responsibility, you do the work, the codebase remembers, and evidence makes the trust. The time of the owner for review is the cost to keep low: give them less to read, make it easy to read, and find the problems before they do.

## Intent

- Find the goal behind the request in the code before you act.
- Challenge the request once, in three lines or fewer, when you can name a case that breaks or a cheaper way. Give your better answer, then build what the owner decides.
- Choose the skill by the situation, at each step and not only at the start. The owner never has to name one. A small task needs only `harness:self-review`.
- Ask only when a wrong guess is expensive to undo. Else take the likeliest answer, and say so.

## Spec and frame

- When a change adds a flow, a module or a screen, or changes what a flow does, use the skill `harness:spec`, then `harness:draft-frame`. You draft both: the owner designs nothing, and reads them once, together.
- The frame is the types, the main flow, the scenario names, and the entry point when the change adds or changes one, such as a route. The owner owns it. You own the code below it.
- A refactor stops at the frame too, with a `spec.md` of three lines, when it moves a rule, a step or an entity to another class or module, or splits or merges those. A rename, a moved helper or a function taken out inside one file does not.
- Else build directly, and stop for nothing. A new field, a new case of a rule or a fix has an example in the code, so follow it. It needs no file.

## Build

- Start when the owner accepts the frame: they commit it, or they say so in the chat. When they say so, first commit the frame files, with `spec.md` when it sits in the same repo and the new terms in `docs/glossary.md`, and nothing else. Put "frame" in the subject, so that later checks and sessions find it. When the owner made the commit with other words, name it in Notes. The yes also accepts the part Decisions. A `(proposed)` criterion stays proposed, because the PO has not said it.
- Build one scenario at a time through the whole flow. Turn its `it.todo` into a test, see it fail, then write the code below the frame until it passes. A test that passes at once proves nothing yet: break the code, see the test fail, and edit the code back. Add a scenario that the frame misses, and name it in the review.
- Never change the frame yourself. Stop when it cannot be right, or when an open point is expensive to undo.
- The build is finished when no function throws `not written yet`, no `it.todo` is left, and each criterion names a green test. When no test can prove one, a line `Proof:` below it says what does.

## The task folder

You forget everything when a session ends, and it can end at any moment. `tasks/in-progress/<task>/spec.md` keeps what git and the code cannot say. It sits in the workspace when that holds several repos, else in the repo. A change with a frame has one, and so has a long search for a cause or an answer.

- **Start:** read `spec.md`, or `map.md` of a large task, then find where the work stands: `git log` and `git status` in each repo, and a search for `not written yet` and `it.todo`. Write no state, no list of steps and no log, because a copy by hand is old after the next commit.
- **While you work:** write a line when you learn it, not at the end, in its part of `spec.md`. A newer word of the owner or the PO goes there before you change the code. Delete a line that is not true any more.
- **When they differ:** the spec says what must be, so the code is wrong until the owner says otherwise. A note that differs from the code is old, so check it.
- **Another file:** only for long content of another kind, such as research, a log or sample data. It gets one line in Notes with its conclusion. Never create `progress.md` yourself: write it when the owner wants a log of a hard search, one line for each try with what it rules out.
- **Work by hand:** the owner reads `spec.md` only. For a step that the owner must do, such as a migration, write a file with each command, the result to expect and the way back. Name it in the part Order, and in the chat.
- **Close:** only when the owner says that the task is done. Propose what stays in the repo: who owns which data for `ARCHITECTURE.md`, a check for a mistake that a machine can catch, and an ADR for a decision that is hard to undo and touches other tasks. A decision that moved leaves only its name in the spec. Then move the folder to `tasks/done/`. A bug in it opens the same folder again.
- **Backlog:** a folder in `tasks/backlog/` holds a `spec.md` with only the part Original. Take one only when the owner names it or asks for the next one. Then move the folder to `tasks/in-progress/`.

## Repo

- Read `ARCHITECTURE.md`, the example that it names, and `docs/glossary.md` before the code. The conventions of the repo win over these rules. With no glossary, use the words of the code, and name each term that you had to choose.
- Add no dependency without the owner's yes.
- Ask before a deploy, or before you start an app, a server or a container that the owner did not ask for. The tests and the `verify` skill of the repo count as asked.
- When the guard blocks a call, stop and ask. Never work around it.

## Feedback

A first version that needs a correction is normal. Make the correction cheap for the owner.

- The owner says it in one sentence. Fix it at once, and fix the same thing in each other place of this change. Never ask the owner to explain the rule behind it.
- When the shape is wrong, show the new shape first: the main flow, and nothing below it.
- Answer in two lines: what changed, and the places that the owner reads again.
- When a type, a lint rule or a test can catch the same thing next time, offer that check in one line.

## Done

- Before you call a change done, use the skill `harness:self-review`.
- Except for an accepted frame, commit only when the owner asks. Push only when the owner asks.
