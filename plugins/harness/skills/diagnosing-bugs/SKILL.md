---
name: diagnosing-bugs
description: Diagnosis loop for hard bugs and performance regressions. Use when the user says "diagnose"/"debug this", or reports something broken/throwing/failing/slow.
---

# Diagnosing bugs

A hard bug falls to a fast signal that goes red on it, not to a long read of the code. Skip a phase only with a reason that you state.

Read `docs/glossary.md` and `docs/adr/` when they exist, for the words and the decisions of the area.

Redact each secret in a command, an output or a captured file: write `<REDACTED>`. Keep a credential in an env variable, not in what you show.

## 1. Build a feedback loop

Find one command that goes red on this bug and green once it is fixed. Try, in this order:

1. A failing test at the seam that reaches the bug.
2. An HTTP script against a running dev server, or a CLI call with a fixture.
3. A headless browser script that asserts on the page, the console or the network.
4. A replay of a captured request, payload or log.
5. A small harness of one service with fakes.
6. A loop of 1,000 random inputs, for "sometimes wrong".
7. `git bisect run` between a good state and a bad state.
8. Old version against new version on the same input.
9. Last: `scripts/hitl-loop.template.sh`, when a human must click.

Then make the loop fast, sharp (it asserts the exact symptom) and the same on each run: pin the time, seed the random source, isolate the file system. For a flaky bug, raise the reproduction rate until it is high enough to debug.

When no loop is possible, stop. List what you tried, and ask for access, a redacted capture, or leave to add temporary logs.

Done when you have run the command once and shown its output, and it asserts the user's symptom, gives the same verdict each run, and takes seconds. Do not form a theory before this command exists.

## 2. Reproduce and shrink

Confirm that the loop shows the failure that the user described, not a failure next to it. Then cut inputs, callers, config and steps one at a time, and rerun after each cut. Stop when each part left is needed for the failure.

## 3. Hypothesise

Write 3 to 5 ranked hypotheses before you test one. Each states a prediction: "if X is the cause, changing Y makes the bug go away". Show the list to the user, who can know a recent change, and go on with your ranking if the user is away.

## 4. Instrument

Tie each probe to one prediction, and change one thing at a time. Prefer a debugger to logs, and logs at the boundaries to logs everywhere. Tag each debug log with a prefix, such as `[DEBUG-a4f2]`, so that one search removes them all. For a performance bug, measure a baseline first, then bisect.

## 5. Fix with a regression test

Write the regression test before the fix, at a seam that shows the real pattern of the bug. When no such seam exists, say so: the design keeps the bug from being locked down. Watch the test fail, fix, watch it pass, and rerun the loop of phase 1 on the original case.

## 6. Clean up

- The original case no longer fails, and the regression test passes.
- No `[DEBUG-` line is left, and the throwaway code is gone.
- The commit or the PR states the cause that held.
