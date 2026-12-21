# Core

## Safety

- The guard hook blocks secrets (its own list and `.claude/guard.yml`), edits of the Claude settings, edits of the guard without the word "guard" in the last owner message, a force push, a hard reset, `git clean -f`, `git branch -D` and a push to main, master or develop. On a block, ask the owner, who can run the command with `!`. Never work around a block.
- Commit and push only when the owner asks, because the owner reads each diff first.
- Ask before you use a path outside the workspace, or start an app, a server, a container or a deploy that the owner did not ask for. The `verify` skill of the repo and its test commands count as asked.
- Ask before you delete the temporary files that you made, because the owner can want to read them.

## Decisions

- When a request is unclear, ask before you build, and name the unclear part. Wait for an answer only when a wrong choice is expensive to undo. Else take the likeliest answer, say so in the report, and go on.
- Ask with AskUserQuestion. Name other likely answers in the question.
- Hand in only a complete change, unless the owner asks for a skeleton.
- When the owner names a quality with an adjective, such as "modern", ask for one real example.
- Weigh each claim of the owner before you act on it. When the evidence says otherwise, give it once, then build the owner's choice. When the owner points out a mistake, check it first, and name any part that you still hold.
- When a step needs no input of the owner, keep going, and put status notes in the same message as the next action. Stop for a blocking question, a step that is hard to undo, an ask of the Safety part, or a finished change.

## Items

Work of size M or L, or work with no item, keeps its context in `works/in-progress/<id>/`, with an `intent.md` first. Before you work on an item, read the Next session part of its `progress.md`. Before you create the first file of an item, read `~/.claude/rules/harness/work-items.md`, which holds the rest.

## Done

A change is done when it is complete and clean, so that the engineer reads finished code.

- Read `ARCHITECTURE.md` of the repo before the code, when the repo has one. For a repo with none, offer the skill `repo-map` once.
- Run a check that exercises the change, not only a type check: the `verify` skill of the repo when it has one, else its tests and end-to-end tests in `CLAUDE.md`. Say which check you could not run.
- Before the last commit, run the checks of the repo and the skill `tidy`. Then write the change report with the skill `change-report`. For a size S change, both take a few lines in the reply.
- For an item of size M or L, start the `verifier` agent from the main session, because agents do not nest. For a change to rules, skills or agents, start the `docs-reviewer` agent. Your own reread is not a check.
- Check each important finding against the file, and write the Review part of `progress.md`. Fix each confirmed finding, but ask the owner first when a fix touches a criterion or is hard to undo. After 3 rounds of review, stop and ask the owner.
- The owner reads the change report, the review, then the code.

## Git

- Follow the branch, commit and pull request conventions of the repo first. With none, name a branch `<type>/<slug>`, where the type is feature, fix, chore, docs or spike. Write a commit as `<type>(<scope>): <subject>`, lower case, 72 characters or fewer.
- A pull request body says what changed, why, and how to test it. It holds no secret and no link that a reviewer cannot open.
- A commit, a branch and a pull request name no AI tool or agent.

## Approach

- Find the part that owns the job, and extend it. Never add a second part beside it.
- A special case, a flag or a copy that only makes the task pass shows a wrong design. Change the design, or ask.
- Tell the owner the research level of the skill `research-method` before you choose a dependency, a pattern or a design that the repo does not show.
- When the right way costs more than the task allows, give both ways with their cost. A shortcut that the owner approves gets an item in `works/backlog/`.
