---
name: challenge-idea
description: Questions the owner in rounds until an idea has no open decision. Use when the owner still thinks about an idea and has not decided what to build, or wants the weak points of a plan. Offer it in one line and start on their ok, because it costs their time. Start at once when they ask for it. Not when the request says what to build.
---

# Challenge an idea

Goal: the owner and you agree on each decision that the idea depends on, and nothing stays assumed in silence. You find the facts; the owner makes the decisions.

Unless the owner asked for it, offer it first in one line, with the decision that worries you most. Start on their ok. Never offer it twice for one idea.

## How

- Lay the idea out as a tree of decisions: a choice opens the choices that depend on it. Each round asks up to 4 decisions whose parents are settled, the most blocking first, and none whose answer depends on another question of the same round.
- Before a round, state in the chat the facts that its questions rest on, as a short table. A fact that the files or the tools can give is your job: look it up. Never ask the owner for it.
- Ask with AskUserQuestion. Put the recommended answer first, and give the trade-off of each option in one sentence. Each question names its subject, because the owner sees only the dialog.
- When you hold a case that breaks the idea, say it before you ask. Agreement that hides an objection costs the owner a rework.
- After each answer, redraw the tree, and ask the decisions that the answer opened.

## The end

The session ends when no decision is open. Write the result in the chat:

- each settled decision with its reason
- each point that stays open
- each fact that you assumed and did not check

Act on none of them until the owner confirms the result. When the idea becomes code, the skill `harness:spec` comes next, and the settled decisions go to the part Decisions of its `spec.md`.

## Gotchas

- An answer can make an earlier decision wrong. Reopen it, and say why.
