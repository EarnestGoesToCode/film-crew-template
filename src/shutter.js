import { createBuffer } from './buffer.js';

// Two midpoints of a 180-degree shutter. Keep scratch local to this shot.
// draw() must overwrite the entire destination, even when seeking backwards.
export function shutter(draw) {
  let second;
  return (out, frame) => {
    if (!second || second.width !== out.width || second.height !== out.height)
      second = createBuffer(out.width, out.height);
    draw(out, Math.max(0, frame - .125));
    draw(second, Math.max(0, frame + .125));
    const a = out.data, b = second.data;
    for (let i = 0; i < a.length; i++) a[i] = (a[i] + b[i] + 1) >> 1;
  };
}
