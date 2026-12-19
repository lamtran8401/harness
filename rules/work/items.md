---
paths:
  - "works/**"
  - "todo/**"
  - "archived/**"
---
# Item files

An item folder holds at most six Markdown files, and the size of the item decides which. This file is the base template of each one.

## Size and kind

The first skill that touches an item writes `kind` and `size` in the front matter of `intent.md`, and tells the owner. Its Size line gives the reason in one line, and the owner can change both.

| Size | When | Files |
|---|---|---|
| S | One area, one obvious change, a test can prove it, and no open question | `ticket.md`, `intent.md`, `progress.md` |
| M | One or two areas, a few criteria, and nothing hard to undo | `ticket.md`, `intent.md`, `spec.md`, `plan.md`, `progress.md` |
| L | Several areas, a contract change, or a decision that is hard to undo | The files of M, and `map.md` when decisions are open |

| Kind | `spec.md` holds | `plan.md` holds | Templates |
|---|---|---|---|
| feature, fix, chore | The criteria | The slices, each with its proof | "spec.md" and "plan.md" |
| research, architecture | The question, and what is enough to decide | The findings or the options, each with its source | "spec.md for research and architecture" and "plan.md for research and architecture" |

- An item of size S has no spec and no plan. Its criteria are the acceptance criteria of `ticket.md` and the "Done when" lines of `intent.md`. When it needs a spec or a plan, change its size to M.
- A research or architecture item is size M or L.
- Questions, guesses and findings of an item have one home: the "Questions and guesses" part of `progress.md`. A detail of the spec names the topic of its question or guess.

## Content of intent.md

The skills `spec` and `plan` hold the method of `spec.md` and `plan.md`.

- Start each point with what happens in the real world, such as a user who saves a row. Then say why the business needs it. Only then name the field or the table.
- A ticket can name a solution in place of a problem. Find the problem behind it, and say when the named solution does not solve it.
- A fact of a legacy system or of another ticket needs its source, such as a page or a ticket key. When a real-world reason is your reading, say so.
- The intent states no design. When it shows that the size is wrong, change the size and tell the owner.

## Rules

- A template is a base. Leave out a part that would stay empty, and add a part that the item needs.
- An item folder holds no other Markdown file. A note, a review, a handoff or a decision is a part of one of these files.
- Pictures and files from the ticket go in `attachments/`. Scripts and scratch work go in `.temp/<id>/`.
- Each file states the current state. When a part changes, replace it.
- A folder made before these rules can hold other files, such as `handoff.md` or `review.md`. Keep them, write the next handoff or review in the old file, and tell the owner.

## ticket.md

A copy of the Jira ticket, and nothing of ours. A re-pull replaces it whole. Work with no Jira ticket has no `ticket.md`.

```markdown
# <KEY> <title>

- Type: <type>. Status: <status>. Priority: <priority>. Points: <points>.
- Parent: <key> <title>. Sprint: <sprint>. Fix version: <version>.
- Sub-tasks: <key> <title>, <key> <title>.
- URL: <the address of the ticket>. Pulled: <yyyy-mm-dd>.

## Description

<the description as the ticket states it>

## Acceptance criteria

| Criterion | Given | When | Then |
|---|---|---|---|

## Sub-task descriptions

- <key> <title>: <the description, or "none">

## Other fields

<each other field of the ticket: its text, "Empty template" or "none">

## Comments and links

- <author>, <yyyy-mm-dd>: <comment>
- <link type>: <key> <title>

## Attachments

- `attachments/<file>`: <what it shows>
```

## intent.md

Our reading of the input, with the kind and the size of the item. For work with no Jira ticket, it also holds the words of the owner as the input.

```markdown
---
id: <KEY or slug>
kind: <feature, fix, chore, research or architecture>
size: <S, M or L>
---
# <id> · Intent

> In short: <the problem and the change, in 2 or 3 sentences of everyday words>.

- **The ask:** <only for work with no Jira ticket: the words of the owner>
- **The problem:** <what happens in the real world today, and what goes wrong>
- **Who has it:** <each role, and what the person sees or must do>
- **Done when:** <results that a user, a caller or QA can see>
- **Out of scope:** <what this item does not do, and the item that does it>
- **Size:** <the reason for the size, in one line>
```

