# Scan an area for weak design

- Take the area or the pain that the owner names, else the files that change most in `git log`.
- Start a helper agent in a fresh context that only reads. It lists each shallow interface, each leaking seam, each part that is hard to test, and each concept spread across many small files. It also checks the files against the rules in `~/.claude/rules/harness/code/` and the Defects part of the rule `coding`, grouped by rule with a count.
- Write the result in `docs/references/<area>-design-scan.md`: the standards first, then each chance with its files, its gain and its strength (strong, worth a look, speculative), and the chance to take first. A later item links it from the Today part of its plan.
- Propose no interface before the owner picks a chance. A chance that the owner rejects for a lasting reason gets a decision record, so that the next scan does not raise it again.

## Gotchas

- A break that many files share is a case for a lint rule or a shared helper, not for many small fixes.
- The scan only reads. Each fix goes through the build of a later item.
