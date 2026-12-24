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

## Done

- Before you call a change done, use the skill `harness:self-review`.
- When the owner corrects you, add one line to `docs/corrections.md`: the correction, its kind, and the first layer that can catch it. The kinds are shape, flow, name, screen, domain, behaviour and convention. The layers, the cheapest first, are a type, lint rule or test, then the frame, the verifier, and last a rule.
- When a correction comes a second time, propose the change of that layer, and delete the line when the owner accepts it.
- Except for an accepted frame, commit only when the owner asks. Push only when the owner asks.
