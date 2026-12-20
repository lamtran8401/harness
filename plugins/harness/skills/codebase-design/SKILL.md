---
name: codebase-design
description: Designs deep modules and finds where an area's design is weak - shallow interfaces, leaking seams, breaks of the code standards - with a shared vocabulary. Use when the owner wants to design or improve a module's interface, decide where a seam goes, scan an area, asks "where is the design weak", or wants an architecture review.
---

# Codebase design

A deep module puts much behaviour behind a small interface, at a clean seam, and its tests go through that interface. Callers gain leverage, maintainers gain locality, and the code is easy to test.

## Words

Use these words exactly, so that a design talk stays clear:

- **Module:** anything with an interface and an implementation: a function, a class, a package.
- **Interface:** all that a caller must know: the types, and also the invariants, the order of calls, the errors and the config.
- **Depth:** behaviour behind each unit of interface. A shallow module has an interface nearly as large as its code.
- **Seam:** the place where an interface lives, and where a test can observe behaviour. Not "boundary".
- **Adapter:** the code that fills an interface at a seam, such as a Postgres repository or an in-memory fake.
- **Leverage:** what a caller gets from depth. **Locality:** a change, a bug or a test stays in one place.

## Principles

- The deletion test: delete the module in your head. When its complexity comes back in many callers, it earns its place. When it only vanishes, it was a pass-through.
- The interface is the test surface. A test that must reach past the interface shows a module of the wrong shape.
- One adapter is a guess at a seam; two adapters make a real one. Add a seam only where something varies.
- Accept a dependency, do not create it inside. Return a result, do not change a caller's object.

## Design a module

1. Name the callers and what each needs. Draft the smallest interface that serves them.
2. For an interface that matters, design it twice or more in different shapes, and compare them on depth, locality and seam: see [DESIGN-IT-TWICE.md](DESIGN-IT-TWICE.md).
3. To deepen a cluster of modules with their dependencies, see [DEEPENING.md](DEEPENING.md).
4. A new name for a deep module becomes a glossary term (skill `domain-modeling`).

## Scan an area

1. Scope: take the module, the area or the pain point that the owner names. Else read `git log --oneline` for the files that change often.
2. Start a helper agent in a fresh context that only reads. It returns each shallow interface, each leaking seam, what is hard to test, and each concept that sends the reader across many small modules, each with its files.
3. The helper also checks the files against the rules `code-style` and `security` in `~/.claude/rules/harness/code/`, and the Defects list of `~/.claude/harness/docs/review.md`. Group the breaks by rule, worst first, with a count, so that the owner sees the pattern. A break that many files share is a case for a lint rule or a shared helper.
4. Write the result as `plan.md` of an architecture item, as `~/.claude/rules/harness/work-items.md` says. Put the standards scan first, then each deepening chance with its files, the change in plain words, its gain and its strength: strong, worth exploring or speculative. End with the chance to take first, and why.
5. Ask the owner which chance to explore. Propose no interface before the owner picks. A chance that the owner rejects for a lasting reason gets a decision record, so that the next scan does not propose it again.

The scan reads only. Each fix goes through the build of a later item.
