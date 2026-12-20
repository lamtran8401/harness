---
paths:
  - "**/*.{ts,tsx,js,jsx,mjs,cjs}"
---
# Code style

These rules hold for the code that a change adds or edits. When the file follows another convention, such as an `I` prefix, follow the file. Never rename code that the change does not touch, and never rename a contract: a proto field, a GraphQL operation, a column or a merged class. The rule `coding` gives the tag of a break. The sources are in `~/.claude/harness/docs/code-style-sources.md`. The linter and the formatter of the repo own the rest of the style.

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

- Give a function one job. Split a new function past 40 lines into named steps.
- Return early. Write no `else` after a `return`, and no nested ternary. Keep nesting to 2 levels.
- Give a function 3 parameters or fewer; pass one object for more. An injected constructor is exempt.
- Never change a parameter. Keep a query apart from a change: a `find`, `get` or `is` changes nothing.
- Use `for...of` for an `await` in order and `Promise.all` for calls that do not depend on each other. Never pass an async callback to `forEach`.
- Use named exports, except where the framework needs a default, such as a Next.js page.

## Types

- Use `type` for a new object shape. Use `interface` only in a file that uses it already, or where a library needs it.
- Declare the return type of each exported function and each public method of a service or a controller.
- Never use `any`, `@ts-ignore` or `@ts-expect-error`. Use `unknown` and narrow it.
- Avoid `as`. Narrow with a guard or a schema parse. When nothing else fits, write `as` with a one-line comment that gives the reason. `as const` and `satisfies` are fine.
- Use `import type` for a type, never for a class that is read at run time, such as an injected class.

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
- Put a new function next to the functions it works with. Leave no debug log and no unused import.

## Errors

- Throw an `Error` or a framework exception, never a string. Keep the cause: `{ cause: error }`.
- Type a `catch` value as `unknown` and narrow it. Keep a `try` block small, around the call that can throw.
