---
name: repo-map
description: Creates or updates `ARCHITECTURE.md`, the map that says where code goes in a repo and which checks the repo lacks. Use when a repo has no such map and work there needs a place for new code, when the map no longer fits the code, or when a part is added. Offer a new map in one line first, because it reads the whole repo. Not for a small change that has an example next to it.
---

# Repo map

Goal: an `ARCHITECTURE.md` that tells an agent where code goes before it writes any, so that new code fits the target from the start. The target is the best practice inside the base choices that the repo already made. A Next.js repo on the Pages Router gets a Pages Router target, never an App Router one.

Unless the owner asked for a map, offer a new one first in one line, and go on with the task in the meantime. An update needs no question.

## Create

1. Read the stack of the repo: the framework and its major version, the router, the data layer, the transport, the styling and the workspace layout. The detection part of each reference says which files to read.
2. Take the target from the reference that fits the stack, and only the variant that fits it. When a repo holds two variants, such as both Next.js routers, the one that holds most of the code is the target for new code. Name both in the Target table, the other one as a state that the owner keeps or migrates, and never fix it as a gap:

| Stack | Reference |
|---|---|
| NestJS | `references/nestjs.md` |
| Next.js | `references/nextjs.md` |
| another | none yet: propose a target from the docs of the framework, or use the skill `harness:research-method` |

3. Read the code: its parts, its shared code, and how the parts import each other. Each place where the code differs from the target goes to "Gaps to target", never into the target. The "Gaps to target" part of each reference lists the gaps to look for.
4. Compare the type check, the lint and the tests of the repo with `references/checks.md`. Write each missing check under "Missing checks", with what gets past without it. Change no config and add no package. The owner picks a check, and each pick is a change of its own.
5. Copy `assets/unchecked-rules.md` to `.claude/rules/unchecked.md` of the repo, and delete each line whose check is on, except a line marked "part". The agent holds the rest until the owner turns the check on. In a repo with no NestJS, delete that part. When no line is left, keep the file with the word "none", because an agent takes a missing file for a repo that nobody compared.
6. Copy `assets/architecture-template.md` to `ARCHITECTURE.md` at the root of the repo, and fill it.
7. Show it to the owner, who can change any line. Each target choice that the owner changes, or that leaves the reference, gets its reason in the Why column.

## Shape

- Hold what says where code goes and what the code does not show. Write no introduction and no list of the stack, because an agent reads both in the code.
- Keep it under 100 lines, so that an agent reads it in full. Group the missing checks that let the same kind of error through in one line.
- Use a table only for items that share fields, such as the parts. Use a short list for the rest, and a code block for the graph of imports.
- Name each part after the business capability that it holds, in the words of `docs/glossary.md`. With no glossary, use the words of the code, and list the missing file under "Gaps to target". The first term that the owner settles starts it.
- Name one main flow and one screen as the examples to follow. Take code that the owner likes, never the newest code. With none, write "none yet".
- Take the 5 to 8 rules of the Do and Do not table of the reference that this repo needs most. Give each rule its reason, and prefer "do not" for a rule that agents break.

## Gotchas

- A change of a base choice, such as the router, the ORM or a major version, is a migration. Name it to the owner as an option; never put it in the target.
- A target that the code does not show yet misleads an agent that reads the code. The gap list tells it which parts of today not to copy.

## The verify skill

A repo map names the `verify` skill of the repo, which runs the app as a user does. When the repo has none, offer to write it with the owner, as `references/verify-skill.md` says.

## Update

- A map with no part "Missing checks", or a repo with no `.claude/rules/unchecked.md`, gets it: do steps 4 and 5 once.
- A change that closes a gap removes its line. A change that turns on a check removes its line in the map, and in `.claude/rules/unchecked.md` when it is not marked "part". The first flow that the owner accepts replaces "none yet" in the examples. A change that adds a part updates the Parts table in the same commit.
- Replace a line that no longer holds. A map that is out of date misleads more than no map.
- When a line rests on a decision with impact, name its ADR by the workspace path `docs/adr/<file>` as text, because the repo can be cloned alone.
