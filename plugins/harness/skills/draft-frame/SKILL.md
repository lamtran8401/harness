---
name: draft-frame
description: Drafts the types, the main flow, the entry point and the scenario names of a change in the real files, then stops for the owner. Use before a change that adds or changes a type, a flow or a module.
---

# Draft the frame

Goal: the owner decides the shape while it is still one screen of code.

1. Read `ARCHITECTURE.md`, the glossary when there is one, and the example that they name. Use the Explore agent for a wide search, but read each file that you will change yourself.
2. Write the frame in the real files, with final names. Take each word from the glossary, else from the API or the type that you call. One thing keeps one word: when the API says `fetchInvoice`, write no `loadBill` next to it:
   - `*.types.ts`: the types, with each state as a union. Each type is a thing of the business. Write no type that only carries data from one of your functions to the next, such as a list of changes: compare and write in the flow.
   - `*.flow.ts`: the main function, in 40 lines or fewer. On the frontend, write `*.screen.tsx` with the component tree. Each state has one home and no copy: the component that changes it, or its parent when the parent shows or sends the same value. A parent that needs only a fact, such as "the address is complete", gets only that fact.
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
6. Read the edits of the owner, and use the same words and the same size of steps in the code below. Then build, as the rule `workflow.md` says.

When the frame does not fit one screen, cut the task. Frame the first flow that crosses each layer, and finish it before the next one.
