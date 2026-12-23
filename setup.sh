#!/bin/sh
# Idempotent on clones. Never stage or commit outstanding production changes.
set -eu
cd "$(dirname "$0")"
if [ ! -e .git ]; then
  git init -b main
  git add -A
  git commit -m "chore: initialize film crew V2"
fi
git rev-parse --verify main >/dev/null
for n in 1 2; do
  tree=".worktrees/qwen-$n"
  branch="crew/qwen-$n"
  if [ -e "$tree" ]; then
    [ -f "$tree/.git" ] && [ "$(git -C "$tree" branch --show-current)" = "$branch" ] || {
      echo "Unexpected worktree at $tree" >&2
      exit 1
    }
  elif git show-ref --verify --quiet "refs/heads/$branch"; then
    git worktree add "$tree" "$branch"
  else
    git worktree add -b "$branch" "$tree" main
  fi
done
git worktree list
