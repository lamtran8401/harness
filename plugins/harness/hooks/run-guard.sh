#!/bin/sh
# Runs guard.mjs with a bun that find-runtime.sh finds. Bun reads .claude/guard.yml. With no bun the guard cannot check, so it blocks the call (exit 2).
HERE="$(cd "${0%/*}" && pwd)"
. "$HERE/find-runtime.sh"

BUN="$(find_bun)" || {
  echo "Blocked: the harness guard needs bun and found none. Install bun (https://bun.sh), or run ./install.sh doctor. Tell the owner." >&2
  exit 2
}
exec "$BUN" "$HERE/guard.mjs"
