#!/bin/sh
# Installs, updates, checks and removes the harness for the user. Safe to run again.
# Usage: ./install.sh [install | update | status | clean | reinstall | scaffold [folder]] [--full] [--yes] [--dry-run]
# `doctor` is another name for `status`.
# With no command on a terminal, it shows a menu. State and log: ~/.claude/harness-state/
set -u

HARNESS="$(cd "$(dirname "$0")" && pwd)"
CLAUDE_DIR="$HOME/.claude"
RULES="$CLAUDE_DIR/rules"
RULES_LINK="$RULES/harness"
ALIAS_LINK="$CLAUDE_DIR/harness"
COMMAND_LINK="$HOME/.local/bin/ste-check"
STATE_DIR="$CLAUDE_DIR/harness-state"
STATE="$STATE_DIR/state"
LOG="$STATE_DIR/install.log"
MARKETPLACE=local
PLUGIN=harness@local
LEGACY_RULES="comments.md writing.md testing.md"
# the first version that blocks a call when a hook times out
CLAUDE_MINIMUM=2.1.295

COMMAND=""
FULL=0
YES=0
DRY=0
SCAFFOLD_DIR=""

# ---------- output ----------

if [ -t 1 ]; then BOLD=$(printf '\033[1m'); GREEN=$(printf '\033[32m'); YELLOW=$(printf '\033[33m'); RED=$(printf '\033[31m'); OFF=$(printf '\033[0m')
else BOLD=""; GREEN=""; YELLOW=""; RED=""; OFF=""; fi

say() { printf '%s\n' "$*"; }
head_() { printf '\n%s%s%s\n' "$BOLD" "$*" "$OFF"; }
ok() { printf '  %s✔%s %s\n' "$GREEN" "$OFF" "$*"; }
warn() { printf '  %s!%s %s\n' "$YELLOW" "$OFF" "$*"; }
bad() { printf '  %s✖%s %s\n' "$RED" "$OFF" "$*"; }

log() {
  [ "$DRY" = 1 ] && return 0
  mkdir -p "$STATE_DIR"
  printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*" >>"$LOG"
}

run() {
  if [ "$DRY" = 1 ]; then printf '  [dry-run] %s\n' "$*"; else "$@"; fi
}

# Asks a yes or no question. --yes and --dry-run answer yes. With no terminal, the answer is no.
ask() {
  [ "$YES" = 1 ] || [ "$DRY" = 1 ] && return 0
  if [ ! -t 0 ]; then warn "no terminal, skipped: $1 (use --yes)"; return 1; fi
  printf '  ? %s [y/N] ' "$1"
  read -r answer || return 1
  case $answer in y | Y | yes | YES) return 0 ;; *) return 1 ;; esac
}

# ---------- state ----------

state_values() { [ -f "$STATE" ] && sed -n "s/^$1=//p" "$STATE"; }

state_set() { # replaces the key
  [ "$DRY" = 1 ] && return 0
  mkdir -p "$STATE_DIR"
  [ -f "$STATE" ] && sed "/^$1=/d" "$STATE" >"$STATE.tmp" && mv "$STATE.tmp" "$STATE"
  printf '%s=%s\n' "$1" "$2" >>"$STATE"
}

state_add() { # adds a value to a key that can repeat
  [ "$DRY" = 1 ] && return 0
  mkdir -p "$STATE_DIR"
  printf '%s=%s\n' "$1" "$2" >>"$STATE"
}

# ---------- tools ----------

. "$HARNESS/plugins/harness/hooks/find-runtime.sh"

link_points_to() { [ -L "$1" ] && [ "$(readlink "$1")" = "$2" ]; }

plugin_version() { sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$HARNESS/plugins/harness/.claude-plugin/plugin.json" | head -1; }

# the list marks each entry with ❯, or with > in a terminal that has no such sign
has_marketplace() { claude plugin marketplace list 2>/dev/null | grep -qE "(❯|>) $1\$"; }

marketplace_is_here() { claude plugin marketplace list 2>/dev/null | grep -EA1 "(❯|>) $1\$" | grep -qF "($HARNESS)"; }

has_plugin() { claude plugin list 2>/dev/null | grep -qE "(❯|>) $1\$"; }

install_jq() {
  case "$(uname -s)-$(uname -m)" in
    Linux-x86_64) asset=jq-linux-amd64 ;;
    Linux-aarch64 | Linux-arm64) asset=jq-linux-arm64 ;;
    Darwin-arm64) asset=jq-macos-arm64 ;;
    Darwin-x86_64) asset=jq-macos-amd64 ;;
    *) warn "no jq download for this system; install jq with your package manager"; return 1 ;;
  esac
  run mkdir -p "$HOME/.local/bin"
  run curl -fsSL -o "$HOME/.local/bin/jq" "https://github.com/jqlang/jq/releases/latest/download/$asset" && run chmod +x "$HOME/.local/bin/jq"
}

