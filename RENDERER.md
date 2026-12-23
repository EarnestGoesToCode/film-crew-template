# Renderer V2 guide

## A frame from start to finish

The production owns src/film.js (TITLE, FPS, FRAMES and derived DURATION) and src/scene.js (WIDTH, HEIGHT, timing exports and renderFrame). The starter delegates to benchmark/orrery.js. Replace that adapter for each production. Leave the calibration module and approved references alone.

Use seconds for camera and subject animation. A sample takes a fractional frame number, builds a camera at the buffer dimensions, fills the background, draws geometry and composites light and atmosphere. Every call overwrites every pixel. Use seeded hashes for variation and derive motion from time so scrubbing works in either direction.

Wrap the sample with shutter() from src/shutter.js. It averages two exposures at ±0.125 frame for a 180° shutter and clamps negative times at zero. An eight-second production at 60 fps draws frames 0 through 479. Offline output uses both samples at full resolution. The browser runs the same scene at up to 640 pixels wide.

## Build a shot

- **Camera.** Use createCamera from src/camera.js with position, target, vertical field of view in degrees, width, height and near distance. World units are metres, +Y is up and +Z is forward. Screen Y increases downwards.
- **Shape.** Start with a clean silhouette. src/geometry.js has sphere, torus and lathe. A lathe profile lists radius, height and the radial and vertical components of the normal in order. Duplicate a profile point with a different normal for a machined lip. Increase segments for the closest view. Smooth normals alone leave a polygonal outline.
- **Edges.** Use smoothPatch on a contiguous curved patch with coincident vertices. Split at creases. Use roundedFace from src/rounded.js for a panel facing −X with rounded corners, bevels and optional panel, brass or ivory material. pose(origin, axis, radians) transforms points and normals. Its toLocal helper anchors texture coordinates to moving objects.
- **Visibility.** Pass convex faces with outward winding and RGB colour to drawFaces in src/render3d.js. Supply one normal per vertex for smooth shading. Keep overlapping solids in one call with depthTest enabled. A fresh depth buffer starts with each call. Plain faces retain painter ordering. Transparent depth-tested faces blend far to near against solid depth. Split intersecting transparent sheets into separate pieces.
- **Light and surface.** Start with studioLight and finish from src/materials.js. Adjust metal and gloss from 0 to 1. Supply texture(position, depth, normal) for a multiplier and reflection(x, y, z) for environment RGB. Use woodGrain, enamelSurface, steelSurface or slateSurface as appropriate. For outdoor shots use makeShade from src/lighting.js. Ground objects with softShadow in the receiving surface. Reflections and shadows are analytic approximations.
- **Detail.** A face surface receives lit RGB, world position, normal, camera depth and camera. Return RGB in the 0–255 range. Copy any scratch vectors you retain. Fade fine texture at distance. Keep bloom on a separate light layer. Check highlights, seams, shadow contact and distant shimmer at playback speed.

## Two independent comparisons

**Renderer calibration** uses six fixed poses at 960 × 540 from an eight-second, 60 fps shot. Flat is a deliberately coarse control of the same animation. V2 is the approved detailed version. These are independent of a production's duration and camera.

    node tools/benchmark.js --check
    node render.js --benchmark --stills
    node render.js --benchmark --all

The first command checks raw RGBA hashes and reports per-frame times excluding compression. Timings vary by machine. The other two commands render full-resolution calibration images or the whole reel in out/benchmark/reel/. Use Compare to inspect a change before deciding whether to approve a new release. A hash difference is a review signal. Avoid replacing references just to silence a mismatch.

**Production review** uses up to ten evenly spaced frames, including both endpoints. Choose a name for each milestone.

    node tools/compare.js --capture lighting
    node tools/compare.js lighting
    node tools/serve.js 8080

Run the first command before edits and the second after each visual merge. Open [the lighting comparison](http://127.0.0.1:8080/compare.html?film=lighting). Drag the wipe, choose a side or use the arrow keys to step between poses. The viewer refreshes automatically. Omitting a name uses film. A baseline cannot be overwritten by recapturing it. Use a fresh name after a format or timing change. Preserve out/compare/ separately if a baseline needs to travel with the production.
