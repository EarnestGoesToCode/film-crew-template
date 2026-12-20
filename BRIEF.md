# Brief: <TITLE>

Replace everything between angle brackets. Delete the notes in square
brackets once you have written the section. Everything not in brackets is
the same for every film and should be left alone.

## Goal
A <LENGTH>-second, one-take shot at 1280x720, 60 fps (<FRAMES> frames),
that looks like a real 3D scene but is drawn with plain 2D drawing: no
WebGL, no 3D library. Depth comes from tricks the crew writes itself:
perspective projection, painter's order, parallax, atmospheric haze,
shading by light direction, soft shadows, fog and bloom.

One continuous camera move. No cuts.

## The shot
<Two or three sentences: where we are, what time of day, what the weather
is doing, what moves, and where the camera goes.>

[Write this so somebody could storyboard it without asking a question.
Name the light sources — they are what the renderer actually draws.]

### Beats, in seconds
[Four or five beats. Give each one a span in SECONDS, never in frames, so
the brief survives a change of frame rate. Each beat must earn its time:
if nothing enters, leaves, changes colour or changes scale during a beat,
it is too long. The first film's first third was a held shot and it read as
slow on screen.]

- **0–<A> s — <name>.** <What is on screen, what moves, what changes.>
- **<A>–<B> s — <name>.** <...>
- **<B>–<C> s — <name>.** <...>
- **<C>–<LENGTH> s — <name>.** <How it ends. Decide the last image now.>

## What makes it read as 3D
[The crew must earn depth; nothing in the stack gives it away free. List
the specific cues THIS film will use. Some that have worked:]

- **A moving camera.** One continuous path. The strongest depth cue there
  is, because everything parallaxes at its own rate.
- **Near-field geometry** crossing the frame fast against a slow background.
- **Layered particles** (snow, rain, dust, spray) with size, speed, blur and
  opacity all bound to distance.
- **A volumetric light shaft** that fattens when it points at the camera and
  is cut off where solid things are in front of it.
- **Atmospheric haze** that grows with distance and takes the colour of the
  sky behind it.
- **A specular path** from a bright light on water, ice or wet ground,
  broken up by the surface.
- **Per-pixel detail that fades with distance,** so far surfaces stay smooth
  and near ones resolve as the camera closes.

## The hard risks, named up front
[One or two things that could sink the film. Say when to attack them. The
rule learned the hard way: build the risky thing EARLY as a rough grey-box,
not last. Three defects in the first film only showed up once a feature was
wired into a real frame rather than a preview.]

1. <risk, and when to prove it>
2. <risk, and when to prove it>

## How it is built (zero installs)
- Plain JavaScript (ES modules) that runs in Node and in a browser.
- The renderer draws into its own RGBA pixel buffer. Node writes frames as
  PNG with the built-in zlib, so no npm packages are needed.
- `node render.js --frame 450` writes one still to out/frame-0450.png.
- `node render.js --all` writes every frame and, if ffmpeg is present,
  joins them into out/film.mp4 while keeping out/progress.json current.
- `index.html` plays the same scene live in a browser through a canvas.
- `node tools/contact-sheet.js` renders twenty frames across the film into
  one grid image. This is how the whole film gets judged.
- `node tools/serve.js` serves the player and dashboard.html.
- No `Math.random` anywhere: randomness is a hash of position, so a frame
  always renders the same bytes.

## Smoothness
60 fps, and a shutter. Thirty frames a second strobes on a drifting camera,
and frame rate alone does not fix it: an instantaneous sample has no motion
blur, so anything fast flickers however often you sample it. Each output
frame is the average of two or three renders taken across a 180-degree
shutter. `FPS` and `FRAMES` live in `src/film.js` and nowhere else, and
every timeline function works in seconds or in normalized progress, so the
rate can change without moving the shot.

## What is already here
The engine and the whole crew harness, tested: the pixel buffer, the PNG
writer, vector, colour and maths helpers, the camera and perspective
projection, mesh helpers, polygon fill with a per-pixel face-id map,
depth-sorted face drawing, haze, light-direction shading, bloom, vignette
and layer compositing; dispatch, worktrees, stats, the dashboard, the
contact sheet and the server.

**The suite is red on a fresh clone: several tests fail because
`src/scene.js` does not exist yet.** `tickets/T-001-scene-skeleton.md` is
written and is the first job. Nothing else is wrong.

Each film writes its own `src/scene.js`, `env.js`, `timeline.js` and the
modules its subject needs. Those are never carried between films.

## Suggested ticket order
[The director decides. This shape has worked: skeleton, then the big
background elements, then the subject, then the light, then the risky
move, then the timeline, then polish rounds off contact sheets.]

1. Scene skeleton: `src/scene.js`, `env.js`, `timeline.js`, a camera path,
   a sky. Gets the suite green. (T-001 is written.)
2. <the largest background element>
3. <the next one>
4. <the subject>
5. <the key light and its effects>
6. <the risky move, grey-boxed>
7. <detail passes>
8. The timeline over <LENGTH> s, and index.html.
9. Polish rounds, chosen by the director from contact sheets.

## How the director checks work
- Tests: `./test.sh` must pass.
- Looks: after each visual ticket, the director looks at one still, the
  frame that shows the change best. Flat or wrong is a send-back, with
  numbers.
- Speed: a frame under 2 seconds including the shutter samples, so the
  full film renders in well under half an hour.

## Budget
The director keeps its messages short and reviews stills and contact
sheets, not every line of code.
