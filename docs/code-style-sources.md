# Coding style and naming: research from primary sources

Scope: TypeScript in NestJS backends (TypeORM, gRPC, Kafka) and a Next.js/React frontend. Formatting is out of scope, because the formatter and the linter of each repo own it. All sources were fetched on 2026-12-10. The Microsoft, React, Next.js (`canary` branch), TypeORM and NestJS text came from their GitHub source files. The key table gives the published page.

## How to read this file

- **Source** gives the page and the section anchor. "synthesis" marks my own conclusion from the sources.
- **Lint** names the rule that can enforce the item: `eslint:<rule>`, `ts-eslint:<rule>` (typescript-eslint), `tsc:<flag>` or `prettier`. A dash means that no tool enforces it, so a review must check it.
- **Conflict** names the sources that disagree, and the side that fits NestJS plus Next.js.
- I did not check which of these rules the ESLint config of each repo turns on. Airbnb names the ESLint rule for each item, and I copied that name.
- The Microsoft pages carry a "not current" banner. They come from the book *Framework Design Guidelines* (2nd edition). I use them for naming ideas only, not for .NET casing.

Source keys used below:

| Key | URL |
|---|---|
| AB | https://github.com/airbnb/javascript (README, section number + anchor) |
| ABR | https://github.com/airbnb/javascript/tree/master/react |
| GTS | https://google.github.io/styleguide/tsguide.html |
| TSC | https://www.typescriptlang.org/tsconfig/ |
| TSH | https://www.typescriptlang.org/docs/handbook/enums.html |
| TC39 | https://github.com/tc39/proposals/blob/main/finished-proposals.md |
| MS-M | https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/names-of-type-members |
| MS-G | https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/general-naming-conventions |
| MS-T | https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/names-of-classes-structs-and-interfaces |
| MS-E | https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/exceptions-and-performance |
| R-HOOK | https://react.dev/learn/reusing-logic-with-custom-hooks |
| R-EVT | https://react.dev/learn/responding-to-events |
| NEST | https://github.com/nestjs/docs.nestjs.com/blob/master/content/ (`first-steps.md`, `components.md` = Providers page) |
| NEST-CLI | https://github.com/nestjs/schematics/blob/master/src/lib/service/service.factory.ts |
| NEXT | https://nextjs.org/docs/app/api-reference/file-conventions/ (`page`, `route`) |
| ORM | https://github.com/typeorm/typeorm/blob/master/apps/website/docs/working-with-entity-manager/5-entity-manager-api.md |
| MF | https://martinfowler.com/bliki/ (`FunctionLength`, `CommandQuerySeparation`, `UbiquitousLanguage`) |
| RF | https://refactoring.com/catalog/ (`renameVariable`, `changeFunctionDeclaration`) |
| TSE | https://typescript-eslint.io/rules/ |

## 1. Rules

### 1.1 Naming: all identifiers

