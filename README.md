# Harness

A thin layer of personal instructions for AI-assisted engineering with Claude Code. It is not an agent framework. It holds the rules the owner wants in every workspace, a few guards that block unsafe calls, and skills for actions that repeat.

A workspace keeps only its own facts: its `CLAUDE.md`, its tracker rule and the skills that know its tracker or its pull request shape.

## What it holds

| Part | Path | Holds |
|---|---|---|
| Rules | `rules/work/`, `rules/writing/`, `rules/code/` | How the agent works, writes and codes. `core`, `writing` and `code` load at the start. `items`, `code-style`, `security` and `testing` load with an item, a code file or a test file |
| Guards | `plugins/harness/hooks/` | `guard.mjs` blocks an unsafe tool call before it runs |
| Agents | `plugins/harness/agents/` | `verifier`, `researcher`, `docs-reviewer`: each works in a fresh context |
| Skills | `plugins/harness/skills/` | The steps of an item: `spec`, `plan`, `build`, `check-spec`, `handoff`, `yolo`, `wayfinder`. The helpers: `diagnosing-bugs`, `grill-me`, `domain-modeling`, `improve-codebase-architecture`, `codebase-design` |
| Config | `config/` | The recommended user settings with their merge script, and a status line |
| Tools | `tools/` | `ste-check`, a writing checker. `skill-trigger`, a test that each skill loads from its usual prompts |
| Docs | `docs/` | The research behind the code rules, and the research method |

## Guards

The hook blocks each of these calls and tells the model to ask the owner:

| Guard | Blocks |
|---|---|
| Secrets | A read, an edit or a shell command on an env file, `.npmrc`, `~/.ssh`, `~/.aws`, `~/.config/gh`, or an entry of `.claude/secret-paths.txt` of the workspace. A recursive search of a folder that holds one |
| Destructive git | A force push, a push to `main`, `master` or `develop`, `reset --hard`, `clean -f` and `branch -D` |
| AI credit | A commit or a `gh` pull request command whose message holds `Co-Authored-By`, "Generated with" or a session link |
| Settings | An edit of `.claude/settings.json` or `.claude/settings.local.json` |
| Yolo | The `yolo` skill, when the last owner message does not hold the word "yolo" |

A command that the owner runs with `!` does not pass through a hook. A plugin cannot carry a rule, so the rules live beside the plugin and not in it.

## Install

Works on macOS, Linux and WSL. The folder can sit anywhere.

1. Run `./install.sh` once on a machine. It links the folder at `~/.claude/harness`, because the rules, the agents and the skills name that path.
2. It moves the old personal rules out of `~/.claude/rules/` to a backup folder, links the rules, and adds the plugin for the user.
3. Start a new session, or run `/reload-plugins` in an open one. An edit in this folder reaches a workspace the same way.

A plugin skill has the name `harness:<skill>`, such as `/harness:build`. A skill of the same name in a workspace stays a second skill, so remove the copy from the workspace.

## Recommended user settings

`config/settings/user-settings.json` holds the settings that every workspace needs. It turns off the AI credit and sets a helper agent depth of 1. It asks before a commit, a push or an install, and it denies secrets and destructive git.

A plugin cannot set permissions, so `node ~/.claude/harness/config/settings/merge-settings.mjs` adds them to `~/.claude/settings.json`. It saves a backup first, and it never removes or rewrites a value of the owner. An added ask or deny rule can cover an allow rule of the owner, so the script lists each rule that it adds.

The same file sets the status line to `config/statusline/statusline.sh`. It needs `jq` and `perl`. The icons need a Nerd Font; set `STATUSLINE_ICONS=plain` for a font with no icons.

## What a workspace provides

The skills and the rules expect this shape:

| Path | Holds |
|---|---|
| `CLAUDE.md` | The areas of the workspace, with the install, the checks and the test command of each. It names each lint that runs with `--fix` |
| `todo/`, `works/`, `archived/` | One folder for each item, in the shape of `rules/work/items.md` |
| `.temp/` | Scratch files, prototypes and test output |
| `docs/references/` | Research of the workspace |
| `docs/adr/`, `docs/glossary.md` | Decision records and the glossary |
| `.claude/rules/` | The rules of the workspace only, such as its tracker |
| `.claude/secret-paths.txt` | One secret on each line. A line is a path from the workspace or from `~/`, a folder that ends with `/`, or a file name |
| `.claude/skills/` | The skills that know the workspace, such as `ticket` and `pr` |

## Checks

- `node --test tools/ste-check/ste-check.test.ts plugins/harness/hooks/guard.test.mjs config/settings/merge-settings.test.mjs` runs the tests of the writing checker, the guard and the settings merge.
- `claude plugin validate .` checks the marketplace and the plugin.
- `node tools/skill-trigger/run.mjs tools/skill-trigger/evals.md <out.json>`, run from a workspace, checks that each skill loads from its usual prompts.

## Not covered yet

How to verify and review the output of an agent is open. Today the `verifier` agent and the `check-spec` skill check finished work against its spec, and nothing more.

## Credits

Five skills are changed copies of the skills of Matt Pocock: `codebase-design`, `diagnosing-bugs`, `domain-modeling`, `grill-me` and `improve-codebase-architecture`. Their MIT license is in `plugins/harness/skills/LICENSE-mattpocock-skills`. The license of this repo is in `LICENSE`.
