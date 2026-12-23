Status: done

# Template V2 and the calibration scene

## Goal
Make the shared renderer available to a new production without any previous film's history, assets or output. The owner requested direct implementation for this template upgrade. Future production tickets still use the crew.

## Files this ticket may touch
- Renderer and player modules in src/
- The benchmark scene and its release references in benchmark/
- Tools, crew configuration and tests
- Setup, documentation, entry pages and starter ticket

## Done when
A fresh project passes tests before a brief is written, produces deterministic benchmark frames, supports a separate film baseline and two independent worker worktrees, and renders a playable movie.

## Test
Run ./test.sh, node tools/benchmark.js and the new-film setup from a clean checkout. Review the wipe and film player.