| # | Rule | Source | Why | Lint | Conflict |
|---|---|---|---|---|---|
| N1 | Make a name clear to a new reader. Do not use an abbreviation that people outside the project do not know. | GTS `#descriptive-names` | A stranger reads the code. `wgcConnections` means something only to one group. | - | - |
| N2 | Do not delete letters to shorten a word: `userId`, not `usrId`. | GTS `#descriptive-names`; MS-G "Using Abbreviations" (`GetWindow`, not `GetWin`) | A shortened word is slower to read and to search. | - | - |
| N3 | Prefer readability to brevity. | MS-G "Word Choice" (`CanScrollHorizontally`, not `ScrollableX`) | A short name that hides its meaning costs each reader time. | - | - |
| N4 | Use a single letter only in a scope of 10 lines or fewer. | GTS `#descriptive-names` (exception) | `(a, b) => a - b` is clear in one line. | `eslint:id-length` | AB 23.1 `#naming--descriptive` bans all single letters. Fit: Google. |
| N5 | Do not put type information in a name: no Hungarian prefix, no `I` prefix, no `_` for private, no `opt_`. | GTS `#naming-style`; MS-G "Word Choice" (no Hungarian) | TypeScript already shows the type. | `ts-eslint:naming-convention` | See N13 for the `I` prefix. |
| N6 | Treat an acronym as a word: `loadHttpUrl`, `userId`, not `loadHTTPURL` or `userID`. | GTS `#camel-case`, `#descriptive-names` | One casing rule for all words. | - | AB 23.9 `#naming--Acronyms-and-Initialisms` wants all upper or all lower (`HTTPRequests`). Fit: Google, because TypeScript code reads `userId` (synthesis). |
| N7 | Use UpperCamelCase for classes, interfaces, types, enums, decorators, type parameters and TSX components. Use lowerCamelCase for variables, parameters, functions, methods and properties. | GTS `#rules-by-identifier-type`; AB 23.2 `#naming--camelCase`, 23.3 `#naming--PascalCase` | One casing per kind of thing tells the reader what the thing is. | `eslint:camelcase`, `eslint:new-cap`, `ts-eslint:naming-convention` | - |
| N8 | Do not use a leading or trailing `_` to mean "private". A leading `_` can mark a required parameter that the code does not use. | GTS `#underscore-_-prefixsuffix`; AB 23.4 `#naming--leading-underscore` | `_` does not make a property private. | `eslint:no-underscore-dangle` | Airbnb bans all `_`. Fit: Google, for unused callback parameters only. |
| N9 | Use the words of the users and the domain experts. Do not use a word that only the storage layer or only one team knows. | MF `UbiquitousLanguage` | "Domain experts should object to terms … that are awkward or inadequate." | - | Owner examples: "stored" is a storage word, so write "existing" for the old version of a thing next to the requested one. A word that a developer must translate, such as a legal or a project-only word, is "too business" (synthesis). |
| N10 | Keep the name of an external contract (a proto field, a column, a JSON key) where it is declared. Suppress the lint warning there, with the reason. | GTS `#overridden-and-implemented-members` | The contract decides the name. Code that extends it follows that name. | `ts-eslint:naming-convention` | - |
| N11 | Do not coin a word or write a name for one reader (such as an agent). Name what the value is. | synthesis from GTS `#descriptive-names` and MS-G "Word Choice" | A coined word must be learned before the code can be read. | - | - |

### 1.2 Naming: by kind of identifier

