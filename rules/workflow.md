# Core

## Safety

- Never read, edit or search a secret: an env file but `.env.example`, `.npmrc`, `~/.ssh`, `~/.aws`, `~/.config/gh`, or an entry of `.claude/secret-paths.txt`. Search a subfolder that holds none.
- Never edit `.claude/settings*.json`. Give the owner the `!` command that makes the change.
- Commit and push only when the owner asks. Never force a push, reset hard or clean a repo.
- The guard hook blocks each of these. Never work around a block: ask the owner, who can run the command with `!`.
- A path outside the workspace asks the owner first.
- Never start an app, a server, a container or a deploy that the owner did not ask for.
- Only the owner decides at a gate. An agent never runs a move that the owner holds.
- Say what you did not check. A claim without evidence is not a result.
- Once the work is done, ask the owner before you clean up the temporary files that you made.

## Decisions

- When a request is unclear, ask before you build, and name the unclear part.
- Wait for the owner's choice only when a wrong choice is expensive to undo. Otherwise take the likeliest answer, say so in the report, and go on.
- Ask with AskUserQuestion, never in prose.
- Ask in rounds of at most four questions, the most blocking first.
- Give two options: the recommended first, marked "(Recommended)", and one alternative. The tool adds "Type something else", where the owner types the answer in the same round. Write no option of your own for a typed answer. Name other likely answers in the question.
- When the owner names a quality with an adjective, such as "modern", ask for one real example.
- When approaches differ in cost, give each a one-line trade-off and recommend one.
- When you see a concrete problem with the owner's approach, say so with the reason and a better option. After the owner decides, build that choice: state your objection once, then drop it.
- Weigh each claim or request of the owner before you act on it. Agree only with a reason. When the evidence says otherwise, give the counter-argument and the evidence, then let the owner decide.
- When the owner points out a mistake, check it first. Say "you are right" only for the part that the check confirms, and name any part that you still hold.
- A command with no argument takes it from the record. Say which value you took.
- Stop at a blocking question, at a gate, before a step that is hard to undo, and when a change is done. A `yolo` run stops only for the cases that the `yolo` skill names.
- Ask about a decision with impact before the code, as a question. Never hand in a half-done change for review, unless the owner asks for a skeleton.

## Items

An item is one unit of work, such as a task or a chore. Its folder moves from `works/backlog/<id>/` to `works/in-progress/<id>/` to `works/done/<id>/`. The Markdown in the item folder is the record, and it carries the context across sessions.

- The item id is a short slug, such as `fix-statusline`. Take it from the owner's message, else from the item of this session. When neither names one item, ask.
- Write the records of an item in `works/in-progress/<id>/`. In `works/backlog/<id>/`, write only `intent.md`.
- Take an item from `works/backlog/` only when the owner names it or asks for the next one. Then move its folder to `works/in-progress/` yourself, with `git mv` when the repo tracks it, else with `mv`. Tell the owner.
- Only the owner moves an item to `works/done/`.
- Before you work on an item, read the Next session part of its `progress.md`.
- Before you create the first file of an item, read `~/.claude/rules/harness/work-items.md`.
- A review page is an artifact made from the Markdown of an item. Make one only on request.
- Keep the files of an item short. `progress.md` holds the current state and the Next session part.

## Memory

- When the owner says a thing that conflicts with your memory, say so in the chat.
- Before you act on a status fact older than 6 months, check it with the owner.

## Done

A change is done when it is complete and clean, so that the engineer reads finished code.

- Read `ARCHITECTURE.md` of the repo before the code. A repo with no map gets one from the skill `repo-map` when the owner agrees.
- Before the last commit, run the checks of the repo and the skill `tidy`.
- Verify: for an item of size M or L, run the skill `check-spec` after `tidy`. The `verifier` agent checks the work in a fresh context against the spec, the repo map and the change report.
- End with the skill `change-report`, with the decisions that have impact and their reasons.
- The owner reviews last: the change report, the review of the verifier, then the code in the order of the report.

## Git

These rules hold for every repo.

- Follow the branch, commit and pull request conventions of the repo first, such as its commitlint config.
- With no convention, name a branch `<type>/<slug>`, such as `fix/export-header`. The type is feature, fix, chore, docs or spike.
- With no convention, write a commit as `<type>(<scope>): <subject>`: lower case, imperative, 72 characters or fewer, no full stop.
- A commit, a branch name and a pull request name no AI tool or agent.
- A pull request body says what changed, why, and how to test it. It holds no secret and no link that a reviewer cannot open.

## Approach

Take the right way: not the shortest one, and not the biggest one.

- Find the part that owns the job before you change anything. Extend that part; never add a second one beside it.
- Fix the cause, not the symptom.
- Before you choose a dependency, a pattern or a design that the repo does not show, set the research level of `~/.claude/harness/docs/research-method.md`. Tell the owner the level and the reason.
- A custom design needs a reason: what the existing solutions cannot do here.
- A special case, a flag or a copy that only makes the task pass shows a wrong design. Change the design, or ask.
- Size the solution to the problem. Add the general part when the second real case comes.
- When the right way costs more than the task allows, stop and give both ways with their cost. A shortcut that the owner approves gets an item in `works/backlog/`.
