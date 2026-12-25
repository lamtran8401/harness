# Harness

You keep the intent and the responsibility, the agent does the work, the codebase remembers, and evidence makes the trust. The goal of this repo is a lower cost of review: fewer lines to read, lines that are easier to read, and fewer rounds of correction.

It is a thin layer of personal instructions for engineering with Claude Code, and not an agent framework. It holds rules for every workspace, a few guards that block unsafe calls, skills for actions that repeat, and three agents that work in a fresh context.

A workspace keeps only its own facts: its `CLAUDE.md`, its own rules and the skills that know its pull request shape.

## What each part is for

| Problem | Part | What it saves |
|---|---|---|
| A user story is unclear, and each reader sees something else | The skill `spec` rewrites it into a need, constraints, acceptance criteria with their source, and at most three questions | Rounds |
| The agent misreads the goal, and it shows only at the end | The skill `draft-frame`: the types, the main flow, the contract between repos and a screen that runs, in real code | Rounds |
| An error that the eye misses | Types, lint and tests in the product repo, which `repo-map` proposes | Lines |
| Code that is right and hard to read | The rule `code.md`: the main function is the list of what happens, in the words of the business, and an entity holds the rules about its own data | Difficulty |
| The agent marks its own work | The agent `verifier`, which sees only the spec and the code | Rounds |
| A long diff, and no sign of where to look | The review in the chat: what to read, what to skip, and what holds the skipped part | Lines |
| A new session knows nothing | `spec.md` in the task folder, and the code | Rounds |

## How the work goes

The shape of a change is the **frame**: the types, the main flow, the scenario names, and the entry point when the change adds or changes one, such as a route. The code below it is the **leaf**. The layers filter errors from the widest to the narrowest, and the owner reads last, where the fewest errors are left.

| Stage | Who | What happens |
|---|---|---|
| 1 Intent | Owner | States the goal, or gives the story of the PO |
| 2 Spec | Agent | The skill `spec` writes `tasks/in-progress/<task>/spec.md`. Each criterion names its source: the story, a person, the code, or `(proposed)` for a guess. It stops here only when an open question gives another frame |
| 3 Frame | Owner | The skill `draft-frame` writes the frame in the real files and stops. For a screen it adds a page with a fake API. The owner reads the spec and the frame once, together, edits them, then commits or says "ok, build" |
| 4 Leaf | Agent | Builds one scenario at a time under the frame, from a red test to a green one |
| 5 Check | Agent | The skill `self-review` runs the checks of the repo and names the test of each criterion. The tool `spec-check` compares them. The agent `verifier` checks the criteria first, then reads the code as the owner who maintains it. It compares the change with `ARCHITECTURE.md`, the ADRs and the code that exists, and each new name with the glossary, the code and the spec |
| 6 Review | Owner | Reads the review in the chat: the questions, the part "Read", and the part "Skip" with what holds each line. Then the owner gives feedback in one sentence, or says that the task is done |

A new field, a new case of a rule or a fix has an example in the code, so it needs no spec and no frame. A refactor gets a frame only when it moves, splits or merges a class or a module. The agent builds it at once, and the `verifier` does not run. `self-review` then makes the same tables.

Before a line goes to "Skip", the agent asks one question: when this is wrong in production, can it be taken back? Money, goods, access, a delete or a change of many records and a contract that another team uses always go to "Read", also when each test is green. A flow with a lock, a retry or two systems that must agree can also get a small formal model. The agent proposes it with the frame, as `plugins/harness/skills/draft-frame/references/model.md` says.

## One file for each task

`spec.md` holds all that git and the code cannot say: Need, Constraints, Acceptance criteria, Decisions, Order, Questions, Notes and the Original story. There is no plan file, no progress file and no review file. A plan answers three questions, and each has a better place: how it works is the frame, what goes to production first is the part Order, and the small steps are for the agent. Where the work stands comes from `git log`, from each `not written yet` and `it.todo` in the code, and from the criteria with no green test.

The owner reads `spec.md`, and a file with steps to do by hand, such as a migration. The agent can add a file for long content of another kind, such as research, with one line in Notes. It writes a `progress.md` only when the owner wants one.

A new business term goes to the glossary with the accepted frame. When the task is done, what stays true goes to the repo: who owns which data to `ARCHITECTURE.md`, a decision that is hard to undo to `docs/adr/`, and an error that a machine can catch to a check.

## Checks before instructions

An agent can forget an instruction, but it cannot pass a red check. So a rule that a type, a lint rule or a test can hold becomes a check in the product repo, and its message says the fix. `repo-map` compares a repo with the list in `plugins/harness/skills/repo-map/references/checks.md` and proposes what is missing. The owner picks.

