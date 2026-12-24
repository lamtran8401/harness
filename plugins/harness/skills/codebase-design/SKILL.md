---
name: codebase-design
description: Designs the interface of a module so that much behaviour sits behind little surface, or finds weak design in an area. Use when code is hard to change, to test or to call, when one change touches many files, or when several callers will share a new module. Not for the steps of one flow, which the frame shows.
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
- When a new deep module names a domain concept, use the term of `docs/glossary.md`, and ask the owner for one when it is missing.

The result is code, not a document: the types and the signatures of the interface. The skill `harness:draft-frame` puts them in the frame.

## Scan an area

To find where the design of an area is weak, read `references/scan.md`.

## Gotchas

- A test that must reach past the interface shows a module of the wrong shape, not a test to force through.
