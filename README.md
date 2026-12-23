# Film Crew · Renderer V2

A short-film studio in plain JavaScript. Each frame is drawn from scratch into a 2D pixel buffer. A camera projects geometry, the renderer shades individual pixels, and FFmpeg assembles the frames. Scrub straight to any point in the shot. No WebGL or npm dependencies.

![The Orrery, a brass model with a moving celestial globe](benchmark/reference/v2/frame-0192-76020ff8590f.png)

**The Orrery** is the eight-second calibration reel. A fresh checkout plays it and passes the suite. Its scene and six pairs of comparison frames stay available after a production replaces the starter shot.

## Start a production

From the template on main, with Node 22 or newer and Git installed, run

    ./new-film.sh ../film-03

Open the new directory, fill in [the brief](BRIEF.md) and give [KICKOFF.txt](KICKOFF.txt) to the director. [New film setup](NEW-FILM.md) covers parallel workers and how to bring in future upgrades. [Renderer guide](RENDERER.md) covers geometry, lighting, materials and frame review.

## Watch and compare

    node tools/benchmark.js --check
    node tools/serve.js 8080

Open [Compare](http://127.0.0.1:8080/compare.html), [Player](http://127.0.0.1:8080/) or [Dashboard](http://127.0.0.1:8080/dashboard.html). The live canvas uses reduced resolution and may skip frames. Use the encoded film to judge motion at full speed.

## Review and export

    ./test.sh
    node render.js --frame 0
    node render.js --stills
    node tools/contact-sheet.js
    node render.js --all
    node crew/stats.mjs --with-tests

Full renders write numbered PNGs to out/. With FFmpeg and libx264 they also produce out/film.mp4. A VP9 encoder adds out/film.webm for browser playback. Keep the shareable movie outside out/ before running another full export.

Local outputs, crew logs and worktrees stay out of Git. The reference images in benchmark/reference/ ship with every clone.
