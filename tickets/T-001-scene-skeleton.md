Status: open

# T-001: Block the first shot

## Goal
Replace the calibration adapter with this film's first continuous camera move. Read the approved BRIEF.md before starting. Leave the calibration scene intact.

## Files this ticket may touch
- src/film.js
- src/scene.js
- src/timeline.js
- src/env.js
- src/sky.js
- test/scene.test.js
- test/timeline.test.js

## Done when
- Set TITLE, FPS and FRAMES in src/film.js from the brief. Preserve DURATION = FRAMES / FPS.
- Keep src/scene.js exporting WIDTH, HEIGHT, FPS, FRAMES, DURATION and renderFrame(buffer, fractionalFrame). Use shutter() around a complete sample. Draw at buffer dimensions, including reduced test sizes. No production imports from benchmark/.
- Implement cameraAt(frame,width,height) in src/timeline.js using seconds and the existing camera. Define the environment and sky. Include simple moving silhouettes so parallax and the riskiest transition can be judged early.
- Start pose, final pose, lens and time of hardest move are specified below by the director before dispatch. A continuous path covers every beat and never jumps at boundaries. Geometry stays in view.
- Test deterministic seeking, a fractional frame, the exact endpoints and continuity at every beat. Render first, middle and last frame plus the risky move. Existing tests and reference data stay intact.

## Test
```
./test.sh
node render.js --stills
```

## Notes from the director
Before assigning, replace this paragraph with the title, seconds, frame rate, endpoint positions and targets, field of view, movement limits, key light and the time and appearance of the risky transition.
