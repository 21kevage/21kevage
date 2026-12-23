'use strict';
const one = (selector, root=document) => root.querySelector(selector);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width:760px)');
const focusOn = el => el.focus({preventScroll:true});
const highlight = (list,n,attr='aria-pressed') => list.forEach((element,i) => element.setAttribute(attr,String(i===n)));
const arrive = el => {
  if (!reduced.matches && el.animate) el.animate([{opacity:.25, transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
};

const deck=one('main'),layers=all('.sheet'),surfaces=all('.surface'),edges=all('.edge');
const pages=all('.subpage'),tabs=all('.tabs a'),tilt=one('#tilt');
const routes=['#top','#referenzen','#leistungen','#ueber-mich','#kontakt'];
const clamp=(v,n=1)=>Math.max(-n,Math.min(n,v));
let current=0,activeTab=0,offsetX=0,offsetY=0;
let x=0,y=0,tx=0,ty=0,frame=0,drag=null,mode='off',zero=null,timeout,tipTimer;
let progress=0,target=0,direction=1,playing=false,initial=0,started=0,duration=330;
function resize(){

  offsetX=(deck.clientWidth-layers[0].offsetWidth)/2;
  offsetY=(deck.clientHeight-layers[0].offsetHeight)/2;
  schedule();
}
function render(){
  const p=progress,mid=p>=.5,delta=direction===1?1:2;
  const width=layers[0].offsetWidth;
  for(let i=0;i<3;i++){
    const rank=(i-current+3)%3;
    const dest=(rank-delta+3)%3;
    const z=rank*(1-p)+dest*p;
    const travel=rank===0?-direction*(mobile.matches?.8:.45):dest===0?direction*.11:0;
    const arc=Math.sin(p*Math.PI)*travel;
    const dx=-offsetX*z+arc*width+x*(.65-z)*offsetX*.55;
    const dy=-offsetY*z+y*(.7-z)*offsetY*.21;
    const card=layers[i];
    const depth=-65*z + (rank===0?44:0)*Math.sin(p*Math.PI);
    const scale=1+z*.035;
    card.style.transform='perspective(1450px) translate3d('+dx+'px,'+dy+'px,'+depth+'px) scale('+scale+') rotateY('+(x*(2.5-z*.75)+arc*14)+'deg) rotateX('+(-y*(1.55-z*.4))+'deg) rotateZ('+(arc*5)+'deg)';
    card.style.zIndex=String(3-(mid?dest:rank));
    const visible=(mid?dest:rank)===0;
    card.classList.toggle("approaching",dest===0&&p>.065&&!mid);
    if(p>.065&&!mid&&direction===-1&&rank!==0)card.style.zIndex=String(3-rank+(rank===2?1:-1));
    card.classList.toggle('front',visible);
  }
  one('.scenes').style.transform='scale(1.05) translate('+(-x*1.65)+'%,'+(-y*1.7)+'%)';
}
function schedule(){if(!frame)frame=requestAnimationFrame(tick)}
function tick(now){
  frame=0;
  if(playing){
    const t=Math.max(0,Math.min(1,(now-started)/duration));
    progress=initial+(target-initial)*(t*t*(3-2*t));
    if(t>=1){
      playing=false;
      if(target)current=(current+direction+3)%3;
      progress=0;sync();
    }
  }
  x+=(tx-x)*.16;y+=(ty-y)*.16;render();
  if(playing||Math.abs(tx-x)+Math.abs(ty-y)>.002)schedule();
}
function lean(a=0,b=0){
  if(reduced.matches||one('dialog[open]')||one('input:focus,textarea:focus'))a=b=0;
  tx=clamp(a||0);ty=clamp(b||0);schedule();
}
function sync(){
  layers.forEach((card,i)=>{
    surfaces[i].inert=i!==current;
    edges[i].inert=i===current;
  });
  tabs.forEach((el,i)=>{if(i===activeTab)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
  pages.forEach((el,i)=>el.hidden=i!==activeTab);
  const route=routes[current===2?2+activeTab:current];
  all('#nav a,.top-cta').forEach(el=>{if(el.hash===route)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
  one('#page-title').textContent='0'+(current+1)+' / 03';
  if(document.activeElement.closest('[inert]'))focusOn(surfaces[current]);
}
function settle(finish){
  initial=progress;target=Number(finish);
  if(reduced.matches||Math.abs(initial-target)<.002){
    if(finish)current=(current+direction+3)%3;
    progress=0;playing=false;sync();render();return;
  }
  duration=180+Math.abs(target-initial)*240;
  started=performance.now();playing=true;schedule();
}
function navigate(i,tab=activeTab,save=true){
  if(playing){
    if(target)current=(current+direction+3)%3;
    progress=0;playing=false;
  }
  if(i===2 && activeTab!==tab){
    activeTab=tab;surfaces[2].scrollTop=0;
  }
  if(save){
    const path=routes[i===2?2+activeTab:i];
    if(location.hash!==path)history.pushState(null,'',path);
  }
  if(i===current){progress=0;sync();render();return}
  direction=(i-current+3)%3===1?1:-1;
  sync();settle(true);
}
function route(hash,save){
  const key=hash==='#ablauf'?'#ueber-mich':hash;
  let n=routes.indexOf(key);
  if(n<0)n=hash==='#vorher-nachher'?1:0;
  navigate(Math.min(n,2),Math.max(0,n-2),save);
  surfaces[Math.min(n,2)].scrollTop=0;
}
all('a[href^="#"]:not([data-plan]):not([data-compare]):not(.skip)').forEach(a=>a.onclick=e=>{
  e.preventDefault();route(a.hash,true);
});
window.addEventListener('popstate',()=>route(location.hash,false));
edges.forEach((b,i)=>b.onclick=()=>navigate(i));
all('[data-turn]').forEach(b=>b.onclick=()=>navigate((current+Number(b.dataset.turn)+3)%3));
document.addEventListener('keydown',e=>{
  if(e.target.closest('dialog,input,textarea,select,.film,.arrows')||e.ctrlKey||e.altKey||e.metaKey)return;
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();navigate((current+(e.key==='ArrowRight'?1:2))%3);
});
const pointerFine=matchMedia('(hover:hover) and (pointer:fine)');
window.addEventListener('pointermove',e=>{
  if(!drag&&mode==='off'&&e.pointerType==='mouse'&&pointerFine.matches)lean(2*e.clientX/innerWidth-1,2*e.clientY/innerHeight-1);
});
document.addEventListener('pointerleave',()=>{if(mode==='off')lean()});
deck.addEventListener('pointerdown',e=>{
  const strip=!!e.target.closest('.scene-controls');
  if(playing||!e.isPrimary||e.button!==0||(!strip&&e.target.closest('a,button,summary,input,textarea,label,.tabs')))return;
  drag={strip,id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,locked:false};
});
deck.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.locked){
    if(Math.hypot(dx,dy)<8)return;
    if(Math.abs(dx)<Math.abs(dy)*1.3){drag=null;return}
    deck.setPointerCapture(e.pointerId);drag.locked=true;
  }
  if(drag.strip)return;
  direction=dx<0?1:-1;
  progress=reduced.matches?0:Math.min(.97,Math.abs(dx)/(deck.clientWidth*(mobile.matches?.67:.42)));
  schedule();
});
function endSwipe(e){
  if(e.type==='lostpointercapture'&&e.target!==deck)return;
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag;drag=null;
  if(!d.locked)return;
  const dx=e.clientX-d.x,amount=Math.abs(dx);
  if(e.type==='pointerup'&&(amount>Math.min(120,deck.clientWidth*.17)||(amount>27&&amount/(e.timeStamp-d.time)>.38))){
    if(d.strip)selectScene(chapter+(dx<0?1:-1));
    else navigate((current+(dx<0?1:2))%3);
  }else settle(false);
}
['pointerup','pointercancel','lostpointercapture'].forEach(event=>deck.addEventListener(event,endSwipe));
new ResizeObserver(resize).observe(deck);
document.addEventListener('focusin',e=>{if(e.target.closest('input,textarea,dialog'))lean()});
function hint(text){
  clearTimeout(tipTimer);one('#hint').textContent=text;
  tipTimer=setTimeout(()=>one('#hint').textContent='',4700);
}
function stopMotion(){
  clearTimeout(timeout);mode='off';zero=null;
  window.removeEventListener('deviceorientation',readTilt);
  tilt.setAttribute('aria-pressed','false');one('span',tilt).textContent='Neigung aus';
  lean();
}
function readTilt(e){
  if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma)||mode==='off')return;
  // Project gravity onto the display axes, avoiding jumps at +/-90 degrees.
  const r=Math.PI/180,b=e.beta*r,g=e.gamma*r;
  const a=(window.screen.orientation?.angle||Number(window.orientation)||0)*r;
  const u=Math.cos(b)*Math.sin(g),v=Math.sin(b),w=Math.cos(b)*Math.cos(g);
  const point=[u*Math.cos(a)+v*Math.sin(a),v*Math.cos(a)-u*Math.sin(a),w];
  if(!zero){
    zero=point;clearTimeout(timeout);mode='on';
    tilt.setAttribute('aria-pressed','true');one('span',tilt).textContent='Neigung an';
  }
  const pitch=point[1]*zero[2]-point[2]*zero[1];
  lean((point[0]-zero[0])*4.5,pitch*3.7);
}
function listen(auto=false){
  zero=null;window.addEventListener('deviceorientation',readTilt);
  timeout=setTimeout(()=>{if(!zero){stopMotion();if(!auto)hint('Keine Sensordaten. Wischen funktioniert weiterhin.')}},3500);
}
tilt.onclick=async()=>{
  if(mode!=='off'){stopMotion();return}
  mode='waiting';one('span',tilt).textContent='Verbinden …';
  try{
    if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw new Error();
    if(mode==='waiting')listen();
  }catch{stopMotion();hint('Neigung nicht freigegeben. Sie können weiter wischen.')}
};
function motionOptions(){
  stopMotion();
  tilt.hidden=reduced.matches||!window.isSecureContext||!window.DeviceOrientationEvent||!(navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches);
  if(!tilt.hidden){
    const ask=typeof DeviceOrientationEvent.requestPermission==='function';
    if(ask){one('span',tilt).textContent='Neigung erlauben';return}
    mode='waiting';one('span',tilt).textContent='Neigung …';listen(true);
  }
}
motionOptions();reduced.addEventListener('change',motionOptions);
window.screen.orientation?.addEventListener?.('change',()=>{zero=null;lean()});
document.addEventListener('visibilitychange',()=>{
  if(mode!=='on')return;
  if(document.hidden){window.removeEventListener('deviceorientation',readTilt);lean()}
  else listen();
});

// The project and device controls change the same live preview.
const work = all('.case h3 button'), devices=all('.switch button'), shot=one('#shot');
let project=0, device=Number(mobile.matches);
function showProject(i,screen=device){
  project=i;device=screen;
  highlight(work,i,'aria-expanded');
  highlight(devices,screen);
  all('.desc').forEach((el,k)=>el.hidden=i!==k);
  one('.display').dataset.index=i;
  one('.screens').classList.toggle('mobile',!!screen);
  shot.alt=one('span:last-of-type',work[i]).textContent+' · '+(device?'Handyansicht':'Desktopansicht');
  shot.src='/assets/project'+i+(screen?'m':'')+'.webp';
  shot.width=device?780:1360;shot.height=device?1688:910;
}
work.forEach((btn,i)=>btn.onclick=()=>{
  const offset=btn.getBoundingClientRect().top;
  showProject(i);arrive(one('#desc'+i));
  if(mobile.matches){
    const y=one('.display').getBoundingClientRect().top;
    if(y<55)one('.display').scrollIntoView({block:'start'});
  }else if(btn.getBoundingClientRect().top<62 && offset>=62)btn.scrollIntoView({block:'center'});
});
devices.forEach((btn,i)=>btn.onclick=()=>showProject(project,i));
showProject(0);
const gallery=one('#gallery');
one('.screens').onclick=one('#zoom').onclick=()=>{
  const full=one('img',gallery);
  full.src=shot.src; full.alt=shot.alt;
  gallery.showModal();
};
all('dialog').forEach(d=>{
  one('.close',d).onclick=()=>d.close();
  d.addEventListener('click',e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  });
});

// Each manually selected motif leads to the relevant work example.
const scenes=all('.scene'),film=all('.film button');
const lines=['Gute Arbeit.','Klare Linien.','Teamgeist.'];
let chapter=0;
function selectScene(n){
  chapter=(n+scenes.length)%scenes.length;

  one('.hero').dataset.chapter=chapter;
  highlight(film,chapter);
  scenes.forEach((img,i)=>img.classList.toggle('active',i===chapter));
  one('#headline').textContent=lines[chapter];
  arrive(one('h1'));
  one('#sector').textContent=film[chapter].title;
  one('#num').textContent='0'+(chapter+1);
  one('.track').style.setProperty('--progress',((chapter+1)/3*100)+'%');
  showProject(chapter);
}
film.forEach((button,i)=>button.onclick=()=>selectScene(i));
all('[data-shift]').forEach(btn=>btn.onclick=()=>selectScene(chapter+Number(btn.dataset.shift)));
one('.scene-controls').addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();event.stopPropagation();
  selectScene(chapter+(event.key==='ArrowRight'?1:-1));
  focusOn(film[chapter]);
});
// Full range, including the end stops, also works via keyboard.
const compare=one('#comparison'),range=one('.compare input');
compare.append(one('#vorher-nachher'));
function showComparison(){
  all('img',compare).forEach(el=>el.loading='eager');
  compare.showModal();
}
one('[data-compare]').onclick=e=>{e.preventDefault();showComparison()};
if(location.hash==='#vorher-nachher')showComparison();
function adjust(){
  one('.compare').style.setProperty('--split',range.value+'%');
  all('[data-value]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.value===range.value)));
}
range.oninput=adjust;
all('[data-value]').forEach(btn=>btn.onclick=()=>{range.value=btn.dataset.value;adjust()});
adjust();
const steps=all('#ablauf button');
function step(i){
  highlight(steps,i,'aria-expanded');
  all('#ablauf li p').forEach((p,k)=>{p.hidden=i!==k;if(i===k)arrive(p)});
}
steps.forEach((btn,i)=>btn.onclick=()=>step(i));step(0);


// No browser storage or external requests for planning. Keep any message already written.
const planner=one('#planner'), options=all('[data-option]'), choices=new Set(), draft=one('#draft');
const message=one('textarea[name=nachricht]'), request=one('#request'),notice=one('#notice');
const suggestions=[
  'Zuerst klären wir, welche Inhalte Ihre Besucher auf der Startseite brauchen.',
  'Wir gehen die wichtigsten Wege auf dem Handy durch, vom ersten Blick bis zur Anfrage.',
  'Wir ordnen Ihre Angebote den Orten zu, in denen Sie Kunden erreichen möchten.',
  'Wir legen fest, wer Inhalte ändert und welche Betreuung Sie brauchen.',
  'Wir erfassen zuerst Domains und Postfächer und planen den Wechsel in der richtigen Reihenfolge.',
  'Wir skizzieren den Ablauf von der ersten Eingabe bis zum fertigen Ergebnis.'
];
function refresh(){
  options.forEach((b,i)=>b.setAttribute('aria-pressed',String(choices.has(i))));
  one('#propose').disabled=!choices.size;
}
function edit(proposal){
  one('#brief').hidden=proposal;
  one('#proposal').hidden=!proposal;
  planner.scrollTop=0;focusOn(one(proposal?'#proposal h2':'#brief h2'));
}
options.forEach((btn,i)=>btn.onclick=()=>{if(choices.has(i))choices.delete(i);else choices.add(i);refresh()});
all('[data-plan]').forEach(a=>a.onclick=e=>{
  e.preventDefault();
  if(a.hasAttribute('data-service'))choices.add(Number(a.dataset.service));
  refresh();planner.showModal();edit(false);
});
let previousChoice,inserted='';
function propose(){
  const keys=[...choices].sort();
  const labels=keys.map(i=>one('span',options[i]).textContent);
  one('#proposal-copy').textContent=keys.length?'Mein Vorschlag für das Erstgespräch':'Im Erstgespräch finden wir gemeinsam heraus, was Ihre Seite leisten soll.';
  const agenda=one('#roadmap');
  agenda.replaceChildren();
  for(const i of keys){
    const row=document.createElement('li');
    row.textContent=suggestions[i];agenda.append(row);
  }
  if(previousChoice!==keys.join()){
    draft.value=keys.length?'Hallo,\n\nich interessiere mich für folgende Leistungen:\n\n'+labels.map(l=>'• '+l).join('\n')+'\n\nGerne würde ich das Projekt in einem kostenlosen Erstgespräch besprechen.':'Hallo,\n\nich würde gerne in einem kostenlosen Erstgespräch klären, was für meine Website sinnvoll ist.';
    previousChoice=keys.join();
  }
  one('#append-hint').textContent='Sie können den Entwurf vor dem Versand im Kontaktformular ergänzen.';
  edit(true);
}
one('#unsure').onclick=()=>{choices.clear();refresh();propose()};
one('#propose').onclick=propose;
one('#revise').onclick=()=>edit(false);
one('#transfer').onclick=()=>{
  const existing=message.value.trim();
  const next=draft.value.trim();
  const value=existing===inserted?next:existing.endsWith(next)?existing:[existing,next].filter(Boolean).join('\n\n');
  if(value.length>4000){one('#append-hint').textContent='Bitte kürzen Sie den Text. Mit Ihrer bisherigen Nachricht sind maximal 4.000 Zeichen möglich.';return}
  message.value=value;inserted=next;planner.close();
  route('#kontakt',true);current=2;playing=false;progress=0;sync();render();
  focusOn(request.elements.namedItem('name'));
  surfaces[2].scrollTop=0;
};
const production=['21kevage.com','www.21kevage.com'].includes(location.hostname);
if(!production){
  one('button[type=submit]',request).firstChild.textContent='Anfrage prüfen ';
  notice.textContent='* Pflichtfelder · Vorschau ohne Versand. Bitte nur Testdaten eingeben.';
  request.addEventListener('submit',e=>{
    e.preventDefault();
    notice.textContent='Die Pflichtfelder sind ausgefüllt. In dieser Vorschau wird nichts versendet.';
    notice.scrollIntoView({block:'nearest'});
  });
}
document.body.classList.add('enhanced');
resize();current=location.hash==='#referenzen'||location.hash==='#vorher-nachher'?1:['#leistungen','#ueber-mich','#ablauf','#kontakt'].includes(location.hash)?2:0;
route(location.hash,false);sync();render();
window.addEventListener('load',()=>{
  if(location.hash)surfaces[current].scrollTop=0;
});



