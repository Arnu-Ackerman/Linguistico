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
const scene=$('#universe'),nodes=$$('.universe-node'),world=$('.universe-world'),fill=$('#universe-fill'),current=$('#universe-current'),scrollNote=$('.universe-scrollnote');
if(scene&&nodes.length&&world&&fill&&current){
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const titles=['First Contact','Everyday Explorer','Connected Worlds','Professional Horizon','Beyond Fluency','Language Mastery'];
 let raf=0,previousActive=-1;
 function update(){
  raf=0;
  if(reduced.matches){world.style.transform='none';nodes.forEach(n=>{n.style.transform='';n.style.opacity='';n.style.visibility='';n.style.pointerEvents=''});return}
  const bounds=scene.getBoundingClientRect();
  const distance=Math.max(1,scene.offsetHeight-innerHeight);
  const progress=Math.max(0,Math.min(1,-bounds.top/distance));
  const camera=progress*(nodes.length-1),near=Math.min(nodes.length-1,Math.round(camera));
  const desktop=innerWidth>650;
  const trackX=Math.sin(camera*.48)*(desktop?27:8);
  world.style.transform='rotateY('+Math.sin(camera*.55)*1.2+'deg) translate3d('+trackX.toFixed(1)+'px,'+Math.sin(camera*.78)*9+'px,0)';
  const sideSpace=Math.min(innerWidth*(desktop?.235:.115),desktop?285:55);
  nodes.forEach((node,i)=>{
    const d=i-camera,z=48-d*515,side=i%2===0?1:-1;
    const x=side*sideSpace+(Math.sin(i*1.9)*11);
    const y=Math.sin(i*2.2)*(desktop?39:17);
    const visible=d>=-0.78&&d<=2.7;
    node.style.transform='translate3d(calc(-50% + '+x.toFixed(1)+'px),calc(-50% + '+y.toFixed(1)+'px),'+z.toFixed(1)+'px) rotateY('+(-side*(desktop?10:4))+'deg)';
    node.style.visibility=visible?'visible':'hidden';
    node.style.opacity=visible?String(Math.max(0,Math.min(1,1.4-Math.abs(d)*.6))):'0';
    node.style.pointerEvents=Math.abs(d)<.7?'auto':'none';
    node.tabIndex=Math.abs(d)<.7?0:-1;
  });
  fill.style.width=(progress*100).toFixed(2)+'%';
  if(previousActive!==near){current.textContent=nodes[near].dataset.level+' · '+titles[near];previousActive=near;}
  if(scrollNote)scrollNote.style.opacity=String(Math.max(0,1-progress*12));
 }
 function requestUpdate(){if(!raf)raf=requestAnimationFrame(update)}
 document.addEventListener('scroll',requestUpdate,{passive:true});
 window.addEventListener('resize',requestUpdate,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestUpdate()});
 reduced.addEventListener?.('change',requestUpdate);
 requestUpdate();
}
})();