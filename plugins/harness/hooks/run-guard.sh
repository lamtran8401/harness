#!/bin/sh
# Runs guard.mjs with a node that find-node.sh finds. With no node the guard cannot check, so it blocks the call (exit 2).
HERE="$(cd "${0%/*}" && pwd)"
. "$HERE/find-node.sh"

NODE="$(find_node)" || {
  echo "Blocked: the harness guard needs node and found none. Install node, or run ./install.sh doctor. Tell the owner." >&2
  exit 2
}
exec "$NODE" "$HERE/guard.mjs"
