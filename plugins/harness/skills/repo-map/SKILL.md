---
name: repo-map
description: Creates or updates `ARCHITECTURE.md`, the short prose map of a repo that each agent reads first - its parts, the direction of imports, where shared code and shared types live. Use when the owner says "map this repo", "start the architecture map", or when a repo has no `ARCHITECTURE.md`.
---

# Repo map

The repo map tells an agent the structure before it writes code, so that the code fits from the start. It is short guidance in prose, not a list of checks.

## Create

1. Read the repo: its apps, its modules, the files that hold shared code, and how the parts import each other.
2. Copy `assets/architecture-template.md` of this skill to `ARCHITECTURE.md` at the root of the repo.
3. Fill each part with what the repo has today. Write a direction for a part that does not exist yet, such as "the first change that needs a shared type creates the package".
4. Keep it under about 40 lines. Name files and folders as code. Prefer "do not" for a rule that the agent tends to break.
5. Show it to the owner, who can change any line.

## The verify skill

A repo map points to `.claude/skills/verify/SKILL.md` of the repo, which runs the app as a user does. A unit test can pass while the feature is broken, and this skill catches that.

- When the repo has none, offer to write it with the owner. It holds how to start the app from a fresh clone, the test data, the steps of a user to drive, the end-to-end commands, and what counts as a pass. Its last line says: do not report success without these results.
- Run it 3 times, and fix each flaky step. An engineer ignores a check that they do not trust.
- Name its command in the Commands part of `ARCHITECTURE.md`.

## Update

- A change that adds a module, a shared file or a package updates `ARCHITECTURE.md` in the same commit.
- Replace a line that no longer holds. A map that is out of date misleads more than no map.
- Link an ADR from `docs/adr/` when a line rests on a decision with impact.
