// The Orrery • a fixed, production-independent eight-second calibration shot.
// Normalized time keeps the reference poses identical across film frame rates.
import { createBuffer, addPixel } from '../src/buffer.js';
import { createCamera } from '../src/camera.js';
import { hash2 } from '../src/color.js';
import { smoothstep } from '../src/mathutil.js';
import { sphere, lathe, torus, pose } from '../src/geometry.js';
import { studioLight, finish, softShadow } from '../src/materials.js';
import { vnoise } from '../src/noise.js';
import { drawFaces } from '../src/render3d.js';
import { clearLayer, compositeLayer, bloom, vignette } from '../src/post.js';
import { shutter } from '../src/shutter.js';

export const RATE = 60;
export const COUNT = 8 * RATE;
export const VIEWS = [0, 96, 192, 288, 384, 479];
const tau = 2*Math.PI;
const O = [0,1.83,0];
const shade = studioLight({ambient:.21,fill:.35});
const gold = finish([206,127,48], {metal:1,gloss:.91});
const pale = finish([235,182,105], {metal:.95,gloss:.82});
const dark = finish([16,48,59], {metal:.68,gloss:.86});
const ivory = finish([255,221,171], {gloss:.68});
const coral = finish([246,79,36], {gloss:.84,metal:.23});
const jade = finish([19,164,154], {gloss:.88,metal:.36});

function pedestal(sides) {
  const faces = [];
  function tier(y,r,h,m) {
    const d = Math.min(h*.38,.035);
    faces.push(...lathe([0,y,0], [
      [r-d,0,.7,-.7], [r,d,1,0], [r,h-d,1,0],
      [r-d,h,.45,.9], [r-d,h,0,1], [0,h,0,1],
    ],sides,m));
  }
  tier(.002,1.09,.065,gold);
  tier(.066,1.05,.155,dark);
  tier(.218,1.065,.042,pale);
  tier(.255,.985,.078,dark);
  const dial = finish([30,70,78], {metal:.45, gloss:.6});
  tier(.332,.88,.034,{ ...dial, surface(rgb,p,n,d,cam) {
    const r = Math.hypot(p[0],p[2]);
    const a = Math.atan2(p[2],p[0]);
    const tick = Math.abs(Math.sin(a*60)) < .22 && r > .71;
    const hour = Math.abs(Math.sin(a*6)) < .088 && r > .61;
    if (r > .83 || Math.abs(r-.57)<.011 || Math.abs(r-.68)<.006 || tick || hour)
      return [235,177,81];
    return dial.surface(rgb,p,n,d,cam);
  }});
  tier(.364,.39,.066,gold);
  tier(.42,.235,.12,dark);
  tier(.53,.14,.56,pale);
  faces.push(...torus([0,.149,0],1.053,.009,gold,sides,6));
  for (let i=0;i<60;i++) {
    const a = i*tau/60;
    faces.push(...sphere([1.047*Math.cos(a),.186,1.047*Math.sin(a)],i%5 ? .009 : .018,pale,6,4));
  }
  return faces;
}

function globe(phase, sides, rows) {
  const mat = { ...jade, colour:[12,112,128] };
  mat.surface = (rgb,p,n,d,cam) => {
    const u = Math.atan2(n[0],-n[2])/tau + phase;
    const v = Math.asin(Math.max(-1,Math.min(1,n[1]))) / tau;
    const meridian = Math.abs(Math.sin(u*tau*9)) * Math.sqrt(Math.max(0,1-n[1]*n[1]));
    const parallel = Math.abs(Math.sin(v*tau*9));
    const line = 1-smoothstep(.014,.063,Math.min(meridian,parallel));
    const m = .73 + .43*vnoise(Math.sin(tau*u)*4+Math.sin(v*48),v*37+Math.cos(tau*u)*4);
    const c = jade.surface(rgb,p,n,d,cam);
    return [c[0]*m+line*139,c[1]*m+line*92,c[2]*m+line*28];
  };
  return sphere(O,.735,mat,sides,rows);
}

