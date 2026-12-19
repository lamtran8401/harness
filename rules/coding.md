# Code

These rules hold for every code file of an area. A workspace rule can add to this rule, and both load.

- Follow the conventions of the area first.
- Write no dead code. Reuse a helper of the area before you write a new one.
- Add no dependency that the plan did not name.
- Names, functions, types, design, smells, file layout, syntax and errors follow the rule `code-style`. Queries, access, output, secrets and logs follow the rule `security`. Both load when a code file is read.
- Write the failing test first.

## Comments

These rules hold for every code file, a proto file and a SQL file too.

- Write no history, no ticket id and no old code in a comment. Git and the pull request keep the history.
- Let the code say what it does. Use a clear name, a small function or an early return before you add a comment.
- Give complex logic one short comment of one or two lines: what it does and why.
- Explain a fact once, where it lives. A review marks a repeated comment as a nit.

```ts
// a mouse notch sends ~100 px and a pinch ~5; cap each step near 10%
const step = clamp(-dy * rate, -0.1, 0.1)
```

## Defects

The defect list of the team. A review sends work back for these, and only these.

- A swallowed error: a catch that hides a failure, or an error that turns into a default with no word.
- A floating promise: a promise that nothing awaits, returns or catches. It loses its error.
- A secret in a log, in an error text or in a commit.
- Dead code: a function, a branch, a flag or a file that nothing reaches.
- A duplicate helper: a new function that does what a helper of the area does.
- A skipped test: a test that is skipped, disabled or in a comment, with no approval of the owner.
- A test that cannot fail: it passes on the base, or it asserts only a mock call, a constant, `toBeDefined` or `not.toThrow`.
- A break of the rule `security` in the code that the change adds or edits.

Each finding of a review gets one tag:

| Tag | Meaning | Effect |
|---|---|---|
| important | a defect of this list in the change | the work goes back |
| nit | a break of the rule `code-style`, or a code smell | the author fixes it before the work counts as done |
| pre-existing | a bug that was there before the change | a note for a later item; it never blocks |

A point of taste is a suggestion. It never blocks the work.