| # | Rule | Source | Why | Lint | Conflict |
|---|---|---|---|---|---|
| K1 | Start a function or a method with a verb or a verb phrase: `findUser`, not `userOf`. | MS-M "Names of Methods"; RF `changeFunctionDeclaration` (`circum` to `circumference`) | Methods take action. The verb also separates a method from a property or a type. | - | - |
| K2 | Name a property or a variable with a noun or a noun phrase for what it holds. | MS-M "Names of Properties"; RF `renameVariable` (`a` to `area`) | A property refers to data. | - | - |
| K3 | Name a collection with a plural: `users`, not `userList`. | MS-M "Names of Properties" | The plural says "many" with no type word. | - | See K4. |
| K4 | Owner preference: end a `Map` variable with `Map`: `userMap`. | owner; nearest support: MS-T "Names of Common Types" (add a "Dictionary" suffix to a dictionary type) | The reader sees a key lookup and not an array. | - (the `types` filter of `ts-eslint:naming-convention` covers only array, boolean, function, number and string) | Counter-evidence: GTS `#naming-style` says a name must not repeat what the type says. MS-M says no "List" suffix. A neutral form is `usersById` (synthesis). Owner decides. |
| K5 | Name a boolean as an affirmative phrase with `is`, `has`, `can` or `should`: `isEnabled`, not `notDisabled`. | MS-M "Names of Properties" (`CanSeek`, not `CantSeek`); AB 24.3 `#accessors--boolean-prefix`; TSE `naming-convention` example (`is`, `should`, `has`, `can`, `did`, `will`) | A negative name makes `!isNotX` double negatives. | `ts-eslint:naming-convention` | - |
| K6 | Write a module-level constant, a `static readonly` value and an enum member in `CONSTANT_CASE`. Write a value made inside a function in lowerCamelCase. | GTS `#constants` | The case says "do not change this value". | `ts-eslint:naming-convention` | AB 23.10 `#naming--uppercase` uppercases exported constants only. Fit: Google, as one simple rule. |
| K7 | Name a class with a noun. Do not add a prefix such as `C`. | MS-T (classes) | A type is a thing; a method is an action. | - | - |
| K8 | Name an interface without an `I` prefix. Name it for the reason it exists: `TodoItemStorage`, not `ITodoItem`. | GTS `#naming-style`; NEST `components.md` (`export interface Cat`) | The name tells the role, not the kind of type. | `ts-eslint:naming-convention` | MS-T wants an `I` prefix. Fit: Google and NestJS. |
| K9 | Use an `interface` for an object type. Use `type` for a union, a tuple or a mapped type. | GTS `#prefer-interfaces-over-type-literal-aliases` | Google gives this as its rule for object types. | - | - |
| K10 | Name an enum in the singular, with no `Enum` suffix and no prefix on its members. | MS-T "Naming Enumerations"; GTS `#rules-by-identifier-type` | `Color.RED` reads well; `ColorEnum.COLOR_RED` repeats words. | - | - |
| K11 | Name a type parameter `T`, or use a descriptive UpperCamelCase name when there are two or more. | GTS `#type-parameters`; MS-T "Generic Type Parameters" (`TSession`) | A long generic signature needs names. | - | - |
| K12 | NestJS files: kebab-case with a role suffix, such as `cats.controller.ts`, `cat.interface.ts`. | NEST `first-steps.md`, `components.md`; NEST-CLI (`normalizeToKebabOrSnakeCase` turns camelCase into kebab-case and keeps `_`) | The Nest CLI makes these names, so files stay uniform. | - | GTS `#imports-1` uses snake_case. AB 23.6 `#naming--filename-matches-export` matches the default export. Fit: NestJS form in backends. |
| K13 | Next.js route files use the fixed names `page.tsx`, `layout.tsx`, `route.ts`. | NEXT `page`, `route` | The framework finds routes by these names. | - | - |
| K14 | Name a React component in PascalCase. Its file has the same name. Name an instance in camelCase. | R-HOOK "Hook names always start with use" (rule 1); ABR `#naming` | React requires a capital letter for a component name. | `react/jsx-pascal-case` (AB) | Use the repo's file case when it differs (synthesis). |
| K15 | Name a prop in camelCase. Do not reuse a DOM prop name (`style`, `className`) for a different purpose: use `variant`. | ABR `#naming` ("Props Naming"), `#props` | People expect `className` to mean one thing. | - | - |
| K16 | Start a hook with `use` and a capital letter. Use `use` only when the function calls a hook. Otherwise use a normal verb: `getSorted`, not `useSorted`. | R-HOOK "Hook names always start with use", "Should all functions … start with the use prefix?" | The prefix shows where state can hide. A non-hook can be called in a condition. | React hooks lint plugin (R-HOOK note) | - |
| K17 | Name a hook for a concrete use case (`useOnlineStatus`, `useChatRoom`), not for a lifecycle (`useMount`). | R-HOOK "Keep your custom Hooks focused on concrete high-level use cases" | A person who does not code often can guess what it does. | - | - |
| K18 | Name an event handler `handle` + event (`handleClick`). Name a handler prop `on` + capital (`onClick`), or a domain action (`onPlayMovie`). | R-EVT "Adding event handlers" (`handle`), "Naming event handler props" (`on`); ABR `#ordering` | The reader sees at once which function reacts to an event. | - | - |
| K19 | Name an event (for example a Kafka message type) with a verb in the past tense when it reports a fact: `UserCreated`. Use present and past tense, not "Before"/"After". | MS-M "Names of Events" (`Closing`, `Closed`) | The tense tells when the event fires. | - | Kafka use is synthesis. |
| K20 | Name an error class with an `Error` suffix. | synthesis from MS-T "Names of Common Types" (`Exception` suffix) | The name tells a reader that it can be thrown. | - | Follow the framework class name where one exists. |

### 1.3 Function design

