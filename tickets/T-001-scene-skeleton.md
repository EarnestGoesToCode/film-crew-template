Status: open

# T-001: Scene skeleton, and the suite green again

This ticket is the same for every film except the bracketed parts. The
director fills those in from BRIEF.md before handing it out, and deletes
this paragraph.

## Goal
This project starts from a finished film's engine with that film's scene
removed, so several tests fail: `src/scene.js` does not exist and four
files import it. Stand up this film's own scene, environment and timeline —
a sky and a camera path that moves for the whole film — so the suite passes
and `node render.js --frame N` writes a picture. None of the subject yet:
that is later tickets. This is the spine everything else hangs on, so the
names below matter.

## Files this ticket may touch
- src/film.js
- src/scene.js
- src/env.js
- src/timeline.js
- src/sky.js
- test/film.test.js
- test/scene.test.js
- test/env.test.js
- test/timeline.test.js
- test/sky.test.js

Read first (do not edit): BRIEF.md (the beats and their seconds, and the
Smoothness section, which this ticket has to make possible), src/camera.js (`createCamera`, `project`, `horizonY`), src/buffer.js,
src/post.js (`bloom`, `vignette`, `clearLayer`, `compositeLayer`),
src/render3d.js (`drawFaces` and its optional `ids` map), src/haze.js,
src/lighting.js (`makeShade`), render.js, src/player.js,
tools/contact-sheet.js and crew/stats.mjs (the importers that are broken
now — see exactly what each one needs from scene.js).

## Spec (use these exact names; every later ticket depends on them)
No Node imports anywhere in src/: it must run in a browser too. No
`Math.random` anywhere — randomness must be a hash of position, so a frame
always renders the same bytes.

**src/film.js**, new, and importing nothing at all so anything may import
it without a cycle. This is the only place the rate and the length live:
```
export const FPS = 60;
export const FRAMES = <60 x the length in seconds>;
export const DURATION = FRAMES / FPS;
```

**src/scene.js**
- `export const WIDTH = 1280, HEIGHT = 720;` and
  `export { FPS, FRAMES } from './film.js';` — never a second copy of the
  rate or the length.
- `renderLayers(buf, frame, opts = {})` draws one frame into `buf`.
  `opts` is `{ models = true, post = true }`, each switching off a group of
  passes so tests can compare paths. For now: the sky, then (when `models`)
  a 2x layer for geometry composited down — set the layer up exactly as a
  later ticket will need it, with a `Uint16Array` of face ids cleared each
  frame and kept between calls like the layer itself, even though there are
  no faces yet — then (when `post`) bloom and vignette.
- `renderFrame(buf, frame)` draws everything, as `renderLayers` with no
  options.
- **`frame` may be fractional, everywhere.** The shutter ticket will render
  each output frame two or three times at sub-frame times and average them,
  so nothing in the chain may assume an integer, round one, or use one as
  an array index without deriving it. This is the single most important
  constraint in this ticket: getting it wrong means redoing the timeline.
- Nothing allocated per frame that can be allocated once.

**src/timeline.js** — every function works in seconds or in normalized
progress, never in a hardcoded frame number.
- `timeAt(frame)` -> seconds, `frame / FPS`.
- `cameraAt(frame, width = 1280, height = 720)` -> a camera from
  `createCamera`, following the move in BRIEF.md. For this ticket it need
  only be a smooth path with no stops: <start pos and target> easing to
  <end pos and target>. What matters now is that it is one continuous
  function of `frame` with no cuts, that it accepts fractional frames, and
  that consecutive frames are always close together.
- `progressAt(frame)` -> 0 at frame 0 rising smoothly to 1 at
  `FRAMES - 1`, the film's one "how far through are we" number, for later
  passes to read. Derive it from `FRAMES`, never from a literal.

**src/sky.js** — <the sky this film needs: the gradient, the key light's
direction, its glow, and anything stable like stars. Give exact colours and
exponents.>

**src/env.js**
- `envAt(frame)` -> the one per-frame settings object every later pass
  reads: at least `{ progress, t, sky, shade }`, where `shade` is the
  argument for `makeShade` in src/lighting.js. Build once at module load
  whatever does not change.

## Done when
- `./test.sh` passes with no failures, including the ones failing now. Do
  not change those tests to make them pass: `test/browser-safe.test.js` and
  `test/stats.test.js` are correct and go green because scene.js exists.
- New `test/film.test.js`: `FPS` is 60, `FRAMES` is what the brief's length
  implies, and `DURATION` is a whole number of seconds.
- New tests: `timeAt(FRAMES)` equals `DURATION`; `progressAt` is 0 at frame
  0, 1 at `FRAMES - 1`, and never decreases across 90 sampled frames;
  `cameraAt` returns a camera whose `pos` moves every frame and whose step
  between consecutive frames never exceeds <N> metres anywhere in the film;
  `cameraAt(100.5).pos` lies componentwise between `cameraAt(100).pos` and
  `cameraAt(101).pos`, `timeAt(100.5)` is strictly between its neighbours,
  and `renderFrame` at frame 100.5 fills every pixel without throwing
  (fractional frames work, which the shutter depends on). Scene:
  `renderFrame` fills every pixel (no alpha stays 0); the same frame twice
  gives the same bytes; two frames far apart differ; `post: false` differs
  from the default; one 1280x720 frame renders in under 1 second — say the
  measured time in the report.
- `node render.js --frame 0` and `node render.js --stills` write their
  PNGs, and `node tools/contact-sheet.js` writes out/contact-sheet.png.
  The director looks at the sheet. It will be nearly empty. That is correct
  for this ticket.

## Test
```
./test.sh
node render.js --stills && node tools/contact-sheet.js
```

## Notes from the director
- Tests use `node:test` and `node:assert/strict` only.
- Do not touch any file not listed above. Do not use the question tool: if
  something is unclear, make the simplest choice that fits the spec and say
  what you chose in your report.
- Commit as soon as the suite passes, then report.
