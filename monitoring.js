/* Linguistico on-demand public GitHub health dashboard. No timers or automatic polling. */
(()=>{'use strict';
const root='https://api.github.com/repos/Arnu-Ackerman/Linguistico',repo='https://github.com/Arnu-Ackerman/Linguistico';
const $=s=>document.querySelector(s);
const state={workflows:[],commits:[],updated:null,errors:[]};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function ago(iso){
 if(!iso)return 'Date unavailable';
 const secs=Math.round((Date.now()-new Date(iso).getTime())/1000);
 if(!Number.isFinite(secs))return 'Date unavailable';
 if(secs<60)return 'just now';
 if(secs<3600)return Math.floor(secs/60)+' min ago';
 if(secs<86400)return Math.floor(secs/3600)+' hr ago';
 return Math.floor(secs/86400)+' days ago';
}
async function load(path){
 const response=await fetch(root+path,{headers:{Accept:'application/vnd.github+json'}});
 if(!response.ok)throw Error('GitHub API responded '+response.status+(response.status===403?' (rate limit possible)':''));
 return response.json();
}
const statusText=run=>run.conclusion||run.status||'unknown';
const cssStatus=run=>run.conclusion==='success'?'success':['failure','cancelled','timed_out','action_required'].includes(run.conclusion)?'failure':'pending';
function item(title,url,small,status){
 const wrap=document.createElement('article');wrap.className='ops-item';
 const box=document.createElement('div'),a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=title;
 const hint=document.createElement('small');hint.textContent=small;box.append(a,hint);wrap.append(box);
 if(status){const badge=document.createElement('span');badge.className='ops-status '+status.className;badge.textContent=status.label;wrap.append(badge)}
 return wrap;
}
function insight(title,text,type='ok'){
 const el=document.createElement('article');el.className='insight '+type;
 const strong=document.createElement('strong');strong.textContent=title;
 const p=document.createElement('p');p.textContent=text;el.append(strong,p);return el;
}
function latest(list,part){return list.find(r=>r.name.toLowerCase().includes(part))}
function metric(id,text,detail,detailId){$(id).textContent=text;$(detailId).textContent=detail}
function display(){
 const workflows=state.workflows,commits=state.commits;
 const pages=workflows.find(r=>/publish linguistico website|pages build and deployment/i.test(r.name)),quality=latest(workflows,'quality');
 const failures=workflows.filter(w=>w.conclusion&&w.conclusion!=='success').slice(0,10);
 metric('#metric-deploy',pages?statusText(pages):'Unknown',pages?'Latest run '+ago(pages.created_at):'No recent deploy','#detail-deploy');
 metric('#metric-tests',quality?statusText(quality):'Unknown',quality?'Latest run '+ago(quality.created_at):'No recent check','#detail-tests');
 metric('#metric-commits',String(commits.length),'Latest changes from main','#detail-commits');
 metric('#metric-alerts',String(failures.length),failures.length?'Recent non-successful runs':'No recent failures found','#detail-alerts');
 const workflowContainer=$('#workflow-list'),commitContainer=$('#commit-list');
 workflowContainer.replaceChildren(...(workflows.length?workflows.map(w=>item(w.name,w.html_url,ago(w.created_at)+' · '+w.head_sha?.slice(0,7),{label:statusText(w),className:cssStatus(w)})):[insight('No workflow history','No public workflow runs were returned.','wait')]));
 commitContainer.replaceChildren(...(commits.length?commits.map(c=>item(c.commit?.message?.split('\n')[0]||'Code update',c.html_url,ago(c.commit?.committer?.date)+' · '+c.sha?.slice(0,7))):[insight('No commits found','GitHub did not return recent commits.','wait')]));
 const panels=[];
 if(pages?.conclusion==='success')panels.push(insight('Pages deployment succeeded','The latest Pages workflow completed successfully. This does not prove every site interaction works.','ok'));
 else if(pages)panels.push(insight('Pages '+statusText(pages),'Open its workflow and inspect the deployment steps.'+(pages.conclusion?' Resolve failures before treating the site as published.':''),cssStatus(pages)==='failure'?'fail':'wait'));
 if(quality?.conclusion==='failure')panels.push(insight('Quality check failed','Read the failed step in GitHub Actions and request a targeted fix.','fail'));
 else if(quality?.conclusion==='success')panels.push(insight('Last recorded quality check passed','This is the latest available check result, not a new test. Run the workflow manually to verify current code.','ok'));
 if(failures.length)panels.push(insight(failures.length+' recent run(s) need review','Inspect the failures below. A cancelled job may not indicate a code defect.','wait'));
 if(!pages&&!quality)panels.push(insight('No workflow results','Review the GitHub Actions tab to confirm deployment configuration.','wait'));
 if(state.errors.length)panels.push(insight('Data incomplete',state.errors.join(' '),'fail'));
 panels.push(insight('AI and Preply integrations','Andromeda calls and private lesson insights are not running. Activating them requires a dedicated backend, authentication and your approval.','wait'));
 $('#insights').replaceChildren(...panels);
 $('#monitor-status').textContent='Arnu-Ackerman/Linguistico · Public GitHub data only · Last refreshed '+(state.updated?new Date(state.updated).toLocaleString():'never')+' · No background polling.';
}
const manualRun={at:null,results:[],githubSummary:null};
function report(){
 const f=state.workflows.filter(w=>w.conclusion&&w.conclusion!=='success');
 return [
 'Review Linguistico health and propose verified fixes. Use only Arnu-Ackerman/Linguistico.',
 'Retrieved: '+(state.updated||'not loaded'),
 'Latest workflows:',
 ...state.workflows.slice(0,8).map(w=>'- '+w.name+': '+statusText(w)+' · '+w.html_url+' · '+w.head_sha?.slice(0,7)),
 'Recent commits:',
 ...state.commits.slice(0,5).map(c=>'- '+c.sha?.slice(0,7)+' '+c.commit?.message?.split('\n')[0]),
 'Potential failed/non-successful workflows: '+f.length,
 'Manual site check: '+(manualRun.at||'not run in this tab'),
 ...manualRun.results.map(x=>'- '+x.title+': '+x.status+' · '+x.detail),
 'Latest manually queried GitHub quality run: '+(manualRun.githubSummary||'not queried'),
 ...(state.errors.length?['Data load caveats: '+state.errors.join('; ')]:[]),
 'Please inspect actual failed steps and explain before changing anything. Do not schedule automated monitoring, invoke AI on student data or run any paid AI API without approval.'
 ].join('\n');
}
async function refresh(){
 const button=$('#refresh-monitor');button.disabled=true;button.textContent='Loading…';
 state.errors=[];
 const result=await Promise.allSettled([load('/actions/runs?per_page=15'),load('/commits?sha=main&per_page=10')]);
 if(result[0].status==='fulfilled')state.workflows=result[0].value.workflow_runs||[];
 else {state.errors.push('Actions: '+result[0].reason?.message);state.workflows=[]}
 if(result[1].status==='fulfilled')state.commits=Array.isArray(result[1].value)?result[1].value:[];
 else {state.errors.push('Commits: '+result[1].reason?.message);state.commits=[]}
 state.updated=new Date().toISOString();
 $('#last-fetched').textContent='Updated '+new Date(state.updated).toLocaleTimeString();
 button.disabled=false;button.textContent='↻ Refresh insights';display();
}

/* These requests only run after an explicit click. No interval or scheduled checks. */
const publicChecks=[
{title:'Homepage',path:'./',expect:['id="universe"','id="ecosystem"'],about:'Main page and navigation'},
{title:'Learning hub',path:'learning-hub.html',expect:['id="placement"','learning-hub.js'],about:'Course and lesson builder page'},
{title:'Student hub',path:'portal.html',expect:['id="dashboard"','portal.js'],about:'Student profile entry point (no personal data accessed)'},
{title:'Owner dashboard',path:'monitoring.html',expect:['id="refresh-monitor"','id="manual-checks"'],about:'Monitoring page and check controls'},
{title:'Lesson generator script',path:'course-builder.js',expect:['render(level,unit,title','priorityLibrary'],about:'Lesson builder and focus packs'},
{title:'Student hub script',path:'portal.js',expect:['function render()','async function init()'],about:'Profile and plan UI script'},
{title:'Monitoring script',path:'monitoring.js',expect:['function display()','async function refresh()'],about:'Dashboard UI script'},
{title:'Student hub configuration',path:'portal-config.js',expect:['andromedaAIEnabled: false','calendarOAuthEnabled: false'],about:'AI and calendar remain disabled'}
];
function manualCard(spec){
 const article=document.createElement('article');article.className='check-result running';
 const top=document.createElement('div');top.className='check-row';
 const label=document.createElement('strong');label.textContent=spec.title;
 const badge=document.createElement('span');badge.className='ops-status pending';badge.textContent='Checking';
 top.append(label,badge);
 const detail=document.createElement('p');detail.textContent=spec.about;
 const small=document.createElement('small');small.textContent=spec.path;
 article.append(top,detail,small);
 return {article,badge,detail};
}
async function testPublicFile(spec){
 const url=new URL(spec.path,window.location.href);
 // Force a fresh resource fetch without a changing query string, so the check is inspectable.
 const response=await fetch(url.href,{cache:'no-store',redirect:'follow',credentials:'omit'});
 if(!response.ok)throw Error('HTTP '+response.status+(response.status===404?' — file not found':''));
 const type=response.headers.get('content-type')||'';
 if(!/text\/html|javascript|text\/plain|octet-stream/i.test(type))throw Error('Unexpected content type: '+type);
 const contents=await response.text();
 const absent=spec.expect.filter(s=>!contents.includes(s));
 if(absent.length)throw Error('Expected content missing: '+absent.join(', '));
 return 'HTTP '+response.status+' · '+spec.expect.length+' content assertions passed';
}
async function runSiteChecks(){
 const button=$('#run-manual-checks');
 if(button.disabled)return;
 button.disabled=true;button.textContent='Running checks…';
 manualRun.results=[];manualRun.at=null;
 $('#manual-overall').className='ops-status pending';$('#manual-overall').textContent='Running';
 $('#manual-count').textContent='Checking '+publicChecks.length+' public files…';
 $('#manual-timestamp').textContent='—';
 const list=$('#manual-results');list.replaceChildren();
 const cards=publicChecks.map(spec=>{const card=manualCard(spec);list.append(card.article);return card});
 await Promise.all(publicChecks.map(async(spec,i)=>{
  const current=cards[i],result={title:spec.title,path:spec.path,status:'PASS',detail:''};
  try{result.detail=await testPublicFile(spec)}
  catch(error){result.status='FAIL';result.detail=error.message||String(error)}
  current.article.className='check-result '+(result.status==='PASS'?'pass':'fail');
  current.badge.className='ops-status '+(result.status==='PASS'?'success':'failure');
  current.badge.textContent=result.status;
  current.detail.textContent=result.detail;
  manualRun.results[i]=result;
  const complete=manualRun.results.filter(Boolean).length;
  $('#manual-count').textContent=complete+' of '+publicChecks.length+' checks complete';
 }));
 manualRun.at=new Date().toISOString();
 const passed=manualRun.results.filter(r=>r?.status==='PASS').length;
 const allPassed=passed===publicChecks.length;
 $('#manual-overall').className='ops-status '+(allPassed?'success':'failure');
 $('#manual-overall').textContent=allPassed?'All passed':'Needs attention';
 $('#manual-count').textContent=passed+' passed · '+(publicChecks.length-passed)+' failed';
 $('#manual-timestamp').textContent='Checked '+new Date(manualRun.at).toLocaleString();
 button.disabled=false;button.textContent='▶ Run site checks';
}
async function fetchManualWorkflowStatus(){
 const button=$('#refresh-workflow-status');
 button.disabled=true;button.textContent='Checking GitHub…';
 const node=$('#manual-github-result');node.textContent='Looking up the latest manual quality-check run…';
 try{
  const data=await load('/actions/workflows/site-checks.yml/runs?per_page=5');
  const runs=(data.workflow_runs||[]).filter(r=>r.event==='workflow_dispatch');
  node.replaceChildren();
  if(!runs.length){
   node.textContent='No manually triggered quality-check runs found. Open GitHub code checks and select Run workflow → main to start one.';
   manualRun.githubSummary='no manually triggered runs';return;
  }
  const run=runs[0],at=new Date(run.created_at).toLocaleString(),status=statusText(run);
  manualRun.githubSummary=status+' · '+at+' · '+run.head_sha.slice(0,7);
  const heading=document.createElement('strong');
  heading.textContent='Latest manual GitHub run: '+status.toUpperCase();
  const copy=document.createElement('span');copy.textContent=' · '+at+' · commit '+run.head_sha.slice(0,7)+' · ';
  const link=document.createElement('a');link.href=run.html_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='View run details ↗';
  node.append(heading,copy,link);
 }catch(error){
  manualRun.githubSummary='status unavailable: '+(error.message||String(error));
  node.textContent='Unable to read workflow status: '+(error.message||String(error))+'. Open GitHub Actions directly to check.';
 }finally{
  button.disabled=false;button.textContent='↻ Refresh GitHub status';
 }
}
$('#run-manual-checks').addEventListener('click',runSiteChecks);
$('#refresh-workflow-status').addEventListener('click',fetchManualWorkflowStatus);

$('#refresh-monitor').addEventListener('click',refresh);
$('#copy-report').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(report());$('#copy-report').textContent='Copied';setTimeout(()=>$('#copy-report').textContent='Copy for ChatGPT',1700)}
 catch{$('#copy-report').textContent='Copy failed; use HTTPS'}
});
refresh();
})();