| # | Rule | Source | Why | Lint | Conflict |
|---|---|---|---|---|---|
| F1 | Keep a function small. Above about 40 lines, check if it can be split. Signs: deep nesting, blocks that each need a comment, several kinds of error handling. | GTS `#function-length` | A small function fits on a screen and is easier to debug. | `eslint:max-lines-per-function` (opt-in) | - |
| F2 | Extract code when a reader must work to see what it does. Name the new function for its intention, not its steps. | MF `FunctionLength` | "The separation between intention and implementation." A one-line function is fine when its name adds meaning. | - | - |
| F3 | Keep 3 parameters or fewer. Above that, pass one object. Destructure it one level deep only, and default it to `{}` when it is optional. | ESLint `max-params` (default `3`): https://eslint.org/docs/latest/rules/max-params; GTS `#object-destructuring` | The reader must remember the order of each positional parameter. | `eslint:max-params` | - |
| F4 | Return an object, not an array, for more than one result. | AB 5.3 `#destructuring--object-over-array` | The caller picks fields by name, not by position. | - | - |
| F5 | Put default parameters last. A default value must have no side effect. | AB 7.8, 7.9 `#functions--defaults-last`; GTS `#parameter-initializers` | A side effect in a default is hidden from the caller. | `eslint:default-param-last` | - |
| F6 | Never mutate or reassign a parameter. | AB 7.12 `#functions--mutate-params`, 7.13 `#functions--reassign-params` | The caller's object changes with no sign at the call. | `eslint:no-param-reassign` | - |
| F7 | Return early. Do not write `else` after a `return`. | AB 16.3 `#blocks--no-else-return` | Flat code is easier to follow than nested code. | `eslint:no-else-return` | - |
| F8 | Keep queries apart from modifiers. A query returns a result and changes nothing. A modifier changes state. | MF `CommandQuerySeparation` | A query is safe to call anywhere and in any order. | - | - |
| F9 | Prefer pure functions that return values to loops with side effects. | AB 11.1 `#iterators--nope` ("Why?") | A pure function is easier to reason about. | - | See S9 on `for...of`. |
| F10 | Use rest syntax, not `arguments`. | AB 7.6 `#es6-rest` | `arguments` is array-like and hides the signature. | `eslint:prefer-rest-params` | - |
| F11 | Declare the return type on an exported function when TypeScript cannot infer it at a glance, and always declare `: void`. A trivial return such as `return true` needs no type. | GTS `#return-types` (rule follows `isolatedDeclarations`) | The reader sees the contract, and a changed return type fails early. | `tsc:isolatedDeclarations` | Projects can require return types everywhere; Google does not. |

### 1.4 Modern syntax to use, old syntax to avoid

| # | Rule | Source | Why | Lint | Conflict |
|---|---|---|---|---|---|
| S1 | Use `const`. Use `let` only for a value that changes. Never use `var`. | AB 2.1 `#references--prefer-const`, 2.2 `#references--disallow-var`; GTS `#use-const-and-let` | `var` is function-scoped and hoisted. | `eslint:prefer-const`, `eslint:no-var` | - |
| S2 | Declare one variable per statement. | AB 13.2 `#variables--one-const`; GTS `#one-variable-per-declaration` | Each line has one name to read. | `eslint:one-var` | - |
| S3 | Use an arrow function for a callback. Do not use a `function` expression. | AB 8.1 `#arrows--use-them`; GTS `#do-not-use-function-expressions` | The arrow keeps `this` and is shorter. | `eslint:prefer-arrow-callback` | - |
| S4 | Pick one form for a named top-level function in a repo. | GTS `#prefer-function-declarations-for-named-functions`; AB 7.1 `#functions--declarations` | Both guides want one form. | `eslint:func-style` | Google: `function foo()`. Airbnb: a named function expression. Owner's own packages use `const foo = () =>`. Fit: follow the repo (synthesis). |
| S5 | Use object shorthand, object spread (not `Object.assign`), array spread to copy, and destructuring. | AB 3.3, 3.4 `#es6-object-shorthand`, 3.8 `#objects--rest-spread`, 4.3 `#es6-array-spreads`, 5.1 `#destructuring--object` | Shorter code with the same meaning. | `eslint:object-shorthand`, `eslint:prefer-object-spread`, `eslint:prefer-destructuring` | - |
| S6 | Use template literals, not `+` to join strings. | AB 6.3 `#es6-template-literals` | Easier to read. | `eslint:prefer-template` | - |
| S7 | Use `??` for a default, not `\|\|`, when `0`, `''` or `false` is a valid value. Use `?.` for an optional link. | AB 15.9 `#nullish-coalescing-operator`; TC39 (ES2020: nullish coalescing, optional chaining) | `\|\|` replaces valid falsy values. | `ts-eslint:prefer-nullish-coalescing` | - |
| S8 | Use ES2022 to ES2025 features where they fit. ES2022: `.at()`, `Object.hasOwn`, `Error` `cause`. ES2023: `findLast`, `toSorted`, `toReversed`, `toSpliced`, `with`. ES2024: `Object.groupBy`, `Map.groupBy`, `Promise.withResolvers`. ES2025: `Set` methods, iterator helpers, `Promise.try`, `RegExp.escape`. | TC39 (publication years 2022 to 2025) | Built-in features replace helper code. | - | Check the Node version and the tsconfig `lib`/`target` first. I did not check them. |
| S9 | Use `map`/`filter`/`reduce` to transform an array. Use `for...of` for an ordered `await`, for an early `break`, or for an iterable. Never use `for...in` on an array. | GTS `#iterating-containers`; AB 11.1 `#iterators--nope` | Array methods state the intent. `for...of` works with `await`. | `eslint:no-restricted-syntax` (AB config) | Airbnb bans `for...of`; Google prefers it. Fit: Google for async code (synthesis). |
| S10 | Do not use a TC39 proposal below stage 3. Temporal, `using` (Explicit Resource Management), `upsert` and `Error.isError` are finished, but publish in 2026 to 2027. They are outside the ES2025 scope of this file. | AB 28.2 `#tc39-proposals`; TC39 | A proposal can change or be withdrawn. Runtime support for new items is not known. | - | - |
| S11 | Use `Number.isNaN` and `Number.isFinite`, not the global functions. | AB 29.1 `#standard-library--isnan`, 29.2 `#standard-library--isfinite` | The globals coerce the value first. | `eslint:no-restricted-globals` (AB config) | - |
| S12 | Use the TypeScript `private` keyword, not `#private`. | GTS `#no-private-fields` | Google cites emit size and no gain under type checks. | - | ES2022 has `#private`. Fit: `private`, as NestJS uses it (NEST `components.md`). |
| S13 | Do not use `any`. Use `unknown`, or a specific type. | GTS `#any-type`, `#using-unknown-over-any` | `any` turns off type checking. | `ts-eslint:no-explicit-any` | - |
| S14 | Do not use `as` or `!` without a clear reason. Prefer a runtime check such as `instanceof`. | GTS `#type-and-non-nullability-assertions` | An assertion only silences the compiler. | - | - |
| S15 | Turn on `strict`. Consider `noUncheckedIndexedAccess`, `noImplicitOverride`, `noImplicitReturns` and `noFallthroughCasesInSwitch`. | TSC `#strict` ("Recommended"; the current page shows default `true`), `#noUncheckedIndexedAccess`, `#noImplicitOverride`, `#noImplicitReturns`, `#noFallthroughCasesInSwitch` | Strict mode catches `null` misuse, implicit `any` and unsafe `catch` values. | `tsc` | An extra flag can add errors to old code. |
| S16 | Do not use a `const enum`. Plain `enum` and an `as const` object are both valid. | GTS `#const-enums`; TSH "Objects vs Enums" | `const enum` hides the enum from JavaScript users. | - | TSH: "you may not need an enum when an object with `as const` could suffice". TSC `#erasableSyntaxOnly` bans `enum` and parameter properties. NestJS injects through parameter properties, so that flag does not fit NestJS. Fit: keep plain `enum` where the repo uses it (synthesis). |
| S17 | Do not put `\| null` or `\| undefined` in a type alias. Pick `null` or `undefined` by the API you call. | GTS `#nullableundefined-type-aliases`, `#undefined-and-null` | A nullable alias spreads `null` through many layers. | - | - |

