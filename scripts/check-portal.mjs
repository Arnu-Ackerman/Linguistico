#!/usr/bin/env node
// On-demand verification only: node scripts/check-portal.mjs
// This script is NOT scheduled. GitHub workflow is workflow_dispatch only.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const errors=[];
const requires=['portal.html','portal.js','portal.css','portal-config.js','monitoring.html','monitoring.js','monitoring.css','supabase/hub_schema.sql','docs/HUB_SETUP.md'];
for(const p of requires){
 if(!fs.existsSync(path.join(root,p)))errors.push('Missing '+p);
}
for(const script of ['portal.js','monitoring.js','portal-config.js']){
 if(!fs.existsSync(path.join(root,script)))continue;
 const result=spawnSync(process.execPath,['--check',path.join(root,script)],{encoding:'utf8'});
 if(result.status!==0)errors.push(script+' syntax error: '+(result.stderr||result.stdout));
}
if(requires.every(p=>fs.existsSync(path.join(root,p)))){
 const portal=read('portal.html'),monitor=read('monitoring.html'),cfg=read('portal-config.js'),js=read('portal.js'),schema=read('supabase/hub_schema.sql');
 for(const id of ['auth-form','register-fields','dashboard','profile-form','list-plans','list-lessons','list-resources','list-history','list-students','global-status']){
  if(!portal.includes('id="'+id+'"'))errors.push('portal.html missing '+id);
 }
 for(const src of ['portal-config.js','portal.js'])if(!portal.includes('src="'+src)&&!portal.includes('src="'+src+'?'))errors.push('portal.html missing script '+src);
 for(const src of ['monitoring.js','monitoring.css'])if(!monitor.includes(src))errors.push('monitoring.html missing '+src);
 for(const control of ['run-complete-check','check-approval','review-with-chatgpt','manual-overall','manual-results','manual-github-result','request-manual-fix','request-manual-redeploy'])
  if(!monitor.includes('id="'+control+'"'))errors.push('monitoring.html missing manual-check control '+control);
 for(const field of ['andromedaAIEnabled: false','calendarOAuthEnabled: false'])if(!cfg.includes(field))errors.push('Integration default incorrectly enabled: '+field);
 if(/service_role|sb_secret_/.test(cfg))errors.push('Private Supabase key reference in public config.');
 for(const tab of ['overview','students','plans','lessons','resources','history','calendar','profile'])if(!portal.includes('view-'+tab))errors.push('Missing hub section '+tab);
 if(!js.includes("demo=true")||!js.includes("if(demo)")||!js.includes("persistSession:true"))errors.push('Demo/auth guards missing');
 for(const table of ['profiles','teacher_access','learners','learning_plans','lesson_entries','resource_requests','search_history']){
  if(!schema.includes('alter table public.'+table+' enable row level security'))errors.push('RLS not enabled on '+table);
 }
 if(/service_role/i.test(js))errors.push('Service role must not be embedded in portal client code.');
 if(/setInterval|setTimeout\s*\(\s*refresh/i.test(read('monitoring.js')))errors.push('Dashboard must not poll in background.');
 if(!read('monitoring.js').includes("addEventListener('click',()=>approval.showModal())"))errors.push('Complete-check approval button is not connected.');
 if(!read('monitoring.js').includes('Promise.allSettled([runSiteChecks(),refresh(),fetchManualWorkflowStatus()])'))errors.push('Consolidated run must include all manual checks and GitHub statuses.');
 if(read('monitoring.js').includes(`expect:['id="refresh-monitor"`))errors.push('Outdated monitoring ID in public site checks.');
 if(!read('monitoring.js').includes("addEventListener('click',prepareFixRequest)"))errors.push('Manual repair request control missing.');
 if(!read('monitoring.js').includes("addEventListener('click',openManualRedeploy)"))errors.push('Manual redeploy control missing.');
 if(/\nrefresh\(\);\s*\n\}\)\(\);/.test(read('monitoring.js')))errors.push('Background startup refresh is forbidden.');
}
if(fs.existsSync(path.join(root,'.github/workflows/site-checks.yml'))){
 const workflow=read('.github/workflows/site-checks.yml');
 if(/^\s+(schedule|push|pull_request):/m.test(workflow))errors.push('Automatic check trigger still configured.');
 if(!/workflow_dispatch:/.test(workflow))errors.push('Manual workflow_dispatch trigger missing.');
}
for(const e of errors)console.error('FAIL',e);
if(errors.length)process.exit(1);
console.log('PASS: Linguistico hub & owner dashboard static consistency checks (manual only).');
