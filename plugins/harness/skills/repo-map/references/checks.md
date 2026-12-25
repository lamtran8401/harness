# The checks that a TypeScript repo needs

Each check here stops an error that a reader misses. An agent can forget an instruction, but it cannot pass a red check. So a check replaces an instruction, and it lives in the repo that it checks. A repo that lacks one leaves that error to the owner.

## Read what is on

- `npx tsc --showConfig -p <tsconfig>` prints the flags of the type check.
- `npx eslint --print-config <file>` prints the rules for one file, with the presets resolved: 2 is an error, 1 is a warning and 0 is off. Run it on a flow, a screen and a test.
- Read the `lint` and `test` scripts, and the CI file. A check is missing when it is off or only warns, or when no script reaches the file.
- With another linter, look for its rule of the same meaning.

## The baseline

| Check | What gets past without it |
|---|---|
| `strict` in tsconfig. On by default from TypeScript 6.0 | A missing value that the code uses as if it is there |
| `noUncheckedIndexedAccess` in tsconfig. `strict` does not turn it on | The first item of an empty list |
| `@typescript-eslint/no-explicit-any` | A value that the author typed as `any` |
| `@typescript-eslint/no-unsafe-assignment`, `-argument`, `-call`, `-member-access`, `-return` | An `any` from `JSON.parse` or a library that spreads through the code |
| `@typescript-eslint/no-floating-promises` | A write that fails and nobody sees it |
| `@typescript-eslint/no-misused-promises` | An async function where the caller ignores the promise |
| `@typescript-eslint/switch-exhaustiveness-check` | A new state of a union that no `case` handles |
| `no-empty` | An empty `catch` that hides an error |
| `no-restricted-imports`, one pattern for each direction | An import of the inside of another module, or of a framework in domain code |
| `max-lines-per-function` at 60, not for tests | A flow that does not fit one screen |
| `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps` | A hook in a condition, or an effect that works with an old value |
| `react-hooks/set-state-in-effect` | A state that copies what the code can calculate |
| `no-focused-tests` of the Vitest or Jest plugin | An `it.only` that turns off the other tests of the file |
| `expect-expect` of the Vitest or Jest plugin | A test that checks nothing |

- The preset `recommendedTypeChecked` of typescript-eslint turns on its rules in this table, except `switch-exhaustiveness-check`.
- A typed rule needs `parserOptions.projectService: true`. typescript-eslint 8.77 supports TypeScript below 6.1. On TypeScript 7, `oxlint --type-aware` has the same rules.
- The direction of imports comes from the Parts table. Write the pattern for the form of the repo, such as `../orders/...` or `@/orders/...`. This one lets a file directly in the folder of a module import only the `index.ts` of another. A deeper folder needs one more `../`:

```js
'no-restricted-imports': ['error', { patterns: [{ regex: '^\\.\\./[^./][^/]*/(?!index(\\.[jt]s)?$)', message: 'Import another module through its index.ts' }] }]
```

- For supertest in Jest, give `expect-expect` the option `assertFunctionNames: ['expect', 'request.**.expect']`.

## The checks that hold a rule

Each one replaces a line of a rule file. The files are in `assets/checks/` of this skill: `harness-patterns.mjs` holds patterns for `no-restricted-syntax` of ESLint, and `harness-rules.mjs` holds four rules of our own. Three of them read the types.

| Check | Rule that it holds |
|---|---|
| `switch-exhaustiveness-check`, on a union of the results | Handle each reason of a rejection |
| a type for the id of the caller, as below | Check that this caller can use the id |
| rule `no-spread-of-request` | Never spread a request body |
| `all-properties-are-whitelisted` of `@darraghor/eslint-plugin-nestjs-typed`, for `class-validator` | Validate each field of a request |
| patterns `dtoIsClass`, `noTypeImportOfDto`, `requestIsDto` | The DTO rules of NestJS |

These hold a part of a rule, so the line stays, also in `unchecked.md`:

| Check | What it sees | What it misses |
|---|---|---|
| rule `no-write-from-outside`, not for tests | A write to a field of a model class, `Object.assign`, `delete` and a spread | A write to a list or an object inside the model, such as `order.lines.push()` |
| pattern `noCatchThatOnlyLogs` | A `catch` with one line, a log | A log and then a `return` |
| rule `no-entity-in-answer` | An entity in the answer, or in a field of it | An entity two levels deep, or a spread of one |
| pattern `useTerm`, one for each word that the glossary rejects | `client`, when the glossary says customer | A new concept with no term |
| rule `short-comment` | A comment of three lines or more | A comment that says nothing |
| pattern `noSecretInLog` | A variable or a field called `token` or `body` | Personal data under another name |
| pattern `deniesOnFailure`, for `*.guard.ts` | A `catch` that returns `true` | A default in another file |
| pattern `sqlParameters` | A value put into the text of `query()` or `where()` | A query that another function builds |

