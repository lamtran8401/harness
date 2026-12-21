# The verify skill of a repo

`.claude/skills/verify/SKILL.md` of a repo runs the app as a user does. A unit test can pass while the feature is broken, and this skill catches that. Anthropic reports that verification skills had the most measured effect of its skills (https://claude.dev/blog/lessons-from-building-claude-code-how-we-use-skills/).

## What it holds

- How to start the app from a fresh clone, with the install command.
- The test data, and how to load it.
- The steps of a user to drive, with the commands or the script that drives them.
- The end-to-end commands, and what counts as a pass.
- A last line: do not report success without these results.

## Before you hand it in

- Run it 3 times, and fix each flaky step, because an engineer ignores a check that they do not trust.
- Name its command in the Commands part of `ARCHITECTURE.md`.
