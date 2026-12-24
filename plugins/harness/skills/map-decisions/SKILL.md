---
name: map-decisions
description: Turns work that is too big for one session into a map of decisions, and ends with a list of flows. Use when nobody can say yet which flows the work has, because one open decision hangs on another, such as a move to another platform. Offer it in one line and start on the owner's ok. Not for a long story whose parts are clear, which the spec splits.
---

# Map the decisions

Some work is too big to frame at once, because the owner cannot see yet what the end looks like. This skill settles the open decisions one at a time. It writes no code of the product.

Unless the owner asked for it, offer it first in one line, with the decision that the rest hangs on. Start on their ok.

Goal: a `tasks/in-progress/<task>/map.md` with no open decision, and a list of flows that can each get a frame.

## The map

The map has the shape of `assets/map-template.md` of this skill.

- **Destination:** what is true when the work is done. Settle it first, because it fixes the scope.
- **Decisions so far:** each settled decision in one line, with its reason.
- **Open decisions:** each with its type and the decisions that block it.
- **Not clear yet:** a question that you cannot state sharply. It becomes a decision when you can.
- **Flows:** the main flows that the settled decisions name, in the order to build them. The first one crosses each layer, so that something runs early.
- **Out of scope:** work beyond the destination, with the reason.

Refer to a decision by its name, never by its number alone.

## Decision types

| Type | How it resolves |
|---|---|
| Fact | Read the code or the primary source, and write the answer with its source. For a choice between options, use the skill `harness:research-method`. |
| Prototype | A throwaway prototype shows how a thing looks or behaves. The owner judges it, and it is deleted. |
| Question | The owner answers. Never answer for the owner. |
| Access | Something must happen first, such as access to a system. |

## A session

- To start a map: settle the destination with the owner, then ask across the whole work before you go deep. Write the decisions that you can state, and the rest in "Not clear yet".
- To continue: take the decision that the owner names, else the first one that nothing blocks. Resolve it, move it to "Decisions so far", and state the decisions that the answer opened.
- Resolve one question of the owner in each session, unless the owner wants more. Facts have no such limit.

## The end

When no decision is open, show the list of flows and stop. The owner picks the first flow. Then the skill `harness:spec` writes its spec and `harness:draft-frame` its frame, in a `tasks/in-progress/<flow>/` of its own. Draft no frame for a later flow before the first one works, because the first one changes what you know.
