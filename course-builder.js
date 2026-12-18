/* Linguistico course material generator — curated content, not cloud AI. */
(()=>{'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const data=window.LINGUISTICO_UNIT_MATERIAL;
const output=$('#unit-lesson-out'),list=$('#path-out');if(!data||!output||!list)return;
const levelGoals={
A1:"Use simple phrases, everyday questions and accurate basic word order.",
A2:"Connect ideas using past, present and future references.",
B1:"Explain experiences and opinions using reasons and appropriate verb tenses.",
B2:"Express considered arguments, compare evidence and use professional register.",
C1:"Use precise language and coherent reasoning to express nuanced positions.",
C2:"Interpret subtle meanings, consider rhetoric and synthesise complex arguments."
};
const levelWriting={A1:"Write 5 short sentences",A2:"Write 80–100 words",B1:"Write 130–170 words",B2:"Write 180–230 words",C1:"Write 240–300 words",C2:"Write 280–350 words"};
const activities={
"Mixed skills":["Explain the main point to your teacher or partner.","Use two target words in meaningful original sentences.","Give a personal example and support your opinion."],
"Reading comprehension":["Identify the main idea and at least three supporting details.","Find one inference and justify it using words from the text.","Explain what further information would improve the passage."],
"Speaking and listening":["Listen while the teacher reads the passage twice. Note key ideas.","Retell the event without reading the text.","Ask two follow-up questions and respond naturally."],
"Grammar in context":["Find three verb forms or grammatical patterns used in the passage.","Rewrite two sentences, changing their time reference or modality appropriately.","Correct two grammatical mistakes from your own sample sentences."],
"Professional communication":["Explain the situation as if speaking to a colleague.","Draft a polite follow-up message with a clear next step.","Adapt the message for a different audience or register."],
"Writing and vocabulary":["Create a paragraph using at least three target expressions.","Revise your text for clarity, accuracy and cohesion.","Write a short alternative ending or response."]
};
const timetables={30:[4,5,8,9,4],50:[6,9,15,15,5],60:[8,10,18,17,7],90:[10,15,28,26,11]};
let active=null;
function ul(items,numbered=false){return '<'+(numbered?'ol':'ul')+'>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</'+(numbered?'ol':'ul')+'>'}
function section(title,content,wide=false){return '<section class="course-part'+(wide?' wide':'')+'"><h3>'+esc(title)+'</h3>'+content+'</section>'}
function render(level,unit,title,focus='Mixed skills',duration=50,needs=''){
const item=data[level]&&data[level][unit];if(!item)return;
const [passage,q1,a1,q2,a2,terms]=item;
const keywords=terms.split(',').map(x=>x.trim());
const t=timetables[duration]||timetables[50];
const goal=$('#path-goal')?.value||'Everyday confidence';
const custom=String(needs).slice(0,200).trim();
const extra=[
'State the central problem, event or decision in your own words.',
'Make one reasonable inference and support it with evidence from the passage.',
'How might someone in your life respond differently?'
];
let parts=[];
parts.push('<div class="lesson-customize">');
parts.push('<label>Main skill<select id="unit-focus">'+Object.keys(activities).map(k=>'<option'+(k===focus?' selected':'')+'>'+esc(k)+'</option>').join('')+'</select></label>');
parts.push('<label>Lesson length<select id="unit-duration">'+[30,50,60,90].map(n=>'<option value="'+n+'"'+(duration===n?' selected':'')+'>'+n+' minutes</option>').join('')+'</select></label>');
parts.push('<label>Student priority<input id="unit-needs" maxlength="200" placeholder="e.g. Past tenses and confidence" value="'+esc(custom)+'"></label>');
parts.push('<button id="unit-rebuild" class="btn" type="button">Rebuild lesson ↗</button></div>');
parts.push('<div class="preview">');
parts.push('<div class="course-banner"><span class="course-kicker">LINGUISTICO / '+esc(level)+' / UNIT '+(unit+1)+' / '+duration+' MIN</span><h2>'+esc(title)+'</h2><p class="course-intro">'+esc(goal)+' · '+esc(focus)+' · Original curriculum material, locally assembled without cloud AI.</p></div>');
parts.push(section('Learning objectives','<p>By the end of this lesson, students will use ideas from <b>'+esc(title)+'</b> to demonstrate the following target: '+esc(levelGoals[level])+'</p>'+(custom?'<p><b>Student-specific focus:</b> '+esc(custom)+'</p>':''),true));
parts.push('<div class="course-grid">');
parts.push(section('01 · Engage · '+t[0]+' min','<p>Introduce the topic. Connect it to a real experience and make one prediction before reading.</p>'+ul(['What do you already know about '+title.toLowerCase()+'?','Why might this topic matter in everyday life or at work?'])));
parts.push(section('02 · Key language · '+t[1]+' min','<p>Find these expressions in context, infer meaning and create a relevant new sentence with each.</p>'+ul(keywords)+'<p><b>Language target:</b> '+esc(levelGoals[level])+'</p>'));
parts.push(section('03 · Read, listen and understand · '+t[2]+' min','<p>'+esc(passage)+'</p><h4>Comprehension</h4>'+ul([q1,q2,...extra],true)+'<p>Teacher option: read aloud twice so learners can practise listening for gist and detail.</p>',true));
parts.push(section('04 · Apply language · '+t[3]+' min',ul(activities[focus]||activities['Mixed skills'])+'<p>Complete a short role-play or discussion explaining your response to the passage.</p>'));
parts.push(section('05 · Reflect · '+t[4]+' min',ul(['Summarise the reading in one or two sentences.','Choose two expressions to remember.','Reformulate one sentence after feedback.'])));
parts.push(section('Independent homework','<p>'+esc(levelWriting[level])+' about the topic. Use at least two expressions from: '+esc(keywords.join(', '))+'. Write two questions for next lesson and prepare to share your opinion.</p><p><b>Extension:</b> Compare the situation with a real-life example related to '+esc(goal.toLowerCase())+'.</p>',true));
parts.push('</div>');
parts.push('<section class="answer-key"><h3>Teacher answer key and marking guide</h3><ol><li>'+esc(q1)+' <strong>Model answer:</strong> '+esc(a1)+'</li><li>'+esc(q2)+' <strong>Model answer:</strong> '+esc(a2)+'</li><li>Central point: accept an accurate short summary supported by the passage.</li><li>Inference: award credit for a plausible interpretation supported by a textual detail.</li><li>Personal response: judge coherence, relevance and language appropriate to '+esc(level)+'.</li></ol><p class="course-marking"><b>Suggested formative rubric:</b> factual understanding 4 points, supported inference 2, target vocabulary 2, communication and organisation 2. This is not an accredited CEFR assessment.</p></section>');
parts.push('</div>');
parts.push('<div class="actions"><button type="button" class="btn soft" data-export="student">Print / Save student PDF</button><button type="button" class="btn soft" data-export="teacher">Print / Save teacher PDF + answers</button><button type="button" id="unit-back" class="btn soft">Back to learning path ↑</button></div>');
output.innerHTML=parts.join('');
active={level,unit,title};
$('#unit-rebuild').onclick=()=>render(level,unit,title,$('#unit-focus').value,Number($('#unit-duration').value),$('#unit-needs').value);
$('#unit-back').onclick=()=>list.scrollIntoView({behavior:'smooth',block:'start'});
output.scrollIntoView({behavior:'smooth',block:'start'});
}
list.addEventListener('click',e=>{
const button=e.target.closest('[data-build-unit]');if(!button)return;
const unit=Number(button.dataset.buildUnit),level=$('#path-level')?.value||'B1';
const title=button.closest('.unit')?.querySelector('h3')?.textContent||'English learning';
render(level,unit,title);
});
})();