# ---------- install ----------

version_is_at_least() { # version_is_at_least <version> <minimum>
  awk -v have="$1" -v need="$2" 'BEGIN { split(have, h, "."); split(need, n, "."); for (i = 1; i <= 3; i++) if (h[i] + 0 != n[i] + 0) exit (h[i] + 0 < n[i] + 0); exit 0 }'
}

# a warning and not a stop, because each other part of the harness works on an older version
check_claude_version() {
  version=$(claude --version 2>/dev/null | sed -n 's/^\([0-9][0-9.]*\).*/\1/p' | head -1)
  if [ -z "$version" ]; then warn "cannot read the version of claude; the harness needs $CLAUDE_MINIMUM or later"
  elif version_is_at_least "$version" "$CLAUDE_MINIMUM"; then ok "claude $version"
  else warn "claude $version is older than $CLAUDE_MINIMUM: a guard that hangs lets the call through. Run: claude update"; fi
}

preflight() {
  head_ "Check the tools"
  command -v claude >/dev/null 2>&1 && ok "claude: $(command -v claude)" || { bad "claude is not in PATH; install Claude Code first"; return 1; }
  check_claude_version
  if ! BUN=$(find_bun); then bad "bun not found (checked PATH, ~/.bun, /usr/local/bin, /opt/homebrew/bin, /usr/bin); the guard and the tools run on bun, and the guard blocks each tool call without it. Install it from https://bun.sh"; return 1; fi
  if "$BUN" -e 'process.exit(globalThis.Bun?.YAML ? 0 : 1)' 2>/dev/null; then ok "bun: $BUN"; else bad "bun at $BUN has no Bun.YAML; the guard needs bun 1.2.21 or later. Run: bun upgrade"; return 1; fi
  command -v git >/dev/null 2>&1 && ok "git" || warn "git not found; update needs it"
  command -v perl >/dev/null 2>&1 && ok "perl" || warn "perl not found; the status line needs it to measure its width"
  if command -v jq >/dev/null 2>&1; then ok "jq"
  else
    warn "jq not found; the status line shows nothing without it"
    ask "Download jq to ~/.local/bin?" && install_jq && log "installed jq"
  fi
  return 0
}

install_plugin() {
  head_ "Plugin"
  if has_marketplace "$MARKETPLACE"; then
    marketplace_is_here "$MARKETPLACE" || { bad "marketplace '$MARKETPLACE' exists and points to another folder; run: claude plugin marketplace remove $MARKETPLACE"; return 1; }
    if run claude plugin marketplace update "$MARKETPLACE" >/dev/null 2>&1; then ok "marketplace '$MARKETPLACE' up to date"
    else bad "marketplace '$MARKETPLACE' did not update; run: claude plugin marketplace update $MARKETPLACE"; return 1; fi
  else
    if run claude plugin marketplace add "$HARNESS"; then ok "marketplace '$MARKETPLACE' added"; log "added marketplace $MARKETPLACE"
    else bad "marketplace '$MARKETPLACE' was not added"; return 1; fi
  fi
  if has_plugin "$PLUGIN"; then
    if run claude plugin update "$PLUGIN" >/dev/null 2>&1; then ok "$PLUGIN up to date"
    else bad "$PLUGIN did not update; run: claude plugin update $PLUGIN"; return 1; fi
  else
    if run claude plugin install "$PLUGIN" --scope user; then ok "$PLUGIN installed"; log "installed $PLUGIN"
    else bad "$PLUGIN was not installed"; return 1; fi
  fi
}

backup_old_rules() {
  backup="$CLAUDE_DIR/rules-backup-$(date +%Y%m%d-%H%M%S)"
  for name in $LEGACY_RULES; do
    [ -f "$RULES/$name" ] || continue
    run mkdir -p "$backup"
    run mv "$RULES/$name" "$backup/$name"
    ok "moved $RULES/$name to $backup/"
    state_add rules_backup "$backup"
    log "moved $RULES/$name to $backup"
  done
}

