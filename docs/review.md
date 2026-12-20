# Review

How a review of the harness judges a change: the defects that send work back, the tag of each finding, and when a review loop stops. The agent `verifier`, the agent `docs-reviewer` and the skill `check-spec` read this file. The rules `code-style`, `security` and `testing` point here for the tag of a break.

## Defects

A review sends work back for these, and only these.

- A swallowed error: a catch that hides a failure, or an error that turns into a default with no word.
- A floating promise: a promise that nothing awaits, returns or catches.
- A secret in a log, in an error text or in a commit.
- Dead code: a function, a branch, a flag or a file that nothing reaches.
- A duplicate helper: a new function that does what a helper of the area does.
- A skipped test: a test that is skipped, disabled or in a comment, with no approval of the owner.
- A test that cannot fail: it passes on the base, or it asserts only a mock call, a constant, `toBeDefined` or `not.toThrow`.
- A break of the rule `security` in the code that the change adds or edits.

## Tags

| Tag | Meaning | Effect |
|---|---|---|
| important | a defect of the list above, in the change | the work goes back |
| nit | a break of the rule `code-style`, or a code smell | the author fixes it before the work counts as done |
| pre-existing | a problem that was there before the change | a note for a later item; it never blocks |

A point of taste is a suggestion. It never blocks the work.

A review of documents uses the same tags by severity: a stale path or a contradiction that misleads a reader is important, and a break of the rule `writing` is a nit.

## Findings

- Each finding has a file and line, the evidence (a quote, an input or a command output) and a fix. A claim with no file and line is not a finding.
- Report the class of a problem once, with each place, so that the author fixes every instance.
- Report at most 5 nits, the most useful first, and give the count of the others. The nits that the report does not name are suggestions.
- Read the builder's change report as a claim to check, never as a source.

## The loop

- The first review reads the whole change. A later review reads only the diff since the last review, gets the earlier findings, and never repeats one.
- A later review tags a new point of style in code that an earlier round saw as a suggestion, not a nit, because each run finds new points of style.
- After 3 rounds, stop and ask the owner. The approach can be wrong, and the owner decides whether a round more is worth it.
