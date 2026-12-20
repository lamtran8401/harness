---
paths:
  - "works/**"
---
# Item files

## Where an item lives

- An item is one unit of work. Its folder moves from `works/backlog/<id>/` to `works/in-progress/<id>/` to `works/done/<id>/`.
- The id is a short slug, such as `fix-statusline`. Take it from the owner's message, else from the item of this session; when neither names one, ask.
- In `works/backlog/<id>/`, write only `intent.md`. Write the other records in `works/in-progress/<id>/`.
- Take an item from the backlog only when the owner names it or asks for the next one. Then move its folder to `works/in-progress/` yourself, with `git mv` when the repo tracks it, and tell the owner. Only the owner moves an item to `works/done/`.
- Work with no item gets a new `works/in-progress/<slug>/` with an `intent.md`.
- A review page is an artifact made from the Markdown of an item. Make one only on request.

## Files

An item folder holds at most five Markdown files, and the size of the item decides which. The files are the memory of the item across sessions, not drafts for review. Each file holds the current state: when a part changes, replace it.

## Size and kind

The first skill that touches an item writes `kind` and `size` in the front matter of `intent.md`, with the reason in one line, and tells the owner, who can change both.

| Size | When | Files |
|---|---|---|
| S | One area, one obvious change, a test can prove it, no open question | `intent.md`, `progress.md` |
| M | One or two areas, a few criteria, nothing hard to undo | the files of S, `spec.md`, `plan.md` |
| L | Several areas, a contract change, or a decision that is hard to undo | the files of M, and `map.md` while decisions are open |

- An item of size S has no spec and no plan; its criteria are the "Done when" lines of `intent.md`. When it needs more, change its size to M.
- A research or architecture item is size M or L. Its spec holds the question, and its plan holds the findings or the options, each with a source.
- Questions, guesses and findings have one home: the "Questions and guesses" part of `progress.md`.
- Pictures and files that the owner gives go in `attachments/`, and `intent.md` names each one. A long record, such as the tables of a trial, goes in `docs/references/<topic>.md`, and the item links it.
- A template below is a base: leave out a part that would stay empty, and add a part that the item needs. A folder made before these rules keeps its old files.

## intent.md

Our reading of the ask. Start each point with what happens in the real world, then why it matters, and only then the field or the table. Find the problem behind an ask that names a solution. Name the source of a fact from another system or item. The intent states no design.

```markdown
---
id: <slug>
kind: <feature, fix, chore, research or architecture>
size: <S, M or L>
---
# <id> · Intent

> In short: <the problem and the change, in 2 or 3 sentences>.

- **The ask:** <the words of the owner>
- **Files:** <each file of `attachments/`, or "none">
- **The problem:** <what happens today, and what goes wrong>
- **Who has it:** <each role, and what it sees or must do>
- **Done when:** <results that a user, a caller or QA can see>
- **Out of scope:** <what this item does not do>
- **Size:** <the reason, in one line>
```

## spec.md

The decisions of the owner and what must be true when the item is done. The skill `spec` holds the method.

```markdown
---
id: <id>
---
# <id> · Spec

> In short: <what changes for the user, or the question to answer, in 2 sentences>.

## Decisions of the owner

| Date | Decision | Reason |
|---|---|---|

## Acceptance criteria

- **<short name>:** <one behaviour that a user or a caller sees>. (<source>)

For research: the question, what is enough to decide, and how we judge the options.

## Out of scope

- <a thing that this item does not do>
```

## plan.md

How the code works today and how the work goes. The skill `plan` holds the method.

```markdown
---
id: <id>
approved: no
---
# <id> · Plan

> In short: <what the build changes, or the answer, in 2 or 3 sentences>.

## Today

- <how it works now> (`<file>:<line>`).

## Approach

| Decision | Why |
|---|---|

## Slices

| Slice | Work | Proof |
|---|---|---|

For research: findings or options, each with its source, and a recommendation.

## Not checked

- <what the plan leaves unchecked, and why>
```

## progress.md

The first file that a new session reads. It holds the current state, not a log: when a slice or a step is done, its record shrinks to a few lines, and the change report of the item replaces the records of its slices.

```markdown
# <id> · Progress

## Next session

Date: <yyyy-mm-dd>. Each claim was true on that date; check each branch before you act.

| Repo | Branch | State |
|---|---|---|

Next step: <the next action, and what it waits for>.

## Done so far

- <slice or step, date>: <what changed for a user, in one line>.

## Questions and guesses

- Question, <topic>: <the open point>. Recommended: <answer>. Blocks: <yes or no>.
- Guess, <topic>: <the choice>, not <the alternative>. Impact: <low or high>.
- Finding, <topic>: <what you saw>. Action: <what you did>.

## Review

Round <n> · reviewed at <commit>

The review of the verifier: criteria and their state, findings with their tag, checks, and what it did not check. A later round keeps the earlier findings with their state: fixed, open or dropped.
```

## map.md

Only for an item of size L while decisions are open. The skill `wayfinder` holds the method.

```markdown
# <id> · Map

## Destination

<what the end of this map looks like>

## Decisions so far

- **<decision>:** <the answer in one line>.

## Open decisions

### <decision>

Type: <research, prototype, questions or task>. Blocked by: <names, or "none">.

<the question, and later the answer with its evidence>
```
