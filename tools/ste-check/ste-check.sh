#!/bin/sh
# Runs ste-check.ts with a node that find-runtime.sh finds, so that `ste-check <file>` works from any folder.
# install.sh links ~/.local/bin/ste-check to this file.
HERE="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
. "$HERE/../../plugins/harness/hooks/find-runtime.sh"
NODE="$(find_node)" || { echo "ste-check needs node and found none" >&2; exit 2; }
exec "$NODE" "$HERE/ste-check.ts" "$@"
