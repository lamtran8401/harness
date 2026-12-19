# Harness skill evaluations

Each skill has 3 prompts that must load it and 3 near-miss prompts that must load something else. The descriptions of the plugin skills are written against this table. A near miss passes when the skill does not load. The skills `ticket` and `pr` belong to a workspace, so their prompts live there.

The neighbours come from the skill listing of the workspace on 2026-12-09:

| Neighbour | What it does |
|---|---|
| `twg`, `twg-jira` | Read and search Jira and Confluence |
| `anthropic-skills:docs` | A shared document on claude.ai |
| `grill-me` | Questions to stress-test an idea |
| `codebase-design` | The deep-module vocabulary for one module |
| `researcher` agent | Facts from primary sources, saved as Markdown |
| `/code-review`, `/review` | Bugs in a diff |
| `/simplify` | Clean-up of a diff |
| plan mode | A permission mode for read-only planning |

## spec

| Must load `spec` | Near miss | Must load |
|---|---|---|
| "write the spec of SHOP-47" | "write a proposal doc for the BA" | `anthropic-skills:docs` |
| "spec this" | "frame this ticket" | none |
| "turn the ticket and my answers into acceptance criteria" | "plan how to build it" | `plan` |

## plan

| Must load `plan` | Near miss | Must load |
|---|---|---|
| "plan it" | "write the spec first" | `spec` |
| "how do we build SHOP-47" | "implement slice 2" | `build` |
| "cut this into slices with proofs" | "map this big migration effort" | `wayfinder` |

## build

| Must load `build` | Near miss | Must load |
|---|---|---|
| "implement slice 2" | "spec this ticket" | `spec` |
| "build it test first" | "check my work" | `check-spec` |
| "fix the checkout label as the plan says" | "fix the checkout label, yolo" | `yolo` |

## check-spec

| Must load `check-spec` | Near miss | Must load |
|---|---|---|
| "check my work against the spec" | "find bugs in this diff" | `/code-review` |
| "does the change meet the criteria" | "clean up this diff" | `/simplify` |
| "check it before the PR" | "review PR 42 of the team" | `/code-review` |

## handoff

| Must load `handoff` | Near miss | Must load |
|---|---|---|
| "hand off" | "write the progress of slice 2" | `build` |
| "wrap up for the next session" | "write a status doc for the team" | `anthropic-skills:docs` |
| "save where we are before compaction" | "pull SHOP-47" | `ticket` |

## yolo

| Must load `yolo` | Near miss | Must load |
|---|---|---|
| "fix the checkout label, yolo" | "run it through" | none of ours: ask or work as usual |
| "yolo SHOP-47" | "do it end to end" | none of ours: ask or work as usual |
| "yolo the rest of the plan" | "implement the rest of the plan" | `build` |

## wayfinder

| Must load `wayfinder` | Near miss | Must load |
|---|---|---|
| "map this big effort" | "grill me on the migration" | `grill-me` |
| "the billing migration is too big for one session; chart the decisions" | "plan it" | `plan` |
| "take the next open decision of the map" | "research how the legacy system stores stops" | `researcher` agent |

## improve-codebase-architecture

| Must load `improve-codebase-architecture` | Near miss | Must load |
|---|---|---|
| "where is the design weak in the cart module" | "design the interface of the checkout module" | `codebase-design` |
| "review the architecture of the storefront" | "find bugs in this diff" | `/code-review` |
| "scan the sync service against our code standards" | "clean up this diff" | `/simplify` |
