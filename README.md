# Harness

A thin layer of personal instructions for AI-assisted engineering with Claude Code. It is not an agent framework. It holds the rules the owner wants in every workspace, a few guards that block unsafe calls, and skills for actions that repeat.

A workspace keeps only its own facts: its `CLAUDE.md`, its own rules and the skills that know its pull request shape.

## What it holds

| Part | Path | Holds |
|---|---|---|
| Rules | `rules/`, `rules/code/`, `rules/stacks/` | How the agent works, writes and codes. `workflow`, `writing` and `coding` load at the start. `work-items`, `code-style`, `security` and `testing` load with an item, a code file or a test file. `nestjs` and `rust` load only with a file of that stack |
| Guards | `plugins/harness/hooks/` | `guard.mjs` blocks an unsafe tool call before it runs |
| Agents | `plugins/harness/agents/` | `verifier`, `researcher`, `docs-reviewer`: each works in a fresh context |
| Skills | `plugins/harness/skills/` | The steps of an item: `spec`, `plan`, `build`, `handoff`, `yolo`, `wayfinder`. The end of each change: `tidy` and `change-report`. The map of a repo: `repo-map`. The helpers: `diagnosing-bugs`, `grill-me`, `domain-modeling`, `codebase-design`, `research-method` |
| Config | `config/` | The recommended settings with their merge script, and a status line |
| Tools | `tools/` | `ste-check`, a writing checker. `skill-trigger`, a test that each skill loads from its usual prompts. `scaffold.sh`, which creates the folders and files of a workspace |
| Docs | `docs/` | The sources of the rules `code-style` (`code-style-sources.md`) and `security` (`secure-coding-sources.md`) |

## Guards

The hook blocks each of these calls and tells the model to ask the owner. The hook starts through `plugins/harness/hooks/run-guard.sh`, which runs the guard on bun 1.5 or later, found in `PATH`, `~/.bun`, `/usr/local/bin`, `/opt/homebrew/bin` or `/usr/bin`. Bun parses `.claude/guard.yml`. When it finds no bun, it blocks every call:

| Guard | Blocks |
|---|---|
| Secrets | A read, an edit or a shell command on an env file, `.npmrc`, `~/.ssh`, `~/.aws`, `~/.config/gh`, or an entry of `.claude/guard.yml` of the workspace. A recursive search of a folder that holds one |
| Destructive git | A force push, a push to `main`, `master` or `develop`, `reset --hard`, `clean -f` and `branch -D` |
| AI credit | A commit or a `gh` pull request command whose message holds `Co-Authored-By`, "Generated with" or a session link |
| Settings | An edit of `.claude/settings.json` or `.claude/settings.local.json` |
| Yolo | The `yolo` skill, when the last owner message does not hold the word "yolo" |

A command that the owner runs with `!` does not pass through a hook. A plugin cannot carry a rule, so the rules live beside the plugin and not in it.

## Install

Works on macOS, Linux and WSL. The folder can sit anywhere. It needs `claude`, `node` and `bun`: the guard runs on bun. The status line also needs `jq` and `perl`.

Run `./install.sh`. On a terminal it shows a menu. Each command also runs on its own:

| Command | Does |
|---|---|
| `./install.sh install` | Adds the plugin `harness@local`, links the rules at `~/.claude/rules/harness`, links the folder at `~/.claude/harness`, and merges the general settings into the user settings. It asks before each step. It is safe to run again |
| `./install.sh update` | Runs `git pull --ff-only`, then `install` |
| `./install.sh status` | Checks each part, and tests that the guard blocks a secret and that the status line renders |
| `./install.sh clean` | Removes the plugin, the marketplace and the two links. It keeps your settings, the backups and the state |
| `./install.sh clean --full` | Also removes the general settings that the install added, restores the old personal rules, and removes the state |
| `./install.sh reinstall` | `clean`, then `install` |

Add `--dry-run` to show each step and change nothing. Add `--yes` to answer yes to each question; without a terminal, a question gets the answer no.

The install keeps its state in `~/.claude/harness-state/`: `state` holds the folder, the version and the backup folders, `settings-added.json` lists each setting that the merge added, and `install.log` records each change with its time. A `clean --full` removes the first two and keeps the log. The install never changes the settings file of a workspace.

The install moves the old `comments.md`, `writing.md` and `testing.md` out of `~/.claude/rules/` to `~/.claude/rules-backup-<time>/`.

Start a new session, or run `/reload-plugins` in an open one. An edit in this folder reaches a workspace the same way.

