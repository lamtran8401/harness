#!/bin/sh
# Adds the plugin for the user, links the shared rules into ~/.claude/rules/harness, and links this folder at ~/.claude/harness. Safe to run again.
set -eu
HARNESS="$(cd "$(dirname "$0")" && pwd)"
RULES="$HOME/.claude/rules"
TARGET="$RULES/harness"
ALIAS="$HOME/.claude/harness"

if [ -e "$TARGET" ] && [ ! -L "$TARGET" ]; then
  echo "$TARGET exists and is not a link. Move it away first." >&2
  exit 1
fi

if [ -e "$ALIAS" ] && [ ! -L "$ALIAS" ]; then
  echo "$ALIAS exists and is not a link. Move it away first." >&2
  exit 1
fi

if claude plugin marketplace list 2>/dev/null | grep -q "$HARNESS"; then
  echo "marketplace: already added"
else
  claude plugin marketplace add "$HARNESS"
fi
claude plugin install harness@local --scope user

# the personal rules now live in the harness; keep the old files in a backup folder
mkdir -p "$RULES"
BACKUP="$HOME/.claude/rules-backup-$(date +%Y%m%d-%H%M%S)"
for name in comments.md writing.md testing.md; do
  if [ -f "$RULES/$name" ]; then
    mkdir -p "$BACKUP"
    mv "$RULES/$name" "$BACKUP/$name"
    echo "moved $RULES/$name to $BACKUP/"
  fi
done
ln -sfn "$HARNESS/rules" "$TARGET"
echo "rules: $TARGET -> $HARNESS/rules"
# the rules, agents and skills name this fixed path, so the folder can sit anywhere
ln -sfn "$HARNESS" "$ALIAS"
echo "harness: $ALIAS -> $HARNESS"
echo "Done. Start a new session, or run /reload-plugins in an open one."
