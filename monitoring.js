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
const cssStatus=run=>run.conclusion==='success'?'success':run.conclusion==='cancelled'?'pending':['failure','timed_out','action_required'].includes(run.conclusion)?'failure':'pending';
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
 const failures=workflows.filter(w=>['failure','timed_out','action_required'].includes(w.conclusion)).slice(0,10);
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
const manualRun={at:null,results:[],githubSummary:null,githubRun:null,githubError:null};
function report(){
 const f=state.workflows.filter(w=>['failure','timed_out','action_required'].includes(w.conclusion));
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
 // Only called after the user approves a complete check.
 state.errors=[];
 const result=await Promise.allSettled([load('/actions/runs?per_page=15'),load('/commits?sha=main&per_page=10')]);
 if(result[0].status==='fulfilled')state.workflows=result[0].value.workflow_runs||[];
 else {state.errors.push('Actions: '+result[0].reason?.message);state.workflows=[]}
 if(result[1].status==='fulfilled')state.commits=Array.isArray(result[1].value)?result[1].value:[];
 else {state.errors.push('Commits: '+result[1].reason?.message);state.commits=[]}
 state.updated=new Date().toISOString();
 $('#last-fetched').textContent='Updated '+new Date(state.updated).toLocaleTimeString();
 display();
}

/* These requests only run after an explicit click. No interval or scheduled checks. */
const publicChecks=[
{title:'Homepage',path:'./',expect:['id="universe"','id="ecosystem"'],about:'Main page and navigation'},
{title:'Learning hub',path:'learning-hub.html',expect:['id="placement"','learning-hub.js'],about:'Course and lesson builder page'},
{title:'Student hub',path:'portal.html',expect:['id="dashboard"','portal.js'],about:'Student profile entry point (no personal data accessed)'},
{title:'Owner dashboard',path:'monitoring.html',expect:['id="run-complete-check"','id="check-approval"','id="manual-checks"'],about:'Monitoring page, approval dialog and manual checks'},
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
 // The caller handles approval and the run state.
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
 // Results remain visible on the page.
}
async function fetchManualWorkflowStatus(){
 manualRun.githubRun=null;
 manualRun.githubError=null;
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
  manualRun.githubRun={status,sha:run.head_sha||'',url:run.html_url||'',created_at:run.created_at};
  manualRun.githubSummary=status+' · '+at+' · '+run.head_sha.slice(0,7);
  const heading=document.createElement('strong');
  heading.textContent='Latest manual GitHub run: '+status.toUpperCase();
  const copy=document.createElement('span');copy.textContent=' · '+at+' · commit '+run.head_sha.slice(0,7)+' · ';
  const link=document.createElement('a');link.href=run.html_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='View run details ↗';
  node.append(heading,copy,link);
 }catch(error){
  manualRun.githubSummary='status unavailable: '+(error.message||String(error));
  manualRun.githubError=error.message||String(error);
  node.textContent='Unable to read workflow status: '+(error.message||String(error))+'. Open GitHub Actions directly to check.';
 }
}
/* Consolidated review is deliberately rule-based and operates on public statuses only.
   It is not Andromeda, it is not an AI API call, and no external analysis happens on page load. */