make_link() { # make_link <link> <target> <label>
  link=$1; target=$2; label=$3
  if link_points_to "$link" "$target"; then ok "$label: already linked"; return 0; fi
  if [ -e "$link" ] && [ ! -L "$link" ]; then
    warn "$link exists and is not a link"
    if ask "Move it to $link.old-$(date +%Y%m%d-%H%M%S)?"; then run mv "$link" "$link.old-$(date +%Y%m%d-%H%M%S)"; else bad "$label: skipped"; return 1; fi
  fi
  run ln -sfn "$target" "$link" && ok "$label: $link -> $target" && log "linked $link -> $target"
}

install_links() {
  head_ "Rules and path"
  run mkdir -p "$RULES"
  backup_old_rules
  links_failed=0
  make_link "$RULES_LINK" "$HARNESS/rules" "rules" || links_failed=1
  # the user settings name this fixed path for the status line, so the folder can sit anywhere
  make_link "$ALIAS_LINK" "$HARNESS" "path" || links_failed=1
  # the rule `writing` runs `ste-check <file>`, so the command must not depend on where the folder sits
  run mkdir -p "$HOME/.local/bin"
  make_link "$COMMAND_LINK" "$HARNESS/tools/ste-check/ste-check.sh" "command" || links_failed=1
  case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *) warn "~/.local/bin is not in PATH; add it so that ste-check runs" ;; esac
  return "$links_failed"
}

install_settings() {
  head_ "General settings"
  say "  Adds the status line, the attribution and the env values to the user settings. Never removes or rewrites a value of yours."
  if ask "Merge them into the settings file in ~/.claude (a backup is saved first)?"; then
    if [ "$DRY" = 1 ]; then flag=--dry-run; else flag=""; fi
    if "$BUN" "$HARNESS/config/settings/merge-settings.mjs" $flag; then log "merged settings"
    else bad "the settings merge failed; read the lines above"; return 1; fi
  else warn "settings not merged"; fi
}

record_state() {
  state_set harness_dir "$HARNESS"
  state_set version "$(plugin_version)"
  state_set marketplace "$MARKETPLACE"
  state_set plugin "$PLUGIN"
  state_set installed_at "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}

do_install() {
  preflight || return 1
  failed=0
  install_plugin || failed=1
  install_links || failed=1
  install_settings || failed=1
  if [ "$failed" = 1 ]; then bad "a step failed; read the lines above, then run ./install.sh status"; return 1; fi
  record_state
  head_ "Done"
  say "  The permission rules live in the settings file of each workspace. Run ./install.sh scaffold [folder] to create it."
  say "  Start a new Claude Code session, or run /reload-plugins in an open one."
  say "  Check the result with: ./install.sh status"
}

# ---------- update ----------

do_update() {
  head_ "Update"
  if command -v git >/dev/null 2>&1 && [ -d "$HARNESS/.git" ]; then
    if [ -n "$(git -C "$HARNESS" status --porcelain 2>/dev/null)" ]; then warn "the folder has local changes; skipped git pull"
    elif ask "Run git pull --ff-only in $HARNESS?"; then
      if run git -C "$HARNESS" pull --ff-only; then log "git pull"; else bad "git pull failed; nothing was installed"; return 1; fi
    fi
  else warn "not a git folder; skipped git pull"; fi
  do_install
}

# ---------- status ----------

CHECK_FAILS=0
check() { # check <label> <command...>
  label=$1; shift
  if "$@" >/dev/null 2>&1; then ok "$label"; else bad "$label"; CHECK_FAILS=$((CHECK_FAILS + 1)); fi
}

# the guard must block a secret for the right reason and let a plain read through; exit 2 alone also means "no bun"
guard_blocks_secret() {
  guard="$HARNESS/plugins/harness/hooks/run-guard.sh"
  reason=$(printf '{"tool_name":"Read","tool_input":{"file_path":"%s/.ssh/id_rsa"},"cwd":"/tmp"}' "$HOME" | env -i HOME="$HOME" PATH=/usr/bin:/bin sh "$guard" 2>&1 >/dev/null)
  [ $? -eq 2 ] || return 1
  case $reason in *secret*) ;; *) return 1 ;; esac
  printf '{"tool_name":"Read","tool_input":{"file_path":"%s/README.md"},"cwd":"/tmp"}' "$HARNESS" | env -i HOME="$HOME" PATH=/usr/bin:/bin sh "$guard" >/dev/null 2>&1
}

statusline_renders() {
  out=$(printf '{"model":{"display_name":"Test"}}' | bash "$HARNESS/config/statusline/statusline.sh" 2>/dev/null)
  [ -n "$out" ]
}