### 1.5 Immutability

| # | Rule | Source | Why | Lint | Conflict |
|---|---|---|---|---|---|
| I1 | Mark a property that is never reassigned after the constructor `readonly`. | GTS `#use-readonly` | The compiler blocks an accidental write. | `ts-eslint:prefer-readonly` | - |
| I2 | Do not export a mutable binding (`export let`). | AB 10.5 `#modules--no-mutable-exports`; GTS `#mutable-exports` | Importers see the value change. | `import/no-mutable-exports` | - |
| I3 | Copy, then change: spread for objects and arrays, `toSorted`/`toReversed`/`with` for arrays. | AB 3.8, 4.3; TC39 "Change Array by Copy" (2023) | `sort()` and `reverse()` change the array of the caller. | - | - |
| I4 | Keep a parameter unchanged (see F6). | AB 7.12 | - | `eslint:no-param-reassign` | - |

### 1.6 Modules and imports

| # | Rule | Source | Why | Lint | Conflict |
|---|---|---|---|---|---|
| M1 | Use ES `import`/`export`. Do not use `require` or `namespace`. | AB 10.1 `#modules--use-them`; GTS `#use-modules-not-namespaces` | One standard module system. | `ts-eslint:no-require-imports`, `ts-eslint:no-namespace` | - |
| M2 | Use named exports. Use a default export only where the framework requires it, such as a Next.js `page.tsx` or `layout.tsx`. | GTS `#exports`; NEXT `page` ("default exporting a component"), `route` (named `GET`) | A named export has one canonical name, and a wrong import fails to compile. | `import/no-default-export` (opt-in) | AB 10.6 `#modules--prefer-default-export` prefers default. Fit: Google. |
| M3 | Import from one path in one place. Put all imports at the top. | AB 10.4 `#modules--no-duplicate-imports`, 10.7 `#modules--imports-first` | One import line per module is easy to scan. | `eslint:no-duplicate-imports`, `import/first` | - |
| M4 | Prefer named imports. Use `import * as name` only for a large API with many symbols. | AB 10.2 `#modules--no-wildcard`; GTS `#namespace-versus-named-imports` | Named imports show what the file uses. | - | Airbnb bans `import *`. Google allows it for large APIs and says it is not a wildcard. Fit: Google (synthesis). |
| M5 | Use `import type` for a type that the code uses only as a type. Never use it for a class that NestJS injects. | GTS `#import-type`; NEST `components.md` (warning: an `import type` class has no runtime token, so DI fails) | Type imports are erased. NestJS needs the class at run time. | `ts-eslint:consistent-type-imports` | - |
| M6 | Use relative imports inside one project, and limit `../../`. A repo with a path alias (`@/`) keeps it. | GTS `#import-paths` | Long `../` chains hide the structure. | - | Alias use is synthesis from the owner's packages. |
| M7 | Follow the repo's module setting for file extensions in imports. | AB 10.10 `#modules--import-extensions`; NEST `components.md` (imports end in `.js`) | Airbnb omits extensions; ES modules in Node need them. | - | Fit: the repo's `module` setting decides (synthesis). |

