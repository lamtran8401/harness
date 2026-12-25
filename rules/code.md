---
paths:
  - "**/*.{ts,tsx}"
---

# Code

These lines need a reader who understands the code. A type or a lint rule of the repo holds the rest, and its message says the fix.

- Write the main function as the list of what happens, in the words of the business, so that the owner can read it aloud: find the order, refuse a late return, take the items back, save. Each write, lock, access check and message is a step in that list. A loop over ids, a search in a list and a comparison are not.
- A step of one or two plain lines stays in the main function. A longer step is one function with its whole body in it. Stop at this one level: a step gets no helpers of its own, except code with a second caller. When several steps treat the same things one by one, the main function loops over them once and calls the steps.
- One rule of the business is one step, not a count, a comparison and a write in the main function. Its limit, such as 500 euros or 30 days, never goes in a name: it is a named constant, or an option when callers differ.
- A model holds the rules about its own data. An entity with a rule is a class with methods that check and change it: `order.cancel(now)` changes the order, or returns a rejection. Other code reads its fields and never sets them, so it needs no setter, and a getter only for a value that it calculates, such as `order.total`. It never calls a repository. What a rule needs from elsewhere comes in as an argument. The main function loads, calls the model, saves, and calls other systems.
- An entity with no rule is a plain type, and so are a request, an answer, a message and the data of a screen. A new entity with a rule is a class, also next to plain types. Only when the flows of the repo set the status or other fields of its entities today, keep that style, and ask the owner in the frame.
- Put a new function next to its caller. Add a file only for a new business concept.
- A developer who knows the domain a little must understand each name at first sight, with nothing to translate:
  - The nouns are the entities and the actors of the business, one term for one concept, from `docs/glossary.md`. Take the word of the actor that the code acts for: the system sees an expired basket, and the shop an abandoned one.
  - The verbs are the plain ones that developers use each day, such as find, create, update, cancel, block and send. The verb says all that the function does. A method of a model says what changes in the model, not what happened outside: `customer.addFailedPayment(id)`, not `customer.failPayment(id)`.
  - The main function has the name of what the actor does: `cancelOrder`. When no actor asks, because time passed or a message came, it is `handle` with what happened to the entity: `handleFailedPayment`. A step never starts with `handle`.
  - The new and the old version of one thing are `requestedItem` and `existingItem`, never `stored`. Two things of one kind have the name of their role: `sourceAccount` and `targetAccount`.
- Return a business rejection as a value. Throw when something is broken.
- Test the scenarios of the frame. Beyond them, test the behaviour of core logic only.
- Comment only hard logic: what it does and why.
- When the owner corrects the shape, write the code under it again. Never patch it.

`.claude/rules/unchecked.md` of a repo lists the rules that no check holds there yet. When a repo has no such file, nobody has compared its checks with the rules. Then read `~/.claude/harness/plugins/harness/skills/repo-map/assets/unchecked-rules.md`, and hold each line of it yourself.
