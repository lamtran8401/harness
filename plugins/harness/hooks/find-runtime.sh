# Sourced by run-guard.sh, install.sh, scaffold.sh and the install test.
# find_bun prints the path of a bun binary, or returns 1. The guard runs on bun, because bun parses YAML.
# A hook starts with the PATH of the shell that started Claude Code, so bun can sit outside PATH.
find_bun() {
  command -v bun 2>/dev/null && return 0
  for candidate in "${BUN_INSTALL:-$HOME/.bun}/bin/bun" /usr/local/bin/bun /opt/homebrew/bin/bun /usr/bin/bun; do
    [ -x "$candidate" ] && { echo "$candidate"; return 0; }
  done
  return 1
}
