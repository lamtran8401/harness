---
name: draft-frame
description: Drafts the types, the main flow, the entry point and the scenario names of a change in the real files, then stops for the owner. Use when a change has its `spec.md` and no code yet. Not before the spec, and not for a change that needs none.
---

# Draft the frame

Goal: the owner decides the shape while it is still one screen of code. They read this once, together with the spec, and not again after the build.

Without a `spec.md` for the task, use the skill `harness:spec` first. For a bug, the `spec.md` can be three lines: what fails, how to see it, and one criterion, what must happen. For a refactor, they are what is hard today, the new place, and one criterion, what stays the same. The tests that exist are then its scenarios, and the old code stays until the build.

1. Read `spec.md`, `ARCHITECTURE.md`, the glossary when there is one, and the example that they name. Use the Explore agent for a wide search, but read each file that you will change yourself.
2. Write the frame in the real files, with final names. A flow that exists stays in its file. Take each word from the glossary, else from the code that you call, else from `spec.md`. One thing keeps one word: when the API says `fetchInvoice`, write no `loadBill` next to it:
   - The model: a class for each entity with a rule, with its fields and the final signature of each method, as the rule `code.md` says. Put it where the repo keeps its entities, else in `<entity>.ts`. When the flows set the fields of the entities today, keep that, and ask the owner in the message whether the rules move into the model.
   - `*.types.ts`: the other types. Each state is a union, here and in the model. Each type is a thing of the business. Write no type that only carries data from one of your functions to the next, such as a list of changes: compare and write in the flow.
   - `*.flow.ts`: the main function, in 40 lines or fewer. On the frontend, write `*.screen.tsx`, as "A screen" below says. Each state has one home and no copy: the component that changes it, or its parent when the parent shows or sends the same value. A parent that needs only a fact, such as "the address is complete", gets only that fact.
   - The entry point, when the change adds or changes one: the route or the message in the real controller or handler. Show its request and response types, and the answer for each rejection. It only checks the input and calls the flow, so write it whole.
   - The contract between two repos: the same types in the real files of both sides, when both are in the workspace. Then the build can start in any repo.
   - `*.spec.ts`: one `it.todo` for each scenario, in business words. Each acceptance criterion has at least one, because work with no scenario leaves no mark in the code, and a later session misses it. This includes the last step, such as the place where the page shows the new form. For a screen, name what the user sees at each moment, and the pause before it changes: while they type, while it loads, when it is empty and when it fails. A message shows when the thing that it names happens, never before.
3. Give each function that the flow calls, and each method of the model, its final signature and one line that uses its own parameters, because an unused parameter fails the lint:

   ```ts
   throw new Error('not written yet', { cause: { order, lines } })
   ```

   A function that returns a promise gets no `async` yet. Run the type check and the lint until both pass. A test of a flow that the frame changes can fail until the build ends. Say which one, and never change what it expects without the owner.
4. Look at the flow once more. When it holds a lock or a resource of another system, tries again, or runs in two places at once, read `references/model.md`. When the model checker is installed, check the flow before the owner reads it. Else name in the message what a model would check, and ask to install it.
5. Stop. Write this in the chat, in ten lines or fewer:
   - `spec.md`, then the files of the frame, in reading order
   - your objection to the request, and the answer that you drafted
   - what the frame does not decide yet, the style of the model when you had to ask for it, and each term that you had to choose
   - the choice that you doubt most
6. The owner edits the files, then commits them or accepts them in the chat. When they correct the reading of a criterion, change `spec.md` first, then the frame. Each choice that they settle goes to the part Decisions. Their yes also settles the terms that you listed: write each business term in `docs/glossary.md` in the same commit, as the skill `harness:domain-modeling` says.
7. Read the edits of the owner, and use the same words and the same size of steps in the code below. Then build, as the rule `workflow.md` says.

## A screen

A component tree on paper hides what the user meets when the screen saves, loads or fails. So the frame of a screen works, and the owner uses it:

- Write the behaviour in full, with plain markup: what the user can do while a call runs, what stays on the screen, what shows when the call fails or is refused, and where the focus goes when a part disappears. Take the simplest behaviour that is safe, such as no second change while one runs. Leave the look, the texts that repeat and each calculation for the build.
- Write a try page next to the screen, `*.try.tsx`, that shows it with a fake API: each answer takes one second, and one marked input is refused and one fails. Use the way that the repo has to show one screen, such as a story or a dev route. Delete the page when the owner accepts the frame, before its commit.
- In the message, give the command that opens it, and three to five things to do there, each with what the owner will see.

When the frame does not fit one screen, cut the task. Frame the first flow that crosses each layer, and finish it before the next one.