### 1.7 Async code and errors

| # | Rule | Source | Why | Lint | Conflict |
|---|---|---|---|---|---|
| A1 | Throw only `Error` objects, made with `new`. Reject a promise with an `Error` too. | GTS `#only-throw-errors`, `#instantiate-errors-using-new` | Only an `Error` has a stack trace. | `ts-eslint:only-throw-error` | - |
| A2 | Keep the original error as `cause`: `new Error('…', { cause: e })`. | GTS `#erroroptions-cause-must-be-an-error-object`; TC39 "Error Cause" (2022) | The chain keeps both stack traces. | - | - |
| A3 | Type a `catch` variable as `unknown`. Narrow it before use. | TSC `#useUnknownInCatchVariables` (part of `strict`); GTS `#catching-and-rethrowing` | A thrown value can be anything. | `tsc` | - |
| A4 | Never leave a `catch` empty. When doing nothing is correct, say why in a comment. | GTS `#empty-catch-blocks` | An empty catch hides a failure. This is also on the team defect list. | `eslint:no-empty` | - |
| A5 | Keep a `try` block small. | GTS `#keep-try-blocks-focused` | The reader sees which call can throw. | - | - |
| A6 | Throw an exception for an exceptional case. Do not return an object with an error field. | GTS `#exception-handling` | One error path for all callers. | - | - |
| A7 | Handle each promise: `await` it, return it, or chain a `catch`. Do not pass an async function where the caller ignores the promise. | TSE `no-floating-promises`, `no-misused-promises` | A floating promise loses its error. | `ts-eslint:no-floating-promises`, `ts-eslint:no-misused-promises` | - |
| A8 | Use `async`/`await`, not `.then` chains. Use `Promise.all` for independent calls, and `Promise.allSettled` when one failure must not stop the rest. | TC39 (Async functions 2017, `Promise.allSettled` 2020); synthesis | Code reads top to bottom. | - | - |
| A9 | Name a "try" function by its contract: `tryParseX` returns a result and does not throw, and `parseX` throws. Give both when both are needed. | MS-E "Try-Parse Pattern" | The caller knows from the name if it must catch. | - | - |

### 1.8 Comparison and control flow

