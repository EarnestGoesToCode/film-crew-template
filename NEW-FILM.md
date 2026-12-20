# Starting a new film from this template

Five minutes of setup, then the crew does the rest.

    git clone <this repo> ../my-film
    cd ../my-film
    rm -rf .git && ./setup.sh     # fresh history, two worker worktrees

Then, in order:

1. **Write BRIEF.md.** Replace everything in angle brackets. The beats go
   in SECONDS, not frames. Decide the last image before you start.
2. **Set the length.** `src/film.js` holds `FPS` and `FRAMES` and nothing
   else does. 60 fps; `FRAMES` is 60 x the length in seconds.
3. **Fill in T-001.** `tickets/T-001-scene-skeleton.md` is written except
   for the bracketed parts: the camera's start and end, the sky, and the
   per-frame step the test should allow. Set `Status: in progress (qwen-1)`
   and commit it.
4. **Open the folder in your agent tool and paste KICKOFF.txt.**

The director is whatever agent you put in the chair. It reads AGENTS.md,
which most agent tools look for by default. Check one thing before a long
run: that it can view PNG images. Every real defect in the first film was
caught by eye, not by a test, and AGENTS.md says plainly that if the
director cannot see images, you have to review the stills yourself.

## While it runs

    node tools/serve.js

Then leave `http://localhost:8080/dashboard.html` open: the film, live
render progress, what the local workers have cost you, and the latest
contact sheet.

## What never changes between films
The engine in `src/` listed in BRIEF.md, everything in `crew/` and
`tools/`, `dashboard.html`, `render.js`, `index.html`, `AGENTS.md`,
`test.sh`, `setup.sh`.

## What every film writes for itself
`src/scene.js`, `src/env.js`, `src/timeline.js`, `src/sky.js` and whatever
modules the subject needs. These are never carried between films — copying
the last film's sea into a film with no sea is how a project gets confusing.

Techniques are worth carrying, though, and reading beats reinventing.
Proven and worth stealing from past films: smooth value noise, per-pixel
relighting through the face-id map, a volumetric light shaft hidden behind
a scene depth buffer, parallax bands with a distance fade, and contact
shadows plus light pools on ground geometry.
