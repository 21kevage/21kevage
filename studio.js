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
const header = one('header'), menu = one('#menu');
function menuState(open){
  header.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Menü schließen':'Menü öffnen');
}
menu.onclick=()=>menuState(!header.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))menuState(false)});
document.addEventListener('focusin',e=>{if(!header.contains(e.target))menuState(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && header.classList.contains('open')){menuState(false);focusOn(menu)}});
mobile.addEventListener('change',()=>menuState(false));
const nav=all('nav a');
function scrollState(){
  header.classList.toggle('solid',scrollY>35);
  const marker=innerHeight*.38;
  const current=nav.filter(a=>one(a.hash).getBoundingClientRect().top<=marker).sort((a,b)=>one(b.hash).getBoundingClientRect().top-one(a.hash).getBoundingClientRect().top)[0];
  nav.forEach(a=>a.classList.toggle('active',a===current&&one('#kontakt').getBoundingClientRect().top>marker));
}
window.addEventListener('scroll',scrollState,{passive:true});
scrollState();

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
  moveTo(chapter);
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
one('.hero').addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  selectScene(chapter+(event.key==='ArrowRight'?1:-1));
  focusOn(film[chapter]);
});
// Three photos move around one continuous orbit. The visible edges are clickable.
const stage=one('.depth'), orbit=one('.orbit'), hero=one('.hero'), tilt=one('#tilt');
const photos=scenes.map((src,i)=>{
  const panel=document.createElement('div'),image=new Image();
  panel.className='photo';
  panel.dataset.slide=i;
  image.alt='';image.src=src.src;image.draggable=false;
  panel.append(image);
  if(i!==1)panel.append(one('.hero>.ai-credit').cloneNode(true));
  orbit.append(panel);return panel;
});
const clamp=(v,n=1)=>Math.max(-n,Math.min(n,v));
let phase=0,goal=0,from=0,start=0,anim=false,width=0,frame=0;
let x=0,y=0,tx=0,ty=0,drag=null,mode='off',zero=null,timeout,tipTimer;
function draw(){
  photos.forEach((card,i)=>{
    const angle=(i-phase)*2*Math.PI/3;
    const c=Math.cos(angle),s=Math.sin(angle),back=(1-c)/2;
    const side=s*(.57+.20*c);
    const dx=width*(side+x*(.031-.118*back));
    const dy=width*(.022*back+y*(.026-.095*back));
    const depth=-width*.47*back;
    card.style.transform='translate3d('+dx+'px,'+dy+'px,'+depth+'px) rotateY('+(-s*19+x*(7-3*back))+'deg) rotateX('+(-y*6)+'deg) rotateZ('+(s*3.1)+'deg)';
    card.style.zIndex=String(100+Math.round(c*90));
    card.classList.toggle('rear',back>.25);
    card.style.setProperty('--shade',back*.40);
    card.firstChild.style.transform='scale(1.045) translate('+(-x*1.6)+'%,'+(-y*1.6)+'%)';
  });
}
function requestDraw(){if(!frame)frame=requestAnimationFrame(tick)}
function tick(now){
  frame=0;
  if(anim){
    const t=Math.max(0,Math.min(1,(now-start)/430));
    phase=from+(goal-from)*(1-(1-t)**3);
    if(t===1){anim=false;phase=goal}
  }
  x+=(tx-x)*.14;y+=(ty-y)*.14;
  draw();
  if(anim||Math.abs(tx-x)+Math.abs(ty-y)>.002)requestDraw();
}
function moveTo(n){
  goal=n+3*Math.round((phase-n)/3);
  from=phase;start=performance.now();
  anim=!reduced.matches&&Math.abs(goal-phase)>.001;
  if(!anim)phase=goal;
  requestDraw();
}
function resizeDeck(){
  width=stage.clientWidth;
  orbit.style.setProperty('--perspective',Math.max(500,width*1.95)+'px');
  requestDraw();
}
new ResizeObserver(resizeDeck).observe(stage);
function lean(a=0,b=0){tx=clamp(a||0);ty=clamp(b||0);requestDraw()}
hero.addEventListener('pointermove',e=>{
  if(!drag&&mode==='off'&&e.pointerType==='mouse'&&!reduced.matches){
    const rect=stage.getBoundingClientRect();
    lean((e.clientX-rect.left-rect.width/2)/rect.width,(e.clientY-rect.top-rect.height/2)/rect.height);
  }
});
hero.addEventListener('pointerleave',()=>{if(mode==='off')lean()});
hero.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('button,a'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,origin:goal,card:e.target.closest('.photo'),locked:false};
  if(drag.card)hero.setPointerCapture(e.pointerId);
});
hero.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.locked){
    if(Math.hypot(dx,dy)<7)return;
    if(Math.abs(dx)<Math.abs(dy)*1.25){drag=null;return}
    drag.locked=true;stage.classList.add('drag');hero.setPointerCapture(e.pointerId);
    anim=false;
  }
  if(!reduced.matches){phase=drag.origin-clamp(dx/(width*.79));requestDraw()}
});
function finishGesture(e){
  if(!drag||drag.id!==e.pointerId)return;
  const state=drag;drag=null;stage.classList.remove('drag');
  const dx=e.clientX-state.x,elapsed=Math.max(16,e.timeStamp-state.time);
  if(e.type==='pointerup'){
    if(state.locked&&(Math.abs(dx)>width*.19||(Math.abs(dx)>22&&Math.abs(dx)/elapsed>.4))){
      selectScene(chapter-Math.sign(dx));return;
    }
    if(!state.locked&&state.card&&Number(state.card.dataset.slide)!==chapter){
      selectScene(Number(state.card.dataset.slide));return;
    }
  }
  moveTo(chapter);
}
['pointerup','pointercancel','lostpointercapture'].forEach(name=>hero.addEventListener(name,finishGesture));
function hint(text){
  clearTimeout(tipTimer);one('#hint').textContent=text;
  tipTimer=setTimeout(()=>one('#hint').textContent='',4700);
}
function stopMotion(){
  clearTimeout(timeout);mode='off';zero=null;
  window.removeEventListener('deviceorientation',readTilt);
  tilt.setAttribute('aria-pressed','false');one('span',tilt).textContent='Neigung aktivieren';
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
function listen(){
  zero=null;window.addEventListener('deviceorientation',readTilt);
  timeout=setTimeout(()=>{if(!zero){stopMotion();hint('Keine Sensordaten. Wischen funktioniert weiterhin.')}},3500);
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
}
motionOptions();reduced.addEventListener('change',motionOptions);
window.screen.orientation?.addEventListener?.('change',()=>{zero=null;lean()});
document.addEventListener('visibilitychange',()=>{
  if(mode!=='on')return;
  if(document.hidden){window.removeEventListener('deviceorientation',readTilt);lean()}
  else listen();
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
  location.hash='kontakt';
  focusOn(request.elements.namedItem('name'));
  one('#kontakt').scrollIntoView();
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
resizeDeck();


