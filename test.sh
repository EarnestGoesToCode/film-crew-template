#!/bin/sh
# Runs the unit tests. A ticket may name a narrower command.
# Keep timing checks stable and avoid discovering tests in worker worktrees.
exec node --test --test-concurrency=3 'test/**/*.test.js'