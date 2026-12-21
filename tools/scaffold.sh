#!/bin/sh
# Creates the folders and files that the rules of the harness expect in a workspace. It never overwrites a file.
# Usage: tools/scaffold.sh [workspace-folder] [--dry-run]   (default folder: the current one)
set -u

ROOT=""
DRY=0
for arg in "$@"; do
  case $arg in
    --dry-run | -n) DRY=1 ;;
    -h | --help) sed -n '2,3p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*) echo "unknown option: $arg" >&2; exit 2 ;;
    *) ROOT=$arg ;;
  esac
done
ROOT=$(cd "${ROOT:-.}" 2>/dev/null && pwd) || { echo "folder not found" >&2; exit 2; }
HARNESS=$(cd "$(dirname "$0")/.." && pwd)
. "$HARNESS/plugins/harness/hooks/find-runtime.sh"

created=0
kept=0
failed=0

note() { printf '  %s %s\n' "$1" "$2"; }

make_dir() {
  [ -d "$ROOT/$1" ] && return 0
  [ "$DRY" = 1 ] || mkdir -p "$ROOT/$1"
  note "+" "$1/"
  created=$((created + 1))
}

# make_file <path>: writes stdin to the path only when the path does not exist
make_file() {
  if [ -e "$ROOT/$1" ]; then note "=" "$1 (kept)"; kept=$((kept + 1)); cat >/dev/null; return 0; fi
  if [ "$DRY" = 1 ]; then cat >/dev/null; else mkdir -p "$(dirname "$ROOT/$1")" && cat >"$ROOT/$1"; fi
  note "+" "$1"
  created=$((created + 1))
}

keep_dir() { # a folder that git can track
  make_dir "$1"
  [ -e "$ROOT/$1/.gitkeep" ] || { [ "$DRY" = 1 ] || : >"$ROOT/$1/.gitkeep"; }
}

echo "Workspace: $ROOT$([ "$DRY" = 1 ] && echo ' (dry run)')"

keep_dir projects
keep_dir works/backlog
keep_dir works/in-progress
keep_dir works/done
keep_dir docs/references
keep_dir docs/adr
keep_dir .claude/rules

make_file .claude/guard.yml <<'EOF'
# Paths that the harness guard blocks in this workspace: a read, an edit, a search or a shell command.
# Each line is an entry as in .gitignore. A name counts in any folder. A path with / counts from the workspace root,
# or from ~/ when it starts with ~/; a path that starts with / is absolute. *, ** and ? are globs.
# An entry covers what lies below it. The guard always blocks .env and .env.* (but .env.example), .npmrc,
# ~/.ssh, ~/.aws and ~/.config/gh. It runs on bun, and a file that is not a list of texts blocks each call.
# - config/prod/
# - service-account.json
# - '*.pem'
EOF

find_bun >/dev/null || note "!" "bun not found: the harness guard needs bun and blocks each tool call without it"

# The settings file of the workspace holds every permission rule. The status line and the env values live in the user
# file, which `install.sh install` fills. Claude Code reads this file when a session starts in this folder.
# The owner edits it by hand. It is written once and never changed.
SETTINGS_FILE="$ROOT/.claude/settings.json"
if [ -e "$SETTINGS_FILE" ]; then
  note "=" ".claude/settings.json (kept)"; kept=$((kept + 1))
elif NODE=$(find_node); then
  if [ "$DRY" = 1 ] || "$NODE" "$HARNESS/config/settings/merge-settings.mjs" --file "$SETTINGS_FILE" --with "$HARNESS/config/settings/workspace-settings.json" >/dev/null; then
    note "+" ".claude/settings.json"; created=$((created + 1))
  else note "!" ".claude/settings.json failed"; failed=$((failed + 1)); fi
else
  note "!" ".claude/settings.json skipped: node not found"
fi

# projects/ holds repos of their own, so the workspace repo tracks none of them
GITIGNORE_BLOCK='/projects/*
!/projects/.gitkeep'
if [ -f "$ROOT/.gitignore" ]; then
  if grep -qxF '/projects/*' "$ROOT/.gitignore"; then note "=" ".gitignore (kept)"; kept=$((kept + 1))
  else
    [ "$DRY" = 1 ] || printf '\n%s\n' "$GITIGNORE_BLOCK" >>"$ROOT/.gitignore"
    note "~" ".gitignore (added the projects/ lines)"; created=$((created + 1))
  fi
else
  printf '%s\n' "$GITIGNORE_BLOCK" | make_file .gitignore
fi

echo "Done: $created added, $kept kept."
[ "$failed" = 0 ] || { echo "$failed step failed" >&2; exit 1; }
