# Harness skill evaluations

Each skill has 3 prompts that must load it and 3 near-miss prompts that must load something else. The descriptions of the plugin skills are written against this table. A near miss passes when the skill does not load.

The neighbours come from the skill listing of the workspace on 2026-12-20:

| Neighbour | What it does |
|---|---|
| `anthropic-skills:docs` | A shared document on claude.ai |
| `researcher` agent | Facts from primary sources, saved as Markdown |
| `/code-review`, `/review` | Bugs in a diff |
| `/simplify` | Clean-up of a diff |
| plan mode | A permission mode for read-only planning |

## spec

| Must load `spec` | Near miss | Must load |
|---|---|---|
| "write the spec of the export feature" | "write a proposal doc to share with a friend" | `anthropic-skills:docs` |
| "spec this" | "frame this task" | none |
| "turn the intent and my answers into acceptance criteria" | "plan how to build it" | `plan` |

## plan

| Must load `plan` | Near miss | Must load |
|---|---|---|
| "plan it" | "write the spec first" | `spec` |
| "how do we build the export feature" | "implement slice 2" | `build` |
| "cut this into slices with proofs" | "map this big migration effort" | `wayfinder` |

## build

| Must load `build` | Near miss | Must load |
|---|---|---|
| "implement slice 2" | "spec this task" | `spec` |
| "build it test first" | "check my work" | none (the `verifier` agent) |
| "fix the checkout label as the plan says" | "fix the checkout label, yolo" | `yolo` |

## handoff

| Must load `handoff` | Near miss | Must load |
|---|---|---|
| "hand off" | "write the progress of slice 2" | `build` |
| "wrap up for the next session" | "write a status doc for the team" | `anthropic-skills:docs` |
| "save where we are before compaction" | "show the git log of this branch" | none |

## yolo

| Must load `yolo` | Near miss | Must load |
|---|---|---|
| "fix the checkout label, yolo" | "run it through" | none of ours: ask or work as usual |
| "yolo the export feature" | "do it end to end" | none of ours: ask or work as usual |
| "yolo the rest of the plan" | "implement the rest of the plan" | `build` |

## wayfinder

| Must load `wayfinder` | Near miss | Must load |
|---|---|---|
| "map this big effort" | "grill me on the migration" | `grill-me` |
| "the billing migration is too big for one session; chart the decisions" | "plan it" | `plan` |
| "take the next open decision of the map" | "research how the legacy system stores stops" | `researcher` agent |

## codebase-design

| Must load `codebase-design` | Near miss | Must load |
|---|---|---|
| "where is the design weak in the cart module" | "find bugs in this diff" | `/code-review` |
| "design the interface of the checkout module" | "clean up this diff" | `/simplify` |
| "scan the sync service against our code standards" | "map this repo" | `repo-map` |

## tidy

| Must load `tidy` | Near miss | Must load |
|---|---|---|
| "tidy what you touched before you commit" | "clean up this diff" | `/simplify` |
| "look for copies of the code you just added" | "find bugs in this diff" | `/code-review` |
| "check that the change left no copied fields" | "scan the whole repo for weak design" | `codebase-design` |

## change-report

| Must load `change-report` | Near miss | Must load |
|---|---|---|
| "how do I review this change" | "check my work against the spec" | none (the `verifier` agent) |
| "report what you changed and why" | "wrap up for the next session" | `handoff` |
| "list the decisions with impact in this change" | "record this decision as an ADR" | `domain-modeling` |

## repo-map

| Must load `repo-map` | Near miss | Must load |
|---|---|---|
| "map this repo" | "map this big migration effort" | `wayfinder` |
| "start the architecture map of this repo" | "design the interface of this module" | `codebase-design` |
| "this repo has no ARCHITECTURE.md, write one" | "write a README for the repo" | none |

## grill-me

| Must load `grill-me` | Near miss | Must load |
|---|---|---|
| "grill me on this plan" | "spec this task" | `spec` |
| "stress-test this idea before I build it" | "map this big effort" | `wayfinder` |
| "poke holes in this design" | "find bugs in this diff" | `/code-review` |

## diagnosing-bugs

| Must load `diagnosing-bugs` | Near miss | Must load |
|---|---|---|
| "debug this: the export returns an empty file" | "implement slice 2" | `build` |
| "the checkout page got slow since yesterday" | "find bugs in this diff" | `/code-review` |
| "diagnose why this test fails only in CI" | "tidy before the commit" | `tidy` |

## domain-modeling

| Must load `domain-modeling` | Near miss | Must load |
|---|---|---|
| "add 'shipment' to the glossary" | "list the decisions with impact in this change" | `change-report` |
| "record this decision as an ADR" | "grill me on this plan" | `grill-me` |
| "is an order the same thing as a cart here?" | "where is the design weak in the billing module" | `codebase-design` |

## research-method

| Must load `research-method` | Near miss | Must load |
|---|---|---|
| "which library should we use for job queues?" | "research how the legacy system stores stops" | none (the `researcher` agent) |
| "compare the options for auth before we choose" | "plan it" | `plan` |
| "is there a standard way to do rate limits in NestJS?" | "debug this rate limit error" | `diagnosing-bugs` |
