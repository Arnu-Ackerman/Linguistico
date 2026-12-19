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
 const pages=latest(workflows,'pages'),quality=latest(workflows,'quality');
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
 else if(quality?.conclusion==='success')panels.push(insight('Latest quality check passed','Static checks passed. Account security and live workflows require additional manual testing.','ok'));
 if(failures.length)panels.push(insight(failures.length+' recent run(s) need review','Inspect the failures below. A cancelled job may not indicate a code defect.','wait'));
 if(!pages&&!quality)panels.push(insight('No workflow results','Review the GitHub Actions tab to confirm deployment configuration.','wait'));
 if(state.errors.length)panels.push(insight('Data incomplete',state.errors.join(' '),'fail'));
 panels.push(insight('AI and Preply integrations','Andromeda calls and private lesson insights are not running. Activating them requires a dedicated backend, authentication and your approval.','wait'));
 $('#insights').replaceChildren(...panels);
 $('#monitor-status').textContent='Arnu-Ackerman/Linguistico · Public GitHub data only · Last refreshed '+(state.updated?new Date(state.updated).toLocaleString():'never')+' · No background polling.';
}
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
$('#refresh-monitor').addEventListener('click',refresh);
$('#copy-report').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(report());$('#copy-report').textContent='Copied';setTimeout(()=>$('#copy-report').textContent='Copy for ChatGPT',1700)}
 catch{$('#copy-report').textContent='Copy failed; use HTTPS'}
});
refresh();
})();