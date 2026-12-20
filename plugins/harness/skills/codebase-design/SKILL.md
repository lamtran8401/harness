---
name: codebase-design
description: Designs the interface of a module so that much behaviour sits behind little surface, and scans an area for weak design. Use when the owner wants to design or improve a module interface, decide where a seam goes, make code easier to test, asks "where is the design weak", or wants an architecture review of an area.
---

# Codebase design

Goal: modules whose interface is small next to what they do, so that a caller learns little, a change stays in one place, and a test goes through the interface only. The idea of the deep module comes from John Ousterhout, "A Philosophy of Software Design"; the seam comes from Michael Feathers, "Working Effectively with Legacy Code".

## Terms

| Term | Meaning here |
|---|---|
| module | a function, a class or a package: anything with an interface and an implementation |
| interface | all that a caller must know: the types, the order of calls, the errors, the invariants and the config |
| deep | much behaviour for each part of the interface; a shallow module is nearly as large as its interface |
| seam | the place where the interface sits and where a test watches the behaviour |
| adapter | the code that fills an interface at a seam, such as a Postgres repository or an in-memory fake |

## Design a module

- Name each caller and what it needs. Start from the smallest interface that serves all of them.
- Remove the module in your head. When its logic would spread into many callers, it earns its place; when nothing would change, it only passes calls through.
- Take dependencies as parameters, never build them inside. Return a result; never change an object of the caller.
- Add a seam only where something varies. One adapter is a guess; a second one, such as a test fake, makes the seam real.
- For an interface that matters, compare two or more shapes before you choose: `references/design-it-twice.md`.
- For a cluster of shallow modules to merge, `references/dependencies.md` says how each kind of dependency is tested after the merge.
- A name for a new deep module is a domain term: add it to the glossary with the skill `domain-modeling`.

## Scan an area

- Take the area or the pain that the owner names, else the files that change most in `git log`.
- Start a helper agent in a fresh context that only reads. It lists each shallow interface, each leaking seam, each part that is hard to test, and each concept spread across many small files. It also checks the files against the rules in `~/.claude/rules/harness/code/` including their Defects part, grouped by rule with a count.
- Write the result as `plan.md` of an architecture item: the standards first, then each chance with its files, its gain and its strength (strong, worth a look, speculative), and the chance to take first.
- Propose no interface before the owner picks a chance. A chance that the owner rejects for a lasting reason gets a decision record, so that the next scan does not raise it again.

## Gotchas

- A test that must reach past the interface shows a module of the wrong shape, not a test to force through.
- A break that many files share is a case for a lint rule or a shared helper, not for many small fixes.
- The scan only reads. Each fix goes through the build of a later item.
