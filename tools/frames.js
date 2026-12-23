// Files for the viewer. Render into a staging folder and publish the manifest
// last. Content names use pixel digests so an open tab never mixes revisions.
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createBuffer } from '../src/buffer.js';
import { encodePNG } from '../src/png.js';

export const root = resolve(import.meta.dirname, '..');
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export const readSet = path => JSON.parse(readFileSync(join(path,'manifest.json'),'utf8'));

export function capture(dir, {frames, width, height, fps, title, render, lock = false}) {
  if (lock && existsSync(dir)) throw new Error('Baseline already exists. Choose a fresh comparison name.');
  const parent = resolve(dir,'..');
  mkdirSync(parent, {recursive:true});
  const staging = mkdtempSync(join(parent,'.capture-'));
  try {
    const git = spawnSync('git',['rev-parse','--short','HEAD'],{cwd:root, encoding:'utf8'});
    const revision = git.status === 0 ? git.stdout.trim() : 'local';
    const rows = frames.map(frame => {
      const buf = createBuffer(width,height);
      const start = performance.now();
      render(buf,frame);
      const ms = Math.round((performance.now()-start)*10)/10;
      const hash = digest(buf.data);
      const file = 'frame-' + String(frame).padStart(4,'0') + '-' + hash.slice(0,12) + '.png';
      writeFileSync(join(staging,file),encodePNG(buf));
      return {frame,file,ms,hash};
    });
    const manifest = {title,width,height,fps,revision,refreshedAt:new Date().toISOString(),frames:rows};
    writeFileSync(join(staging,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    if (lock) {
      renameSync(staging,dir);
    } else {
      mkdirSync(dir,{recursive:true});
      for (const name of [...rows.map(f=>f.file),'manifest.json'])
        renameSync(join(staging,name),join(dir,name));
    }
    return manifest;
  } finally {
    rmSync(staging,{force:true,recursive:true});
  }
}

export function compatible(a,b) {
  return a.width === b.width && a.height === b.height && a.fps === b.fps &&
    a.frames.length === b.frames.length && a.frames.every((f,i)=>f.frame===b.frames[i].frame);
}
