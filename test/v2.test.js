import test from 'node:test';
import assert from 'node:assert/strict';
import { createBuffer } from '../src/buffer.js';
import { createCamera } from '../src/camera.js';
import { faceNormal } from '../src/mesh.js';
import { dot, length, sub } from '../src/vec3.js';
import { sphere, torus, lathe, smoothPatch, pose } from '../src/geometry.js';
import { roundedFace } from '../src/rounded.js';
import { drawFaces } from '../src/render3d.js';
import { shutter } from '../src/shutter.js';
import { finish, softShadow, studioLight, woodGrain } from '../src/materials.js';
import { steelSurface, enamelSurface } from '../src/enamel.js';
import { slateSurface } from '../src/slate.js';
import { frameAt, scrubMax } from '../src/player.js';
import { FPS, FRAMES } from '../src/film.js';
import { stillFrames } from '../render.js';

const zero = [0,0,0], colour = [60,90,120];
test('curves have outward winding, unit normals and solid depth at both seams and poles', () => {
  const globe = sphere(zero, 2, {colour}, 12, 6);
  const ring = torus(zero, 2, .3, {colour}, 16, 8);
  assert.equal(globe.length, 72);
  assert.equal(ring.length, 128);
  for (const face of [...globe, ...ring]) {
    assert.equal(face.depthTest, true);
    assert.equal(face.pts.length, face.normals.length);
    assert.equal(new Set(face.pts.map(String)).size, face.pts.length);
    for (const n of face.normals) {
      assert.ok(Math.abs(length(n)-1)<1e-10);
      assert.ok(dot(faceNormal(face),n) > .75);
    }
  }
  assert.throws(()=>sphere(zero,0,{}), RangeError);
  assert.throws(()=>torus(zero,1,2,{}), RangeError);
  assert.throws(()=>lathe(zero,[[1,0,0,0]],10,{}), RangeError);
});
test('a duplicated lathe profile point makes a hard edge without a zero-area strip', () => {
  const faces = lathe(zero, [[1,0,1,0],[1,1,1,0],[1,1,0,1],[0,1,0,1]], 12, {colour});
  assert.equal(faces.length,24);
  assert.equal(dot(faces[0].normals[1],faces[12].normals[0]),0);
});
test('smoothing shares normals only inside the supplied patch', () => {
  const a={pts:[zero,[1,0,0],[0,1,0]]}, b={pts:[zero,[0,1,0],[0,0,1]]};
  const [left,right]=smoothPatch([a,b]);
  assert.deepEqual(left.normals[0],right.normals[0]);
  assert.ok(left.normals[0][0] > .7 && left.normals[0][2] > .7);
  assert.deepEqual(smoothPatch([a])[0].normals[0],[0,0,1]);
  assert.equal(a.normals,undefined);
  assert.throws(()=>smoothPatch([{pts:[zero,zero,zero]}]),RangeError);
});
test('rigid motion preserves panel shading in local space and rotates its normals', () => {
  const p = pose([12,3,5],[0,1,0],Math.PI/2);
  const panel = roundedFace({x:0,cy:0,cz:0,hy:1,hz:2,r:.15,colour,material:'panel'});
  const [moved]=p.faces([panel]);
  const x = [0,.6,.85];
  assert.ok(length(sub(p.toLocal(p.point(x)),x))<1e-10);
  assert.ok(moved.normals[0][2]>.9999);
  assert.ok(length(sub(moved.surface(colour,p.point(x),null,2),panel.surface(colour,x,null,2)))<1e-9);
  assert.throws(()=>pose(zero,zero,1),RangeError);
});
test('studio materials respond to view and texture while procedural stone stays deterministic', () => {
  const cam = {pos:[0,0,-4]}, n=[0,0,-1];
  const surface = finish(colour,{metal:.8,gloss:.9,reflection:()=>[40,50,60]}).surface;
  const direct=surface(colour,zero,n,1,cam);
  const grazing=surface(colour,zero,[1,0,0],1,cam);
  assert.ok(grazing[0]>direct[0]);
  assert.equal(woodGrain([1,2,3],20),1);
  assert.ok(softShadow(0,0,1,1)>softShadow(1,0,1,1));
  assert.equal(softShadow(3,0,1,1),0);
  assert.deepEqual(studioLight()({colour,emissive:true},n),colour);
  for (const shader of [steelSurface(),enamelSurface(),slateSurface({snowAmount:1})]) {
    const value = shader(colour,[1,1,2],n,2,cam);
    assert.ok(value.every(Number.isFinite));
    assert.deepEqual(value,shader(colour,[1,1,2],n,2,cam));
    assert.notDeepEqual(value,shader(colour,[2,2,1],n,2,cam));
  }
});
test('flat panels can use per-pixel depth and blend with a solid behind them', () => {
  const buf=createBuffer(33,33);
  const cam=createCamera({pos:zero,target:[0,0,1],width:33,height:33});
  const panel=(z,colour,alpha=1)=>({pts:[[-1,-1,z],[-1,1,z],[1,1,z],[1,-1,z]],depthTest:true,colour,alpha});
  const faces=[panel(1,[200,0,0],.5),panel(2,[0,200,0],.5),panel(3,[0,0,200]),panel(4,[90,90,90],.5)];
  assert.equal(drawFaces(buf,cam,[panel(1,colour,0)]),0);
  assert.throws(()=>drawFaces(buf,cam,[panel(1,colour,2)]),RangeError);
  drawFaces(buf,cam,faces);
  const i=(16*33+16)*4;
  assert.deepEqual([...buf.data.slice(i,i+4)],[100,50,50,255]);
  assert.throws(()=>drawFaces(buf,cam,[{...faces[0],normals:[zero]}]),RangeError);
});
test('shutter samples exact subframes, clamps at zero and resizes without history', () => {
  const samples=[];
  const draw=shutter((buf,f)=>{samples.push(f);buf.data.fill(8*f)});
  const a=createBuffer(3,2), b=createBuffer(4,5);
  draw(a,2); draw(b,0); draw(a,2);
  assert.deepEqual(samples,[1.875,2.125,0,.125,1.875,2.125]);
  assert.ok(a.data.every(x=>x===16));
  assert.ok(b.data.every(x=>x===1));
});
test('player and stills use the actual duration, including the last exact seek', () => {
  assert.equal(scrubMax(),FRAMES-1);
  assert.equal(frameAt(-1),0);
  assert.equal(frameAt(FRAMES/FPS),FRAMES-1);
  for(const frame of stillFrames()) assert.equal(frameAt(frame/FPS),frame);
  assert.deepEqual(stillFrames(1),[0]);
  assert.deepEqual(stillFrames(3),[0,1,2]);
  assert.deepEqual(stillFrames(101),[0,25,50,75,100]);
});
