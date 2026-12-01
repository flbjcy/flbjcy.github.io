'use strict';
const $=id=>document.getElementById(id);
const models={
 control:{name:'Control',step:'41,000',file:'generated',series:'original'},
 spacing:{name:'Spacing',step:'42,032',file:'spacing',series:'original'},
 adamw:{name:'AdamW',step:'30,000',file:'adamw',series:'final'},
 opal:{name:'OPAL · Claude Opus',step:'30,000',file:'opal',series:'final'}
};
const modes={spacing:['spacing'],control:['control'],both:['control','spacing'],adamw:['adamw'],opal:['opal'],'final-both':['adamw','opal']};
let catalog=[],visible=[],active=null,returnFocus=null,mode='spacing';
const arms=()=>modes[mode];
const series=()=>models[arms()[0]].series;
const available=r=>arms().every(a=>r.models[a]);
const modelName=a=>`${models[a].name} · ${models[a].series==='final'?'final ':''}${models[a].step} updates`;
const imagePath=(r,a)=>`maps/${r.id}-${models[a].file}.svg?v=${document.documentElement.dataset.catalogVersion}`;
const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`;
const displayName=r=>r.display_name||r.name;
function cityLabel(target,r){
 target.replaceChildren(document.createTextNode(r.name));
 for(const local of r.local_names||[]){
  if(local.name.toLocaleLowerCase()===r.name.toLocaleLowerCase())continue;
  const name=document.createElement('bdi');name.className='local-name';name.lang=local.lang;name.dir='auto';name.textContent=local.name;
  target.append(document.createTextNode(' · '),name);
 }
}
function saveLocation(){const p=new URLSearchParams();if($('viewer').open&&active)p.set('city',active);p.set('model',mode);history.replaceState(null,'',`#${p}`)}
function syncPicker(){
 const final=series()==='final',current=catalog.find(r=>r.id===active);
 document.querySelectorAll('[data-series]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.series===series()));b.disabled=!!(b.closest('dialog')&&b.dataset.series==='final'&&current&&(!current.models.adamw||!current.models.opal));});
 for(const group of document.querySelectorAll('[data-model-picker]')){
  if(group.dataset.renderedSeries===series()){group.querySelectorAll('[data-model]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.model)));continue;}
  group.dataset.renderedSeries=series();
  group.replaceChildren(...(final?['adamw','opal','final-both']:['spacing','control','both']).map(value=>{
   const b=document.createElement('button'),sub=document.createElement('span');b.type='button';b.dataset.model=value;b.setAttribute('aria-pressed',String(mode===value));
   b.append(document.createTextNode(models[value]?.name||'Side by side'));sub.textContent=models[value]?`${final?'Final · ':''}${models[value].step} updates`:'Compare both models';b.append(sub);b.onclick=()=>chooseModel(value);return b;
  }));
 }
 $('model-note').textContent=final?'Final 30,000-update AdamW and OPAL checkpoints, evaluated on Boston, Beijing, Wuxi, Xi’an and Macau. These are the final saved weights, not the best validation checkpoints.':'The earlier control and spacing experiments cover all 329 snapshots. Spacing is shown first. Control uses its development-selected checkpoint; spacing uses its latest saved checkpoint.';
}
function chooseModel(value){if(!modes[value])return;mode=value;syncPicker();render();if($('viewer').open)updateViewer();saveLocation()}
function chooseSeries(value){chooseModel(value==='final'?'final-both':'spacing')}
function render(){
 const q=$('search').value.trim().toLocaleLowerCase(),split=$('split').value;
 visible=catalog.filter(r=>available(r)&&(!split||r.split===split)&&`${displayName(r)} ${r.id} ${r.country}`.toLocaleLowerCase().includes(q));
 const order=$('sort').value;if(order==='name')visible.sort((a,b)=>a.name.localeCompare(b.name));if(order==='size')visible.sort((a,b)=>b.stations-a.stations);
 const total=catalog.filter(available).length;
 $('count').textContent=`${visible.length} of ${total} available network snapshots · ${arms().map(a=>models[a].name).join(' and ')}${series()==='final'?' · final 30,000 updates':''}`;
 document.querySelectorAll('[data-pin]').forEach(pin=>{const enabled=catalog.some(r=>r.id===pin.dataset.pin&&available(r));pin.setAttribute('aria-disabled',String(!enabled));pin.setAttribute('tabindex',enabled?'0':'-1');});
 $('cards').replaceChildren(...visible.map(r=>{
  const b=document.createElement('button');b.className='map-card';b.type='button';b.dataset.city=r.id;b.setAttribute('aria-label',`Compare ${displayName(r)}, ${r.split}`);
  const drawings=document.createElement('span');drawings.className='card-drawings'+(arms().length===2?' dual':'');
  for(const arm of arms()){
   const frame=document.createElement('span'),label=document.createElement('span'),img=document.createElement('img');frame.className='card-drawing';label.className='card-model';label.textContent=`${models[arm].name} · ${models[arm].step}`;img.src=imagePath(r,arm);img.alt=`${displayName(r)}, ${modelName(arm)}`;img.loading='lazy';img.width=500;img.height=520;frame.append(label,img);drawings.append(frame);
  }
  const cap=document.createElement('span');cap.className='card-caption';
  const lines=[['card-title',r.name],['card-details',`${r.stations} stations · ${r.split}`],...arms().map(a=>['card-audit',`${models[a].name} · ${plural(r.models[a].introduced,'introduced crossing pair')}`])];
  for(const [cls,txt] of lines){const s=document.createElement('span');s.className=cls;if(cls==='card-title')cityLabel(s,r);else s.textContent=txt;cap.append(s)}
  b.append(drawings,cap);b.onclick=()=>openCity(r.id);return b;
 }));
 if(!visible.length){const p=document.createElement('p');p.textContent='No matching networks in this experiment. Try another name, filter or experiment.';$('cards').append(p)}
}
function updateViewer(){
 const r=catalog.find(x=>x.id===active);if(!r||!available(r))return;
 cityLabel($('city-name'),r);$('city-meta').textContent=`${r.split} · ${r.stations} stations · ${r.connections} connections`;
 const drawings=[{name:'Geographic input',src:`maps/${r.id}-geography.svg?v=${document.documentElement.dataset.catalogVersion}`},...arms().map(a=>({name:modelName(a),src:imagePath(r,a)}))];
 $('comparison-panels').replaceChildren(...drawings.map(d=>{const f=document.createElement('figure'),cap=document.createElement('figcaption'),img=document.createElement('img');cap.textContent=d.name;img.src=d.src;img.alt=`${displayName(r)}, ${d.name}`;f.append(cap,img);return f;}));
 $('comparison-panels').classList.toggle('three',arms().length===2);
 $('vector-links').replaceChildren(...arms().map(a=>{const link=document.createElement('a');link.href=imagePath(r,a);link.target='_blank';link.rel='noopener';link.textContent=`${models[a].name} vector ↗`;return link;}));
 $('audit').replaceChildren(...arms().map(a=>{const m=r.models[a],p=document.createElement('p');p.textContent=`${modelName(a)} — ${plural(m.crossings,'measured crossing pair')}, including ${plural(m.introduced,'introduced pair')}; ${series()==='final'?plural(m.crowded_pairs,'crowded station pair'):plural(m.close,'very close station pair')}.${series()==='final'?' Longest interval '+m.interval_ratio.toFixed(2)+'× the network median.':''}`;return p;}));
 const note=document.createElement('p');note.className='audit-note';note.textContent=series()==='final'?'Matched CPU samples, seed 4421, 24 sampling steps and a shared scale. Stations and connections are retained, but branch arrangement and crowding problems remain. The unfinished decoder repair is not included.':'Same network, seed and scale. Stations and connections are retained. Crossings include existing input crossings; these counts do not guarantee readability.';$('audit').append(note);
}
function openCity(id){const r=catalog.find(x=>x.id===id);if(!r)return;if(!available(r)){if($('viewer').open)$('viewer').close();$('count').textContent=`${displayName(r)} has no outputs for this experiment. Choose Control & spacing to view its existing maps.`;return;}active=id;const dialog=$('viewer');if(!dialog.open)returnFocus=document.activeElement;syncPicker();updateViewer();if(!dialog.open)dialog.showModal();saveLocation()}
function next(delta){const list=visible.some(r=>r.id===active)?visible:catalog.filter(available);if(!list.length)return;const index=list.findIndex(r=>r.id===active);openCity(list[(index+delta+list.length)%list.length].id)}
function readLocation(){const p=new URLSearchParams(location.hash.slice(1));if(modes[p.get('model')])mode=p.get('model');syncPicker();render();if(p.has('city'))openCity(p.get('city'));else if($('viewer').open)$('viewer').close()}
$('close').onclick=()=>$('viewer').close();
$('viewer').addEventListener('close',()=>{saveLocation();if(returnFocus?.isConnected)returnFocus.focus();else(document.querySelector(`[data-city="${active}"]`)||$('search')).focus()});
$('viewer').addEventListener('click',e=>{if(e.target===$('viewer')){const r=$('viewer').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('viewer').close()}});
$('previous').onclick=()=>next(-1);$('next').onclick=()=>next(1);
for(const id of ['search','split','sort'])$(id).addEventListener(id==='search'?'input':'change',render);
document.querySelectorAll('[data-series]').forEach(b=>b.onclick=()=>chooseSeries(b.dataset.series));
document.querySelectorAll('[data-pin]').forEach(a=>a.onclick=e=>{e.preventDefault();if(a.getAttribute('aria-disabled')!=='true')openCity(a.dataset.pin)});
window.addEventListener('hashchange',readLocation);
fetch('catalog.json?v='+document.documentElement.dataset.catalogVersion).then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(data=>{catalog=data;readLocation()}).catch(()=>{$('count').textContent='The collection could not load. Please refresh the page.'});
