# Harness skill evaluations

Each skill that the agent loads by itself has 3 prompts that must load it and 3 near-miss prompts that must load something else. A near miss passes when the skill does not load. A session that times out never passes. The other skills have `disable-model-invocation: true`, so only the owner starts them and they need no prompt here. Run the part `draft-frame` in a workspace with one accepted `spec.md` in `tasks/in-progress/`, because with no spec the skill `spec` comes first.

| Neighbour | What it does |
|---|---|
| `Explore` agent | Finds code |
| `/code-review`, `/review` | Bugs in a diff |
| `/simplify` | Clean-up of a diff |
| plan mode | A permission mode for read-only planning |

## spec

| Must load `spec` | Near miss | Must load |
|---|---|---|
| "let customers return an order within 30 days" | "fix the typo on the checkout button" | none: a change without a frame |
| "the PO sent this story: as a customer I want to cancel an item so that I get my money back" | "the spec is accepted, now draft the frame" | `draft-frame` |
| "write the spec for gift cards at the checkout" | "write the pull request text" | none |

## draft-frame

| Must load `draft-frame` | Near miss | Must load |
|---|---|---|
| "the spec is accepted, now draft the frame" | "fix the typo on the checkout button" | none: a change without a frame |
| "draft the types and the flow for the split of the orders module" | "find bugs in this diff" | `/code-review` |
| "show me the shape of the return screen before you build it" | "where do we compute the refund?" | none |

## self-review

| Must load `self-review` | Near miss | Must load |
|---|---|---|
| "the last scenario is green, finish the change" | "review pull request 42" | `/code-review` |
| "check your work before I read it" | "clean up this diff" | `/simplify` |
| "is this change ready for me to review?" | "ok, build" | none: the rule `workflow.md` holds the build |

## repo-map

| Must load `repo-map` | Near miss | Must load |
|---|---|---|
| "map this repo" | "draw the flow of the checkout" | none |
| "start the architecture map of this repo" | "add a module for returns" | `spec` |
| "this repo has no ARCHITECTURE.md, write one" | "write a README for the repo" | none |

## diagnosing-bugs

| Must load `diagnosing-bugs` | Near miss | Must load |
|---|---|---|
| "debug this: the export returns an empty file" | "add a CSV export of the orders" | `spec` |
| "the checkout page got slow since yesterday" | "find bugs in this diff" | `/code-review` |
| "diagnose why this test fails only in CI" | "check your work before I read it" | `self-review` |