function consolidatedReview(){
 const passed=manualRun.results.filter(r=>r?.status==='PASS').length;
 const failed=manualRun.results.filter(r=>r?.status==='FAIL');
 const githubErrors=state.errors.length+(manualRun.githubError?1:0);
 const deploy=state.workflows.find(r=>/publish linguistico website|pages build and deployment/i.test(r.name));
 const latestSha=state.commits[0]?.sha||'';
 const manual=manualRun.githubRun;
 const findings=[];
 if(failed.length){
  findings.push(insight(failed.length+' public site check(s) failed',failed.map(r=>r.title+': '+r.detail).join(' | ')+' Check the associated file, website URL or Pages artifact before publishing changes.','fail'));
 }else if(passed===publicChecks.length){
  findings.push(insight('All eight live site checks passed','The public routes and key scripts returned the expected content. This checks availability and basic content only; it does not establish student account security or exercise correctness.','ok'));
 }else{
  findings.push(insight('Some public checks were not verified','Review the individual check cards and rerun only when you choose.','wait'));
 }
 const oldCancelled=state.workflows.find(w=>w.conclusion==='cancelled');
 if(oldCancelled){
  const laterSuccessful=state.workflows.some(w=>w.conclusion==='success'&&/publish linguistico website|pages build and deployment/i.test(w.name)&&new Date(w.created_at)>new Date(oldCancelled.created_at));
  findings.push(insight(laterSuccessful?'Older cancelled build was superseded':'A build was cancelled',laterSuccessful?'A later publishing run succeeded. The cancelled build is historical and does not indicate that the current website is broken.':'No later successful publishing run was found in the retrieved history. Check the latest deployment status before making changes.','wait'));
 }
 if(githubErrors){
  findings.push(insight('GitHub status partly unavailable',state.errors.concat(manualRun.githubError?[manualRun.githubError]:[]).join(' · ')+' API rate limits or network failures may prevent verification; do not interpret missing data as success.','fail'));
 }
 if(!deploy) findings.push(insight('Deployment status could not be verified','No recent publishing run was found in GitHub results. Check GitHub Actions and the live website before assuming deployment succeeded.','wait'));
 else if(deploy.conclusion!=='success')findings.push(insight('Publishing needs attention','Latest publishing run: '+statusText(deploy)+'. Review its workflow steps before treating the release as deployed.','fail'));
 else if(latestSha&&deploy.head_sha!==latestSha)findings.push(insight('Deployment may lag behind main','The latest published workflow uses '+deploy.head_sha.slice(0,7)+' while the newest commit is '+latestSha.slice(0,7)+'. Check whether a newer deployment is running or failed.','wait'));
 else findings.push(insight('Current published workflow succeeded','Latest deployment is successful'+(latestSha?' at commit '+latestSha.slice(0,7):'')+'. This does not replace full functional testing.','ok'));
 if(manual){
  const isHead=!!latestSha&&manual.sha===latestSha;
  if(manual.status==='success'&&isHead)findings.push(insight('Manual GitHub code checks passed on latest commit','GitHub validated source files on commit '+latestSha.slice(0,7)+'.','ok'));
  else if(['failure','timed_out'].includes(manual.status))findings.push(insight('Manual GitHub checks need review','Last manually triggered code test: '+manual.status+'. Open its GitHub run to inspect the failed steps.','fail'));
  else if(manual.status==='cancelled')findings.push(insight('Manual code check cancelled','This is not automatically a code failure. Review the run and start a new manual check if needed.','wait'));
  else if(manual.status==='success')findings.push(insight('Last manual GitHub code check is outdated','The last passing manual check was on '+manual.sha.slice(0,7)+', not the latest commit. Run GitHub source checks manually if you need verification of the new code.','wait'));
  else findings.push(insight('Manual GitHub code checks: '+manual.status,'The workflow is not finished. It will not be polled; approve another complete check to update the result.','wait'));
 }else if(!manualRun.githubError){
  findings.push(insight('Full source-code checks have not been run manually','Site checks cannot verify syntax for every repository file. To do that, start Linguistico Quality Checks in GitHub Actions with Run workflow → main, then approve a new complete check here.','wait'));
 }
 findings.push(insight('AI and private-data safeguards unchanged','No Andromeda model, paid AI service, student records or Preply/Calendar account data were accessed. The recommendations above were generated locally from status rules.','ok'));
 $('#insights').replaceChildren(...findings);
 const concernCount=failed.length+githubErrors+(!deploy||['failure','timed_out','action_required'].includes(deploy.conclusion)?1:0)+(manual&&['failure','timed_out'].includes(manual.status)?1:0);
 $('#metric-alerts').textContent=String(concernCount);
 $('#detail-alerts').textContent=concernCount?'Findings need review':'No confirmed failures in this run';
 if(manualRun.githubRun){
  $('#detail-tests').textContent=(manualRun.githubRun.sha===latestSha?'Latest commit · ':'Historical · ')+new Date(manualRun.githubRun.created_at).toLocaleDateString();
  $('#metric-tests').textContent=manualRun.githubRun.status;
 }else{
  $('#metric-tests').textContent=manualRun.githubError?'Unavailable':'Not run';
  $('#detail-tests').textContent=manualRun.githubError?'Cannot retrieve status':'Start manually in GitHub Actions';
 }
 if(githubErrors&&!failed.length) {
  $('#manual-overall').textContent='Partially verified';
  $('#manual-overall').className='ops-status pending';
 }
 $('#last-fetched').textContent='Checked '+new Date().toLocaleTimeString();
 $('#review-with-chatgpt').disabled=false;
 $('#request-manual-fix').disabled=false;
 $('#request-manual-redeploy').disabled=false;
}
async function runCompleteCheck(){
 const button=$('#run-complete-check');
 button.disabled=true;button.textContent='Checking…';
 $('#review-with-chatgpt').disabled=true;
 $('#insights').replaceChildren(insight('Running approved checks','Reading public site files and GitHub status once. Results will appear below; no recurring requests are scheduled.','wait'));
 try{
  const results=await Promise.allSettled([runSiteChecks(),refresh(),fetchManualWorkflowStatus()]);
  const rejected=results.filter(r=>r.status==='rejected');
  for(const e of rejected)state.errors.push('Unexpected checker error: '+(e.reason?.message||String(e.reason)));
  consolidatedReview();
 }catch(error){
  $('#insights').replaceChildren(insight('Check could not complete',error.message||String(error),'fail'));
 }finally{
  button.disabled=false;button.textContent='▶ Run complete check';
 }
}

