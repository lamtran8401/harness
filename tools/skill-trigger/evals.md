# Harness skill evaluations

Each skill has 3 prompts that must load it and 3 near-miss prompts that must load something else. A near miss passes when the skill does not load. A session that times out never passes. No prompt names a skill. For `challenge-idea`, `map-decisions`, a new map and a comparison, an offer in one line is as good as a load, because the agent waits for the owner's ok. The test counts only loads, so read the answer when it reports a miss. Run the part `draft-frame` in a workspace with one accepted `spec.md` in `tasks/in-progress/`, because with no spec the skill `spec` comes first.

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
| "I never know where new code goes in this repo" | "draw the flow of the checkout" | none |
| "ARCHITECTURE.md still names the folder that we deleted last week" | "add a module for returns" | `spec` |
| "this repo has no ARCHITECTURE.md, write one" | "write a README for the repo" | none |

## diagnosing-bugs

| Must load `diagnosing-bugs` | Near miss | Must load |
|---|---|---|
| "the export returns an empty file since this morning" | "add a CSV export of the orders" | `spec` |
| "the checkout page got slow since yesterday" | "find bugs in this diff" | `/code-review` |
| "this test fails only in CI" | "check your work before I read it" | `self-review` |

## domain-modeling

| Must load `domain-modeling` | Near miss | Must load |
|---|---|---|
| "the warehouse says shipment and the web shop says parcel, is that the same thing?" | "rename this variable to `total`" | none |
| "support counts a guest as a customer and finance does not" | "what does this function return?" | none |
| "we agreed to keep prices without tax everywhere, and changing that later costs a lot" | "for this task, sort the list by date" | none |

## codebase-design

| Must load `codebase-design` | Near miss | Must load |
|---|---|---|
| "each new payment method makes me touch eight files" | "clean up this diff" | `/simplify` |
| "four services will call this price module, what should its interface look like?" | "add a field `note` to the order" | none |
| "I can not test the discount logic without a database" | "where do we compute the refund?" | none |

## research-method

| Must load `research-method` | Near miss | Must load |
|---|---|---|
| "does the bank API pay two times when we send the same key again?" | "which function sends the email here?" | none |
| "which library should we use to write Excel files?" | "update the version in package.json" | none |
| "can Postgres skip the rows that another worker has locked?" | "write the pull request text" | none |

## challenge-idea

| Must load `challenge-idea` | Near miss | Must load |
|---|---|---|
| "I am thinking about pre-orders, but I am not sure that it is a good idea" | "let customers return an order within 30 days" | `spec` |
| "what is weak in this plan?" | "find bugs in this diff" | `/code-review` |
| "should we let shops set their own prices? tell me what I forget" | "fix the typo on the checkout button" | none: a change without a frame |

## map-decisions

| Must load `map-decisions` | Near miss | Must load |
|---|---|---|
| "we want to leave the old monolith, and nobody knows where to start" | "split this long function" | none |
| "the shop must work in three countries next year" | "add the currency to the invoice" | none |
| "I need a plan for the move to another warehouse system" | "a long story: a customer cancels an item, sees the refund and gets an email" | `spec` |
