# The checks that a TypeScript repo needs

Each check here stops an error that a reader misses, or a shape that the owner corrects. A repo that lacks one leaves that error to the owner.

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
- The direction of imports comes from the Parts table. Write the pattern for the form of the repo, such as `../orders/...` or `@/orders/...`. This one lets a module import only the `index.ts` of another:

```js
'no-restricted-imports': ['error', { patterns: [{ regex: '^\\.\\./[^/]+/.+', message: 'Import another module through its index.ts' }] }]
```

- For supertest in Jest, give `expect-expect` the option `assertFunctionNames: ['expect', 'request.**.expect']`.

## Turn one on in a repo with old errors

One check is one change. Start with the check that would have caught the last corrections.

- **ESLint 9.24 or later:** set the rule to `error`, run `npx eslint <folder> --suppress-rule <rule>`, and commit `eslint-suppressions.json`. New code must pass from then on. A new error in an old file makes ESLint report each error of that rule in the file. After a fix, run `--prune-suppressions`.
- **Older ESLint:** turn the rule on with a `files` entry for the new folders, and add a folder when it is clean.
- **A tsconfig flag:** start with the package that imports the least, because `tsc` also checks each file that the new code imports. Put `// @ts-expect-error <reason>` above each old error. `tsc` reports the comment when the error is gone.

## Sources

The names come from the rule pages of eslint.org, typescript-eslint.io, react.dev and the two test plugins, and from the tsconfig reference of typescriptlang.org. On 2026-12-23, each check failed on a bad line in a sample repo: ESLint 10.17, typescript-eslint 8.77, TypeScript 6.0 and eslint-plugin-react-hooks 7.1. With oxlint 1.99 and TypeScript 7.1, they failed too, but the Jest names were not tried there. `set-state-in-effect` is not in eslint-plugin-react-hooks 6.0 or older, and the `regex` pattern is not in ESLint 9.5 or older.