/* No arbitrary command execution on GitHub Pages.
   Remediation requires a second explicit approval and GitHub owner authentication. */
function prepareFixRequest(){
 if(!manualRun.at){window.alert('Approve and run a complete check first.');return}
 const failed=manualRun.results.filter(r=>r.status==='FAIL');
 const repoUrl='https://github.com/Arnu-Ackerman/Linguistico';
 const message=[
  '### Linguistico manual repair request',
  'Source: owner dashboard (public checks only)',
  'Checked: '+manualRun.at,
  'Current commit: '+(state.commits[0]?.sha||'unknown'),
  'Failed website checks:',
  ...(failed.length?failed.map(r=>'- '+r.title+': '+r.detail):['- No failed public route checks; investigate other reported errors manually.']),
  'Latest quality workflow: '+(manualRun.githubSummary||'not run'),
  '### Approval and safety',
  '- Investigate and propose a minimal patch; do not modify student data.',
  '- No automatic code changes or AI execution are authorised by opening this request.',
  '- Request explicit owner approval before applying a fix.',
  '- Verify latest source code and test the affected feature.'
 ].join('\n');
 const approved=window.confirm('Open a prefilled GitHub repair request? This sends public diagnostic details only after you submit it on GitHub. It will not execute code or create a commit.');
 if(!approved)return;
 const url=repoUrl+'/issues/new?title='+encodeURIComponent('Manual review: Linguistico monitoring findings')+'&body='+encodeURIComponent(message.slice(0,5000));
 window.open(url,'_blank','noopener,noreferrer');
}
function openManualRedeploy(){
 const ok=window.confirm('Open the GitHub publishing workflow? To redeploy, sign in as repository owner and explicitly click Run workflow on main. This dashboard will not trigger it.');
 if(!ok)return;
 window.open('https://github.com/Arnu-Ackerman/Linguistico/actions/workflows/publish-pages.yml','_blank','noopener,noreferrer');
}
$('#request-manual-fix').addEventListener('click',prepareFixRequest);
$('#request-manual-redeploy').addEventListener('click',openManualRedeploy);

function compactPublicReport(){
 const deploy=state.workflows.find(r=>/publish linguistico website|pages build and deployment/i.test(r.name));
 const sha=state.commits[0]?.sha?.slice(0,7)||'unknown';
 return [
 'Review the following public Linguistico website health results. Identify important failures, possible root causes, the safest fixes, and what else needs explicit verification. Do not schedule checks, alter repositories or use AI on student data without my separate approval.',
 'Repo: https://github.com/Arnu-Ackerman/Linguistico ; latest commit: '+sha,
 'Site verification date: '+(manualRun.at||'unknown'),
 ...manualRun.results.slice(0,8).map(r=>r.title+': '+r.status+' ('+r.detail.slice(0,120)+')'),
 'Publishing: '+(deploy?statusText(deploy)+' at '+String(deploy.head_sha).slice(0,7):'not available'),
 'Latest manual source-code check: '+(manualRun.githubSummary||'not available'),
 'GitHub retrieval errors: '+(state.errors.concat(manualRun.githubError?[manualRun.githubError]:[]).join('; ')||'none'),
 'These are website reachability and source status tests, not verified private student account tests.'
 ].join('\n').slice(0,2400);
}
const approval=$('#check-approval');
$('#run-complete-check').addEventListener('click',()=>approval.showModal());
approval.addEventListener('close',()=>{if(approval.returnValue==='approve')runCompleteCheck()});
$('#review-with-chatgpt').addEventListener('click',()=>{
 if(!manualRun.at)return;
 const allowed=window.confirm('Open ChatGPT with the public Linguistico check results? Only public website/GitHub statuses will be included. A separate ChatGPT conversation will open and may require you to submit the message. Nothing about students, passwords or API keys is shared.');
 if(!allowed)return;
 const url='https://chatgpt.com/?q='+encodeURIComponent(compactPublicReport());
 window.open(url,'_blank','noopener,noreferrer');
});
// No status reads on page load. Every check requires an explicit approval click.
})();