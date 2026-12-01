'use strict';
const $=id=>document.getElementById(id);
const modelNames={control:'Control model · 41,000 updates',spacing:'Spacing model · 42,032 updates'};
let catalog=[],visible=[],active=null,returnFocus=null,mode='spacing';
const arms=()=>mode==='both'?['control','spacing']:[mode];
const modelData=(r,arm)=>r.models[arm];
const imagePath=(r,arm)=>`maps/${r.id}-${arm==='control'?'generated':arm}.svg?v=dual1`;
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
function saveLocation(){const params=new URLSearchParams();if($('viewer').open&&active)params.set('city',active);params.set('model',mode);history.replaceState(null,'',`#${params}`)}
function syncPicker(){document.querySelectorAll('[data-model]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.model===mode)))}
function chooseModel(value){if(!['control','spacing','both'].includes(value))return;mode=value;syncPicker();render();if($('viewer').open)updateViewer();saveLocation()}
function render(){
 const q=$('search').value.trim().toLocaleLowerCase(),split=$('split').value;
 visible=catalog.filter(r=>(!split||r.split===split)&&`${displayName(r)} ${r.id} ${r.country}`.toLocaleLowerCase().includes(q));
 const order=$('sort').value;if(order==='name')visible.sort((a,b)=>a.name.localeCompare(b.name));if(order==='size')visible.sort((a,b)=>b.stations-a.stations);
 $('count').textContent=`${visible.length} of ${catalog.length} network snapshots · ${mode==='both'?'Control and spacing':modelNames[mode]}`;
 $('cards').replaceChildren(...visible.map(r=>{
  const b=document.createElement('button');b.className='map-card';b.type='button';b.dataset.city=r.id;b.setAttribute('aria-label',`Compare ${displayName(r)}, ${r.split}`);
  const drawings=document.createElement('span');drawings.className='card-drawings'+(mode==='both'?' dual':'');
  for(const arm of arms()){
   const frame=document.createElement('span'),label=document.createElement('span'),img=document.createElement('img');frame.className='card-drawing';label.className='card-model';label.textContent=arm==='control'?'Control · 41,000':'Spacing · 42,032';img.src=imagePath(r,arm);img.alt=`${r.name}, ${modelNames[arm]}`;img.loading='lazy';img.width=500;img.height=520;frame.append(label,img);drawings.append(frame);
  }
  const cap=document.createElement('span');cap.className='card-caption';
  const lines=[['card-title',r.name],['card-details',`${r.stations} stations · ${r.split}`],...arms().map(arm=>['card-audit',`${arm==='control'?'Control':'Spacing'} · ${plural(modelData(r,arm).introduced,'introduced crossing pair')}`])];
  for(const [cls,txt] of lines){const s=document.createElement('span');s.className=cls;if(cls==='card-title')cityLabel(s,r);else s.textContent=txt;cap.append(s)}
  b.append(drawings,cap);b.addEventListener('click',()=>openCity(r.id));return b;
 }));
 if(!visible.length){const p=document.createElement('p');p.textContent='No matching networks. Try another name or filter.';$('cards').append(p)}
}
function updateViewer(){
 const r=catalog.find(x=>x.id===active);if(!r)return;
 cityLabel($('city-name'),r);$('city-meta').textContent=`${r.split} · ${r.stations} stations · ${r.connections} connections`;
 $('geo').src=`maps/${r.id}-geography.svg?v=dual1`;$('geo').alt=`${r.name} geographic network`;
 for(const arm of ['control','spacing']){const shown=arms().includes(arm);$(arm+'-panel').hidden=!shown;$(arm+'-image').src=imagePath(r,arm);$(arm+'-image').alt=`${r.name}, ${modelNames[arm]}`;$('full-'+arm).hidden=!shown;$('full-'+arm).href=imagePath(r,arm)}
 $('comparison-panels').classList.toggle('three',mode==='both');
 $('audit').replaceChildren(...arms().map(arm=>{const m=modelData(r,arm),p=document.createElement('p');p.textContent=`${modelNames[arm]} — ${plural(m.crossings,'measured crossing pair')}, including ${plural(m.introduced,'introduced pair')}; ${plural(m.close,'very close station pair')}.`;return p}));
 const note=document.createElement('p');note.className='audit-note';note.textContent='Same network, seed and scale. Both preserve every input station and connection. Crossings include existing input crossings; these counts do not guarantee readability.';$('audit').append(note);
}
function openCity(id){const r=catalog.find(x=>x.id===id);if(!r)return;active=id;const dialog=$('viewer');if(!dialog.open)returnFocus=document.activeElement;updateViewer();if(!dialog.open)dialog.showModal();saveLocation()}
function next(delta){const list=visible.some(r=>r.id===active)?visible:catalog;const index=list.findIndex(r=>r.id===active);openCity(list[(index+delta+list.length)%list.length].id)}
function readLocation(){const p=new URLSearchParams(location.hash.slice(1));if(['control','spacing','both'].includes(p.get('model')))mode=p.get('model');syncPicker();render();if(p.has('city'))openCity(p.get('city'));else if($('viewer').open)$('viewer').close()}
$('close').onclick=()=>$('viewer').close();
$('viewer').addEventListener('close',()=>{saveLocation();if(returnFocus?.isConnected)returnFocus.focus();else(document.querySelector(`[data-city="${active}"]`)||$('search')).focus()});
$('viewer').addEventListener('click',e=>{if(e.target===$('viewer')){const r=$('viewer').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('viewer').close()}});
$('previous').onclick=()=>next(-1);$('next').onclick=()=>next(1);
for(const id of ['search','split','sort'])$(id).addEventListener(id==='search'?'input':'change',render);
document.querySelectorAll('[data-model]').forEach(b=>b.addEventListener('click',()=>chooseModel(b.dataset.model)));
document.querySelectorAll('[data-pin]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openCity(a.dataset.pin)}));
window.addEventListener('hashchange',readLocation);
fetch('catalog.json?v='+document.documentElement.dataset.catalogVersion).then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(data=>{catalog=data;readLocation()}).catch(()=>{$('count').textContent='The collection could not load. Please refresh the page.'});
