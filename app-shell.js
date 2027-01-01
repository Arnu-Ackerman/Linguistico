(()=>{
'use strict';
const onHub=location.pathname.toLowerCase().includes('learning-hub');
const $=s=>document.querySelector(s);
/* Accessible compact menu for the Learning Hub PWA on narrow screens. */
if(onHub){
  const menu=$('#hub-nav-toggle'), links=$('#hub-nav');
  if(menu&&links){
    const close=()=>{links.dataset.open='false';menu.setAttribute('aria-expanded','false');};
    menu.addEventListener('click',()=>{
      const open=menu.getAttribute('aria-expanded')!=='true';
      menu.setAttribute('aria-expanded',String(open));
      links.dataset.open=String(open);
    });
    links.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){close();menu.focus();}});
  }
}

const routes=onHub?[
['⌂','Home','./'],['✦','Learn','#students'],['▤','Lessons','#resources'],['◎','My path','#placement']
]:[['⌂','Home','./'],['✦','Learn','learning-hub.html#students'],['▤','Lessons','learning-hub.html#resources'],['◎','My path','learning-hub.html#placement']];
const bar=document.createElement('nav');bar.className='shell-bottom-nav';bar.setAttribute('aria-label','App navigation');
bar.innerHTML=routes.map(([icon,label,url])=>'<a href="'+url+'"><span aria-hidden="true">'+icon+'</span>'+label+'</a>').join('');
document.body.append(bar);
const title=document.createElement('span');title.className='shell-identity';title.textContent='LINGUISTICO APP';
const header=$('header');if(header)header.append(title);
let promptEvent;
const install=document.createElement('button');install.type='button';install.className='shell-install';install.textContent='Install app';
if(header)($('.header-actions')||header).append(install);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;install.classList.add('is-ready')});
window.addEventListener('appinstalled',()=>{install.classList.remove('is-ready');promptEvent=null});
install.addEventListener('click',async()=>{if(promptEvent){promptEvent.prompt();await promptEvent.userChoice;promptEvent=null;install.classList.remove('is-ready')}});
const launcher=document.createElement('button');launcher.id='andromeda-launch';launcher.type='button';launcher.setAttribute('aria-controls','andromeda-panel');launcher.setAttribute('aria-expanded','false');launcher.innerHTML='<span class="star" aria-hidden="true">✦</span> Andromeda';
document.body.append(launcher);
const panel=document.createElement('section');panel.id='andromeda-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Andromeda learning assistant');
panel.innerHTML='<div class="andromeda-head"><span class="avatar" aria-hidden="true">✦</span><div><strong>Andromeda</strong><small>Your Linguistico learning guide</small></div><button class="andromeda-close" type="button" aria-label="Close Andromeda">×</button></div><div class="andromeda-stream" aria-live="polite"></div><div class="andromeda-quick"><button type="button" data-ask="Create a B1 reading lesson">Create a lesson</button><button type="button" data-ask="Find my English level">Find my level</button><button type="button" data-ask="Business English">Business English</button><button type="button" data-ask="Help me study">Study tips</button></div><form class="andromeda-form"><input name="question" aria-label="Message Andromeda" placeholder="Ask about lessons or your level…" maxlength="400" required><button type="submit">Send</button></form>';
document.body.append(panel);
const stream=panel.querySelector('.andromeda-stream');
function append(s,mine=false){const node=document.createElement('div');node.className='andromeda-message'+(mine?' me':'');node.textContent=s;stream.append(node);stream.scrollTop=stream.scrollHeight}
append('Hi! I’m Andromeda ✦ I can help you find lessons, choose a CEFR level, build a study plan and explore Business English. I’m a built-in learning guide, not yet a cloud AI chat.');
const base=onHub?'':'learning-hub.html';
function go(anchor){location.href=base+anchor}
function answer(msg){
const text=msg.toLowerCase();
if(/(placement|test|my level|cefr|beginner|advanced)/.test(text)){append('Start with the A1–C2 diagnostic, then confirm your level with a teacher using speaking, writing and listening tasks. I can take you to the test.');go('#placement');return}
if(/(business|career|work|meeting|negotiat|interview|email)/.test(text)){append('Business English includes meetings, negotiation, professional writing, presentations and workplace scenarios. Choose a module to make a lesson.');go('#business');return}
if(/(plan|routine|progress|study tips|homework)/.test(text)){append('A practical routine: practise 15–20 minutes most days, review vocabulary using active recall, work through one comprehension task and seek feedback on speaking and writing. You can build an eight-unit pathway in the Learning Hub.');go('#placement');return}
if(/(news|article|reading|comprehension)/.test(text)&&!/create|generat|make|build/.test(text)){append('Our searchable lesson library has graded reading comprehension. The news section links to external current news resources and offers original media-literacy activities.');go('#resources');return}
if(/(create|generat|build|lesson|worksheet|grammar|vocabulary|speaking|listening)/.test(text)){
const level=(text.match(/\b(a1|a2|b1|b2|c1|c2)\b/)||[])[0];
const focus=/business|work/.test(text)?'Business English':/listen/.test(text)?'Listening comprehension':/gramm/.test(text)?'Grammar':/vocab/.test(text)?'Vocabulary':/speak/.test(text)?'Speaking':'Reading comprehension';
if(onHub){if(level&&$('#creator-level'))$('#creator-level').value=level.toUpperCase();const f=$('#creator [name=focus]');if(f)f.value=focus;const topic=$('#creator [name=topic]');if(topic&&!topic.value)topic.value='English in real life';}
append('I can prepare the lesson creator for '+(level||'your chosen level').toUpperCase()+' with a '+focus.toLowerCase()+' focus. Complete the topic and generate your teaching plan.');go('#teachers');return}
if(/(hello|hi|hey)/.test(text)){append('Hello! What are you learning or teaching today? You can ask for lesson ideas, a placement test or a learning path.');return}
append('I can guide you through lessons, level tests, Business English, study plans and resources. Try: “Create a B2 reading lesson” or “Find my level”.')
}
function send(s){const msg=s.trim();if(!msg)return;append(msg,true);answer(msg)}
function toggle(open){panel.hidden=!open;launcher.setAttribute('aria-expanded',String(open));if(open)panel.querySelector('input').focus();else launcher.focus()}
launcher.addEventListener('click',()=>toggle(panel.hidden));
panel.querySelector('.andromeda-close').addEventListener('click',()=>toggle(false));
panel.querySelector('.andromeda-form').addEventListener('submit',e=>{e.preventDefault();const input=e.target.elements.question;send(input.value);input.value='';input.focus()});
panel.querySelectorAll('[data-ask]').forEach(button=>button.addEventListener('click',()=>send(button.dataset.ask)));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)toggle(false)});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
})();