const el = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const key = params.get('film') || 'film';
const film = /^[a-z0-9][a-z0-9_-]{0,47}$/i.test(key) ? key : 'film';
const source = el('source');
source.value = params.has('film') ? 'film' : params.get('view') === 'release' ? 'release' : 'flat';
let mode='split', current=0, pair, signature='', generation=0;
const slider=el('slider');
const pad=n=>String(n).padStart(4,'0');
const src=(set,i)=>set.dir+'/'+set.frames[i].file;

function wipe() {
  el('stage').style.setProperty('--cut',(mode==='split' ? slider.value : mode==='first' ? 100 : 0)+'%');
  el('bar').hidden=slider.hidden=mode!=='split';
  el('left').hidden=mode==='last';
  el('right').hidden=mode==='first';
  for (const b of document.querySelectorAll('[data-mode]'))
    b.setAttribute('aria-pressed', String(b.dataset.mode===mode));
}

function show(i) {
  if (!pair) return;
  const [a,b]=pair;
  const count=b.frames.length;
  current=Math.max(0,Math.min(i,count-1));
  const frame=b.frames[current], original=a.frames[current];
  el('before').src=src(a,current);
  el('after').src=src(b,current);
  el('position').textContent=(current+1)+' / '+count;
  el('prev').disabled=current===0;
  el('next').disabled=current===count-1;
  const ms=frame.ms, base=original.ms;
  const delta=base>0 ? (ms/base-1)*100 : null;
  const timing = base+' → '+ms+' ms'+(delta===null?'':'  ('+(delta>=0?'+':'')+delta.toFixed(1)+'%)');
  el('timing').textContent=source.value==='release'
    ? (original.hash===frame.hash?'Pixels match':'Pixels changed')+' · '+ms+' ms'
    : timing;
  el('details').textContent='Frame '+pad(frame.frame)+'   ·   '+(frame.frame/b.fps).toFixed(3)+' s   ·   '+b.width+' × '+b.height+'   ·   '+b.fps+' fps';
  el('revision').textContent=b.dir.startsWith('benchmark/') ? 'Bundled reference' : 'Build '+b.revision;
  const buttons=el('strip').children;
  for (let j=0;j<count;j++) buttons[j].setAttribute('aria-current',String(j===current));
  const active=buttons[current],strip=el('strip');
  if (active.offsetLeft-strip.offsetLeft<strip.scrollLeft || active.offsetLeft-strip.offsetLeft+active.offsetWidth>strip.scrollLeft+strip.clientWidth)
    strip.scrollLeft=active.offsetLeft-strip.offsetLeft-(strip.clientWidth-active.offsetWidth)/2;
  wipe();
}

async function load(dir) {
  const res=await fetch(dir+'/manifest.json',{cache:'no-store'});
  if (!res.ok) return null;
  const data=await res.json();
  if (!data.frames?.length || !data.frames.every(f=>/^frame-\d+-[a-f0-9]+\.png$/.test(f.file)))
    throw new Error('Invalid frame manifest');
  return {...data,dir};
}
async function refresh() {
  const id=++generation;
  const kind=source.value;
  const production=kind==='film', release=kind==='release';
  const folder='out/compare/'+film;
  try {
    const [a,b]=production ? await Promise.all([load(folder+'/before'),load(folder+'/current')]) :
      await Promise.all([release ? load('benchmark/reference/v2') : load('out/benchmark/flat').then(s=>s||load('benchmark/reference/flat')),
        load('out/benchmark/current').then(s=>s||load('benchmark/reference/v2'))]);
    if (id!==generation) return;
    if (release && b?.dir.startsWith('benchmark/'))
      throw new Error('Run node tools/benchmark.js to compare the current renderer with the saved V2 reference.');
    if (!a || !b) throw new Error(production ?
      (!a ? 'Save the film before editing with node tools/compare.js --capture '+film+'\n' : 'Original saved. ')+
      'After editing, run node tools/compare.js '+film :
      'Run node tools/benchmark.js to render the calibration scene.');
    if (a.width!==b.width || a.height!==b.height || a.fps!==b.fps ||
        a.frames.length!==b.frames.length || !a.frames.every((f,i)=>f.frame===b.frames[i].frame))
      throw new Error('The frame sets use different formats. Capture a new comparison.');
    const stamp=[kind,a.refreshedAt,b.refreshedAt].join('/');
    if (stamp===signature) return;
    signature=stamp;
    pair=[a,b];
    el('error').hidden=true;
    el('viewer').hidden=false;
    el('title').textContent=b.title;
    el('stage').style.aspectRatio=b.width+'/'+b.height;
    el('eyebrow').textContent=production ? 'FILM COMPARISON' : 'RENDERER V2   /   BENCHMARK';
    el('left').textContent=el('first').textContent=production?'Original':release?'V2 reference':'Flat';
    el('right').textContent=el('last').textContent=production||release?'Current':'V2';
    el('strip').replaceChildren(...b.frames.map((f,i)=>{
      const button=document.createElement('button'),img=new Image(), label=document.createElement('span');
      img.src=src(b,i);
      img.alt='';
      label.textContent=pad(f.frame);
      button.setAttribute('aria-label','Frame '+f.frame);
      button.append(img,label);
      button.onclick=()=>show(i);
      return button;
    }));
    show(current);
  } catch (error) {
    if(id!==generation) return;
    pair=null; signature='';
    el('viewer').hidden=true;
    el('title').textContent=production?'Film comparison':'The Orrery';
    el('eyebrow').textContent='RENDERER V2';
    el('error').hidden=false;
    el('error').textContent=error.message;
  }
}
source.onchange=()=>{
  current=0;
  const query=source.value==='film' ? '?film='+film : '?view='+source.value;
  history.replaceState(null,'',query);
  refresh();
};
for(const b of document.querySelectorAll('[data-mode]')) b.onclick=()=>{mode=b.dataset.mode; wipe()};
for(const id of ['before','after']) el(id).onerror=()=>{
  el('error').textContent='A preview image is missing. Regenerate this comparison.';
  el('error').hidden=false;
};
el('prev').onclick=()=>show(current-1);
el('next').onclick=()=>show(current+1);
slider.oninput=wipe;
document.addEventListener('keydown',e=>{
  if (e.target.matches('select,input') || e.altKey || e.metaKey || e.ctrlKey) return;
  if(e.key==='ArrowLeft' || e.key==='ArrowRight') { e.preventDefault(); show(current+(e.key==='ArrowLeft'?-1:1)); }
});
refresh();
setInterval(refresh,10000);