A pattern and `no-spread-of-request` know a DTO and an entity by the end of the name, `Dto` or `Entity`, so adapt them to the names of the repo.

**The id of the caller.** Give the id a type that only the access guard can make, and let each lookup ask for it. A lookup without the caller then fails the type check, and so does an id from the request:

```ts
declare const signedIn: unique symbol
export type CustomerId = string & { [signedIn]: true }

findOrderOf(customer: CustomerId, orderId: string): Promise<Order | null>
```

**The config.** Copy the two files into the repo, and turn on only the names that the owner picked:

```js
import tseslint from 'typescript-eslint'
import harness from './eslint/harness-rules.mjs'
import { deniesOnFailure, patterns, unfinished, useTerm } from './eslint/harness-patterns.mjs'

const restricted = [patterns.dtoIsClass, useTerm('customer', ['client', 'buyer']), ...(process.env.CI ? unfinished : [])]

export default [
  ...tseslint.configs.recommendedTypeChecked,
  { languageOptions: { parserOptions: { projectService: true } } },
  { files: ['src/**/*.ts'], plugins: { harness }, rules: { 'no-restricted-syntax': ['error', ...restricted], 'harness/no-spread-of-request': 'error', 'harness/no-write-from-outside': 'error' } },
  { files: ['**/*.{spec,test}.ts'], rules: { 'harness/no-write-from-outside': 'off' } },
  { files: ['**/*.guard.ts'], rules: { 'no-restricted-syntax': ['error', ...restricted, deniesOnFailure] } },
]
```

ESLint keeps only the last `no-restricted-syntax` that matches a file, so give each entry the whole list. A repo that uses this rule already adds the patterns to its own list.

## The checks that a change is finished

- The patterns `unfinished` fail in CI on a function that throws `not written yet`, and on `it.todo`, `it.skip` and `it.only`. They are off on the machine of a developer, because an accepted frame holds them until the build ends.
- `tools/spec-check/run.mjs` of the harness compares each acceptance criterion of a `spec.md` with the test reports, and fails on a criterion with no green test and no line `Proof:`. It needs the file, so it runs in CI only when the `tasks/` folder is in the repo. Copy the one file there. In a workspace, the skill `self-review` runs it.

## Turn one on in a repo with old errors

One check is one change, and the same change deletes its line from `.claude/rules/unchecked.md`, except a line marked "part". Start with the check that would have caught the last errors.

- **ESLint 9.24 or later:** set the rule to `error`, run `npx eslint <folder> --suppress-rule <rule>`, and commit `eslint-suppressions.json`. New code must pass from then on. A new error in an old file makes ESLint report each error of that rule in the file. After a fix, run `--prune-suppressions`.
- **Older ESLint:** turn the rule on with a `files` entry for the new folders, and add a folder when it is clean.
- **A tsconfig flag:** start with the package that imports the least, because `tsc` also checks each file that the new code imports. Put `// @ts-expect-error <reason>` above each old error. `tsc` reports the comment when the error is gone.

## Sources

The names come from the rule pages of eslint.org, typescript-eslint.io, react.dev and the two test plugins, and from the tsconfig reference of typescriptlang.org. On 2026-12-23, each check failed on a bad line in a sample repo: ESLint 10.17, typescript-eslint 8.77, TypeScript 6.0 and eslint-plugin-react-hooks 7.1. With oxlint 1.99 and TypeScript 7.1, they failed too, but the Jest names were not tried there. `set-state-in-effect` is not in eslint-plugin-react-hooks 6.0 or older, and the `regex` pattern is not in ESLint 9.5 or older.

The patterns and the first three rules ran on 2026-12-24 with ESLint 9 and typescript-eslint 8 on a sample of five NestJS files. Each of the 18 bad lines failed, and the same files without the errors passed. `no-write-from-outside` ran on 2026-12-25 on plain TypeScript: it failed on 9 of 9 bad lines and on none of the good files. No rule ran on a real repo or with oxlint.
