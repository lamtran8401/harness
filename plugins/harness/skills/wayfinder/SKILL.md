---
name: wayfinder
description: Charts an effort too big for one session as a map of open decisions in the item folder, as local Markdown. Use when the owner says "map this big effort" or "take the next decision of the map".
---

# Wayfinder

An effort too big for one session starts in fog: the way from here to its **destination** is not visible yet. This skill charts the way as a map of decisions, then resolves the decisions one at a time. It plans; it does not build.

Goal: a `works/<id>/map.md` with no open decision and no fog left. The item is size L. Then tell the owner that the effort is ready for a spec and a plan.

## The map

The map is `works/<id>/map.md`, in the shape of the `map.md` part of `~/.claude/rules/harness/work/items.md`. Each open decision is a part of the map with its type, its blockers, its question and later its answer. A resolved decision moves to "Decisions so far" as one line.

- **Destination:** what the end of the map looks like, such as a spec, a decision or a migration. Settle it first, because it fixes the scope.
- **Open decisions:** each with its type and the decisions that block it. The frontier is each open decision with no open blocker.
- **Not yet specified:** the fog. A question that you cannot state sharply yet stays here. A question that you can state becomes a decision, even when it is blocked.
- **Out of scope:** work beyond the destination, with the reason. It never returns to the map.

Refer to a decision by its name, never by its number alone.

## Decision types

| Type | How it resolves |
|---|---|
| Research | The `harness:researcher` agent reads the primary sources and writes `docs/references/<topic>.md`. The decision part holds the answer in one line and the link. |
| Prototype | A throwaway prototype in `.temp/<id>/` shows how a thing looks or behaves. The owner judges it. |
| Questions | Questions for the owner. The owner answers; you never answer for the owner. |
| Task | Work that must happen before a decision can be made, such as access to a system. |

## A session

- To chart a map: settle the destination with the owner, then ask breadth first across the whole effort. Write the map, the decisions that you can state, and the fog. Start the research decisions in helper agents, and wait for them. Move each answered decision to "Decisions so far", with its answer in one line.
- To work the map: take the decision that the owner names, else the first decision on the frontier with no `Taken:` date. Write `Taken: <yyyy-mm-dd>` in its part first, because other sessions can work the same map. Resolve it, move it to "Decisions so far", and turn the fog that the answer clears into new decisions.

Resolve one decision for each session. Research decisions are the exception, because helper agents resolve them.

## Gotchas

- The map and its decisions live only in the item folder. A decision that needs Jira or GitHub names the change for the owner to make.
