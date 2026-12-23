import { clamp, mix, smoothstep } from './mathutil.js';
import { vnoise } from './noise.js';

// Pale snow that catches on the up-facing shelves and the windblown tongues.
// Kept well under the highlight knee so the terrain never clips to white/cyan.
const SLATE_SNOW = [150, 168, 196];
// Tonal span of the strata and the fissure shadow, in 0-255 levels. The slate
// must read with at least 14 distinct levels between its highlights and its
// shadows; these amplitudes keep the visible range comfortably above that.
const STRATA_AMP = 18;
const FISSURE_AMP = 30;

// The output floor and ceiling: off pure black, off clipped white.
const SLATE_FLOOR = 6;
const SLATE_CEIL = 232;

// The per-pixel slate surface, shared by every face in a batch. A pure function
// of the interpolated world position, normal and depth, so it is deterministic
// and continuous across shared edges.
export function slateSurface({snowAmount = 0, snowColour = SLATE_SNOW, scale = 1} = {}) {
  return (rgb, pos, normal, depth, cam) => {
    const x = pos[0] * scale;
    const y = pos[1] * scale;
    const z = pos[2] * scale;
    // Fine detail fades with distance so the far rock stays calm and the
    // picture does not crawl.
    const fade = clamp(1 - (depth - 60) / 320, 0.12, 1);
    // Two-plus correlated scales of softly broken rock strata, warped in y so
    // the bands wander and never read as vertical bars.
    const strata =
      0.5 * vnoise(y * 0.11 + x * 0.03, z * 0.06 + 1.9) +
      0.32 * vnoise(y * 0.23 + x * 0.07, z * 0.15 + 6.3) +
      0.18 * vnoise(y * 0.5 + x * 0.13, z * 0.33 + 9.1);
    // Fissures: a ridged crease field, darkened along the creases. It wanders
    // with y so there are no pure-black vertical bars.
    const crease =
      1 - Math.abs(2 * vnoise(x * 0.09 + y * 0.05, z * 0.09 + y * 0.03 + 2.7) - 1);
    const fissure = crease * crease * crease;
    // Pale snow on the up-facing shelves, and windblown tongues up the lower
    // bank.
    const up = clamp(normal[1], 0, 1);
    const shelf = up * smoothstep(0.52, 0.8, vnoise(x * 0.11 + 5.5, z * 0.11 + 7.7));
    const low = 1 - smoothstep(2, 26, y);
    const tongue =
      low *
      smoothstep(0.55, 0.82, vnoise(x * 0.07 + 3.3, z * 0.07 + 1.1)) *
      (0.35 + 0.65 * up);
    const snow = clamp(shelf + tongue, 0, 1);

    // Tonal modulation: the strata lighten and darken the rock, the fissures
    // cut shadow into it. Both fade with depth.
    const tone = (strata - 0.5) * 2 * STRATA_AMP * fade;
    const dark = fissure * FISSURE_AMP * fade;
    let r = rgb[0] + tone - dark;
    let g = rgb[1] + tone - dark;
    let b = rgb[2] + tone - dark;
    // Pale snow mixes in over the shelves and the tongues.
    const sm = snow * clamp(snowAmount, 0, 1) * fade;
    r = mix(r, snowColour[0], sm);
    g = mix(g, snowColour[1], sm);
    b = mix(b, snowColour[2], sm);
    return [
      clamp(r, SLATE_FLOOR, SLATE_CEIL),
      clamp(g, SLATE_FLOOR, SLATE_CEIL),
      clamp(b, SLATE_FLOOR, SLATE_CEIL),
    ];
  };
}
