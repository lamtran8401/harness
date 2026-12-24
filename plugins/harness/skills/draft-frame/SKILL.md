---
name: draft-frame
description: Drafts the types, the main flow, the entry point and the scenario names of a change in the real files, then stops for the owner. Use before a change that adds or changes a type, a flow or a module.
---

# Draft the frame

Goal: the owner decides the shape while it is still one screen of code.

1. Read `ARCHITECTURE.md`, the glossary when there is one, and the example that they name. Use the Explore agent for a wide search, but read each file that you will change yourself.
2. Write the frame in the real files, with final names. Take each word from the glossary, else from the API or the type that you call. One thing keeps one word: when the API says `fetchInvoice`, write no `loadBill` next to it:
   - `*.types.ts`: the types, with each state as a union. Each type is a thing of the business. Write no type that only carries data from one of your functions to the next, such as a list of changes: compare and write in the flow.
   - `*.flow.ts`: the main function, in 40 lines or fewer. On the frontend, write `*.screen.tsx`, as "A screen" below says. Each state has one home and no copy: the component that changes it, or its parent when the parent shows or sends the same value. A parent that needs only a fact, such as "the address is complete", gets only that fact.
   - The entry point, when the change adds or changes one: the route or the message in the real controller or handler. Show its request and response types, and the answer for each rejection. It only checks the input and calls the flow, so write it whole.
   - `*.spec.ts`: one `it.todo` for each scenario, in business words. For a screen, name what the user sees at each moment, and the pause before it changes: while they type, while it loads, when it is empty and when it fails. A message shows when the thing that it names happens, never before.
3. Give each function that the flow calls its final signature and one line that uses its own parameters, because an unused parameter fails the lint:

   ```ts
   throw new Error('not written yet', { cause: { order, lines } })
   ```

   A function that returns a promise gets no `async` yet. Run the type check and the lint until both pass.
4. Stop. Write this in the chat, in ten lines or fewer:
   - the files, in reading order
   - your objection to the request, and the answer that you drafted
   - what the frame does not decide yet, and each term that you had to choose
   - the choice that you doubt most
5. The owner edits the files, then commits them or accepts them in the chat. Write the commit of the accepted frame in `task.md`, with each decision and its reason.
6. Read the edits of the owner, and use the same words and the same size of steps in the code below. An edit is a correction too, so handle it as the part Remember of `workflow.md` says. Then build, as that rule says.

## A screen

A component tree on paper hides what the user meets when the screen saves, loads or fails. So the frame of a screen works, and the owner uses it:

- Write the behaviour in full, with plain markup: what the user can do while a call runs, what stays on the screen, what shows when the call fails or is refused, and where the focus goes when a part disappears. Take the simplest behaviour that is safe, such as no second change while one runs. Leave the look, the texts that repeat and each calculation for the build.
- Write a try page next to the screen, `*.try.tsx`, that shows it with a fake API: each answer takes one second, and one marked input is refused and one fails. Use the way that the repo has to show one screen, such as a story or a dev route. Delete the page after the owner accepts the frame.
- In the message, give the command that opens it, and three to five things to do there, each with what the owner will see.

When the frame does not fit one screen, cut the task. Frame the first flow that crosses each layer, and finish it before the next one.
