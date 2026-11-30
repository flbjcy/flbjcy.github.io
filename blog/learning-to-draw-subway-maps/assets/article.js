/* Only the explanatory diagram animates. Model figures are frozen outputs. */
const gallery = {
  barcelona: {name:'Barcelona', caption:'Barcelona at 1,000 updates. Straighter sections coexist with a crowded center. In this selected sample, measured path crossings fall from 15 for the untrained decoder to 7. Seven crossings still need inspection.'},
  sanfrancisco: {name:'BART', caption:'BART at 1,000 updates. The drawing has allowed directions, but its geometry cost rises from 0.450 for the untrained decoder to 0.512. Straight segments alone do not establish a better layout.'},
  vienna: {name:'Vienna', caption:'Vienna at 1,000 updates, also shown in the opening figure. The selected sample has zero measured path crossings before and after training; its geometry cost falls from 0.537 to 0.386.'}
};
document.querySelectorAll('[data-city]').forEach(button => button.addEventListener('click', () => {
  const city=button.dataset.city, info=gallery[city];
  const image=document.getElementById('gallery-image');
  image.src=`assets/${city}.svg`;
  document.getElementById('gallery-mobile').srcset=`assets/${city}-mobile.svg`;
  image.alt=`${info.name} geographic network and structured model output at 1,000 updates`;
  document.getElementById('gallery-link').href=image.src;
  document.getElementById('gallery-caption').textContent=info.caption;
  document.querySelectorAll('[data-city]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
}));

const svgNS='http://www.w3.org/2000/svg';
const initial=[[45,190],[105,163],[177,201],[247,177],[316,184],[369,136],[428,115],[495,40]];
const length=300+Math.hypot(150,150);
const target=initial.map((_,i)=>{
  const d=i*length/(initial.length-1);
  return d<=300?[45+d,190]:[345+(d-300)/Math.SQRT2,190-(d-300)/Math.SQRT2];
});
const dots=initial.map((p,i)=>{
  const c=document.createElementNS(svgNS,'circle');
  c.setAttribute('r',i===0||i===initial.length-1?'5':'4');
  c.setAttribute('fill','#fffbec');c.setAttribute('stroke','#35618a');c.setAttribute('stroke-width','2');
  document.getElementById('demo-stations').append(c);return c;
});
const range=document.getElementById('demo-progress'), play=document.getElementById('play');
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let running=false, frame=0, startTime=0, startValue=0;
function draw(value){
  const t=Math.max(0,Math.min(1,(value-35)/65));
  const eased=t*t*(3-2*t);
  dots.forEach((c,i)=>{
    c.setAttribute('cx',initial[i][0]+(target[i][0]-initial[i][0])*eased);
    c.setAttribute('cy',initial[i][1]+(target[i][1]-initial[i][1])*eased);
  });
  document.getElementById('demo-path').setAttribute('opacity',Math.min(1,value/32));
  document.getElementById('demo-corner').setAttribute('opacity',Math.min(1,value/32));
  document.getElementById('demo-ghost').setAttribute('opacity',1-.7*eased);
  document.getElementById('demo-stage').textContent=value<34?'1 / Choose a shared route section':value<67?'2 / Construct the allowed path':'3 / Place stations in order along the path';
  range.value=String(value);
}
function pause(){running=false;cancelAnimationFrame(frame);play.textContent=Number(range.value)>=100?'Play again':'Play explanation';}
function tick(now){
  if(!running)return;
  const value=Math.min(100,startValue+(now-startTime)/65);draw(value);
  if(value>=100){pause();return;}
  frame=requestAnimationFrame(tick);
}
function begin(){
  if(reduceMotion.matches){draw(100);pause();return;}
  if(Number(range.value)>=100)draw(0);
  running=true;startValue=Number(range.value);startTime=performance.now();play.textContent='Pause';frame=requestAnimationFrame(tick);
}
play.addEventListener('click',()=>running?pause():begin());
document.getElementById('replay').addEventListener('click',()=>{pause();draw(0);begin();});
range.addEventListener('input',()=>{pause();draw(Number(range.value));});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
reduceMotion.addEventListener('change',()=>{if(reduceMotion.matches){pause();draw(100);}});
draw(reduceMotion.matches?100:0);
