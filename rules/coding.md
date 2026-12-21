# Code

These rules hold for every code file of an area.

- Follow the conventions of the area first. Reuse a helper of the area before you write a new one.
- Write the failing test first.
- Add no dependency that the plan did not name.
- Names, functions, types and design follow the rule `code-style`; queries, access, output and logs follow the rule `security`. `code-style` loads with a TS or JS file; `security` loads with most code files.

## Comments

- Match the comment density of the code around it. Let a clear name or a small function say what the code does.
- Give complex logic one short comment: what it does and why.
- Write no history, no ticket id and no old code in a comment, because git and the pull request keep them.

## Defects

A review sends work back for these, and only these. A break of the rule `code-style` is a nit.

- A swallowed error: a catch that hides a failure, or an error that turns into a default with no word.
- A floating promise: a promise that nothing awaits, returns or catches.
- A secret in a log, in an error text or in a commit.
- Dead code: a function, a branch, a flag or a file that nothing reaches.
- A duplicate helper: a new function that does what a helper of the area does.
- A skipped test: a test that is skipped, disabled or in a comment, with no approval of the owner.
- A test that cannot fail: it passes on the base, or it asserts only a mock call, a constant, `toBeDefined` or `not.toThrow`.
- A break of the rule `security` in the code that the change adds or edits.
