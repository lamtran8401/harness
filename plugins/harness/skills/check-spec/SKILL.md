---
name: check-spec
description: Checks finished work against its criteria through the `harness:verifier` agent, and writes the Review part of `progress.md` in the item folder. Use when the owner says "check my work", "check it against the spec", or "check it before the PR".
---

# Check spec

Goal: a Review part in `works/in-progress/<id>/progress.md` that the owner acts on. Each criterion has a state and its evidence, and each finding has its tag from `~/.claude/harness/docs/review.md`. A new review replaces the earlier Review part.

The built-in `/code-review` looks for bugs in a diff, and `/simplify` cleans a diff. This skill checks the work against what the item asked for.

## How

- Start the `harness:verifier` agent from the main session, with a fresh context. Its one task message names the item folder, each repo with its diff base, and the criteria to check. A forked skill cannot start it, because helper agents do not nest here.
- Wait for its report. Check each important finding against the file before the Review part states it. A report of an agent is a claim, and it can be wrong.
- Write the Review part in the shape of the `progress.md` part of `~/.claude/rules/harness/work-items.md`.
- In the chat, map each finding to the action that you propose. Change nothing until the owner chooses.
- A later round gets only the diff since the last review and the earlier findings, as `~/.claude/harness/docs/review.md` says. After 3 rounds, stop and ask the owner instead of a fourth.

## Gotchas

- Your own reread of your own work is not a check. The work must go to the verifier.
- The diff base of a feature branch is `git merge-base origin/<base branch> HEAD`, not the local base branch. A stale local branch shows changes of other people.