| Rules | Where they live |
|---|---|
| What needs a reader who understands the code, such as the shape of the main function | `rules/code.md`, `rules/nestjs.md`, `rules/security.md` |
| What a check holds in full, such as "never spread a request body" | The check, in the product repo |
| The same, in a repo that has not turned the check on, and what a check sees only in part | `.claude/rules/unchecked.md` of that repo. A line goes when its check is on. With no such file, the agent holds the whole list |

Lint does not decide the structure, the flow or the names. The frame and the rule for the main function do that.

## What it holds

| Part | Path | Holds |
|---|---|---|
| Rules | `rules/` | `workflow.md` and `writing.md` load at the start of each session. `code.md` loads with a TypeScript file, `security.md` with a TypeScript or SQL file, and `nestjs.md` with a NestJS file. They hold only what no check can hold in full |
| Guard | `plugins/harness/hooks/` | `guard.mjs` checks a tool call before it runs. `secret-paths.mjs` knows the secrets and `guard.yml`, `search-excludes.mjs` what a search leaves out, `shell-words.mjs` splits a shell command, and `code-writes.mjs` finds the file that a script writes |
| Skills | `plugins/harness/skills/` | The agent chooses the skill by the situation, and the owner never has to name one. On a change with a frame: `spec`, `draft-frame`. On each change: `self-review`. When the work fits: `diagnosing-bugs`, `domain-modeling`, `codebase-design`, `research-method` for one question. The agent first offers these in one line and starts on the owner's ok, because they cost time or tokens: `challenge-idea`, `map-decisions`, a new `repo-map`, and a comparison with `research-method` |
| Agents | `plugins/harness/agents/` | `verifier` checks a change that has a frame, once, started by `self-review`. `researcher` reads primary sources and writes one file in `docs/references/`. `docs-reviewer` reviews instruction files and documents. It runs once when a change can break another file, such as a rename, and not for wording. The owner can call it at any time with `@agent-harness:docs-reviewer` |
| Config | `config/` | The recommended settings with their merge script, and a status line |
| Tools | `tools/` | `ste-check`, a checker for English text. `scaffold.sh`, which creates the folders and files of a workspace. `spec-check`, which compares the acceptance criteria of a `spec.md` with the test reports. `skill-trigger`, a test that a skill loads from its usual prompts. `replay`, a count of the past corrections that the verifier or the frame finds by itself |
| Docs | `docs/` | The research behind the rules `code.md` (`code-style-sources.md`) and `security.md` (`secure-coding-sources.md`) |

## Guard

The hook blocks each of these calls and tells the model to ask the owner. It checks the Read, Edit, Write, Grep, Bash and Monitor tools, and the code that a shell command feeds to an interpreter. The hook starts through `plugins/harness/hooks/run-guard.sh`, which runs the guard on bun 1.2.21 or later; `find-runtime.sh` finds bun even when it is not in `PATH`. Bun parses `.claude/guard.yml`. When the guard finds no bun, stops on an error or runs for more than 30 seconds, it blocks the call. The block after 30 seconds needs Claude Code 2.1.295 or later: an older version lets the call through. The guard blocks these calls:

| Guard | Blocks |
|---|---|
| Secrets | A read, an edit or a shell command on an env file, `.npmrc`, `~/.ssh`, `~/.aws`, `~/.config/gh`, or an entry of `.claude/guard.yml` of the workspace. A recursive search that reaches one, in the two cases below |
| Push | A force push, a push to `main`, `master` or `develop`, and a push of every branch, such as `push --mirror` or `--all`. A push inside `bash -c "..."` counts too |
| AI credit | A commit or a `gh` pull request command whose message holds `Co-Authored-By`, "Generated with" or a session link |
| Settings | An edit of `.claude/settings.json` or `.claude/settings.local.json` |

The hook makes Claude Code ask the owner first before an edit of `.claude/guard.yml` or of the hook files.

