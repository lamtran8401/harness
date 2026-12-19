---
name: spec
description: Writes `spec.md` in the item folder, with the owner's decisions and what must be true when the item is done. Use when the owner says "spec it", "write the spec", or wants acceptance criteria.
---

# Spec

Goal: a `works/<id>/spec.md` that a builder and a reviewer can use without the chat. Each line has its source. Each open point is a question or a guess in the "Questions and guesses" part of `progress.md`.

The why of the item is in `intent.md`, and the way to build it goes in `plan.md`. An item of size S has no spec.

## Shape

- Take the template from `~/.claude/rules/harness/work/items.md` by the `kind` in `intent.md`. A feature, a fix or a chore uses "spec.md". A research or an architecture item uses "spec.md for research and architecture".
- The template is a base. Leave out a part that would stay empty. Add a part that the item needs, such as a migration, a rollout or a data fix, with a heading that names it.

## Before you write

- Read `ticket.md`, `intent.md`, the attachments and the code that the criteria touch. A criterion that misnames the behaviour of today misleads the builder.
- Ask the owner the open points, with AskUserQuestion. Each point that the owner leaves open becomes a question or a guess in `progress.md`.

## Content

- Tag each criterion `[ADD]`, `[CHANGE]`, `[REMOVE]` or `[NONE]`. `[NONE]` is behaviour that must stay as it is.
- End each criterion and each detail with its source: `(ticket: <criterion>)`, `(owner, <date>)`, `(code)`, `(design)` or `(guess)`.
- A decision row holds only what the owner decided, with its date and reason. A choice of yours is a guess, with its alternative and its impact: low or high. Ask before the spec relies on a high-impact guess.
- A design goes under Details: the file and the frame, what each frame shows, and the screenshot in `attachments/`.
- For research, "Enough to decide" says what the answer must show. For architecture, "How we judge" gives the measures before any option is weighed.

## Gotchas

- Write criteria for the scope of this item only. A later case goes to "Findings for later" in `progress.md`, with the item that owns it.
- A validation rule needs a source for that exact field: a design, a schema, a known code format or the ticket. A limit copied from a look-alike field is a guess.
- A choice that reaches a contract or the repo of another team needs domain evidence: the legacy model, its docs and how users act. Name the cost of a later change before you recommend one option.
- A one-line decision can hide a removal. List what it adds or removes on each page, contract, table and record.