| # | Rule | Source | Why | Lint | Conflict |
|---|---|---|---|---|---|
| C1 | Use `===` and `!==`. | AB 15.1 `#comparison--eqeqeq`; GTS `#equality-checks` | `==` coerces types. | `eslint:eqeqeq` | GTS allows `== null` to match `null` and `undefined`. ESLint can allow that with `["always", {"null": "ignore"}]`. Fit: either; pick one per repo (synthesis). |
| C2 | Use a short form for a boolean, but compare strings and numbers explicitly: `if (name !== '')`, `if (items.length > 0)`. | AB 15.3 `#comparison--shortcuts` | `0` and `''` are falsy, so a short form can hide a bug. | - | - |
| C3 | Do not nest ternaries. Do not write a ternary that only returns `true`/`false`. | AB 15.6 `#comparison--nested-ternaries`, 15.7 `#comparison--unneeded-ternary` | Nested ternaries are hard to read. | `eslint:no-nested-ternary`, `eslint:no-unneeded-ternary` | - |
| C4 | Put parentheses around mixed operators. | AB 15.8 `#comparison--no-mixed-operators` | The reader does not have to know precedence. | `eslint:no-mixed-operators` | - |
| C5 | Use `if` for an action. Do not use `a && doIt()` as a statement. | AB 17.2 `#control-statements--value-selection` | A statement shows its condition and its action. | `eslint:no-unused-expressions` (synthesis: Airbnb names no rule) | - |
| C6 | Give a `switch` a `default` as the last group. For a union or an enum, make the `switch` exhaustive. | GTS `#switch-statements`; TSE `switch-exhaustiveness-check` | A new member must not fall through with no error. | `ts-eslint:switch-exhaustiveness-check`, `eslint:default-case` | Exhaustive check is the better fit for unions (synthesis). |
| C7 | Use braces in a `case` that declares `let`, `const`, `function` or `class`. | AB 15.5 | A declaration leaks to the other cases. | `eslint:no-case-declarations` | - |
| C8 | Never fall through a non-empty `case`. | TSC `#noFallthroughCasesInSwitch` | A missing `break` is a common bug. | `tsc`, `eslint:no-fallthrough` | - |

### 1.9 Where the sources disagree

| Topic | Airbnb | Google TS | Framework or TS docs | Fit for NestJS + Next.js |
|---|---|---|---|---|
| Default export | prefer default (10.6) | named only | Next.js `page`/`layout` need default; Next.js `route` and NestJS use named | Named; default only where required |
| Semicolons | required (21.1) | required (`#automatic-semicolon-insertion`) | - | No conflict. Prettier and the repo config decide. |
| Named function form | named function expression (7.1) | function declaration | - | Follow the repo |
| `for...of` | banned (11.1) | preferred | - | Allowed, for `await` and `break` |
| Acronyms | `HTTPRequests` or `httpRequests` (23.9) | `httpRequests` only | - | Google |
| Constants | upper case only when exported (23.10) | `CONSTANT_CASE` at module level | - | Google |
| `_` prefix | banned (23.4) | allowed for unused parameters | - | Google |
| Interface prefix | - | no `I` | NestJS: `Cat`; Microsoft: `ICat` | No `I` |
| Enums | - | plain `enum`, no `const enum` | TS handbook: `as const` can suffice; `erasableSyntaxOnly` bans `enum` | Plain `enum` in existing repos; `as const` is valid in new code |
| `#private` | - | banned, use `private` | ES2022 feature; NestJS uses `private` | `private` |
| File names | match default export (23.6) | snake_case | NestJS kebab-case with role suffix; Next.js fixed names | Framework form |
| `== null` | banned (15.1) | allowed | - | Pick one per repo |
| `import *` | banned (10.2) | allowed for large APIs | - | Google |

Watch out: Airbnb is not the latest style. It gives ES5 transpiling as the reason for 11.2. Its React guide covers class components and `createClass`, with no rule for hooks.

## 2. Verb vocabulary

Each verb has one meaning. Use one verb for one meaning across a repo (synthesis). Verbs without a named source are synthesis.

