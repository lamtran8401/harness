---
name: draft-frame
description: Drafts the types, the main flow and the scenario names of a change in the real files, then stops for the owner. Use before a change that adds or changes a type, a flow or a module.
---

# Draft the frame

Goal: the owner decides the shape while it is still one screen of code.

1. Read `ARCHITECTURE.md`, the glossary and the example that they name. Use the Explore agent for a wide search, but read each file that you will change yourself.
2. Write the frame in the real files, with final names:
   - `*.types.ts`: the types, with each state as a union.
   - `*.flow.ts`: the main function, in 40 lines or fewer. On the frontend, write `*.screen.tsx` with the component tree.
   - `*.spec.ts`: one `it.todo` for each scenario, in business words.
3. Give each function that the flow calls a signature that throws `not written yet`, so that the frame compiles. Run the type check.
4. Stop. Write this in the chat, in ten lines or fewer:
   - the files, in reading order
   - your objection to the request, and the answer that you drafted
   - what the frame does not decide yet
   - the choice that you doubt most
5. The owner edits the files, then commits them or accepts them in the chat. Write the commit of the accepted frame in `task.md`, with each decision and its reason.
6. Read the edits of the owner, and use the same words and the same size of steps in the code below. Then build, as the rule `workflow.md` says.

When the frame does not fit one screen, cut the task. Frame the first flow that crosses each layer, and finish it before the next one.
