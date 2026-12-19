---
name: improve-codebase-architecture
description: Scans a repo or an area against the code standards and for deepening chances, such as shallow modules and leaking seams. Use when the owner asks to scan an area, asks "where is the design weak", or wants an architecture review.
---

# Improve codebase architecture

Goal: the breaks of the code standards in an area, and a short list of deepening chances that the owner can choose from. A deepening chance is a refactor that turns shallow modules into a deep one, so that the code is easier to test and to navigate. A question loop on the chance that the owner picks follows.

## Words

Use these words exactly:

- **Module:** a unit with an interface and an implementation.
- **Interface:** all that a caller must know to use the module.
- **Depth:** much behaviour behind a small interface. A shallow module has an interface nearly as large as its code.
- **Seam:** a place where an interface lives and where a test can observe behaviour.
- **Adapter:** the code that fills an interface at a seam.
- **Leverage:** the behaviour that a caller gets for each unit of interface.
- **Locality:** a change stays in one place.

## Explore

- Scope first. When the owner names a module, an area or a pain point, take it. Else read `git log --oneline` of the repo for the hot spots, the files that change often, and look there first.
- Start a helper agent with a fresh context to walk the code. It reads only. It returns each shallow interface, each leaking seam, and what is hard to test. It also returns each concept that makes the reader jump across many small modules. Each place has its files and a one-line problem.
- Apply the deletion test to each module that looks shallow: would its deletion concentrate the complexity, or only move it? "Concentrates" marks a chance.

## Standards scan

The helper agent also reads `code-style.md`, `security.md` and the Defects list of `code.md` in `~/.claude/rules/harness/code/`. It checks each file of the scope against them.

- Group the breaks by rule, the worst first, with the file, the line and the tag that the rule `coding` gives.
- Give the count of each rule, so the owner sees the pattern and not only the cases.
- A break that many files share is a chance for a lint rule or a shared helper. Name it once, not in each file.
- The scan reads only. Each fix goes through the build of a later item.

## Report

Write the report as `plan.md` of an architecture item of size M or L, as `~/.claude/rules/harness/work-items.md` says. Its `intent.md` holds the ask of the owner. The chances are the options of the plan. Put the standards scan first. For each chance, give its files, the problem and the change in plain words. Give its benefit in terms of locality, leverage and tests, and its strength: strong, worth exploring or speculative. End with the chance that you would take first, and why.

A chance that contradicts a decision record gets a note that names the record. List it only when the friction is real enough to reopen the record.

## The question loop

Ask the owner which chance to explore. Propose no interface before the owner picks. Then walk the decisions with the owner: the constraints, the shape of the deep module, what sits behind its seam, and which tests stay.

- A new name for a deep module becomes a glossary term.
- The owner can reject a chance for a reason that a later review needs. Then offer a decision record, so that the next review does not propose the chance again.
