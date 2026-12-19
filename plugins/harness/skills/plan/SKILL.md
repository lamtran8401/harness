---
name: plan
description: Writes `plan.md` in the item folder, with how the code works today, the approach, and the work that each carries a proof. Use when the owner says "plan it", asks "how do we build this", or asks to cut the work into slices.
---

# Plan

Goal: a `works/in-progress/<id>/plan.md` that a builder follows step by step, and that the owner approves before the build. Each slice has a proof: a test or a check that fails before the slice and passes after it.

The plan builds on `spec.md`. When an item of size M or L has no spec, say so and ask the owner whether to write one first. An item of size S has no plan.

## Shape

- Take the template from `~/.claude/rules/harness/work-items.md` by the `kind` in `intent.md`. A feature, a fix or a chore uses "plan.md". A research or an architecture item uses "plan.md for research and architecture".
- The template is a base. Leave out a part that would stay empty. Add a part that the item needs, such as a rollout, a migration order or a feature flag, with a heading that names it.

## Content

- "Today" states how the code works now. Each fact has a file and a line.
- The approach is a table of decision and reason. A decision names the part that owns the job, and the reason says why that part.
- Each slice names its repo, its sub-task when it has one, its files, its proof and its hours. Name the test file of the proof, and its line when the file exists.
- Set the research level of `~/.claude/harness/docs/research-method.md`. At level 2 or 3, add the part Options with a Strategy column: adopt, integrate, extend or design. The Recommendation names each rejected option.
- Say the order of the slices, their branches, and which slices can ship apart.
- For research, each finding has its source, and a long one lives in `docs/references/<topic>.md`. For architecture, the recommendation is measured by "How we judge" of the spec.
- End with what the plan leaves unchecked.
- When the owner approves the plan, set `approved:` in the front matter to the date.

## Gotchas

- The owner reads the code to review the business flow. Plan each entry function as about 6 named steps in business words, with a named predicate for each check and one name for each thing.
- A slice that changes a shared contract reaches each consumer repo. List each consumer and its change in the same plan.
