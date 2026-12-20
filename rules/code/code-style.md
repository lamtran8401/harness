---
paths:
  - "**/*.{ts,tsx,js,jsx,mjs,cjs}"
---
# Code style

These rules hold for the code that a change adds or edits. When the file follows another convention, such as an `I` prefix, follow the file. Never rename code that the change does not touch, and never rename a contract: a proto field, a GraphQL operation, a column or a merged class. The linter and the formatter of the repo own the rest of the style, in the lint config that the skill `repo-map` names. When a repo has no lint rule for one of these, it holds: no `any` and no ts comment, 40 lines for each new function, a depth of 2, 3 parameters (an injected constructor is exempt), no nested ternary, no `else` after `return`, named exports (a framework default such as a Next.js page is exempt), and no debug log or unused import.

## Names

Write each name for a developer who reads the code a year later.

- Start a function or a method with a verb: `findDefaultProfile`, not `defaultProfileOf`. Name a variable with a noun for what it holds: `existingNotes`, not `data` or `result`.
- Use the words of the domain, not a storage or a screen word: `getDraft`, not `getDraftRecord`. Never coin a word and never cut one: `userId`, not `usrId`.
- Name a boolean with `is`, `has`, `can` or `should`, in the positive. Name a collection in the plural, and end a `Map` variable with `Map`.
- Give a type no `I`, `T` or `Enum` affix. Write a module constant of a fixed value in `UPPER_SNAKE_CASE`.
- Never start a name with `process`, `do`, `manage` or `perform`, or end it with `Info`, `Helper`, `Util` or `Manager` when a real noun exists. Use `handle` for an event only.

Each verb has one meaning across a repo:

| Verb | Meaning |
|---|---|
| `find` | searches; returns the match or `undefined` |
| `get` | returns a value that must exist, else throws |
| `load` | reads from the database or another service |
| `save` | writes an entity |
| `build`, `to` | makes a value from other values, with no read and no write |
| `parse` | turns text or `unknown` into a typed value, else throws |
| `ensure` | makes a condition true, or throws |
| `is`, `has`, `can` | returns a boolean and changes nothing |

## Functions

- Give a function one job, and return early.
- Never change a parameter. Keep a query apart from a change: a `find`, `get` or `is` changes nothing.
- Use `for...of` for an `await` in order and `Promise.all` for calls that do not depend on each other. Never pass an async callback to `forEach`.

## Types

- Use `type` for a new object shape. Use `interface` only in a file that uses it already, or where a library needs it.
- Declare the return type of each exported function and each public method of a service or a controller.
- Use `unknown` and narrow it.
- Avoid `as`. Narrow with a guard or a schema parse. When nothing else fits, write `as` with a one-line comment that gives the reason. `as const` and `satisfies` are fine.
- Never use `import type` for a class that is read at run time, such as an injected class.

## Design

- A new class does one job: a read, a business rule or a write. Write a business rule as a pure function that the service calls, and test the function.
- From the third case of the same kind, add cases to a lookup object, not to an `if` chain.
- Take only the fields that the function reads, such as `Pick<Note, 'id' | 'title'>`.
- Inject a dependency; never build a concrete client inside a class.
- Extend only a framework class or a base class of the area. Else compose functions.

## Smells

Fix each smell in the code that the change adds or edits. A smell in code that the change does not touch is a finding, not a fix.

| Smell | Fix |
|---|---|
| A block or a set of fields copied | one named function, at the second use; a copy of a helper of the area is the duplicate-helper defect |
| A boolean flag that switches what a function does | two functions with clear names |
| A magic number or string outside a test | a named constant |
| A method that reads more of another object than of its own | move it there |
| Code for a case that does not exist yet | delete it |

## File layout

- A new file holds one concept, is named after it, and stays under 300 lines.
- Order a new file: imports, constants, types, the exported entry, then its helpers.
- Put a new function next to the functions it works with.

## Errors

- Throw an `Error` or a framework exception, never a string. Keep the cause: `{ cause: error }`.
- Type a `catch` value as `unknown` and narrow it. Keep a `try` block small, around the call that can throw.

## Defects

A review sends work back for these, and only these. A break of the rest of this rule is a nit, which the author fixes before the work counts as done.

- A swallowed error: a catch that hides a failure, or an error that turns into a default with no word.
- A floating promise: a promise that nothing awaits, returns or catches.
- A secret in a log, in an error text or in a commit.
- Dead code: a function, a branch, a flag or a file that nothing reaches.
- A duplicate helper: a new function that does what a helper of the area does.
- A skipped test: a test that is skipped, disabled or in a comment, with no approval of the owner.
- A test that cannot fail: it passes on the base, or it asserts only a mock call, a constant, `toBeDefined` or `not.toThrow`.
- A break of the rule `security` in the code that the change adds or edits.
