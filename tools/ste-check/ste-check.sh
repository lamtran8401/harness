#!/bin/sh
# Runs ste-check.ts with a bun that find-runtime.sh finds, so that `ste-check <file>` works from any folder.
# install.sh links ~/.local/bin/ste-check to this file.
HERE="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
. "$HERE/../../plugins/harness/hooks/find-runtime.sh"
BUN="$(find_bun)" || { echo "ste-check needs bun and found none" >&2; exit 2; }
exec "$BUN" "$HERE/ste-check.ts" "$@"
