---
paths:
  - "**/*.{ts,tsx,js,jsx,mjs,cjs}"
---
# Code style

These rules hold for the code that a change adds or edits. When the file that the change edits uses another convention, such as an `I` prefix or `_private` fields, follow the file. Never rename code that the change does not touch. A contract name stays as it is: a proto rpc or field, a GraphQL operation, a column or a merged class. The rule `code` gives the tag of a break. The sources are in `~/.claude/harness/docs/code-style-sources.md`. The parts Types, Design, Code smells and File layout are the owner's choice of 2026-12-14, from SOLID and the smell catalog of Fowler.

## Names

Write each name for a developer who joins the team tomorrow, not for an agent and not for the author.

- Start a function or a method with a verb: `findDefaultOffice`, not `defaultOfficeOf`.
- Name a variable or a property with a noun for what it holds: `existingSequences`, not `data`, `result` or `item`.
- Use the words of the users and the domain. Use "existing" for data that is saved already, not a storage word: `getExistingData`, not `getStoredData`.
- Prefer the business name to a technical one: `orderDeadline`, not `timeConfigRecord`. Use a technical word only for technical code, such as a cache or a retry.
- Never coin a word. Name what a value is, not the step that uses it next: `normalizedInput`, not `inputForNextStep`.
- Never cut a word: `customerId`, not `cstmrId`. Write an acronym as one word: `httpUrl`, `bookingId`.
- Use no screen word in backend code. A "cell" or a "row" is a grid word.
- Name a boolean with `is`, `has`, `can` or `should`, in the positive: `isEnabled`, not `notDisabled`.
- Name a collection in the plural: `containers`, not `containerList`. End a `Map` variable with `Map`: `containerMap`.
- Give a new type or enum a noun with no `I`, `T` or `Enum` affix: `Color.RED`, not `ColorEnum.COLOR_RED`. A type parameter can start with `T`, such as `TRecord`.
- Write a module constant that holds a fixed number, string or frozen literal in `UPPER_SNAKE_CASE`: `MAX_PAGE_SIZE`.
- Start a React hook with `use` only when it calls a hook. Name a handler `handle…` and its prop `on…`.
- Name a hook, a class and a function by its intent: `useTroSave`. A file kind suffix, such as `.mapper` or `.config`, is one that the area already uses, and it says what the file holds. A new kind needs the approval of the owner.

Each verb has one meaning. Use the same verb for the same job across a repo.

| Verb | Meaning | Example |
|---|---|---|
| `find` | Searches. It returns the match, or `undefined` or `null` | `findBooking(id)` |
| `get` | Returns a value that must exist, else it throws | `getExistingData()` |
| `load` | Reads from the database or from another service | `loadSequencesForUpdate()` |
| `save` | Writes an entity, as an insert or an update | `saveChangedParts()` |
| `build`, `to` | Makes a value from other values, with no read and no write | `buildQuery()`, `toResponse()` |
| `parse` | Turns text or `unknown` input into a typed value, else it throws | `parseOfficeCode()` |
| `ensure` | Makes a condition true, or throws | `ensureIsDraft()` |
| `is`, `has`, `can` | Returns a boolean and changes nothing | `isNewSequence()` |

- Never start a name with `process`, `do`, `manage` or `perform`. Use `handle` for an event only.
- Never end a name with `Info`, `Helper`, `Util` or `Manager` when a real noun exists.
- In TypeORM, `create` makes an object and does not write it. A function that writes uses `save`, unless its contract or its area already uses `create…` for a write.

## Functions

- Give a function one job. When a new function grows past 40 lines, split it into named steps.
- Return early. Write no `else` after a `return`, and no nested ternary.
- Give a function 3 parameters or fewer. For more, pass one object. A constructor that NestJS injects and the decorated parameters of a handler are exempt.
- Never change or reassign a parameter. Copy, then change, with spread or, where the `lib` has them, `toSorted()` and `with()`.
- Keep a query apart from a change. A `find`, `get` or `is` function changes nothing.
- Return an object, not an array, for two results or more.

## Modern syntax

Use the newest syntax that the `lib` and `target` of the tsconfig of the area allow.

