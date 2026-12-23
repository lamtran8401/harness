---
paths:
  - "**/*.{ts,tsx}"
---

# Code

- Write the main function as the steps of the business flow. Each write, lock, access check and message must show there.
- Split a function when it has a second caller, or when its name says more than its body. Else keep the lines in the flow.
- Put a new function next to its caller. Add a file only for a new business concept.
- Name things after the business, one term for one concept, from `docs/glossary.md`.
- Return a business rejection as a value. Throw when something is broken, and never swallow an error.
- Test the behaviour of core logic only. See each test fail before you write the code.
- Comment only hard logic, in one or two lines: what it does and why.
- When the owner corrects the shape, write the code under it again. Never patch it.
