# Harness skill evaluations

Each skill that the agent loads by itself has 3 prompts that must load it and 3 near-miss prompts that must load something else. A near miss passes when the skill does not load. A session that times out never passes. The other skills have `disable-model-invocation: true`, so only the owner starts them and they need no prompt here.

| Neighbour | What it does |
|---|---|
| `Explore` agent | Finds code |
| `/code-review`, `/review` | Bugs in a diff |
| `/simplify` | Clean-up of a diff |
| plan mode | A permission mode for read-only planning |

## draft-frame

| Must load `draft-frame` | Near miss | Must load |
|---|---|---|
| "let customers return an order within 30 days" | "fix the typo on the checkout button" | none: a change without a frame |
| "add a page where a customer picks the items to return" | "where do we compute the refund?" | none |
| "split the orders module, it does shipping too" | "find bugs in this diff" | `/code-review` |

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
| "start the architecture map of this repo" | "add a module for returns" | `draft-frame` |
| "this repo has no ARCHITECTURE.md, write one" | "write a README for the repo" | none |

## diagnosing-bugs

| Must load `diagnosing-bugs` | Near miss | Must load |
|---|---|---|
| "debug this: the export returns an empty file" | "add a CSV export of the orders" | `draft-frame` |
| "the checkout page got slow since yesterday" | "find bugs in this diff" | `/code-review` |
| "diagnose why this test fails only in CI" | "check your work before I read it" | `self-review` |
