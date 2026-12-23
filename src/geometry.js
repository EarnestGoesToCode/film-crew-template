// Revolve an ordered [radius, height, radial normal, vertical normal] profile
// around +Y. Duplicate a row with a different normal to create a hard rim.
import { add, cross, dot, normalize, scale, sub } from './vec3.js';

const turn = 2 * Math.PI;
export function lathe(centre, profile, sides, material) {
  if (!Number.isInteger(sides) || sides < 3) throw new RangeError('Need at least three sides');
  const faces = [];
  let prev;
  for (const [r, y, nr, ny] of profile) {
    if (!(r >= 0) || !Number.isFinite(r + y + nr + ny) || !(nr || ny))
      throw new RangeError('Invalid lathe profile');
    const ring = Array.from({ length: sides }, (_, i) => {
      const a = i * turn / sides, c = Math.cos(a), s = Math.sin(a);
      return { p: add(centre, [r*c, y, r*s]), n: normalize([nr*c, ny, nr*s]) };
    });
    if (prev && (prev.r !== r || prev.y !== y) && (r || prev.r)) {
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const v = [prev.ring[i], ring[i]];
        if (r) v.push(ring[j]);
        if (prev.r) v.push(prev.ring[j]);
        faces.push({ depthTest: true, ...material, pts: v.map(k => k.p), normals: v.map(k => k.n) });
      }
    }
    prev = { r, y, ring };
  }
  return faces;
}

export function sphere(centre, radius, material, sides = 40, rows = 20) {
  if (!(radius > 0) || !Number.isInteger(rows) || rows < 2) throw new RangeError('Invalid sphere');
  const profile = Array.from({ length: rows + 1 }, (_, i) => {
    const t = i * Math.PI / rows;
    const r = i === rows ? 0 : Math.sin(t), y = -Math.cos(t);
    return [r * radius, y * radius, r, y];
  });
  return lathe(centre, profile, sides, material);
}

export function torus(centre, radius, tube, material, sides = 80, rows = 12) {
  if (!(radius > tube && tube > 0) || !Number.isInteger(rows) || rows < 3)
    throw new RangeError('Invalid torus');
  const profile = Array.from({ length: rows + 1 }, (_, i) => {
    const t = (i % rows) * turn / rows;
    const c = Math.cos(t), s = Math.sin(t);
    return [radius + tube*c, tube*s, c, s];
  });
  return lathe(centre, profile, sides, material);
}

// Rigid transforms keep normals in world space. Procedural surfaces can
// use toLocal() to sample texture coordinates that follow a moving object.
export function pose(origin, axis, angle) {
  if (!Number.isFinite(angle)) throw new RangeError('Invalid angle');
  const u = normalize(axis);
  if (!dot(u, u)) throw new RangeError('A rotation needs a nonzero axis');
  const s = Math.sin(angle), c = Math.cos(angle);
  function rotate(p, sign = 1) {
    return add(add(scale(p, c), scale(cross(u, p), s * sign)), scale(u, dot(u, p) * (1-c)));
  }
  const point = p => add(origin, rotate(p));
  const toLocal = p => rotate(sub(p, origin), -1);
  return {
    point,
    toLocal,
    faces: faces => faces.map(f => ({
      ...f, pts: f.pts.map(point),
      ...(f.localSurface && f.surface && {
        surface: (rgb,p,n,depth,cam) => f.surface(rgb,toLocal(p),n,depth,cam),
      }),
      ...(f.normals && { normals: f.normals.map(n => rotate(n)) }),
    })),
  };
}

// Share area-weighted normals only within a chosen patch, never across
// separate objects or intentionally hard edges.
export function smoothPatch(faces) {
  const sums = new Map();
  for (const { pts } of faces) {
    const [a,b,c] = pts;
    const n = cross(sub(b,a), sub(c,a));
    for (const p of pts) {
      const key = p.join(',');
      sums.set(key, add(sums.get(key) || [0,0,0], n));
    }
  }
  return faces.map(f => ({
    ...f, normals: f.pts.map(p => {
      const n = normalize(sums.get(p.join(',')));
      if (!dot(n,n)) throw new RangeError('Degenerate patch or inconsistent winding');
      return n;
    }),
  }));
}