const bases = new Map();
function model(t, flat) {
  const a = t*tau, sides = flat ? 16 : 72, rows = flat ? 8 : 32;
  if (!bases.has(flat)) bases.set(flat,pedestal(sides));
  const faces = [...bases.get(flat), ...globe(t,sides,rows)];
  const arm = (tilt,roll,r,tube,material,orbiters) => {
    const incline = pose([0,0,0],[1,0,0],tilt);
    const turn = pose(O,[0,0,1],roll);
    const ring = torus([0,0,0],r,tube,material,flat ? 24 : 112,flat ? 5 : 10);
    faces.push(...turn.faces(incline.faces(ring)));
    for (const [angle,radius,finish] of orbiters) {
      const p = turn.point(incline.point([r*Math.cos(angle),0,r*Math.sin(angle)]));
      faces.push(...sphere(p,radius,finish,flat?10:32,flat?6:16));
    }
  };
  arm(Math.PI/2, .12,1.33,.042,gold,[[a+.7,.078,pale],[a+.7+Math.PI,.078,pale]]);
  arm(.53+.34*Math.sin(a),.47,1.22,.026,pale,[[a+.23,.165,coral],[a+Math.PI+.23,.106,ivory]]);
  arm(1.26,-.74+.32*Math.cos(a),.986,.024,gold,[[1.1-a,.112,ivory]]);
  arm(-.21,-.30,1.87,.015,gold,[[.17-a,.225,ivory],[Math.PI+.17-a,.24,coral]]);
  arm(.06,.17,2.24,.008,pale,[[2*a+3.7,.116,jade],[2*a+1,.066,gold]]);
  arm(.0,-.31,.754,.023,pale,[]);
  for (const side of [-1,1]) {
    faces.push(...sphere([0,O[1]+side*1.335,0],.087,gold,18,10));
  }
  // A coarse, flat-shaded control with the same composition and animation.
  return flat ? faces.map(({pts,colour}) => ({pts,colour})) : faces;
}

// World-plane projection of the tabletop. Soft contact and reflected light
// are separate from the object layer, so they cannot cover the brasswork.
function backdrop(buf,cam,t,flat) {
  const {width:w,height:h,data:d}=buf;
  const a=t*tau;
  for (let j=0;j<h;j++) {
    const y=(h/2-j-.5)/cam.focal;
    const dy=cam.forward[1]+cam.up[1]*y;
    const k=-cam.pos[1]/dy;
    const floor=dy<0 && k<14;
    for (let i=0;i<w;i++) {
      const x=(i+.5-w/2)/cam.focal;
      const u=x+.06*Math.sin(a), v=y-.03*Math.cos(a);
      const glow=Math.exp(-10*((u+.27)**2+(v-.15)**2));
      const amber=Math.exp(-26*((u-.46)**2+(v+.04)**2));
      let r=6+9*glow+117*amber,g=13+47*glow+46*amber,b=24+53*glow+13*amber;
      if (floor) {
        const X=cam.pos[0]+k*(cam.forward[0]+cam.up[0]*y+cam.right[0]*x);
        const Z=cam.pos[2]+k*(cam.forward[2]+cam.up[2]*y+cam.right[2]*x);
        const fade=1-smoothstep(7,14,k);
        const shade=flat ? 1 : 1-.82*softShadow(X,Z,1.11,1.11,.25)-.28*softShadow(X-.48,Z-.33,1.58,1,.8);
        const light=flat ? 0 : Math.exp(-2*(X+Z*.32)**2)*Math.exp(-.7*Math.abs(Z));
        const grain=flat ? 0 : 5*(vnoise(X*6,Z*90)-.5);
        r+=(Math.max(0,(23+96*light+grain)*shade)-r)*fade;
        g+=(Math.max(0,(44+48*light+grain)*shade)-g)*fade;
        b+=(Math.max(0,(57+14*light+grain)*shade)-b)*fade;
      }
      const idx=(j*w+i)*4;
      d[idx]=r;d[idx+1]=g;d[idx+2]=b;d[idx+3]=255;
    }
  }
  for(let i=0;i<235;i++) {
    const x=w*(hash2(i,3)*1.24-.12-.1*Math.sin(a));
    const y=h*(hash2(i,4)*.79-.08+.05*Math.cos(a));
    const radius=(i%18===0 ? 3.5 : 1.25)*h/540;
    const strength=.25+.75*hash2(i,5);
    const span=Math.ceil(radius*2);
    for(let j=-span;j<=span;j++) for(let k=-span;k<=span;k++) {
      const dx=Math.floor(x)+j+.5-x, dy=Math.floor(y)+k+.5-y;
      const dist=(dx*dx+dy*dy)/(radius*radius);
      const light=strength*(i%18===0 ? .38 : .86)*Math.exp(-dist*1.5);
      addPixel(buf,Math.floor(x)+j,Math.floor(y)+k,light*252,light*204,light*135);
    }
  }
}

let layer;
export function drawSample(buf, t, flat = false) {
  const a = t*tau;
  const camera = {
    pos:[1.15*Math.sin(a),2.32+.62*Math.cos(a),-6.75+.29*Math.sin(a)],
    target:[0,1.60,0], fov:37.5, width:buf.width, height:buf.height,
  };
  backdrop(buf,createCamera(camera),t,flat);
  const w=buf.width*2, h=buf.height*2;
  if (!layer || layer.width!==w || layer.height!==h) layer=createBuffer(w,h);
  clearLayer(layer);
  drawFaces(layer,createCamera({...camera,width:w,height:h}),model(t,flat),shade);
  compositeLayer(buf,layer);
  bloom(buf,{threshold:203,radius:Math.max(3,buf.height/45),amount:.24});
  vignette(buf,.28);
}

export const renderBenchmark = shutter((buf,f) => drawSample(buf,f/COUNT));
export const renderFlat = shutter((buf,f) => drawSample(buf,f/COUNT,true));
