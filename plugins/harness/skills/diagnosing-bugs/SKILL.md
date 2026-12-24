---
name: diagnosing-bugs
description: Finds the cause of a bug or a slowdown with a check that fails on it, then fixes it under a regression test. Use when something fails or got slow and nobody knows why yet. Not when the cause is known or shows at the first look, because a fix under a test is enough there.
---

# Diagnosing bugs

Goal: the cause of the bug is known and shown, a regression test locks the fix, and no debug code is left. A theory with no signal behind it is a guess.

## How

- **Get a signal first.** Find one command that fails on this bug, in seconds, with the same result on each run. Start with a failing test at the code path of the user. Else use a script against the dev server, a replay of a captured request, a loop of random inputs, `git bisect run`, or a run of the old and the new version on one input. Pin the clock and the random seed. Show the command and its failing output before you form a theory.
- **Shrink the case.** Check that the signal shows the symptom of the owner, not a failure next to it. Remove inputs, steps and config one at a time while it still fails.
- **Rank the causes.** Write 3 to 5 candidate causes, each with a test that tells it apart: "when X is the cause, a change of Y makes the failure stop". Show the list to the owner, who can know a recent change.
- **Probe one cause at a time.** Prefer the debugger to logs, and logs at the boundaries of a part to logs in each line. For a slowdown, measure a baseline before each change.
- **Fix under a test.** Write the regression test at the code path where the bug lives, see it fail, fix the cause, and see it pass. Run the first signal again. When the fix changes what a main flow does, use the skill `harness:draft-frame` before it.

## A long search

A bug that you find at once needs no file, except when its task already has a folder. Then open that folder again. When the search can outlast the session, open `tasks/in-progress/<bug>/spec.md`: the signal is the acceptance criterion, and Notes holds each cause that you ruled out, with its evidence. Offer the owner a `progress.md` when the path matters as much as the result, and write it only on their yes.

## Done when

- The first signal passes, and the regression test passes.
- No debug log and no throwaway script is left.
- When the owner asks for the commit, its message names the cause that the evidence showed.

## Gotchas

- With no signal possible, stop: list what you tried, and ask for access, a redacted capture or leave to add a temporary log.
- Give each temporary log one prefix, such as `[DEBUG-a4f2]`, so that one search finds and removes each one.
- Write `<REDACTED>` for each secret in a command, an output or a capture that you show.
- A flaky bug needs its failure rate raised first, such as with a loop of 100 runs, before any theory.
- When no test can reach the code path of the bug, say so: the design keeps the bug from a lock, and that is a finding for the owner.
