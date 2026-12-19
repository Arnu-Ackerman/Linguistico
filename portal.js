/* Linguistico Account Hub v1. Supabase only, zero automatic AI/Calendar calls.
 * Personal info is never saved in browser storage; only Supabase Auth sessions are managed by the SDK. */
(()=>{'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const config=window.LINGUISTICO_BACKEND||{};
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config.url||'')&&/^(sb_publishable_|eyJ)/.test(config.publishableKey||'');
const tabs=['overview','students','plans','lessons','resources','history','calendar','profile'];
const models={
students:{table:'learners',title:'Student',fields:[['full_name','Student name','text',true],['email','Email','email'],['phone','Contact number','tel'],['level','Current CEFR level','select',false,'A1|A2|B1|B2|C1|C2'],['goals','Learning goals and needs','textarea'],['linked_user_id','Registered learner ID (only with approval)','text']]},
plans:{table:'learning_plans',title:'Learning plan',fields:[['title','Plan title','text',true],['learner_id','Student record','student'],['level','Target CEFR level','select',false,'A1|A2|B1|B2|C1|C2'],['goal','Learning goal','textarea'],['next_steps','Next learning steps','textarea'],['curriculum','Unit roadmap / plan outline','textarea'],['latest_insight','Reviewed lesson insights','textarea'],['status','Status','select',false,'active|paused|completed']]},
lessons:{table:'lesson_entries',title:'Lesson record',fields:[['title','Lesson title','text',true],['learner_id','Student record','student'],['plan_id','Connected learning plan','plan'],['starts_at','Lesson date and time','datetime-local'],['summary','Lesson summary','textarea'],['insights','Strengths, weaknesses and progress insights','textarea'],['homework','Homework or exercises','textarea'],['calendar_ref','Calendar event ID (optional)','text'],['shared_with_student','Share summary with linked student','checkbox'],['apply_to_plan','Also copy insights into selected learning plan after saving','checkbox','', '',true]]},
resources:{table:'resource_requests',title:'Andromeda request',fields:[['title','Request title','text',true],['learner_id','Student record','student'],['plan_id','Related learning plan','plan'],['kind','Type','select',false,'lesson|comprehension|worksheet|homework|test|learning_plan|other'],['prompt','Instructions and learning needs','textarea',true],['result','Edited material or exercise content','textarea'],['status','Status','select',false,'draft|review|ready|archived']]},
history:{table:'search_history',title:'Saved search',fields:[['query','Search terms','text',true],['category','Area','select',false,'lessons|students|plans|resources|general']]}
};
let db=null,user=null,profile=null,role='student',demo=false,authMode='login',tab='overview';
let store={students:[],plans:[],lessons:[],resources:[],history:[],grants:[]},searchCache={};
const show=(selector,value)=>{const e=$(selector);if(e)e.hidden=!value};
function toast(message,error=false){const e=$('#global-status');e.textContent=message;e.style.background=error?'#943f69':'#28233f';setTimeout(()=>{if(e.textContent===message)e.textContent=''},6500)}
function errText(e){return e?.message||String(e||'Unexpected error')}
function showView(view){tabs.forEach(t=>show('#view-'+t,t===view));tab=view;$$('.side-nav [data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===view));if(view==='profile')fillProfile();if(view==='calendar')drawCalendar();}
function setShell(mode){show('#setup-state',mode==='setup');show('#auth-state',mode==='auth');show('#dashboard',mode==='dashboard');show('#sign-out',mode==='dashboard'&&!demo)}
const demoProfile={full_name:'Alex Student',email:'alex@example.invalid',phone:'',level:'B1',goals:'Become more confident speaking English',role:'student'};
function preview(){
 demo=true;user={id:'sample-only',email:demoProfile.email};profile={...demoProfile};role='student';
 store={students:[],plans:[{id:'sample-plan',title:'My B1 confidence roadmap',level:'B1',goal:'Everyday conversation',next_steps:'Practise past tenses and ask more follow-up questions.',status:'active',owner_id:'sample-only'}],lessons:[{id:'sample-lesson',title:'Explaining past experiences',summary:'Practised storytelling and pronunciation.',starts_at:'2026-12-19T10:00:00Z',owner_id:'sample-only'}],resources:[{id:'sample-request',title:'B1 travel dialogue',prompt:'Create a dialogue for checking into a hotel.',status:'draft',owner_id:'sample-only'}],history:[],grants:[]};
 show('#demo-pill',true);$('#new-record').hidden=true;setShell('dashboard');render();
}
function setAuthMode(mode){
 authMode=mode;show('#register-fields',mode==='register');show('#consent-wrap',mode==='register');
 $('#choose-login').classList.toggle('selected',mode==='login');$('#choose-register').classList.toggle('selected',mode==='register');
 $('#auth-submit').textContent=mode==='login'?'Sign in':'Create secure account';
 $('#auth-password').autocomplete=mode==='register'?'new-password':'current-password';
 $('#auth-status').textContent='';
}
async function init(){
 if(!configured){setShell('setup');$('#preview-mode').onclick=preview;return}
 try{
  const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.95.0/+esm');
  db=createClient(config.url,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  db.auth.onAuthStateChange((_event,session)=>{if(!session&&user&&!demo){user=null;profile=null;setShell('auth')}});
  const {data:{user:found},error}=await db.auth.getUser();if(error&&error.status!==400)throw error;
  if(found){user=found;await enter()}else{setShell('auth');setAuthMode('login')}
 }catch(e){setShell('setup');$('#setup-state').querySelector('p').textContent='The account service is not reachable: '+errText(e)+'. No personal information was saved.';$('#preview-mode').onclick=preview}
}
async function authSubmit(e){
 e.preventDefault();if(!db)return;
 const email=$('#auth-email').value.trim(),password=$('#auth-password').value;
 const status=$('#auth-status');status.classList.remove('error');status.textContent='Checking…';
 try{
 let result;
 if(authMode==='register'){
  if(!$('#consent').checked)throw Error('Please accept the privacy terms before creating an account.');
  const full_name=$('#register-name').value.trim();if(full_name.length<2)throw Error('Please enter your name.');
  const phone=$('#register-phone').value.trim();
  result=await db.auth.signUp({email,password,options:{data:{full_name,phone,role:$('#register-role').value}}});
  if(result.error)throw result.error;
  if(!result.data.session){status.textContent='Check your inbox to verify your email. Then return to sign in.';return}
  user=result.data.user;await enter();return;
 }
 result=await db.auth.signInWithPassword({email,password});if(result.error)throw result.error;
 user=result.data.user;await enter();
 }catch(error){status.textContent=errText(error);status.classList.add('error')}
}
async function enter(){
 if(!user||!db)return;
 const {data:p,error}=await db.from('profiles').select('*').eq('id',user.id).maybeSingle();if(error)throw error;
 if(!p){
 const meta=user.user_metadata||{};
 const initial={id:user.id,email:user.email,full_name:String(meta.full_name||user.email.split('@')[0]).slice(0,100),phone:String(meta.phone||'').slice(0,40),role:meta.role==='teacher'?'teacher':'student',level:null,goals:''};
 const saved=await db.from('profiles').upsert(initial).select().single();if(saved.error)throw saved.error;
 profile=saved.data;
 }else profile=p;
 role=profile.role||'student';demo=false;
 show('#demo-pill',false);$('#new-record').hidden=false;setShell('dashboard');
 await reload();render();
}
async function reload(){
 if(!db||!user)return;
 const keys=['students','plans','lessons','resources','history'];
 const results=await Promise.all(keys.map(async key=>{
   const query=db.from(models[key].table).select('*').order('created_at',{ascending:false}).limit(200);
   const {data,error}=await query;return {key,data:data||[],error};
 }));
 results.forEach(({key,data,error})=>{if(error)toast('Loading '+key+': '+errText(error),true);store[key]=data});
 const {data:g,error:ge}=await db.from('teacher_access').select('*').limit(100);
 if(!ge)store.grants=g||[];
}
function render(){
 const name=profile?.full_name||'Learner';
 $('#welcome').textContent='Hello, '+name.split(/\s+/)[0]+'.';
 $('#sidebar-name').textContent=name;
 $('#sidebar-role').textContent=role.toUpperCase();
 $('#profile-avatar').textContent=name[0].toUpperCase();
 $('#dashboard-subtitle').textContent=role==='teacher'?'Your students, lesson insights and teaching tools in one place.':'Your lessons, learning plans and growth in one place.';
 $('#stat-plans').textContent=store.plans.length;
 $('#stat-lessons').textContent=store.lessons.length;
 $('#stat-requests').textContent=store.resources.length;
 $$('[data-tab=students]').forEach(e=>e.hidden=role!=='teacher');
 // Teachers can add student records; learners use their own plans and requests.
 for(const key of ['students','plans','lessons','resources','history'])drawList(key);
 showView(tab==='students'&&role!=='teacher'?'overview':tab);
}
function fieldsFor(model,row={}){
 const conf=models[model];
 return conf.fields.map(([name,label,type,required,options,transient])=>{
 const value=row[name]??'';
 if(type==='student'||type==='plan'){
 const entries=type==='student'?store.students:store.plans;
 return '<label>'+esc(label)+'<select name="'+name+'"><option value="">Not linked</option>'+entries.map(o=>'<option value="'+esc(o.id)+'"'+(o.id===value?' selected':'')+'>'+esc(o.full_name||o.title)+'</option>').join('')+'</select></label>';
 }
 if(type==='select')return '<label>'+esc(label)+'<select name="'+name+'"><option value="">Select…</option>'+options.split('|').map(o=>'<option'+(o===value?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select></label>';
 if(type==='textarea')return '<label>'+esc(label)+'<textarea name="'+name+'" rows="4" '+(required?'required':'')+'>'+esc(value)+'</textarea></label>';
 if(type==='checkbox')return '<label class="consent"><input name="'+name+'" type="checkbox" '+(value?'checked':'')+'>'+esc(label)+'</label>';
 if(type==='datetime-local'){const v=value?String(value).slice(0,16):'';return '<label>'+esc(label)+'<input type="datetime-local" name="'+name+'" value="'+esc(v)+'"></label>'}
 return '<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" '+(required?'required':'')+' maxlength="'+(name==='prompt'?1500:500)+'" value="'+esc(value)+'"></label>';
 }).join('');
}
let editing=null;
function editor(key,item=null){
 if(demo){toast('This is a read-only preview. Connect a secure Linguistico database to save records.');return}
 if(key==='students'&&role!=='teacher'){toast('Student records are managed by teachers.',true);return}
 const model=models[key];if(!model)return;
 if(item&&item.owner_id!==user.id){toast('You can only edit records you own.',true);return}
 editing={key,id:item?.id||null};
 $('#editor-heading').textContent=(item?'Edit ':'New ')+model.title;
 $('#editor-fields').innerHTML=fieldsFor(key,item||{});
 $('#editor-status').textContent='';
 $('#editor').showModal();
}
async function saveEditor(e){
 e.preventDefault();if(!db||!editing)return;
 const {key,id}=editing,model=models[key];
 const f=new FormData($('#editor-form')),row={owner_id:user.id};
 for(const [name,label,type,_required,_opts,transient] of model.fields){
  if(transient)continue;
  let value=type==='checkbox'?!!$('#editor-fields [name='+name+']').checked:String(f.get(name)||'').trim();
  if(type==='datetime-local')value=value?new Date(value).toISOString():null;
  if(type==='student'||type==='plan')value=value||null;
  if(name==='linked_user_id'&&value&&!/^[0-9a-f]{8}-[0-9a-f-]{27,36}$/i.test(value)){toast('Invalid learner ID.',true);return}
  row[name]=value;
 }
 if(key==='students'&&role!=='teacher')return;
 const status=$('#editor-status');status.textContent='Saving…';
 try{
  let q=id?db.from(model.table).update(row).eq('id',id).eq('owner_id',user.id):db.from(model.table).insert(row);
  const {data,error}=await q.select().single();if(error)throw error;
  if(key==='lessons'&&$('#editor-fields [name=apply_to_plan]')?.checked&&data.plan_id&&data.insights){
   const plan=store.plans.find(p=>p.id===data.plan_id&&p.owner_id===user.id);
   if(plan){
    const {error:pe}=await db.from('learning_plans').update({latest_insight:data.insights}).eq('id',plan.id).eq('owner_id',user.id);
    if(pe)throw Error('Lesson saved, but plan update failed: '+errText(pe));
   }
  }
  $('#editor').close();editing=null;await reload();render();showView(key);toast('Saved successfully');
 }catch(error){status.textContent=errText(error);status.classList.add('error')}
}
async function removeItem(key,id){
 if(demo)return;
 if(!confirm('Delete this item permanently?'))return;
 const model=models[key];const {error}=await db.from(model.table).delete().eq('id',id).eq('owner_id',user.id);
 if(error){toast(errText(error),true);return}
 await reload();render();toast('Item deleted');
}
function summary(key,r){
 const main={students:r.full_name,plans:r.title,lessons:r.title,resources:r.title,history:r.query}[key]||'Untitled';
 const secondary={students:[r.level,r.email,r.goals].filter(Boolean).join(' · '),plans:[r.level,r.status,r.goal,r.next_steps].filter(Boolean).join(' · '),lessons:[r.starts_at?new Date(r.starts_at).toLocaleString():'',r.summary,r.insights].filter(Boolean).join(' · '),resources:[r.kind,r.status,r.prompt].filter(Boolean).join(' · '),history:r.category||''}[key];
 return {main,secondary};
}
function drawList(key){
 const mount=$('#list-'+key);if(!mount)return;
 const rows=store[key]||[];
 const q=searchCache[key]||'';
 const shown=rows.filter(r=>Object.values(r).some(v=>(typeof v==='string')&&v.toLowerCase().includes(q.toLowerCase())));
 const header='<form class="record-search" data-search="'+key+'"><label>Search '+key+'<input type="search" name="query" placeholder="Search '+key+'…" value="'+esc(q)+'"></label><button class="secondary" type="submit">Search</button></form>';
 mount.innerHTML=header+(shown.length?shown.map(r=>{
 const {main,secondary}=summary(key,r),owned=r.owner_id===user?.id;
 return '<article class="record"><div class="record-info"><strong>'+esc(main)+'</strong><small>'+esc(secondary.slice(0,500))+'</small></div><div class="record-actions">'+(owned?'<button type="button" data-edit="'+key+'" data-id="'+esc(r.id)+'">Edit</button><button class="danger" type="button" data-delete="'+key+'" data-id="'+esc(r.id)+'">Delete</button>':'<span class="small">Shared with you</span>')+'</div></article>';
 }).join(''):'<div class="empty-state">No '+key+' here yet. '+(demo?'Preview only—no personal data is stored.':'Create your first item above.')+'</div>');
}
function drawCalendar(){
 const mount=$('#calendar-list');if(!mount)return;
 const events=store.lessons.filter(x=>x.starts_at).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at));
 mount.innerHTML=events.length?events.map(e=>'<article class="record"><div class="record-info"><strong>'+esc(e.title)+'</strong><small>'+esc(new Date(e.starts_at).toLocaleString())+'</small><p>'+esc(e.summary||'No summary yet')+'</p></div></article>').join(''):'<div class="empty-state">No sessions with dates recorded yet.</div>';
}
function fillProfile(){
 $('#profile-name').value=profile?.full_name||'';$('#profile-email').value=user?.email||'';
 $('#profile-phone').value=profile?.phone||'';$('#profile-level').value=profile?.level||'';$('#profile-goals').value=profile?.goals||'';
 $('#profile-id').textContent=demo?'Sample account—no real learner ID':user?.id||'';
 $('#profile-form').querySelectorAll('input,select,textarea,button').forEach(el=>{el.disabled=demo});
 const grants=$('#access-grants');
 grants.innerHTML=(store.grants||[]).filter(x=>x.student_id===user.id).map(g=>'<article class="record"><div><strong>Teacher '+esc(g.teacher_id)+'</strong><small>Access approved</small></div><div class="record-actions"><button data-revoke="'+esc(g.id)+'" class="danger">Revoke</button></div></article>').join('')||'<p class="small">You have not approved a teacher yet.</p>';
}
async function saveProfile(e){
 e.preventDefault();if(demo||!db)return;
 const row={id:user.id,email:user.email,role:profile.role,full_name:$('#profile-name').value.trim(),phone:$('#profile-phone').value.trim(),level:$('#profile-level').value,goals:$('#profile-goals').value.trim()};
 if(row.full_name.length<2){toast('Enter your full name',true);return}
 const {data,error}=await db.from('profiles').upsert(row).select().single();
 if(error){toast(errText(error),true);return}profile=data;render();toast('Profile saved');
}
async function grantTeacher(){
 if(demo||!db)return;
 const teacher_id=$('#teacher-grant-id').value.trim();
 if(!/^[0-9a-f]{8}-[0-9a-f-]{27,36}$/i.test(teacher_id)){toast('Enter a valid teacher profile UUID.',true);return}
 if(teacher_id===user.id){toast('You cannot grant access to yourself.',true);return}
 if(!confirm('Allow this teacher to view your profile? Only enter IDs from a teacher you trust.'))return;
 const {error}=await db.from('teacher_access').upsert({student_id:user.id,teacher_id,active:true},{onConflict:'student_id,teacher_id'});
 if(error){toast(errText(error),true);return}$('#teacher-grant-id').value='';await reload();render();toast('Teacher access approved');
}
async function saveSearch(key,query){
 if(!db||demo||!query)return;
 // One row per submitted search; users can delete it from History.
 const {error}=await db.from('search_history').insert({owner_id:user.id,query:query.slice(0,200),category:key});
 if(error)toast('Search worked, but search history could not be saved.',true);
 else {const {data}=await db.from('search_history').select('*').order('created_at',{ascending:false}).limit(200);store.history=data||[]}
}
async function revoke(id){
 if(demo||!db)return;
 const {error}=await db.from('teacher_access').delete().eq('id',id).eq('student_id',user.id);
 if(error)toast(errText(error),true);else {await reload();render();toast('Access revoked')}
}
document.addEventListener('click',e=>{
 const tabButton=e.target.closest('[data-tab]');if(tabButton){showView(tabButton.dataset.tab);return}
 const jump=e.target.closest('[data-jump]');if(jump){showView(jump.dataset.jump);return}
 const create=e.target.closest('[data-create]');if(create){editor(create.dataset.create);return}
 const edit=e.target.closest('[data-edit]');if(edit){const k=edit.dataset.edit;editor(k,store[k].find(r=>r.id===edit.dataset.id));return}
 const del=e.target.closest('[data-delete]');if(del){removeItem(del.dataset.delete,del.dataset.id);return}
 const rev=e.target.closest('[data-revoke]');if(rev)revoke(rev.dataset.revoke);
});
document.addEventListener('submit',e=>{
 const search=e.target.closest('[data-search]');if(!search)return;
 e.preventDefault();const key=search.dataset.search,query=new FormData(search).get('query').trim().slice(0,200);
 searchCache[key]=query;drawList(key);saveSearch(key,query);
});
$('#choose-login').onclick=()=>setAuthMode('login');$('#choose-register').onclick=()=>setAuthMode('register');
$('#auth-form').addEventListener('submit',authSubmit);
$('#sign-out').onclick=async()=>{if(db){await db.auth.signOut();user=null;profile=null;setShell('auth');setAuthMode('login')}};
$('#new-record').onclick=()=>editor(role==='teacher'?'students':'plans');
$('#request-andromeda').onclick=()=>{showView('resources');editor('resources')};
$('#close-editor').onclick=()=>$('#editor').close();$('#cancel-editor').onclick=()=>$('#editor').close();
$('#editor-form').addEventListener('submit',saveEditor);
$('#profile-form').addEventListener('submit',saveProfile);
$('#approve-teacher').onclick=grantTeacher;
init();
})();