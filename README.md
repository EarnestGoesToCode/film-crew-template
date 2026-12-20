# Film crew template

A starting point for a short film that looks 3D but is drawn in 2D: no
WebGL, no 3D library, no npm packages. One director agent plans, writes
tickets, reviews and merges; two local workers write all the code, for
free, on your own machine.

NEW-FILM.md is how to start one. BRIEF.md is the form you fill in.
AGENTS.md is the contract the director works by.

## Parts
- `src/` the renderer, plain ES modules that run in Node and the browser.
- `src/film.js` the frame rate and length, and nowhere else.
- `render.js` the CLI: `--frame N`, `--stills`, `--all`.
- `index.html` plays the same scene live through a canvas.
- `tools/` the server and the contact sheet.
- `crew/` the dispatcher, the still helper and the stats collector.
- `tickets/` every piece of work, one file each.
- `dashboard.html` the film, render progress, crew metrics, contact sheet.
- `.crew/director.json` where the director records its own cost.

## Commands
    ./setup.sh                          # once: git, the two worker worktrees
    node crew/dispatch.mjs qwen-1 T-001 # hand a ticket to a worker
    ./test.sh                           # the whole suite
    node render.js --all                # every frame, and out/film.mp4
    node tools/contact-sheet.js         # the whole film as one image
    node crew/stats.mjs --with-tests    # refresh the dashboard's numbers
    node tools/serve.js                 # dashboard and the live player

## State
A fresh clone is deliberately red: the tests that need `src/scene.js` fail,
because each film writes its own. `tickets/T-001-scene-skeleton.md` fixes
exactly that and is the first job.
