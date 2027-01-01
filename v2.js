(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const menu=$('#menu-toggle'),mobile=$('#mobile-menu');
if(menu&&mobile){
  menu.addEventListener('click',()=>{
    const isOpen=menu.getAttribute('aria-expanded')==='true';
    menu.setAttribute('aria-expanded',String(!isOpen));menu.setAttribute('aria-label',isOpen?'Open navigation':'Close navigation');
    mobile.hidden=isOpen;
  });
  mobile.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mobile.hidden=true;menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation')}));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mobile.hidden){mobile.hidden=true;menu.setAttribute('aria-expanded','false');menu.focus()}});
}
const roles={
student:{
tag:'STUDENT EXPERIENCE',heading:'Make progress that makes sense.',
description:'Find your starting point, learn through real situations and move through a path designed around your goals.',
bullets:['Understand your current level','Discover comprehension and practice lessons','Build and follow a structured learning plan','Ask Andromeda where to begin'],
url:'learning-hub.html#placement',cta:'Start my journey ↗',preview:'One step at<br><em>a time.</em>',previewHeading:'YOUR LEARNING SPACE',tags:['Comprehension','Vocabulary','Speaking'],steps:['Discover','Practise','Grow']},
teacher:{
tag:'TEACHER EXPERIENCE',heading:'More teaching. Less preparation.',
description:'Use purposeful lessons, differentiated activities and ready-to-print materials to make your classroom more effective.',
bullets:['Create level-aware lesson sequences','Build comprehension and assessment tasks','Separate student and teacher answer copies','Prepare real-life Business English'],
url:'learning-hub.html#teachers',cta:'Open my studio ↗',preview:'Create. Adapt.<br><em>Inspire.</em>',previewHeading:'YOUR TEACHING STUDIO',tags:['Lesson creator','Tests','PDF exports'],steps:['Choose','Create','Teach']}
};
const roleButtons=[$('#role-student'),$('#role-teacher')],roleContent=$('#audience-content'),preview=$('.preview-window');
function setRole(role){
  const data=roles[role];if(!data||!roleContent)return;
  roleButtons.forEach(b=>{if(!b)return;const active=b.id==='role-'+role;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
  roleContent.innerHTML='';
  const tag=document.createElement('span');tag.className='eyebrow deep';tag.textContent=data.tag;
  const title=document.createElement('h3');title.textContent=data.heading;
  const body=document.createElement('p');body.textContent=data.description;
  const list=document.createElement('ul');data.bullets.forEach(v=>{const li=document.createElement('li');li.textContent=v;list.append(li)});
  const action=document.createElement('a');action.className='btn btn-dark';action.href=data.url;action.textContent=data.cta;
  roleContent.append(tag,title,body,list,action);
  if(preview){
    preview.querySelector('.preview-title').innerHTML=data.previewHeading+' <span aria-hidden="true">✦</span>';
    preview.querySelector('.preview-large').innerHTML=data.preview;
    const tags=preview.querySelector('.preview-tags'),steps=preview.querySelector('.preview-steps');
    tags.replaceChildren(...data.tags.map(s=>{const el=document.createElement('span');el.textContent=s;return el}));
    steps.innerHTML='';
    data.steps.forEach((s,i)=>{if(i){const arrow=document.createElement('b');arrow.textContent='→';steps.append(arrow)}const el=document.createElement('span');el.textContent=s;steps.append(el)});
  }
}
roleButtons.forEach(b=>b?.addEventListener('click',()=>setRole(b.id==='role-teacher'?'teacher':'student')));
const levelData={
A1:['Begin with confidence','Learn greetings, simple questions and everyday language you can use immediately.',['Meet and introduce','Speak about your day','Ask and understand']],
A2:['Find your voice','Discuss familiar experiences, make plans and manage practical day-to-day situations.',['Tell a past story','Make future plans','Solve everyday problems']],
B1:['Become independent','Explain opinions, understand connected stories and speak more confidently in real situations.',['Express your opinions','Read for meaning','Solve problems together']],
B2:['Communicate with impact','Develop professional language, stronger comprehension and more detailed arguments.',['Lead a discussion','Evaluate a text','Write professionally']],
C1:['Master nuance','Explore precise language, subtle meaning and sophisticated professional communication.',['Analyse arguments','Negotiate tactfully','Synthesize perspectives']],
C2:['Explore mastery','Develop exceptional flexibility with tone, sophisticated arguments and advanced interpretation.',['Interpret hidden meanings','Critique complex ideas','Communicate with precision']]
};
const levelTitle=$('#level-title'),levelDescription=$('#level-description'),levelUnits=$('#level-units'),levelLink=$('#level-cta');
function chooseLevel(level){
const data=levelData[level];if(!data)return;
$$('[data-select-level]').forEach(b=>{const selected=b.dataset.selectLevel===level;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))});
levelTitle.textContent=level+' · '+data[0];
levelDescription.textContent=data[1];
levelUnits.replaceChildren(...data[2].map((label,i)=>{
const el=document.createElement('article');const num=document.createElement('b');num.textContent=String(i+1).padStart(2,'0');
const span=document.createElement('span');span.textContent=label;const small=document.createElement('small');small.textContent=['Build the essentials','Practise in context','Apply your learning'][i];
el.append(num,span,small);return el;
}));
levelLink.textContent='Build an '+level+' learning plan ↗';levelLink.href='learning-hub.html?level='+level+'#placement';
}
$$('[data-select-level]').forEach(b=>b.addEventListener('click',()=>chooseLevel(b.dataset.selectLevel)));
const openAndromeda=$('#open-andromeda');
openAndromeda?.addEventListener('click',()=>{const launch=$('#andromeda-launch');if(launch)launch.click();else window.location.href='learning-hub.html'});
const scene=$('#universe'),hero=$('.hero-v2'),nodes=$$('.universe-node'),hud=$('.universe-hud');
if(scene&&nodes.length){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),last=nodes.length-1;
 let frame=0,start=0,distance=0,active=0,previous=-1;
 const stops=nodes.map((node,i)=>{
  const button=document.createElement('button');
  button.textContent=node.dataset.level;
  button.setAttribute('aria-label',node.dataset.level+' · '+node.querySelector('strong').textContent);
  button.onclick=()=>reduced.matches?render(i):scrollTo({top:start+distance*i/last,behavior:'smooth'});
  hud.append(button);
  return button;
 });
 function render(camera){
  if(camera===previous)return;
  previous=camera;
  active=Math.round(camera);
  hero.style.setProperty('--road',(camera*624%78)+'px');
  nodes.forEach((node,i)=>{
   const d=i-camera,side=i%2?1:-1;
   stops[i].setAttribute('aria-pressed',i===active);
   node.hidden=reduced.matches?i!==active:d<=-.7||d>=1.45;
   node.tabIndex=i===active?0:-1;
   if(node.hidden)return;
   node.style.transform=`translate3d(-50%,${-Math.min(0,d)*145}%,${-d*(d<0?105:470)}px) rotateY(${side*12}deg)`;
   node.style.opacity=Math.min(1,1.2-d*.35,(d+.7)*4.4,(1.45-d)*2);
  });
 }
 function update(){
  frame=0;
  const progress=Math.max(0,Math.min(1,(scrollY-start)/distance));
  const camera=progress*last;
  render(reduced.matches?active:camera-Math.sin(camera*2*Math.PI)*.14);
 }
 function measure(){
  const top=Math.min($('.site-header').offsetHeight,innerHeight-hero.offsetHeight-($('.shell-bottom-nav')?.offsetHeight||0));
  hero.style.setProperty('--pinned',top+'px');
  start=scene.getBoundingClientRect().top+scrollY-top;
  previous=-1;
  distance=Math.max(1,scene.offsetHeight-hero.offsetHeight);
  update();
 }
 new ResizeObserver(measure).observe(hero);
 window.addEventListener('resize',measure);
 reduced.addEventListener('change',measure);
 document.addEventListener('scroll',()=>{if(!frame&&!reduced.matches)frame=requestAnimationFrame(update)},{passive:true});
 measure();
}
})();
