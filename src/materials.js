// Small studio lighting model. Linear colour values here use the renderer's
// 0..255 scale. Lights and environment stay fixed as the camera moves.
import { dot, normalize } from './vec3.js';
import { clamp, smoothstep } from './mathutil.js';
import { vnoise } from './noise.js';

export function softShadow(x, z, rx, rz, softness = .6) {
  return 1 - smoothstep(1 - softness, 1 + softness, Math.hypot(x / rx, z / rz));
}

export function studioLight({key = [-.58, .78, -.55], ambient = .18, fill = .25} = {}) {
  const sun = normalize(key);
  return (face, n) => {
    const [r,g,b] = face.colour;
    if (face.emissive) return face.colour;
    const k = Math.max(0, dot(n,sun)), sky = (n[1] + 1) * fill * .5;
    return [r*(ambient + .98*k + sky*.8), g*(ambient + .86*k + sky), b*(ambient + .73*k + sky*1.15)];
  };
}

// Analytic softboxes reflected in the surface, with grazing-angle highlights.
// texture(p, depth, n) optionally returns a world- or object-space multiplier.
export function finish(colour, { metal = 0, gloss = .5, texture, reflection } = {}) {
  const rough = 1 - clamp(gloss, 0, 1);
  const specular = colour.map(c => (1-metal) + metal * Math.sqrt(c / 255));
  return { colour, surface(rgb, p, n, depth, cam) {
    const dx = cam.pos[0]-p[0], dy = cam.pos[1]-p[1], dz = cam.pos[2]-p[2];
    const inv = 1 / Math.max(1e-8, Math.sqrt(dx*dx+dy*dy+dz*dz));
    const facing = clamp((n[0]*dx + n[1]*dy + n[2]*dz)*inv, 0, 1);
    const x = 2*facing*n[0]-dx*inv, y = 2*facing*n[1]-dy*inv, z = 2*facing*n[2]-dz*inv;
    const rim = (1-facing)**4;
    const strip = (a, width) => 1 - smoothstep(width, width + .055 + rough*.4, Math.abs(a));
    const box = strip(x+.52,.16) * strip(y-.58,.2) * Math.max(0, -z);
    const edge = strip(y-.1, .03) * Math.max(0,x);
    const sky = .4 + .6*y;
    const env = reflection ? reflection(x,y,z) : [53*sky,78*sky,108*sky];
    const light = (box*265 + edge*150) * (1-.78*rough);
    const amount = .06 + .64*metal + rim*.64;
    const grain = texture ? texture(p,depth,n) : 1;
    return rgb.map((c,i) => grain * (c + specular[i]*(light + amount * env[i]) + rim*32));
  }};
}

export function woodGrain(p, depth) {
  const warp = vnoise(p[0]*1.7, p[2]*3);
  return 1 + (.14*vnoise(p[0]*2, p[2]*70 + warp*5) - .07) * (1-smoothstep(4,18,depth));
}
