---
name: domain-modeling
description: Keeps one language for the domain in docs/glossary.md and records decisions that are hard to undo in docs/adr/. Use when a talk turns on what a domain term means, when two words seem to name one thing, or when the owner says "add to the glossary", "record this decision" or "write an ADR".
---

# Domain modeling

Goal: the owner, the code and each agent use one word for each domain concept, and each decision that is hard to undo has a short record of why. The glossary follows the idea of a shared domain language from Eric Evans, "Domain-Driven Design"; the record follows the decision records of Michael Nygard.

## Files

| File | Holds |
|---|---|
| `docs/glossary.md` | the terms of the domain of the workspace, in the shape of `assets/glossary-template.md` |
| `docs/adr/<nnnn>-<slug>.md` | one decision each, in the shape of `assets/adr-template.md`, with the next free number |

Create `docs/glossary.md` with the first term that the owner settles. Keep one glossary in the workspace, not in each repo, because one domain spans its repos.

## During a talk

- When the owner uses a term in another sense than the glossary, say so at once, with both senses, and ask which one holds.
- When one word can name two concepts, such as "account" for a customer and for a login, propose one term for each.
- Test a relation between concepts with a concrete case at its edge: "can an order be cancelled after one item has shipped?"
- When the owner states how a thing works, check the code. Name each place where the code says otherwise.
- Write a settled term into the glossary at once, not at the end.

## A decision record

Offer a record only when all three hold: the decision is expensive to undo, a later reader would ask why, and a real alternative was rejected. When a later decision replaces it, set `status: superseded`, name the new record, and never delete the old one.

## Gotchas

- The glossary holds what a term means in the domain, never how the code does it. A timeout, a cache or a retry is not a domain term.
- When your output names a domain concept that the glossary lacks, name the gap instead of a new word of your own.
- When your output goes against a record, say so and name the record.