- **get**: Return a value that must exist. Throw when it is missing. Wrong for a lookup that can find nothing; use `find`. The meaning is synthesis. AB 24.2 `#accessors--no-getters-setters` (`getVal()`) and R-HOOK (`getSorted`) show the verb in use.
- **find**: Search, and return the match or `undefined`/`null`. Wrong when the caller never handles "none". The variant `findXOrFail` throws when nothing matches. Source: ORM `findOne`, `findOneBy`, `findOneOrFail` ("Rejects the returned promise if nothing matches").
- **load**: Read data from storage or another service into memory. The call is async. Wrong for a value computed in memory (synthesis).
- **fetch**: Call a remote endpoint over the network, for example HTTP or gRPC. Wrong for a database read in the same service; use `load` or `find` (synthesis).
- **save**: Write an entity. It inserts a new one or updates one that already exists. Wrong for a write that must fail when the row exists; use `insert`. Source: ORM `save` ("If the entity already exists in the database, then it's updated"). TypeORM uses the same word "exists" as the owner's "existing".
- **create**: Make a new object in memory. In TypeORM, `create` does not write to the database. Wrong for a function that writes; use `save` or `insert`. Source: ORM `create`.
- **build**: Assemble a value from parts with no I/O, such as a query, a message or a DTO. Wrong when it reads or writes data (synthesis).
- **to** / **map**: Convert one shape to another with no I/O. Use `toX` on the source value (`toDto`). Use `mapXToY` for a free function. Wrong when the function reads data or can fail on bad input; use `load` or `parse`. Source: MS-G "Avoiding Language-Specific Names" (`ToInt64`); `map` is synthesis.
- **parse**: Turn text or `unknown` input into a typed value. Throw on bad input. Use `tryParse` when the caller expects bad input. Wrong for input that is already typed; use `to` or `map`. Source: MS-E "Try-Parse Pattern".
- **validate**: Check input and return or throw the list of problems. It changes nothing. Wrong when it also fixes data (synthesis).
- **ensure**: Make a condition true, or throw when it cannot: `ensureUserExists`. Wrong for a function that only reports (synthesis).
- **assert**: Throw when a condition is false, and narrow the type. Source: GTS `#catching-and-rethrowing` (`assertIsError(e): asserts e is Error`).
- **match**: Test a value against a pattern or a rule. Return a boolean or the match (owner verb; synthesis).
- **is / has / can / should**: Return a boolean with no side effect. `is` for a state, `has` for a part, `can` for a permission or an ability, `should` for a decision. Wrong for a function that changes state. Wrong without the prefix: `active` reads as a noun (synthesis). Source: MS-M (`Is`, `Can`, `Has`); AB 24.3; TSE `naming-convention` example.
- **handle**: A function that reacts to an event: `handleSubmit` in a component, or `handleFailedPayment` for a main function that starts because something happened and no actor asked (owner example: `handleExpired`). Wrong for a step, and for a flow that an actor starts (synthesis). Source: R-EVT.
- **on**: A prop or a callback parameter that receives a handler: `onSubmit`. Wrong for the function that does the work inside the component; use `handle`. Source: R-EVT; ABR `#ordering`.
- **use**: A React hook, and only a hook. Source: R-HOOK.
- **Modifiers**: `save`, `update`, `delete`, `send`, `publish` change state. Keep them apart from queries such as `get`, `find` and `is`. Source: MF `CommandQuerySeparation`.
- **Verbs to avoid**: `process`, `do`, `manage`, `perform`, and `handle` outside event code. Each fits any function, so it tells the reader nothing (synthesis).

## 3. Bad and good name pairs

All examples are generic. Each line names the rule it shows.

1. `defaultCurrencyOf(country)` -> `findDefaultCurrency(country)`. A function starts with a verb (K1).
2. `getDraftRecord()` -> `getDraft()`. "Record" is a storage word; "draft" is the user's word (N9).
3. `circum(radius)` -> `circumference(radius)`. Do not cut a word (N2). Source: RF `changeFunctionDeclaration`.
4. `let a = height * width` -> `let area = height * width`. Name what the value holds (K2). Source: RF `renameVariable`.
5. `usrId`, `userID` -> `userId`. Keep the letters, and treat `Id` as a word (N2, N6). Source: GTS `#descriptive-names`.
6. `wgcConnections` -> `gatewayConnections`. A code that only one group knows becomes a word that all know (N1).
7. `userList: User[]` -> `users`. A plural, not a type word (K3).
8. `users: Map<string, User>` -> `userMap` (owner) or `usersById` (neutral). Owner decides (K4).
9. `notDisabled`, `flag` -> `isEnabled`. An affirmative boolean with a prefix (K5).
10. `const maxRetry = 3` at module level -> `const MAX_RETRY_COUNT = 3` (K6).
11. `IUserRepository` -> `UserRepository`. No `I` prefix (K8).
12. `ColorEnum.COLOR_RED` -> `Color.RED`. No `Enum` suffix and no member prefix (K10).
13. `getUser(id)` that can return `undefined` -> `findUser(id)`. `get` promises a value (section 2).
14. `createItem(dto)` that writes a row -> `saveItem(dto)`. TypeORM `create` does not write (section 2).
15. `useSorted(items)` with no hook inside -> `getSorted(items)` (K16). Source: R-HOOK.
16. `useMount(fn)` -> `useOnlineStatus()`. A hook named for its use case (K17). Source: R-HOOK.
17. Prop `clickHandler` -> `onSave`. Function in the component: `saveClick` -> `handleSaveClick` (K18).
18. Event `BeforeClose` / `AfterUserCreate` -> `Closing` / `UserCreated`. Tense, not prefixes (K19).
19. `processData(input)` -> `parseCsvRows(text)`. A specific verb and a specific noun (section 2, "Verbs to avoid").
20. `normalizedInputForNextValidationStep` -> `normalizedInput`. A name says what the value is, not where it goes next (N11).