- Use `const`, and `let` only for a value that changes. Never use `var` or `require`.
- Use `===`. Use `??` for a default, not `||`, when `0`, `''` or `false` is a valid value. Use `?.` for an optional link.
- Use template literals, object shorthand, destructuring and spread.
- Use ES2023 and later methods where the `lib` has them: `toSorted()`, `findLast()`, `Object.groupBy()`.
- Use `for...of` for an `await` in order. Use `Promise.all` for calls that do not depend on each other. Never pass an async callback to `forEach`.
- Use named exports. Use a default export only where the framework needs it, such as a Next.js page.
- Use `import type` for a type. Never use it for a class that is read at run time: an injected class, the DTO of a handler parameter, an entity.
- Use the `private` keyword, not `#private`. Never use `const enum`.

## Types

- Use `type` for a new object shape, union or function type. Use `interface` only where a library needs declaration merging, or in a file that uses `interface` already. A NestJS DTO or entity stays a class.
- Declare the return type of each exported function and each public method of a service, a controller or a resolver. A React component, a hook and an inline callback can infer it. A const that the framework types, such as `GetServerSideProps<Props>`, needs no other type.
- Avoid a type assertion: `as`, `<T>value` or the non-null `!`. Narrow with a type guard, `instanceof`, `in` or a schema parse. `as const` is fine, and `satisfies` checks a literal with no assertion.
- When no guard or schema fits, such as `JSON.parse` of a typed payload, write `as` with a one-line comment that gives the reason.
- A generic that nothing checks, such as `configService.get<string>()`, is an assertion too. Prefer a call that infers, such as `get(key, { infer: true })`.
- In a test file, use `jest.mocked()` or the mock helper of the area. A partial fixture can use `as T`. Never write `as unknown as T` where `as T` compiles.
- Never use `any`, `@ts-ignore` or `@ts-expect-error`. Use `unknown` and narrow it.
- Write code that compiles with `strictNullChecks`, also where the area does not turn it on. Handle `null` and `undefined` before each use.

## Design

- **One job.** A new class or module does one job: a read, a business rule or a write. A new service that mixes them gets split.
- **Open for a new case.** From the third case of the same kind, add each case as an entry in a lookup object. Do not add one more branch to an `if` chain.
- **Keep the contract.** An implementation accepts every input that its base type accepts, and throws no error that the base type does not declare.
- **Ask for less.** A function takes only the fields that it reads, such as `Pick<Booking, 'id' | 'officeCode'>`, not the whole entity.
- **Inject the dependency.** A class gets its repository or its client by injection. It never builds a concrete client inside itself.
- **Rule apart from the caller.** Write a business rule as a pure function that takes values and returns values. The hook or the service that owns the behavior calls it. Test the function, not the hook.
- Extend only a framework class or a base class that the area has, such as `BaseDBEntity` or `ValueObject`. Else compose small functions.

## Code smells

Fix each smell in the code that you add or edit. A smell in code that the change does not touch becomes a finding, not a fix.

| Smell | Fix |
|---|---|
| Duplicated code | One named function. A copy of a helper of the area is the duplicate-helper defect of the rule `code` |
| Long function or deep nesting, more than 2 levels | Named steps and early returns |
| Long parameter list, or the same 3 values passed together | One object type |
| A boolean flag that switches what a function does | Two functions with clear names |
| A magic number or string, outside a test file | A named constant |
| A primitive for a domain value, such as a raw string for an office code | A domain type or a value object, where the area has them |
| A method that reads more fields of another object than of its own | Move it to that object |
| Code for a case that does not exist yet | Delete it. Code that nothing reaches is the dead-code defect of the rule `code` |

## File layout

- Follow the order of the file. A new file holds, in order: the imports, the constants, the types, the exported entry, and its helpers as the entry calls them.
- Put a new function next to the functions that it works with, not at the end of the file.
- Give a new file one concept, and name the file after it. A new file stays under 300 lines; past that, split it by concept.
- Add a new business rule to the file of its concept. Start a new file only for a new concept.
- Leave no debug log and no unused import.

## Errors

- Throw an `Error` or a framework exception, never a string or an object. Keep the original error as `{ cause: error }` where the `lib` of the area is ES2022 or later.
- Type a `catch` value as `unknown`, and narrow it before you use it.
- Keep a `try` block small, around the call that can throw.
