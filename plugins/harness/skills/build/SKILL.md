---
name: build
description: Builds the slices of `plan.md` test first, runs the area checks, and records each slice in `progress.md`, with no commit. Use when the owner says "implement", "build slice 2", "implement the rest of the plan", or "build it test first".
---

# Build

Goal: each slice of the plan is done, and `works/in-progress/<id>/progress.md` records it. A slice is done when its proof test failed for the right reason and now passes, and the checks of each changed area pass. Check the lines that it adds or edits against the rule `code-style` before you report it.

An item of size S has no plan. Its one slice is the change that `intent.md` names, and its proof tests the "Done when" lines of `intent.md`; write them first when they are missing. For size M or L, build only from a plan with an `approved:` date.

## The loop

- Work in vertical slices: one test, then the smallest code that makes it pass, then the next test. Each test is a tracer bullet that teaches the next one. A batch of tests written before any code tests an imagined shape.
- Test at the seam that the plan names.
- Refactor after the slice is green, never inside the loop.
- When the last slice is green, finish as the Done part of the rule `workflow` says.

## progress.md

The shape is the `progress.md` part of `~/.claude/rules/harness/work-items.md`. Each slice gets its date and branch, and what changed for a user or a caller, in a few lines. It also gets each change from the plan with its reason, and the result of the checks. When the item is done, the change report replaces the records of its slices.

Keep the "Next session" part true after each slice: the state of each repo and branch, and the next step.

## Gotchas

- When a check of the area runs with `--fix`, it can change files that the slice does not touch. Save `git status --porcelain` before it. After it, restore only the files that were clean before and that the slice does not touch.
- Read the "Test Suites" line of a Jest run, not only "Tests". A suite that fails to load adds no failed test.
- When the code must leave the plan, write the change and its reason in `progress.md`. Ask the owner first when the change touches a criterion.
- A test fixture can disagree with the page. Check a behaviour on the page or in the code path that the user takes, not only in a fixture.
