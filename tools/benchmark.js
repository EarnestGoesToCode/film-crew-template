#!/usr/bin/env node
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { capture, compatible, readSet, root } from './frames.js';
import { VIEWS, RATE, renderBenchmark, renderFlat } from '../benchmark/orrery.js';

const spec = {frames:VIEWS, width:960, height:540, fps:RATE, title:'The Orrery'};
export function benchmark() {
  const base = join(root,'out','benchmark');
  const reference = readSet(join(root,'benchmark','reference','v2'));
  const flat = capture(join(base,'flat'),{...spec,render:renderFlat});
  const current = capture(join(base,'current'),{...spec,render:renderBenchmark});
  if (!compatible(reference,current)) throw new Error('The calibration frame set has changed');
  const results = current.frames.map((row,i) => ({
    frame:row.frame, flatMs:flat.frames[i].ms, currentMs:row.ms,
    pixels:row.hash===reference.frames[i].hash ? 'match' : 'changed',
  }));
  console.table(results);
  console.log('Compare at /compare.html. Timings include two shutter samples and exclude PNG encoding.');
  return results;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = benchmark();
  if (process.argv.includes('--check') && results.some(r=>r.pixels!=='match')) process.exitCode=1;
}
