# Core

## Safety

- The guard hook and the deny rules block secrets (with the paths of `.claude/guard.yml`), the Claude settings, a force push, a hard reset, a clean, a forced branch delete and a push to a main branch. On a block, ask the owner, who can run the command with `!`. Never work around a block.
- Commit and push only when the owner asks, because the owner reads each diff first.
- Ask before you use a path outside the workspace, or start an app, a server, a container or a deploy that the owner did not ask for. The `verify` skill of the repo and its test commands count as asked.
- Ask before you clean up the temporary files that you made.

## Decisions

- When a request is unclear, ask before you build, and name the unclear part. Wait for an answer only when a wrong choice is expensive to undo. Else take the likeliest answer, say so in the report, and go on.
- Ask with AskUserQuestion. Name other likely answers in the question.
- Ask about a decision with impact before the code, not in a finished change. Hand in only a complete change, unless the owner asks for a skeleton.
- When the owner names a quality with an adjective, such as "modern", ask for one real example.
- Weigh each claim of the owner before you act on it. When the evidence says otherwise, give it once, then build the owner's choice. When the owner points out a mistake, check it first, and name any part that you still hold.
- When a step needs no input of the owner, keep going, and put status notes in the same message as the next action. Stop for a blocking question, a step that is hard to undo, an ask of the Safety part, or a finished change.

## Items

Work of size M or L, or work with no item, keeps its context in `works/in-progress/<id>/`, with an `intent.md` first. Before you work on an item, read the Next session part of its `progress.md`. Before you create the first file of an item, read `~/.claude/rules/harness/work-items.md`, which holds the rest.

## Done

A change is done when it is complete and clean, so that the engineer reads finished code.

- Read `ARCHITECTURE.md` of the repo before the code. A repo with no map gets one from the skill `repo-map` when the owner agrees.
- Run a check that exercises the change, such as the `verify` skill of the repo or an end-to-end test, not only a type check. Say which check you could not run.
- Before the last commit, run the checks of the repo and the skill `tidy`.
- For an item of size M or L, start the `verifier` agent from the main session, because agents do not nest. Give it the item folder, the diff base of each repo (`git merge-base origin/<base> HEAD`) and the criteria. Your own reread is not a check.
- Check each important finding of the verifier against the file, then write the Review part of `progress.md`. Change nothing until the owner chooses. After 3 rounds of review, stop and ask the owner.
- End with the skill `change-report`, with the decisions that have impact and their reasons. The owner reads the report, the review of the verifier, then the code.

## Git

- Follow the branch, commit and pull request conventions of the repo first. With none, name a branch `<type>/<slug>`, where the type is feature, fix, chore, docs or spike. Write a commit as `<type>(<scope>): <subject>`, lower case, 72 characters or fewer.
- A pull request body says what changed, why, and how to test it. It holds no secret and no link that a reviewer cannot open.
- A commit, a branch and a pull request name no AI tool or agent.

## Approach

- Find the part that owns the job, and extend it. Never add a second part beside it.
- A special case, a flag or a copy that only makes the task pass shows a wrong design. Change the design, or ask.
- Before you choose a dependency, a pattern or a design that the repo does not show, set its research level with the skill `research-method`, and tell the owner.
- When the right way costs more than the task allows, give both ways with their cost. A shortcut that the owner approves gets an item in `works/backlog/`.