do_status() {
  head_ "Status of the harness at $HARNESS"
  CHECK_FAILS=0
  check "claude in PATH" command -v claude
  command -v claude >/dev/null 2>&1 && check_claude_version
  BUN=$(find_bun) || BUN=""
  check "bun found for the guard (${BUN:-none})" test -n "$BUN"
  check "jq in PATH (status line)" command -v jq
  check "perl in PATH (status line)" command -v perl
  check "marketplace '$MARKETPLACE' points to this folder" marketplace_is_here "$MARKETPLACE"
  check "plugin $PLUGIN installed" has_plugin "$PLUGIN"
  check "rules link $RULES_LINK" link_points_to "$RULES_LINK" "$HARNESS/rules"
  check "path link $ALIAS_LINK" link_points_to "$ALIAS_LINK" "$HARNESS"
  check "command link $COMMAND_LINK" link_points_to "$COMMAND_LINK" "$HARNESS/tools/ste-check/ste-check.sh"
  [ -n "$BUN" ] && check "general settings merged" "$BUN" "$HARNESS/config/settings/merge-settings.mjs" --status
  check "guard blocks a read of ~/.ssh with a bare PATH" guard_blocks_secret
  check "status line renders" statusline_renders
  if [ -f "$STATE" ]; then ok "state: version $(state_values version | tail -1), installed $(state_values installed_at | tail -1)"; else warn "no state file yet"; fi
  if [ "$CHECK_FAILS" -eq 0 ]; then printf '\n  All checks pass.\n'; else printf '\n  %s check(s) failed. Run ./install.sh install to repair.\n' "$CHECK_FAILS"; fi
  [ "$CHECK_FAILS" -eq 0 ]
}

# ---------- clean ----------

restore_old_rules() {
  for backup in $(state_values rules_backup); do
    [ -d "$backup" ] || continue
    for name in $LEGACY_RULES; do
      [ -f "$backup/$name" ] && [ ! -e "$RULES/$name" ] && run cp "$backup/$name" "$RULES/$name" && ok "restored $RULES/$name from $backup"
    done
  done
}

do_clean() {
  if [ "$FULL" = 1 ]; then head_ "Clean (full)"; else head_ "Clean (light)"; fi
  say "  Removes: the plugin, the marketplace, the rules link, the path link and the ste-check command."
  [ "$FULL" = 1 ] && say "  Also: reverts the general settings that the install added, restores the old rules, removes the state (the log stays)."
  [ "$FULL" = 1 ] || say "  Keeps: your settings, the backups and the state. Run clean --full to remove those too."
  say "  Never touches: your CLAUDE.md files and the settings files of your workspaces."
  ask "Continue?" || { warn "cancelled"; return 1; }
  has_plugin "$PLUGIN" && run claude plugin uninstall "$PLUGIN" --scope user && ok "removed $PLUGIN" && log "removed $PLUGIN"
  marketplace_is_here "$MARKETPLACE" && run claude plugin marketplace remove "$MARKETPLACE" && ok "removed marketplace '$MARKETPLACE'" && log "removed marketplace $MARKETPLACE"
  for link in "$RULES_LINK:$HARNESS/rules" "$ALIAS_LINK:$HARNESS" "$COMMAND_LINK:$HARNESS/tools/ste-check/ste-check.sh"; do
    path=${link%%:*}; target=${link#*:}
    if link_points_to "$path" "$target"; then run rm "$path" && ok "removed link $path" && log "removed link $path"
    elif [ -e "$path" ] || [ -L "$path" ]; then warn "kept $path: it does not point to this folder"; fi
  done
  revert_failed=0
  if [ "$FULL" = 1 ]; then
    if [ -z "$BUN" ]; then warn "bun not found; settings not reverted"; revert_failed=1
    elif [ "$DRY" = 1 ]; then "$BUN" "$HARNESS/config/settings/merge-settings.mjs" --revert --dry-run
    else "$BUN" "$HARNESS/config/settings/merge-settings.mjs" --revert && log "reverted settings" || revert_failed=1; fi
    restore_old_rules
    if [ "$revert_failed" = 1 ]; then bad "settings not reverted; the state stays, so repair the settings file and run clean --full again"; return 1; fi
    if [ "$DRY" != 1 ] && [ -d "$STATE_DIR" ]; then
      rm -f "$STATE" "$STATE_DIR/settings-added.json"
      ok "removed the state (the log stays at $LOG)"
    fi
  fi
  head_ "Clean done"
}

# ---------- scaffold ----------

# Creates the folders and files of a workspace with tools/scaffold.sh, after a dry run that the owner confirms.
do_scaffold() {
  head_ "Scaffold a workspace"
  folder=$SCAFFOLD_DIR
  if [ -z "$folder" ] && [ -t 0 ] && [ "$YES" != 1 ]; then
    printf '  Workspace folder [%s]: ' "$PWD"
    read -r folder || return 1
  fi
  folder=${folder:-$PWD}
  case $folder in "~"*) folder="$HOME${folder#\~}" ;; esac
  [ -d "$folder" ] || { bad "folder not found: $folder"; return 1; }
  sh "$HARNESS/tools/scaffold.sh" "$folder" --dry-run
  [ "$DRY" = 1 ] && return 0
  ask "Create these files in $folder? Existing files stay as they are" || { warn "cancelled"; return 1; }
  sh "$HARNESS/tools/scaffold.sh" "$folder" && log "scaffolded $folder"
}

