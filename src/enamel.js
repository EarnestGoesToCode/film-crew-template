// Banded walls and brushed enamel for large panels or smooth curved trim.
// --- the wall bands ---

// The vertical gradient of one wall, as `n` bands from y0 to y1. The bands
// are integer RGB: below the sills they are occluded (darker), the middle
// bands carry the body midtone exactly, and the upper panels lift toward a
// cold sky reflection. Returns { edges, colours }: `edges` has n+1 heights
// (y0 .. y1), `colours` has n [r,g,b] triples, one per band.
export function wallBands(base, y0, y1, n = 10) {
  if (!Number.isInteger(n) || n < 2 || !(y1 > y0)) throw new RangeError('Invalid wall bands');
  const edges = [];
  const colours = [];
  for (let i = 0; i <= n; i++) edges.push(y0 + ((y1 - y0) * i) / n);
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1); // 0 at the sill, 1 at the wall top
    // Occlusion below the sills, easing out by mid-height; a gentle sky lift
    // above it. The middle of the wall keeps the body colour exactly.
    let m;
    if (f <= 0.45) m = 0.93 + (0.07 * f) / 0.45;
    else m = 1.0 + (0.1 * (f - 0.45)) / 0.55;
    if (Math.abs(m - 1) < 0.006) m = 1; // the midtone bands stay exact
    colours.push([
      Math.round(base[0] * m),
      Math.round(base[1] * m),
      Math.round(base[2] * m + (f > 0.55 ? (f - 0.55) * 6 : 0)),
    ]);
  }
  return { edges, colours };
}

// One -Z-facing wall rectangle split into band quads. `bands` is the object
// from wallBands; the rectangle is cut at every band edge inside it, so the
// result tiles [ya, yb] exactly with no overlap and no gap. Winding matches
// a panel facing -Z, towards the camera.
export function bandedWall(xa, xb, ya, yb, z, bands) {
  const out = [];
  const { edges, colours } = bands;
  for (let i = 0; i < colours.length; i++) {
    const y0 = Math.max(ya, edges[i]);
    const y1 = Math.min(yb, edges[i + 1]);
    if (y1 - y0 < 1e-9) continue;
    out.push({
      pts: [[xb, y0, z], [xa, y0, z], [xa, y1, z], [xb, y1, z]],
      colour: colours[i],
    });
  }
  return out;
}

// --- the curved-section surfaces ---

// The shared per-pixel terms of the two surface callbacks. `pos` and
// `normal` are the smooth.js scratch vectors (refilled per pixel, never
// retained); `cam` is the camera of the frame being drawn. The highlight is
// the grazing term — where the surface turns away from the view — lifted
// towards cool blue, over a faint sky gradient and a brushed streak that is
// anchored to object space (world x minus originX).
function sheen(rgb, pos, normal, cam, originX, originY, cool, brushAmt) {
  let vx = cam.pos[0] - pos[0];
  let vy = cam.pos[1] - pos[1];
  let vz = cam.pos[2] - pos[2];
  const vl = Math.hypot(vx, vy, vz) || 1;
  vx /= vl;
  vy /= vl;
  vz /= vl;
  const nd = Math.abs(normal[0] * vx + normal[1] * vy + normal[2] * vz);
  const graze = 1 - nd; // 0 facing the view, 1 edge-on
  const g2 = graze * graze;
  const lx = pos[0] - originX;
  const brush = Math.sin(lx * 26 + (pos[1] - originY) * 4) * brushAmt;
  const sky = Math.max(0, Math.min(1, (pos[1] - originY) / 3.4)) * 2.5;
  const lift = g2 * cool + sky + brush;
  return [rgb[0] + lift * 0.7, rgb[1] + lift * 0.9, rgb[2] + lift * 1.3];
}

// The enamel surface callback of a moving object, anchored at its
// origin. Use as face.surface on smooth painted metal.
export function enamelSurface(originX = 0, originY = 0) {
  return function enamel(rgb, pos, normal, depth, cam) {
    return sheen(rgb, pos, normal, cam, originX, originY, 15, 1.1);
  };
}

// The steel surface callback uses the same terms with a
// brighter, cooler highlight and crisper machining.
export function steelSurface(originX = 0, originY = 0) {
  return function steel(rgb, pos, normal, depth, cam) {
    return sheen(rgb, pos, normal, cam, originX, originY, 24, 1.8);
  };
}