import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { capture, compatible, digest, readSet, root } from '../tools/frames.js';
import { comparisonName, sampleFrames } from '../tools/compare.js';
import { renderBenchmark, renderFlat, VIEWS, RATE, COUNT } from '../benchmark/orrery.js';
import { createBuffer } from '../src/buffer.js';
import { assignment } from '../crew/assignment.mjs';

function temp(t) {
  const dir=mkdtempSync(join(tmpdir(),'film-crew-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}

test('each release pair is complete and independent of production timing', () => {
  assert.equal(COUNT,480);
  assert.equal(RATE,60);
  assert.deepEqual(VIEWS,[0,96,192,288,384,479]);
  assert.doesNotMatch(readFileSync(join(root,'benchmark/orrery.js'),'utf8'),/src\/(film|scene|timeline)\.js/);
  const sets=['flat','v2'].map(name=>{
    const dir=join(root,'benchmark','reference',name), set=readSet(dir);
    assert.deepEqual(set.frames.map(f=>f.frame),VIEWS);
    assert.equal(set.fps,RATE);
    for (const f of set.frames) {
      assert.match(f.hash,/^[a-f0-9]{64}$/);
      const png=readFileSync(join(dir,f.file));
      assert.equal(png.readUInt32BE(16),960);
      assert.equal(png.readUInt32BE(20),540);
    }
    return set;
  });
  assert.ok(compatible(...sets));
  assert.ok(sets[0].frames.every((f,i)=>f.hash!==sets[1].frames[i].hash));
});
test('calibration is animated, deterministic on reverse seek and visually distinct from the control', () => {
  const buf=createBuffer(160,90);
  function sample(render,f) {
    render(buf,f);
    return digest(buf.data);
  }
  const first=sample(renderBenchmark,96);
  assert.notEqual(first,sample(renderBenchmark,288));
  assert.notEqual(first,sample(renderFlat,96));
  assert.equal(first,sample(renderBenchmark,96));
});
test('comparison sampling includes both endpoints without duplicate short-film frames', () => {
  assert.deepEqual(sampleFrames(1),[0]);
  assert.deepEqual(sampleFrames(5),[0,1,2,3,4]);
  assert.equal(sampleFrames(317).at(-1),316);
  assert.equal(sampleFrames(317).length,10);
  assert.throws(()=>sampleFrames(0),RangeError);
  assert.throws(()=>comparisonName('../old'));
  assert.equal(comparisonName(),'film');
});
test('film baselines refuse replacement and a failed refresh keeps the last complete set', t=>{
  const dir=temp(t), before=join(dir,'before'), current=join(dir,'current');
  const opts={frames:[0,1],width:4,height:4,fps:24,title:'Study',render:(b,f)=>b.data.fill(f)};
  const saved=capture(before,{...opts,lock:true});
  assert.throws(()=>capture(before,{...opts,lock:true}),/already exists/);
  assert.deepEqual(readSet(before),saved);
  const live=capture(current,opts);
  assert.ok(compatible(saved,live));
  assert.ok(!compatible(saved,{...live,fps:60}));
  assert.throws(()=>capture(current,{...opts,render:(b,f)=>{if(f) throw Error('interrupted')}}),/interrupted/);
  assert.deepEqual(readSet(current),live);
  assert.deepEqual(readdirSync(dir).sort(),['before','current']);
});
test('two workers may own independent files, with reservations enforced during review', t=>{
  const dir=temp(t);
  const ticket=(id,status,file)=>writeFileSync(join(dir,id+'-test.md'),[
    'Status: '+status, '## Files this ticket may touch','- '+file, '## Done when','- obey the brief'
  ].join('\n'));
  ticket('T-001','in progress (qwen-1)','src/film.js');
  ticket('T-002','in progress (qwen-2)','src/sky.js');
  assert.deepEqual(assignment(dir,'qwen-1','T-001').allowed,['src/film.js']);
  assert.deepEqual(assignment(dir,'qwen-2','T-002').allowed,['src/sky.js']);
  assert.throws(()=>assignment(dir,'qwen-2','T-001'),/needs/);
  ticket('T-002','in progress (qwen-1)','src/sky.js');
  assert.throws(()=>assignment(dir,'qwen-1','T-001'),/already owns/);
  ticket('T-002','review','./src/film.js');
  assert.throws(()=>assignment(dir,'qwen-1','T-001'),/reserves/);
  ticket('T-002','done','src/film.js');
  assert.ok(assignment(dir,'qwen-1','T-001'));
  ticket('T-001','in progress (qwen-1)','../other.js');
  assert.throws(()=>assignment(dir,'qwen-1','T-001'),/exact project files/);
});
