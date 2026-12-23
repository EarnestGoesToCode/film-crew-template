#!/bin/sh
# Clone committed main with independent objects, preserving upgrade ancestry.
set -eu
[ "$#" = 1 ] || { echo 'Usage: ./new-film.sh ../film-03' >&2; exit 2; }
case "$1" in
  /*) target=$1 ;;
  *) target=$PWD/$1 ;;
esac
[ ! -e "$target" ] && [ ! -L "$target" ] || { echo "Destination already exists: $target" >&2; exit 1; }
cd "$(dirname "$0")"
src=$PWD
git clone --quiet --no-hardlinks --single-branch --branch main --origin template "$src" "$target"
cd "$target"
# Avoid sending finished-film commits to the starter by accident.
git remote set-url --push template DISABLED
git branch --unset-upstream main
./setup.sh
node crew/stats.mjs --with-tests
node tools/benchmark.js
printf '\nReady in %s\nStart with BRIEF.md, then KICKOFF.txt.\n' "$PWD"
