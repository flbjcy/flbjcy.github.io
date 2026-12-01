'use strict';
const $=id=>document.getElementById(id);
const models={spacing:{label:'Spacing',file:'spacing'},strict:{label:'Strict AdamW',file:'strict'},adamw:{label:'AdamW',file:'adamw'},opal:{label:'OPAL',file:'opal'}};
let catalog=[],visible=[],active=null,returnFocus=null,selectedModel='all';
const arms=r=>(selectedModel==='all'?(r.display_models||Object.keys(models)):[selectedModel]).filter(a=>models[a]&&r.models[a]);
const imagePath=(r,a)=>`maps/${r.id}-${models[a].file}.svg?v=${document.documentElement.dataset.catalogVersion}`;
const displayName=r=>r.display_name||r.name;
function cityLabel(target,r){
 target.replaceChildren(document.createTextNode(r.name));
 for(const local of r.local_names||[]){
  if(local.name.toLocaleLowerCase()===r.name.toLocaleLowerCase())continue;
  const name=document.createElement('bdi');name.className='local-name';name.lang=local.lang;name.dir='auto';name.textContent=local.name;
  target.append(document.createTextNode(' · '),name);
 }
}
function saveLocation(){const p=new URLSearchParams();if($('viewer').open&&active)p.set('city',active);if(selectedModel!=='all')p.set('model',selectedModel);history.replaceState(null,'',p.size?`#${p}`:location.pathname+location.search)}
function render(){
 for(const b of document.querySelectorAll('[data-model]'))b.setAttribute('aria-pressed',String(b.dataset.model===selectedModel));
 const q=$('search').value.trim().toLocaleLowerCase(),split=$('split').value;
 visible=catalog.filter(r=>(!split||r.split===split)&&`${displayName(r)} ${r.id} ${r.country}`.toLocaleLowerCase().includes(q));
 const order=$('sort').value;
 if(order==='name')visible.sort((a,b)=>a.name.localeCompare(b.name));
 if(order==='size')visible.sort((a,b)=>b.stations-a.stations);
 $('count').textContent=`${visible.length} network${visible.length===1?'':'s'}`;
 $('cards').replaceChildren(...visible.map(r=>{
  const b=document.createElement('button');b.className='map-card';b.type='button';b.dataset.city=r.id;b.setAttribute('aria-label',`Open ${displayName(r)} maps`);
  const drawings=document.createElement('span');drawings.className='card-drawings'+(selectedModel==='all'?'':' single');
  for(const arm of arms(r)){
   const frame=document.createElement('span'),label=document.createElement('span'),img=document.createElement('img');frame.className='card-drawing';label.className='card-model';label.textContent=models[arm].label;img.src=imagePath(r,arm);img.alt=`${displayName(r)}, ${models[arm].label}`;img.loading='lazy';img.width=500;img.height=520;frame.append(label,img);drawings.append(frame);
  }
  const cap=document.createElement('span'),title=document.createElement('span'),detail=document.createElement('span');cap.className='card-caption';title.className='card-title';cityLabel(title,r);detail.className='card-details';detail.textContent=`${r.mode==='tram'?'Tramways · ':''}${r.stations} ${r.mode==='tram'?'stop points':'stations'} · ${selectedModel==='all'?'View all 5 maps':'Compare with geography'} ↗`;cap.append(title,detail);
  b.append(drawings,cap);b.onclick=()=>openCity(r.id);return b;
 }));
 if(!visible.length){const p=document.createElement('p');p.textContent='No matching networks. Try another city name or filter.';$('cards').append(p)}
}
function updateViewer(){
 const r=catalog.find(x=>x.id===active);if(!r)return;
 $('comparison-panels').classList.toggle('single',selectedModel!=='all');
 cityLabel($('city-name'),r);$('city-meta').textContent=`${r.mode==='tram'?'Tramways · ':''}${r.stations} ${r.mode==='tram'?'stop points':'stations'} · ${r.connections} connections`;
 const drawings=[{name:'Geographic input',src:`maps/${r.id}-geography.svg?v=${document.documentElement.dataset.catalogVersion}`},...arms(r).map(a=>({name:models[a].label,src:imagePath(r,a)}))];
 $('comparison-panels').replaceChildren(...drawings.map(d=>{const f=document.createElement('figure'),cap=document.createElement('figcaption'),img=document.createElement('img'),link=document.createElement('a');cap.textContent=d.name;img.src=d.src;img.alt=`${displayName(r)}, ${d.name}`;link.href=d.src;link.target='_blank';link.rel='noopener';link.setAttribute('aria-label',`Open ${d.name} at full size`);link.append(img);f.append(cap,link);return f;}));
 $('vector-links').textContent='Select a map to open it at full size.';
 $('viewer').scrollTop=0;
}
function openCity(id){const r=catalog.find(x=>x.id===id);if(!r)return;active=id;const dialog=$('viewer');if(!dialog.open)returnFocus=document.activeElement;updateViewer();if(!dialog.open)dialog.showModal();saveLocation()}
function next(delta){const list=visible.some(r=>r.id===active)?visible:catalog;if(!list.length)return;const index=list.findIndex(r=>r.id===active);openCity(list[(index+delta+list.length)%list.length].id)}
function readLocation(){const p=new URLSearchParams(location.hash.slice(1));selectedModel=models[p.get('model')]?p.get('model'):'all';render();if(p.has('city'))openCity(p.get('city'));else if($('viewer').open)$('viewer').close()}
for(const b of document.querySelectorAll('[data-model]'))b.onclick=()=>{selectedModel=b.dataset.model;render();if($('viewer').open)updateViewer();saveLocation()};
$('close').onclick=()=>$('viewer').close();
$('viewer').addEventListener('close',()=>{saveLocation();if(returnFocus?.isConnected)returnFocus.focus();else(document.querySelector(`[data-city="${active}"]`)||$('search')).focus()});
$('viewer').addEventListener('click',e=>{if(e.target===$('viewer')){const r=$('viewer').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('viewer').close()}});
$('previous').onclick=()=>next(-1);$('next').onclick=()=>next(1);
for(const id of ['search','split','sort'])$(id).addEventListener(id==='search'?'input':'change',render);
document.querySelectorAll('[data-pin]').forEach(a=>a.onclick=e=>{e.preventDefault();openCity(a.dataset.pin)});
window.addEventListener('hashchange',readLocation);
fetch('catalog.json?v='+document.documentElement.dataset.catalogVersion).then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(data=>{catalog=data;readLocation()}).catch(()=>{$('count').textContent='The collection could not load. Please refresh the page.'});