## spec.md

```markdown
---
id: <id>
areas: [<area>, <area>]
---
# <id> · Spec

> In short: <what changes for the user, and what stays, in 2 sentences>.

## Decisions of the owner

| Date | Decision | Reason |
|---|---|---|

## Acceptance criteria

- [ADD] **<short name>:** <one behaviour that a user or a caller sees>. (<source>)

## Details

- **<topic>:** <a fact or a rule that the criteria need>. (<source>)

## Out of scope

- <a thing that this item does not do>
```

## plan.md

```markdown
---
id: <id>
approved: no
---
# <id> · Plan

> In short: <what the build changes, in each repo, in 2 or 3 sentences>.

## Today

- <how the code works now> (`<file>:<line>`).

## Approach

| Decision | Why |
|---|---|

## Slices

| Slice | Sub-task | Repo | Work | Proof | Hours |
|---|---|---|---|---|---|

### <slice name>

Files: `<file>`. Tests: `<test file>:<line>`: <what the test proves>.

## Not checked

- <what the plan leaves unchecked, and why>
```

## spec.md for research and architecture

```markdown
---
id: <id>
kind: <research or architecture>
---
# <id> · Spec

> In short: <the question and why it matters now, in 2 sentences>.

## Decisions of the owner

| Date | Decision | Reason |
|---|---|---|

## Question

<the one question that the item answers>

## Enough to decide

- <what the answer must show, such as a source, a number, a test or a prototype>

## Options to weigh

Architecture only.

| Option | What it is |
|---|---|

## How we judge

- <a measure that decides between the options, such as cost, risk, locality or how easy it is to test>

## Out of scope

- <a question that this item does not answer>
```

## plan.md for research and architecture

```markdown
---
id: <id>
approved: no
---
# <id> · Plan

> In short: <the answer or the recommended option, in 2 or 3 sentences>.

## Today

- <what is known now> (<source>).

## Approach

| Decision | Why |
|---|---|

## Findings

Research only. A long finding lives in `docs/references/<topic>.md`, and this table links it.

| Finding | Source |
|---|---|

## Options

Architecture only.

| Option | Gains | Costs | Risks |
|---|---|---|---|

## Recommendation

<the answer or the option to take, and why, measured by "How we judge" of the spec>

## Not checked

- <what the plan leaves unchecked, and why>
```

## progress.md

The log of the build, and the first file that a new session reads.

```markdown
# <id> · Progress

## Next session

Date: <yyyy-mm-dd>. Each claim was true on that date; check each branch and tree before you act.

| Repo | Branch | State |
|---|---|---|

Next step: <the next action, and what it waits for>.

## <slice name> (done <yyyy-mm-dd>, not committed)

Branch `<branch>` in `<repo>`.


- <what changed for a user or a caller>
- Change from the plan: <the change and its reason>.

| Check | Result |
|---|---|

## Questions and guesses

- Question, <topic>: <the open point>. Recommended: <answer>. Blocks: <yes or no>.
- Guess, <topic>: <the choice>, not <the alternative>. Impact: <low or high>.
- Finding, <topic>: <what you saw>. Action: <what you did>.

## Review

Date: <yyyy-mm-dd>. Diff base: <base>.

| Criterion | State | Evidence |
|---|---|---|

| Tag | Where | Problem | Fix |
|---|---|---|---|

| Check | Result |
|---|---|

Not checked: <what the review did not check, and why>.

## Findings for later

- <a case for a later item>: <what was seen>. Owner: <item key or "not known">.
```

## map.md

Only for an item of size L with open decisions.

```markdown
# <id> · Map

## Destination

<what the end of this map looks like>

## Decisions so far

- **<decision name>:** <the answer in one line>.

## Open decisions

### <decision name>

Type: <research, prototype, questions or task>. Blocked by: <names, or "none">. Taken: <yyyy-mm-dd, or empty>.

<the question, and later the answer with its evidence>

## Not yet specified

- <a question that is coming but that you cannot state sharply yet>

## Out of scope

- <work beyond the destination>: <why>
```
