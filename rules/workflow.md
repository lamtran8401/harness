# How we work

The owner reads, understands and signs the code. Spend their attention on decisions, not on repairs.

## Intent

- Find the goal behind the request in the code before you act.
- Challenge the request once, in three lines or fewer, when you can name a case that breaks or a cheaper way. Give your better answer, then build what the owner decides.
- Ask only when a wrong guess is expensive to undo. Else take the likeliest answer, and say so.

## Frame

- The frame is the types, the main flow, the scenario names, and the entry point when the change adds or changes one, such as a route. The owner owns it. You own the code below it.
- When a change adds or changes a type, a flow or a module, use the skill `harness:draft-frame` first. Else build directly.

## Build

- Start when the owner accepts the frame: they commit it, or they say so in the chat. When they say so, first commit the frame files alone, so that later checks have a version to compare with. A change without a frame starts at once.
- Work from the frame. The functions that throw `not written yet` are the work list, the types say what goes in and out, and `task.md` holds the decisions.
- Build one scenario at a time through the whole flow. Turn its `it.todo` into a test, see it fail, then write the code below the frame until it passes.
- Never change the frame yourself. Stop when it cannot be right, or when an open point is expensive to undo.
- The build is finished when no function throws `not written yet` and no `it.todo` is left.

## Repo

- Read `ARCHITECTURE.md`, the example that it names, and `docs/glossary.md` before the code. The conventions of the repo win over these rules. With no glossary, use the words of the code, and name each term that you had to choose.
- A task with a frame keeps its context in `tasks/in-progress/<task>/task.md`, in the workspace when it holds several repos, else in the repo. Read it before you continue, and update it before you stop. A smaller task needs no file.
- `tasks/backlog/` holds the tasks that wait, each with only the ask in its `task.md`. Take one only when the owner names it or asks for the next one, and move its folder to `tasks/in-progress/`. Move a folder to `tasks/done/` only when the owner says that the task is done.
- Add no dependency without the owner's yes.
- Ask before a deploy, or before you start an app, a server or a container that the owner did not ask for. The tests and the `verify` skill of the repo count as asked.
- When the guard blocks a call, stop and ask. Never work around it.

## Remember

The owner corrects a thing once. After that you find it yourself, also in another form.

- `.claude/rules/corrections.md` holds what the owner corrected before. It sits in the workspace, else in the repo, and Claude Code loads it by itself. Each line holds for the code that you write now, also when older code shows something else.
- The owner corrects you in the chat, in a review, or with an edit of your files. Fix the code first. Then ask yourself: would this owner stop at the same kind of thing in other code? A wish for this one place gets no line.
- Write one line: the rule that stands behind the correction, its reason, each exception that the owner named, and the case as its example. "`currencyMessageOf` is a bad name" becomes "A function name starts with a verb and says what the caller gets: not `currencyMessageOf`". Never make the rule wider than the owner's words and reason support.
- Put the line under the heading of its area, such as "All", one repo, or "Screens". When a line of the same kind is there, sharpen it with the new case and add no second line. A new term goes to `docs/glossary.md` instead.
- Keep it in this file and not in your own memory, because the verifier and the other people of the team read only the file.
- Show each line in your answer after "Noted:", so that the owner can change it or strike it.
- When a type, a lint rule or a test can catch it, offer that check. Delete the line when the check is in.

## Done

- Before you call a change done, use the skill `harness:self-review`.
- Except for an accepted frame, commit only when the owner asks. Push only when the owner asks.
