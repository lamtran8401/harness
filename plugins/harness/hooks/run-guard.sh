#!/bin/sh
# Runs guard.mjs with a bun that find-runtime.sh finds. Bun reads .claude/guard.yml.
# Claude Code blocks a call only on exit 2, so each other end of the guard, a crash too, becomes exit 2.
HERE="$(cd "${0%/*}" && pwd)"
. "$HERE/find-runtime.sh"

BUN="$(find_bun)" || {
  echo "Blocked: the harness guard needs bun and found none. Install bun (https://bun.sh), or run ~/.claude/harness/install.sh status. Tell the owner." >&2
  exit 2
}
"$BUN" "$HERE/guard.mjs"
status=$?
[ "$status" -eq 0 ] && exit 0
[ "$status" -eq 2 ] || echo "Blocked: the harness guard stopped with exit $status. Tell the owner." >&2
exit 2
