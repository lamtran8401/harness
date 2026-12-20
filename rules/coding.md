# Code

These rules hold for every code file of an area. A workspace rule can add to this rule, and both load.

- Follow the conventions of the area first. Reuse a helper of the area before you write a new one.
- Write the failing test first.
- A review sends work back for the defects of `~/.claude/harness/docs/review.md`: a swallowed error, a floating promise, dead code, a duplicate helper, a skipped test, a test that cannot fail, and a break of the rule `security`.
- Add no dependency that the plan did not name.
- Names, functions, types and design follow the rule `code-style`; queries, access, output and logs follow the rule `security`. Both load with a code file.

## Comments

- Match the comment density of the code around it. Let a clear name or a small function say what the code does.
- Give complex logic one short comment: what it does and why.
- Write no history, no ticket id and no old code in a comment, because git and the pull request keep them.
