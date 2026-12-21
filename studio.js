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
  one('.hero').dataset.chapter=chapter;
  highlight(film,chapter);
  scenes.forEach((img,i)=>img.classList.toggle('active',i===chapter));
  one('#headline').textContent=lines[chapter];
  arrive(one('h1'));
  one('#sector').textContent=film[chapter].title;
  one('#num').textContent='0'+(chapter+1);
  one('.track').style.setProperty('--progress',((chapter+1)/3*100)+'%');
  showProject(chapter);
  burst();
}
film.forEach((button,i)=>button.onclick=()=>selectScene(i));
all('[data-shift]').forEach(btn=>btn.onclick=()=>selectScene(chapter+Number(btn.dataset.shift)));
one('.hero').addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  selectScene(chapter+(event.key==='ArrowRight'?1:-1));
  focusOn(film[chapter]);
});
let touch=null;
one('.hero').addEventListener('touchstart',e=>{
  touch=e.touches.length===1 && !e.target.closest('button,a') ? e.touches[0] : null;
},{passive:true});
one('.hero').addEventListener('touchend',e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.6)selectScene(chapter+(dx<0?1:-1));
  touch=null;
},{passive:true});

// A brief spark trail follows the contact point in the steelwork photo.
let frame;
function burst(){
  cancelAnimationFrame(frame);
  const cv=one('#sparks'),ctx=cv.getContext('2d');
  if(!ctx)return;
  const w=cv.clientWidth,h=cv.clientHeight;
  cv.width=w;cv.height=h;
  if(reduced.matches||chapter||!w||!h)return;
  const scale=Math.max(w/1860,h/845);
  const pos=getComputedStyle(scenes[0]).objectPosition.split(' ').map(v=>parseFloat(v)/100);
  const x=(w-1860*scale)*pos[0]+1220*scale,y=(h-845*scale)*pos[1]+730*scale;
  const paths=Array.from({length:78},()=>({start:Math.random()*2850,dx:(Math.random()>.33?-1:1)*(.18+Math.random()*.55)*scale,dy:-(.04+Math.random()*.43)*scale,life:250+Math.random()*520}));
  const start=performance.now();
  function draw(now){
    ctx.clearRect(0,0,w,h);
    for(const s of paths){
      const t=now-start-s.start;
      if(t<0||t>=s.life)continue;
      ctx.strokeStyle='rgba(255,157,65,'+(1-t/s.life)+')';
      ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(x+t*s.dx,y+t*s.dy+t*t*.00036*scale);
      ctx.lineTo(x+(t+17)*s.dx,y+(t+17)*s.dy+(t+17)**2*.00036*scale);ctx.stroke();
    }
    if(now-start<3800&&!reduced.matches)frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
}
if(scenes[0].complete)burst();else scenes[0].addEventListener('load',burst,{once:true});
window.addEventListener('resize',()=>{cancelAnimationFrame(frame);one('#sparks').width=0});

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
    draft.value=keys.length?'Hallo Kevin,\n\nich interessiere mich für folgende Leistungen:\n\n'+labels.map(l=>'• '+l).join('\n')+'\n\nGerne würde ich das Projekt in einem kostenlosen Erstgespräch besprechen.':'Hallo Kevin,\n\nich würde gerne in einem kostenlosen Erstgespräch klären, was für meine Website sinnvoll ist.';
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

