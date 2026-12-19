# ADR Format

The place, the numbering and the front matter of a record are in the "Where the files live" part of `SKILL.md`. This file holds when a record is worth writing.

## Body

Under the front matter, the title and the `Scope:` line, a record has a `## Context` and a `## Decision` part. Each can be 1 to 3 sentences. The value is in recording *that* a decision was made and *why*, not in filling out sections.

## Optional sections

Only include these when they add genuine value. Most ADRs won't need them.

- **Considered Options**: only when the rejected alternatives are worth remembering
- **Consequences**: only when non-obvious downstream effects need to be called out

## When a decision changes

The code says _what_ the app does. A record adds _why_. When the code moves on from a record, write a new record for the new decision, and list the old approach in its Considered Options. Mark the old record as the "Where the files live" part of `SKILL.md` says.
