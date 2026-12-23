# Film Crew · Renderer V2

Can a frontier AI model direct a short film while two coding agents on one computer build it? Film Crew tests that idea by having the agents write JavaScript that draws each frame from scratch.

<a href="https://github.com/EarnestGoesToCode/film-crew-template/releases/download/v2.0.0/The-Orrery.mp4">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="benchmark/reference/v2/frame-0192-76020ff8590f.png">
    <img src="docs/preview.gif" width="544" alt="Brass rings and small planets turn around a blue globe.">
  </picture>
</a>

**[Download The Orrery (MP4)](https://github.com/EarnestGoesToCode/film-crew-template/releases/download/v2.0.0/The-Orrery.mp4)** · 8 seconds · 1280 × 720 · 60 fps · [Release notes](https://github.com/EarnestGoesToCode/film-crew-template/releases/tag/v2.0.0)

**The Orrery** is the included benchmark. Its moving brass rings test depth, curved edges and reflections. Six saved camera poses let you compare a new renderer with the approved version even after you replace the starter scene.

## How the crew works

We’re currently testing **Astra in Codex** as the director and **Qwen 4** as the coding model.

- **Director.** Astra turns a human’s shot description into small tasks, reviews the code and rendered frames, and requests changes or merges the work.
- **Local workers.** Two coding agents share one Qwen 4 model (`qwen4:35b-a3b`) running on the same computer through Ollama. Each writes code and tests in a separate working copy so they can work in parallel.

Once the code is written, you can play the scene in a browser or render it in Node.js. Neither needs an AI model, WebGL or npm packages.

## Try the renderer

Use Git and Node.js 22 or newer. Run these commands in the template checkout.

```sh
./test.sh
node tools/benchmark.js --check
node tools/serve.js 8080
```

- [Player](http://127.0.0.1:8080/) draws the current shot at preview resolution.
- [Compare](http://127.0.0.1:8080/compare.html) lets you wipe between flat shading and V2, or compare a new build against the six saved V2 frames.
- [Dashboard](http://127.0.0.1:8080/dashboard.html) shows the export, contact sheet and crew statistics once generated.

## Start a film

From the template's local `main` branch, choose a new directory and run

```sh
./new-film.sh ../my-film
cd ../my-film
```

The script clones committed work, creates two worker worktrees, runs the suite and builds the benchmark. It leaves the new project independent and keeps a fetch-only link to the local template. Existing films can [review upgrades separately](NEW-FILM.md#bring-in-future-renderer-fixes).

1. Fill in [the brief](BRIEF.md). Decide on the opening, the hardest move and the last image.
2. Set the title and timing in [the film settings](src/film.js). Replace [the starter scene](src/scene.js) while keeping [the benchmark](benchmark/orrery.js) intact.
3. For an agent crew, read [the setup guide](NEW-FILM.md) and give the director [the kickoff instructions](KICKOFF.txt). You can also write the scene yourself.
4. Capture a production baseline before polish. [The renderer guide](RENDERER.md) covers geometry, lighting, materials and side-by-side review.

## Export

Install FFmpeg with `libx264` for MP4 export. From the production directory, run

```sh
node render.js --stills
node tools/contact-sheet.js
node render.js --all
node crew/stats.mjs --with-tests
```

Full renders write numbered frames and `out/film.mp4`. FFmpeg also creates `out/film.webm` when its VP9 encoder is available. To export The Orrery separately, use `node render.js --benchmark --all`. The benchmark reel goes to `out/benchmark/reel/`.

[Film 01 · Lighthouse](https://github.com/EarnestGoesToCode/lighthouse-film) · [Film 02 · Night Train](https://github.com/EarnestGoesToCode/train-film)
