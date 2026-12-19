---
name: handoff
description: Writes the Next session part of `progress.md` in the item folder, so that a fresh session continues without asking again. Use when the owner says "hand off", "wrap up for the next session", or "save the state".
---

# Handoff

Goal: a "Next session" part at the top of `works/<id>/progress.md`. A fresh session reads it first and acts on it, with no question that the chat already answered.

The shape is the `progress.md` part of `~/.claude/rules/harness/work/items.md`.

## Content

- Give the state of each repo and branch: the commit, whether it is pushed, and each uncommitted change.
- Write each owner decision of the chat into `spec.md` or `plan.md` first. For an item of size S, write it in "Questions and guesses" of `progress.md`. The handoff part names only the decisions that fit no record, with their date.
- Write the next step as an action, such as "build slice 3", with what it waits for.
- Point to the other parts and files by name. Copy no part of them.

## Gotchas

- Name each uncommitted change that is not part of the item, such as an edit of another person or another session. The next session must not commit it.
- Name each local tool that the work needs and where it lives, such as a test config in `.temp/<id>/`.
