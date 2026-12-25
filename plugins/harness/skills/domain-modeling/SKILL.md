---
name: domain-modeling
description: Settles what a word of the business means in `docs/glossary.md`, and records a decision that is hard to undo in `docs/adr/`. Use when one word means two things, two words mean one thing, or a business concept has no word yet, and when such a decision is made. Not for the name of a function, and not for a decision that holds for one task only.
---

# Domain modeling

Goal: the owner, the code and each agent use one word for each domain concept, and each decision that is hard to undo has a short record of why. The glossary follows the idea of a shared domain language from Eric Evans, "Domain-Driven Design"; the record follows the decision records of Michael Nygard.

## Files

| File | Holds |
|---|---|
| `docs/glossary.md` | the terms of the domain of the repo, in the shape of `assets/glossary-template.md` |
| `docs/adr/<nnnn>-<slug>.md` | one decision each, in the shape of `assets/adr-template.md`, with the next free number |

Create `docs/glossary.md` in the repo with the first term that the owner settles. When a frontend and a backend repo share a domain, the backend repo owns the glossary, and `ARCHITECTURE.md` of the frontend links to it.

## During a talk

- When the owner uses a term in another sense than the glossary, say so at once, with both senses, and ask which one holds.
- Ask about a term only when the work depends on it. Else propose the term in the spec or the frame, and go on.
- When one word can name two concepts, such as "account" for a customer and for a login, propose one term for each.
- When two actors see one moment in another way, such as an expired basket for the system and an abandoned one for the shop, keep both terms, each with its actor.
- Test a relation between concepts with a concrete case at its edge: "can an order be cancelled after one item has shipped?"
- When the owner states how a thing works, check the code. Name each place where the code says otherwise.
- Write a settled term into the glossary at once, not at the end. Then use it in the types of the frame.

## A decision record

Offer a record only when all three hold: the decision is expensive to undo, a later reader would ask why, and a real alternative was rejected. When a later decision replaces it, set `status: superseded`, name the new record, and never delete the old one.

## Gotchas

- The glossary holds what a term means in the domain, never how the code does it. A timeout, a cache or a retry is not a domain term.
- When your output names a domain concept that the glossary lacks, name the gap instead of a new word of your own.
- When your output goes against a record, say so and name the record.