# ---------- menu ----------

clear_screen() { [ -t 1 ] && printf '\033[H\033[2J\033[3J'; }

# one line that shows the state of each part, drawn at the top of the menu
summary_line() {
  plugin="no"; has_plugin "$PLUGIN" && plugin="yes"
  links="no"; link_points_to "$RULES_LINK" "$HARNESS/rules" && link_points_to "$ALIAS_LINK" "$HARNESS" && link_points_to "$COMMAND_LINK" "$HARNESS/tools/ste-check/ste-check.sh" && links="yes"
  settings="no"; [ -n "$BUN" ] && "$BUN" "$HARNESS/config/settings/merge-settings.mjs" --status >/dev/null 2>&1 && settings="yes"
  printf '  plugin: %s   links: %s   settings: %s   version: %s\n' "$plugin" "$links" "$settings" "$(plugin_version)"
}

pause() {
  printf '\n  Press Enter to return to the menu '
  read -r _ || return 0
}

menu() {
  while :; do
    clear_screen
    printf '%sHarness%s  %s\n' "$BOLD" "$OFF" "$HARNESS"
    summary_line
    say ""
    say "  1) Install or repair"
    say "  2) Update (git pull, then install)"
    say "  3) Status"
    say "  4) Clean: remove the plugin and the links, keep settings"
    say "  5) Clean full: also revert settings and restore old rules"
    say "  6) Reinstall: clean, then install"
    say "  7) Dry run of install (change nothing)"
    say "  8) Scaffold a workspace: the tasks/ and docs/ folders, guard.yml and the settings file"
    say "  q) Quit"
    printf '\n  Choose: '
    read -r choice || return 0
    case $choice in
      q | Q) return 0 ;;
      1 | 2 | 3 | 4 | 5 | 6 | 7 | 8) clear_screen ;;
      *) continue ;;
    esac
    case $choice in
      1) do_install ;;
      2) do_update ;;
      3) do_status ;;
      4) FULL=0; do_clean ;;
      5) FULL=1; do_clean; FULL=0 ;;
      6) FULL=0; do_clean && do_install ;;
      7) old_dry=$DRY; DRY=1; do_install; DRY=$old_dry ;;
      8) do_scaffold ;;
    esac
    pause
  done
}

usage() {
  sed -n '2,4p' "$0" | sed 's/^# \{0,1\}//'
  say ""
  say "  install     Add the plugin, the links and the general settings (the default step of the menu)"
  say "  update      git pull, then install"
  say "  status      Check each part and test the guard and the status line"
  say "  clean       Remove the plugin and the links. --full also reverts settings and restores old rules"
  say "  reinstall   clean, then install"
  say "  scaffold    Create the folders and files of a workspace: scaffold [folder], default the current folder"
  say "  --yes       Answer yes to each question"
  say "  --dry-run   Show each step and change nothing"
}

# ---------- main ----------

for arg in "$@"; do
  case $arg in
    install | update | status | doctor | clean | reinstall | scaffold) COMMAND=$arg ;;
    --full) FULL=1 ;;
    --yes | -y) YES=1 ;;
    --dry-run | -n) DRY=1 ;;
    -h | --help | help) usage; exit 0 ;;
    -*) bad "unknown argument: $arg"; usage; exit 2 ;;
    *) if [ "$COMMAND" = scaffold ] && [ -z "$SCAFFOLD_DIR" ]; then SCAFFOLD_DIR=$arg; else bad "unknown argument: $arg"; usage; exit 2; fi ;;
  esac
done

BUN=$(find_bun) || BUN=""

if [ -z "$COMMAND" ]; then
  if [ -t 0 ]; then menu; exit 0; fi
  usage; exit 2
fi

case $COMMAND in
  install) do_install ;;
  update) do_update ;;
  status | doctor) do_status ;;
  clean) do_clean ;;
  reinstall) do_clean && do_install ;;
  scaffold) do_scaffold ;;
esac