A plugin skill has the name `harness:<skill>`, such as `/harness:build`. A skill of the same name in a workspace stays a second skill, so remove the copy from the workspace.

## Settings

Every permission rule lives in one file that the owner can open in the workspace: `<workspace>/.claude/settings.json`. The user file in `~/.claude` holds only what is not a rule.

| File | Template | Holds |
|---|---|---|
| `<workspace>/.claude/settings.json` | `config/settings/workspace-settings.json` | Each `allow`, `ask` and `deny` rule: read-only git, the secret and destructive git rules, the `ask` rules for a commit, a push and an install, and the rules of the stack (`bun`, `cargo`). `tools/scaffold.sh` writes it once |
| The user file in `~/.claude` | `config/settings/user-settings.json` | The status line, the attribution and the env values. `./install.sh install` merges it |

Claude Code reads the workspace file only when a session starts in that folder, so open Claude Code at the workspace root. Its `allow` rules apply only after the owner trusts the folder. In a session that starts elsewhere, the rules of the file do not apply, but the guard of the plugin still blocks a secret and a destructive git command. The command `/permissions` lists every rule in one place.

A merge adds only what is missing and never removes or rewrites a value of the owner. It saves a backup first. Claude never edits a settings file: the owner runs the install and edits the files by hand.

`node config/settings/merge-settings.mjs` merges the user template into the user file. `--status`, `--dry-run` and `--revert` check, preview and undo it. `--file <settings file> --with <template>` merges only the given templates into any file. Without `--file`, `--with` merges them into the user file. `--revert-since <backup file> [--with <template>]` removes what a merge added when no record exists.

The status line needs `jq` and `perl`. The icons need a Nerd Font; set `STATUSLINE_ICONS=plain` for a font with no icons.

## What a workspace provides

The skills and the rules expect this shape. Run `./install.sh scaffold [folder]`, or item 8 of the menu, to create it; it shows a dry run first and asks. `tools/scaffold.sh [folder]` does the same with no question. The script adds only what is missing and never overwrites a file. It writes no `CLAUDE.md`: write that file yourself, or run `/init`. Add `--dry-run` to preview.

| Path | Holds |
|---|---|
| `projects/` | One repo for each area. The workspace repo tracks none of them |
| `CLAUDE.md` | The areas of the workspace, with the install, the checks and the test command of each. It names each lint that runs with `--fix` |
| `works/backlog/`, `works/in-progress/`, `works/done/` | One folder for each item: `backlog` holds the items that wait, `in-progress` the items in work, `done` the items that are finished. Each item has the shape of `rules/work-items.md` |
| `docs/references/` | Research of the workspace |
| `docs/adr/`, `docs/glossary.md` | Decision records and the glossary |
| `.claude/rules/` | The rules of the workspace only, such as its branch names |
| `.claude/guard.yml` | A list of the paths that the guard blocks for Read, Edit, Write, Grep and a shell command. Each entry takes the form of `.gitignore`. A file that is not a list of texts blocks each call. `tools/scaffold.sh` writes it |
| `.claude/settings.json` | The rules of the stack of this workspace. See the part Settings |
| `.claude/skills/` | The skills that know the workspace, such as `pr` |

A rule of `deny` wins over `ask`, and `ask` wins over `allow`, in whichever settings file the rule is.

## Checks

- `node --test tools/ste-check/ste-check.test.ts tools/scaffold.test.mjs tools/install.test.mjs plugins/harness/hooks/guard.test.mjs config/settings/merge-settings.test.mjs` runs the tests of the writing checker, the scaffold, the installer, the guard and the settings merge. The installer test runs in a throwaway home and skips when `claude` is not installed.
- `claude plugin validate .` checks the marketplace and the plugin.
- `node tools/skill-trigger/run.mjs tools/skill-trigger/evals.md <out.json>`, run from a workspace, checks that each skill loads from its usual prompts.

## Not covered yet

The engineer receives only a complete change. Each repo has a short map, `ARCHITECTURE.md` (skill `repo-map`), that the agent reads first and keeps current. Each change ends with the skill `tidy`, which removes the copies and the misplaced code that the change made, and the skill `change-report`, which tells the engineer what to read, in what order, and why each decision with impact was taken. The `verifier` agent checks the work against its spec, the map and the report.

## Credits

The skills `codebase-design`, `domain-modeling` and `diagnosing-bugs` build on public ideas: the deep module and "design it twice" of John Ousterhout, the seam of Michael Feathers, ports and adapters of Alistair Cockburn, the domain language of Eric Evans and the decision records of Michael Nygard. The license of this repo is in `LICENSE`.
