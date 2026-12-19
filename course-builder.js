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

/* Build a usable focus pack from explicit learning priorities. This is a curated offline engine,
   not an unrestricted AI generator. Unsupported topics receive honest context-focused prompts. */
const priorityLibrary=[
{
match:/present\s*perfect/i,label:'Present perfect',
objective:'Use have/has + past participle to talk about experience, achievements and situations connected to now; contrast it with past simple for finished past times.',
explanation:'Form: have/has + past participle. Use it for experience or a past action with present relevance. Use past simple with a definite finished time such as yesterday or last Monday.',
examples:['Our team has clarified the deadline.','I have worked with this client since January.','Jada sent the summary yesterday. (finished time → past simple)'],
tasks:['Complete: The team ___ (clarify) the deadline.','Complete: We ___ (not / receive) the update yet.','Make a question: ___ you ever ___ (lead) a meeting?','Complete: Jada ___ (send) the summary yesterday.','Choose: I have worked / worked here since 2022.','Correct: She has wrote a message to the team.'],
answers:['has clarified','have not received / haven’t received','Have; led','sent','have worked','She has written a message to the team.'],
transfer:'Describe two workplace tasks you have completed recently and one task you completed yesterday. Explain the difference in tense.'
},
{
match:/past\s*continuous/i,label:'Past continuous',
objective:'Use was/were + -ing to describe an ongoing past action, with past simple for interruptions and completed events.',
explanation:'Form: was/were + verb-ing. Use it for background activity in the past; combine with when/while to connect events.',
examples:['The team was discussing priorities when the manager arrived.','While Jada was writing the update, a colleague called.'],
tasks:['Complete: They ___ (discuss) the plan when the client called.','Complete: While I ___ (work), the phone rang.','Correct: She were preparing the summary.','Write one sentence using while and the unit topic.'],
answers:['were discussing','was working','She was preparing the summary.','Model: While we were preparing the report, the deadline changed.'],
transfer:'Tell a short story about a workplace problem using two past continuous clauses.'
},
{
match:/first\s*conditional/i,label:'First conditional',
objective:'Use if + present simple, will + base verb for realistic future consequences.',
explanation:'Form: If + present simple, will + base verb. Do not put will directly after if in ordinary first conditional sentences.',
examples:['If we clarify the deadline, everyone will understand the plan.','We will contact the client if there is a delay.'],
tasks:['Complete: If the team ___ (finish) early, it ___ (send) the update.','Correct: If it will rain, we will stay home.','Make a first conditional sentence about the unit topic.'],
answers:['finishes; will send','If it rains, we will stay home.','Model: If we explain the changes, the client will be less confused.'],
transfer:'Explain three actions and likely results using first conditional sentences.'
},
{
match:/second\s*conditional/i,label:'Second conditional',
objective:'Use if + past simple, would + base verb to discuss hypothetical present or future situations.',
explanation:'Form: If + past simple, would + base verb. “Were” is common with all subjects for hypothetical be.',
examples:['If I managed the team, I would set clearer deadlines.','If we had more time, we would revise the report.'],
tasks:['Complete: If we ___ (have) more time, we ___ (review) the plan.','Correct: If I would be the manager, I changed it.','Make one hypothetical suggestion.'],
answers:['had; would review','If I were the manager, I would change it.','Model: If I led the team, I would organise shorter meetings.'],
transfer:'Discuss two imaginary changes you would make in your school or workplace.'
},
{
match:/third\s*conditional/i,label:'Third conditional',
objective:'Use if + past perfect, would have + past participle to reflect on unreal past outcomes.',
explanation:'Form: If + had + past participle, would have + past participle.',
examples:['If we had clarified the deadline earlier, we would have avoided confusion.'],
tasks:['Complete: If the team ___ (check) the deadline, it ___ (avoid) the delay.','Correct: If she had knew, she would have replied.'],
answers:['had checked; would have avoided','If she had known, she would have replied.'],
transfer:'Reflect on one past decision and explain an alternative result.'
},
{
match:/passive\s*voice/i,label:'Passive voice',
objective:'Choose active and passive structures appropriately when the result matters more than the actor.',
explanation:'Form: be + past participle, with be changing for tense. The agent can be added with by.',
examples:['The deadline was clarified in the meeting.','The summary has been sent to everyone.'],
tasks:['Rewrite in passive: Jada sent the summary.','Rewrite in active: The plan was discussed by the team.','Complete: The report ___ (send) yesterday.'],
answers:['The summary was sent by Jada.','The team discussed the plan.','was sent'],
transfer:'Write an update using an appropriate active sentence and an appropriate passive sentence.'
},
{
match:/comparativ|superlativ/i,label:'Comparatives and superlatives',
objective:'Compare options precisely using comparative and superlative structures.',
explanation:'Comparative: -er / more + adjective; superlative: the -est / the most + adjective.',
examples:['The revised plan is clearer than the original.','This is the most useful update.'],
tasks:['Complete: This summary is ___ (clear) than the first.','Complete: It was the ___ (important) meeting of the week.'],
answers:['clearer','most important'],
transfer:'Compare three ways of managing the situation and justify your preferred approach.'
},
{
match:/reported\s*speech/i,label:'Reported speech',
objective:'Report statements and requests accurately using reporting verbs and appropriate tense changes.',
explanation:'After past reporting verbs, tenses and time references often shift depending on context.',
examples:['Jada said that the deadline was in two weeks.','The manager asked everyone to check their responsibilities.'],
tasks:['Report: “The project is late,” she said.','Report: “Please email the plan,” the manager said.'],
answers:['She said that the project was late.','The manager asked them to email the plan.'],
transfer:'Summarise the unit’s conversation using three reported statements.'
},
{
match:/\bmodals?\b|should|must|could|might/i,label:'Modal verbs',
objective:'Use modal verbs plus the base form to express obligation, advice and possibility.',
explanation:'Modal + base verb: should speak, must check, might change. Do not add -s after a modal.',
examples:['The team should clarify the deadline.','They might need more time.'],
tasks:['Correct: She should explains the plan.','Complete: We ___ check the deadline before promising delivery.','Make a polite suggestion with could.'],
answers:['She should explain the plan.','should / must','Model: We could confirm the deadline in writing.'],
transfer:'Give three recommendations with different degrees of certainty.'
}
];
function makePriority(raw,title,level){
const text=String(raw||'').trim().slice(0,200);
if(!text)return null;
const selected=priorityLibrary.find(entry=>entry.match.test(text));
if(selected)return {...selected,description:'Matched grammar focus: '+selected.label};
return {
label:text,description:'Custom learning focus — targeted prompts (not AI-generated content)',
objective:'Demonstrate '+text+' while communicating about '+title.toLowerCase()+'.',
explanation:'Apply your stated priority directly to the source situation. The site cannot automatically create verified explanations for an arbitrary topic yet, so use these meaningful adaptation tasks instead.',
examples:['Explain how '+text+' relates to the problem in the passage.','Produce two examples connected to '+title.toLowerCase()+'.'],
tasks:['Explain the meaning of '+text+' in this lesson context.','Write two accurate example sentences demonstrating '+text+'.','Revise one sentence from the source to practise '+text+'.','Use '+text+' in a short discussion or role-play.'],
answers:['Accept a clear explanation relevant to the learner’s priority.','Check form, meaning and accuracy; examples depend on the topic.','Accept an accurate, context-appropriate revision.','Assess appropriate application and clarity.'],
transfer:'Apply '+text+' in a new situation, then ask the teacher to verify accuracy.'
};
}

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
const priority=makePriority(custom,title,level);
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
parts.push('<div class="course-banner"><span class="course-kicker">LINGUISTICO / '+esc(level)+' / UNIT '+(unit+1)+' / '+duration+' MIN</span><h2>'+esc(title)+'</h2><p class="course-intro">'+esc(goal)+' · '+esc(focus)+' · Original curriculum material, locally assembled without cloud AI.</p>'+(priority?'<p class="course-applied" role="status">✓ Lesson adapted for: <b>'+esc(priority.label)+'</b> · '+esc(priority.description)+'</p>':'')+'</div>');
parts.push(section('Learning objectives','<p>By the end of this lesson, students will use ideas from <b>'+esc(title)+'</b> to demonstrate the following target: '+esc(levelGoals[level])+'</p>'+(priority?'<p><b>Specific priority outcome:</b> '+esc(priority.objective)+'</p>':''),true));
parts.push('<div class="course-grid">');
parts.push(section('01 · Engage · '+t[0]+' min','<p>Introduce the topic. Connect it to a real experience and make one prediction before reading.</p>'+ul(['What do you already know about '+title.toLowerCase()+'?','Why might this topic matter in everyday life or at work?'])));
parts.push(section('02 · Key language · '+t[1]+' min','<p>Find these expressions in context, infer meaning and create a relevant new sentence with each.</p>'+ul(keywords)+'<p><b>Language target:</b> '+esc(levelGoals[level])+'</p>'));
parts.push(section('03 · Read, listen and understand · '+t[2]+' min','<p>'+esc(passage)+'</p><h4>Comprehension</h4>'+ul([q1,q2,...extra],true)+'<p>Teacher option: read aloud twice so learners can practise listening for gist and detail.</p>',true));
if(priority){
parts.push(section('Focus Lab · '+priority.label,'<p><b>Your learning target:</b> '+esc(priority.objective)+'</p><p>'+esc(priority.explanation)+'</p><h4>Study these examples</h4>'+ul(priority.examples)+'<h4>Try these focus exercises</h4>'+ul(priority.tasks,true)+'<p><b>Practical transfer:</b> '+esc(priority.transfer)+'</p>',true).replace('class="course-part wide"','id="priority-lab" class="course-part wide"'));
}
parts.push(section('04 · Apply language · '+t[3]+' min',ul(activities[focus]||activities['Mixed skills'])+(priority?'<p><b>Apply the priority:</b> '+esc(priority.transfer)+'</p>':'')+'<p>Complete a short role-play or discussion explaining your response to the passage.</p>'));
parts.push(section('05 · Reflect · '+t[4]+' min',ul(['Summarise the reading in one or two sentences.','Choose two expressions to remember.','Reformulate one sentence after feedback.'])));
parts.push(section('Independent homework','<p>'+esc(levelWriting[level])+' about the topic. Use at least two expressions from: '+esc(keywords.join(', '))+'. Write two questions for next lesson and prepare to share your opinion.</p>'+(priority?'<p><b>Extra priority homework:</b> '+esc(priority.transfer)+'</p>':'')+'<p><b>Extension:</b> Compare the situation with a real-life example related to '+esc(goal.toLowerCase())+'.</p>',true));
parts.push('</div>');
parts.push('<section class="answer-key"><h3>Teacher answer key and marking guide</h3><ol><li>'+esc(q1)+' <strong>Model answer:</strong> '+esc(a1)+'</li><li>'+esc(q2)+' <strong>Model answer:</strong> '+esc(a2)+'</li><li>Central point: accept an accurate short summary supported by the passage.</li><li>Inference: award credit for a plausible interpretation supported by a textual detail.</li><li>Personal response: judge coherence, relevance and language appropriate to '+esc(level)+'.</li></ol>'+(priority?'<h4>'+esc(priority.label)+' · focus exercise answers</h4>'+ul(priority.answers,true):'')+'<p class="course-marking"><b>Suggested formative rubric:</b> factual understanding 4 points, supported inference 2, target vocabulary 2, communication and organisation 2. This is not an accredited CEFR assessment.</p></section>');
parts.push('</div>');
parts.push('<div class="actions"><button type="button" class="btn soft" data-export="student">Print / Save student PDF</button><button type="button" class="btn soft" data-export="teacher">Print / Save teacher PDF + answers</button><button type="button" id="unit-back" class="btn soft">Back to learning path ↑</button></div>');
output.innerHTML=parts.join('');
active={level,unit,title};
$('#unit-rebuild').onclick=()=>{const chosenFocus=$('#unit-focus').value,chosenDuration=Number($('#unit-duration').value),chosenPriority=$('#unit-needs').value;render(level,unit,title,chosenFocus,chosenDuration,chosenPriority);const target=$('#priority-lab');if(target)target.scrollIntoView({behavior:'smooth',block:'center'});};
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