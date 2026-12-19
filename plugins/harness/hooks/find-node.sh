# Sourced by run-guard.sh and by install.sh. find_node prints the path of a node binary, or returns 1.
# A hook starts with the PATH of the shell that started Claude Code, and node often lives only in nvm, fnm or volta.
find_node() {
  command -v node 2>/dev/null && return 0
  for candidate in \
    "$(ls -d "${NVM_DIR:-$HOME/.nvm}"/versions/node/*/bin/node 2>/dev/null | sort -V | tail -1)" \
    "$(ls -d "$HOME"/.local/share/fnm/node-versions/*/installation/bin/node 2>/dev/null | sort -V | tail -1)" \
    "$HOME/.volta/bin/node" \
    /usr/local/bin/node \
    /opt/homebrew/bin/node \
    /usr/bin/node; do
    [ -n "$candidate" ] && [ -x "$candidate" ] && { echo "$candidate"; return 0; }
  done
  return 1
}