The guard does not check a git command that loses local work, because Claude Code covers most of them. [Auto mode](https://code.claude.com/docs/en/permission-modes) blocks `git reset --hard`, `git restore .`, `git checkout -- .`, `git clean -fd` and `git stash drop` by default. Manual mode asks before each one. Auto mode is a model, so it can miss one. For this reason, the workspace settings also deny `git reset --hard` and `git clean`, and the skill `self-review` tells the agent to undo with an edit. The list of auto mode does not name `git branch -D`, or a restore of one file. `git reflog` can find the commits of a deleted branch, but not an uncommitted change.

For a recursive `grep`, `egrep`, `fgrep` or `rg` command, the hook does not block: it adds flags that leave each secret out. The names come from the built-in list, `.claude/guard.yml` and the `Read(...)` deny rules of the settings. `grep` leaves out a name in each folder, so the entry `config/prod` leaves out each file and folder named `prod`. The hook blocks the search in two cases:

- The hook cannot add the flags, and the folder holds a secret. This covers `ag`, `bash -c`, and a command with a subshell, `$(...)`, a heredoc, an escape outside quotes or an escaped quote.
- No flag can leave the secret out, such as for the entry `config/*` or for a search inside a secret folder.

The Grep tool keeps the block: its `glob` can skip an env file, such as `!.env*`.

This stops mistakes only. A wildcard such as `cat app/.en*`, `find -exec`, `git grep` in tracked files, a copy of a folder, git history or a script can still read a secret. The guard does not check a plain `rm`, or a redirect over a source file.

A command that the owner runs with `!` does not pass through a hook. A plugin cannot carry a rule, so the rules live beside the plugin and not in it.

## Install

Works on macOS, Linux and WSL. The folder can sit anywhere. It needs `claude` and `bun` 1.2.21 or later: the guard, the tools and the tests run on bun. Use `claude` 2.1.295 or later. On an older version the install warns and goes on, and only the block of a guard that hangs is lost. The status line also needs `jq` and `perl`.

Run `./install.sh`. On a terminal it shows a menu. Each command also runs on its own:

| Command | Does |
|---|---|
| `./install.sh install` | Adds the plugin `harness@local`, and links the rules at `~/.claude/rules/harness` and the folder at `~/.claude/harness`. It links the command `ste-check` at `~/.local/bin/ste-check`, which must be in `PATH`. It merges the general settings into the user settings. It asks before it changes the settings, moves a file that stands in the place of a link, or downloads `jq`. It is safe to run again |
| `./install.sh update` | Runs `git pull --ff-only`, then `install` |
| `./install.sh status` | Checks each part, and tests that the guard blocks a secret and that the status line renders |
| `./install.sh clean` | Removes the plugin, the marketplace, the two links and the `ste-check` command. It keeps your settings, the backups and the state |
| `./install.sh clean --full` | Also removes the general settings that the install added, restores the old personal rules, and removes the state |
| `./install.sh reinstall` | `clean`, then `install` |
| `./install.sh scaffold [folder]` | Creates the folders, `guard.yml` and the settings file of a workspace, after a dry run and a question. See "What a workspace provides" |

The install never changes a `CLAUDE.md`. The plugin and the links read this folder in place, so the branch that is checked out here is the version that runs. To try a branch, check it out and run `./install.sh install`. To go back, check out `main` and run it again.

Add `--dry-run` to show each step and change nothing. Add `--yes` to answer yes to each question; without a terminal, a question gets the answer no.

The install keeps its state in `~/.claude/harness-state/`. There, `state` holds the folder, the version and the backup folders, and `settings-added.json` lists each setting that the merge added. `install.log` records each change with its time. A `clean --full` removes the first two and keeps the log. The install never changes the settings file of a workspace.

The install moves the old `comments.md`, `writing.md` and `testing.md` out of `~/.claude/rules/` to `~/.claude/rules-backup-<time>/`.

Start a new session, or run `/reload-plugins` in an open one. An edit in this folder reaches a workspace the same way.

A plugin skill has the name `harness:<skill>`, such as `/harness:draft-frame`. A skill of the same name in a workspace stays a second skill, so remove the copy from the workspace.

## Settings

Every permission rule lives in one file that the owner can open in the workspace: `<workspace>/.claude/settings.json`. The user file in `~/.claude` holds only what is not a rule.

| File | Template | Holds |
|---|---|---|
| `<workspace>/.claude/settings.json` | `config/settings/workspace-settings.json` | Each `allow`, `ask` and `deny` rule. These are read-only git and the checks, the secret and destructive git rules, and the `ask` rules for a commit, a push and an install. The rules of the stack (`bun`, `cargo`, `pnpm`) are there too. `tools/scaffold.sh` writes it once |
| The user file in `~/.claude` | `config/settings/user-settings.json` | The status line, the attribution and the env values. `./install.sh install` merges it |

Claude Code reads the workspace file only when a session starts in that folder, so open Claude Code at the workspace root. Its `allow` rules apply only after the owner trusts the folder. In a session that starts elsewhere, the rules of the file do not apply. The guard of the plugin still blocks a secret and a push to a main branch. The command `/permissions` lists every rule in one place.

A merge adds only what is missing and never removes or rewrites a value of the owner. It saves a backup first. Claude never edits a settings file: the owner runs the install and edits the files by hand.

`bun config/settings/merge-settings.mjs` merges the user template into the user file. `--status`, `--dry-run` and `--revert` check, preview and undo it. `--file <settings file> --with <template>` merges only the given templates into any file. Without `--file`, `--with` merges them into the user file. `--revert-since <backup file> [--with <template>]` removes what a merge added when no record exists.

The status line needs `jq` and `perl`. The icons need a Nerd Font; set `STATUSLINE_ICONS=plain` for a font with no icons.

## What a workspace provides

The skills and the rules expect this shape. Run `./install.sh scaffold [folder]`, or item 8 of the menu, to create it; it shows a dry run first and asks. `tools/scaffold.sh [folder]` does the same with no question. The script adds only what is missing and never overwrites a file. It writes no `CLAUDE.md`: write that file yourself, or run `/init`. Add `--dry-run` to preview.

| Path | Holds |
|---|---|
| `projects/` | One repo for each area. The workspace repo tracks none of them |
| `CLAUDE.md` | The areas of the workspace, with the install, the checks and the test command of each. It names each lint that runs with `--fix` |
| `tasks/backlog/<task>/` | A task that waits. Its `spec.md` holds only the part Original. The agent takes it when the owner names it or asks for the next one |
| `tasks/in-progress/<task>/` | A task in work, with its `spec.md`. A large task also has a `map.md`. A change with no frame needs no folder. In a repo that is opened alone, the folder sits in the repo |
| `tasks/done/<task>/` | A finished task. A folder moves here only when the owner says that the task is done, and moves back when a bug opens it again |
| `docs/references/` | Research of the workspace |
| `docs/adr/` | Decision records that cover several repos |
| `.claude/rules/` | The rules of the workspace only, such as its branch names |
| `.claude/guard.yml` | A list of the paths that the guard blocks for Read, Edit, Write, Grep and a shell command. Each entry takes the form of `.gitignore`. A file that is not a list of texts blocks each call. `tools/scaffold.sh` writes it |
| `.claude/settings.json` | The rules of the stack of this workspace. See the part Settings |
| `.claude/skills/` | The skills that know the workspace, such as `pr` |

Each repo holds its own `ARCHITECTURE.md` and `docs/glossary.md`. `repo-map` also writes its `.claude/rules/unchecked.md`. A repo that uses `tasks/` for something else keeps its own name for the folder.

To move a workspace of version 0.8.0 or older, rename its folder before you run the scaffold: `mv works tasks`. The three folders below it keep their names, and the records of an old item stay as they are. A new session reads `spec.md`, so put the records of an open item in one.

A rule of `deny` wins over `ask`, and `ask` wins over `allow`, in whichever settings file the rule is.

## Checks

- `bun test --timeout 60000 ./tools ./plugins ./config` runs the tests of `ste-check`, `spec-check`, `skill-trigger`, `replay`, the scaffold, the installer, the guard and the settings merge. The installer test runs in a throwaway home, takes about 5 seconds, and skips when `claude` is not installed.
- CI runs the same command on bun 1.2.21, on Linux and macOS, for each pull request and each push to `main`. It has no `claude`, so it skips the installer test and does not run `claude plugin validate`.
- `claude plugin validate .` checks the marketplace and the plugin.
- `bun ~/.claude/harness/tools/skill-trigger/run.mjs ~/.claude/harness/tools/skill-trigger/evals.md <out.json>`, run from a workspace, checks that each skill that the agent loads by itself does so from its usual prompts. It needs a signed-in `claude`, and stops with the reason when `claude` cannot answer.

## Replay of past corrections

A change of a rule, a skill or an agent is an improvement only when it catches more of the corrections that the owner made before. `replay` gives the code before a correction to the verifier or to `draft-frame`, and counts what it finds by itself:

```bash
bun ~/.claude/harness/tools/replay/run.mjs <folder of cases> verifier 3
```

It runs each case 3 times. It prints which corrections each run caught and missed, and each extra point. A second session marks the output. A mark counts only when the exact words that prove it are in the output. The tool uses the instructions of the branch that is checked out, so switch the branch and run it again to compare two versions. It needs a signed-in `claude`, and uses 6 sessions for one case.

Each folder in the folder of cases is one case, as in `tools/replay/sample/`:

| File | Holds |
|---|---|
| `request.md` | The request, in one or two sentences |
| `code/` | The code before the correction |
| `key.md` | One line for each correction, with its kind: `- name: <the correction>`. The session never sees this file |

Keep real cases in a folder outside this repo, such as `~/harness-cases`, and never push that folder, because the cases hold the code of a company. This repo holds one invented sample.

## Credits

The skills `codebase-design`, `domain-modeling` and `diagnosing-bugs` build on public ideas. These are the deep module and "design it twice" of John Ousterhout, the seam of Michael Feathers, and ports and adapters of Alistair Cockburn. They also use the domain language of Eric Evans and the decision records of Michael Nygard. The license of this repo is in `LICENSE`.
