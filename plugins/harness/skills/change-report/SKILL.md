---
name: change-report
description: Writes the report that the engineer reads before the code of a finished change - what changed, the files in the order to read them, the structure, the tidy result, the decisions with impact and their reasons, and the guesses. Use at the end of each change, or when the owner says "report", "what did you change" or "how do I review this".
---

# Change report

The engineer still reads the code. The report tells them what they will read and in what order, so that nothing surprises them. Every claim names its file, so that the engineer can check it.

Write it at the end of the change, after the skill `tidy` and after the checks pass. Put it in the reply. When the change belongs to an item, also put it in the item's `progress.md`, in a few lines.

## Parts

1. **What changed**: two or three sentences in the words of the user, such as "a user can archive a note".
2. **Files to read, in order**: the contract first (types, routes, new fields), then the wiring, then the logic, then the tests. One line on each file: why to read it.
3. **Structure**: new files, new shared code, moved code, new imports between modules, and a change of `ARCHITECTURE.md`.
4. **Tidy**: what the skill `tidy` fixed, and what it left, each with its file.
5. **Decisions with impact**: see below. Write "none" when there is none.
6. **Checks**: what ran and passed, and what you did not check, such as a page that no browser opened.
7. **Guesses and open questions**: a choice that the request left open and that is easy to change.

## Decisions with impact

A decision has impact when it changes a contract or a data model, adds a module, a package or a dependency, touches security or access, or is hard to undo. For each one, write:

- **What**: the decision, with `file:line`.
- **Why**: the reason, from the request, the repo map or a source.
- **Other options**: what you weighed, and why not.
- **To undo**: what it takes to go another way.

Ask the owner before the code when such a decision is open and expensive to undo. The owner confirms or rejects each one after the report. A confirmed decision goes to the `spec.md` of the item. A decision that shapes the repo for longer also gets an ADR in `docs/adr/` (skill `domain-modeling`), and `ARCHITECTURE.md` links it.
