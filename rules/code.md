---
paths:
  - "**/*.{ts,tsx}"
---

# Code

- Write the main function as the list of what happens, in the words of the business, so that the owner can read it aloud: find the order, refuse a late return, take the items back, save. Each write, lock, access check and message is a step in that list. Loops over ids, lookups and comparisons are not.
- A step of one or two plain lines stays in the main function. A longer step is one function with its whole body in it, named after what it does to the business. Stop at this one level: a step gets no helpers of its own, except a rule of the business or code with a second caller. When several steps treat the same things one by one, the main function loops over them once and calls the steps.
- When a thing comes from two places, such as the request and the database, say which one in each name, with the same two words in the whole change: `requestedItem` and `storedItem`.
- Put a new function next to its caller. Add a file only for a new business concept.
- Name things after the business, one term for one concept, from `docs/glossary.md`.
- Return a business rejection as a value. Throw when something is broken, and never catch an error only to log it.
- Test the behaviour of core logic only.
- Comment only hard logic, in one or two lines: what it does and why.
- When the owner corrects the shape, write the code under it again. Never patch it.
