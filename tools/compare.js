#!/usr/bin/env node
// Named, local film baselines. Never take an implicit baseline after an edit.
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { capture, readSet, root } from './frames.js';
import { FPS, FRAMES, TITLE } from '../src/film.js';
import { renderFrame, WIDTH, HEIGHT } from '../src/scene.js';

export function sampleFrames(count) {
  if (!Number.isSafeInteger(count) || count < 1) throw new RangeError('Invalid film length');
  return [...new Set(Array.from({length:10},(_,i)=>Math.round((count-1)*i/9)))];
}
export function comparisonName(name='film') {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(name)) throw new Error('Use letters, digits, hyphens or underscores');
  return name;
}
export function compare(args) {
  const lock = args[0] === '--capture';
  if (args.length > (lock ? 2 : 1)) throw new Error('Usage: node tools/compare.js [--capture] [name]');
  const name = comparisonName(args[lock ? 1 : 0]);
  const base = join(root,'out','compare',name);
  const before = join(base,'before');
  const frames = sampleFrames(FRAMES);
  if (!lock) {
    if (!existsSync(before)) throw new Error('Capture the original first with node tools/compare.js --capture '+name);
    const original = readSet(before);
    if (original.width!==WIDTH || original.height!==HEIGHT || original.fps!==FPS ||
        original.frames.at(-1).frame!==FRAMES-1) throw new Error('Film format changed. Capture a new named baseline.');
  }
  const result = capture(lock ? before : join(base,'current'),{
    frames, width:WIDTH,height:HEIGHT,fps:FPS,title:TITLE,render:renderFrame,lock,
  });
  console.table(result.frames.map(({frame,ms})=>({frame,ms})));
  console.log(lock ? 'Baseline saved. After edits run node tools/compare.js '+name : 'Open /compare.html?film='+name);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) compare(process.argv.slice(2));
