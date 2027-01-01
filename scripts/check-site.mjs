#!/usr/bin/env node
// Dependency-free Linguistico static-site guardrail.
// Manually dispatched via GitHub Actions or run locally; no scheduled checks.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const required=['index.html','learning-hub.html','legacy-home.html','v2.css','v2.js','app-shell.js','mobile-shell.css','learning-hub.js','service-worker.js','manifest.webmanifest','icon.svg'];
const errors=[],warnings=[];
const exists=rel=>fs.existsSync(path.join(root,rel));
for(const file of required)if(!exists(file))errors.push('Required file missing: '+file);
const htmlFiles=[];
function walk(folder=''){
 for(const entry of fs.readdirSync(path.join(root,folder),{withFileTypes:true})){
  if(['.git','node_modules','archive','.github'].includes(entry.name))continue;
  const rel=path.posix.join(folder,entry.name);
  if(entry.isDirectory())walk(rel);
  else if(rel.endsWith('.html'))htmlFiles.push(rel);
 }
}
walk();
const jsFiles=[];
function collectJs(folder=''){
 for(const item of fs.readdirSync(path.join(root,folder),{withFileTypes:true})){
  if(['.git','node_modules','archive','.github'].includes(item.name))continue;
  const rel=path.posix.join(folder,item.name);
  if(item.isDirectory())collectJs(rel);
  else if(rel.endsWith('.js')||rel.endsWith('.mjs'))jsFiles.push(rel);
 }
}
collectJs();
for(const file of jsFiles){
 const result=spawnSync(process.execPath,['--check',path.join(root,file)],{encoding:'utf8'});
 if(result.status!==0)errors.push('JavaScript syntax invalid in '+file+': '+(result.stderr||result.stdout).trim().slice(0,400));
}
for(const file of htmlFiles){
 const body=fs.readFileSync(path.join(root,file),'utf8');
 if(!/<meta\s+name=["']viewport["']/i.test(body))errors.push('Missing viewport meta in '+file);
 if(!/<html\b/i.test(body)||!/<\/html>/i.test(body))errors.push('Invalid root HTML tags in '+file);
 const ids=new Set([...body.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]));
 const seen=new Set();
 for(const m of body.matchAll(/\bid=["']([^"']+)["']/g)){if(seen.has(m[1]))errors.push(file+' duplicate ID: '+m[1]);seen.add(m[1]);}
 for(const match of body.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)){
  const value=match[1];
  if(/^(https?:|data:|mailto:|tel:|javascript:)/i.test(value)){if(/^javascript:/i.test(value))errors.push(file+' uses javascript: URL');continue;}
  if(value.startsWith('#')){const frag=value.slice(1);if(frag&&!ids.has(frag))warnings.push(file+' unresolved local anchor '+value);continue;}
  const clean=value.split(/[?#]/)[0];
  if(!clean||clean==='.')continue;
  const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(file),clean));
  if(resolved.startsWith('../')){errors.push(file+' references outside the web root: '+value);continue;}
  if(!exists(resolved)&&!(resolved.endsWith('/')&&exists(path.posix.join(resolved,'index.html'))))errors.push(file+' broken local file reference: '+value);
 }
}
const home=exists('index.html')?fs.readFileSync(path.join(root,'index.html'),'utf8'):'';
for(const identifier of ['id="universe"','id="ecosystem"','id="experience"','id="pathway"','id="plans"','id="open-andromeda"'])if(!home.includes(identifier))errors.push('V2 homepage missing '+identifier);
for(const file of ['v2.css','v2.js','app-shell.js'])if(!home.includes('src="'+file)&&!home.includes('href="'+file))errors.push('V2 homepage does not load '+file);
if(exists('manifest.webmanifest')){try{const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));if(!manifest.start_url)errors.push('PWA manifest missing start_url');}catch(e){errors.push('Invalid PWA manifest JSON: '+e.message)}}
// Mobile site regression guards: keep the installed PWA, navigation and style layers aligned.
if(exists('mobile-polish.css')){
 const mobile=fs.readFileSync(path.join(root,'mobile-polish.css'),'utf8');
 for(const marker of ['learning-hub-page','hub-nav-toggle','v2-site','portal-page','monitor-page','andromeda-launch','@media(max-width:740px)']){
  if(!mobile.includes(marker))errors.push('Mobile stylesheet missing '+marker);
 }
}else errors.push('Missing mobile-polish.css');
for(const page of ['index.html','learning-hub.html','portal.html','monitoring.html','legacy-home.html']){
 if(exists(page)&&!fs.readFileSync(path.join(root,page),'utf8').includes('mobile-polish.css'))errors.push(page+' does not include the shared mobile stylesheet');
}
if(exists('learning-hub.html')){
 const hub=fs.readFileSync(path.join(root,'learning-hub.html'),'utf8');
 for(const id of ['hub-nav-toggle','hub-nav'])if(!hub.includes('id="'+id+'"'))errors.push('Learning Hub missing mobile menu ID '+id);
}
if(exists('app-shell.js')){
 const shell=fs.readFileSync(path.join(root,'app-shell.js'),'utf8');
 if(!shell.includes("menu.addEventListener('click'"))errors.push('Mobile Learning Hub menu is not interactive');
}
if(exists('service-worker.js')&&!fs.readFileSync(path.join(root,'service-worker.js'),'utf8').includes("'./mobile-polish.css'"))errors.push('Offline app does not cache mobile stylesheet');

// Branding assets and offline app icons must stay in sync.
const brandPages=['index.html','learning-hub.html','portal.html','monitoring.html'];
for(const page of brandPages){
 if(!exists(page))continue;
 const html=fs.readFileSync(path.join(root,page),'utf8');
 if(!html.includes('orbital-brand')||!html.includes('brand.css?v=1')||!html.includes('icon.svg?v=orbital-l'))errors.push(page+' missing Orbital L header branding');
}
if(!exists('brand.css'))errors.push('Missing shared Orbital L stylesheet');
if(exists('manifest.webmanifest')&&exists('service-worker.js')){
 try{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
  const cache=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
  for(const asset of ['brand.css?v=1','icon.svg?v=orbital-l','assets/brand/apple-touch-icon.png?v=orbital-l','assets/level-ride.webp']){
   if(!cache.includes("'./"+asset+"'"))errors.push('Offline shell missing '+asset);
  }
  for(const icon of manifest.icons||[]){
   const file=icon.src.split('?')[0];
   if(!exists(file)){errors.push('Manifest icon missing '+icon.src);continue;}
   if(!cache.includes("'./"+icon.src+"'"))errors.push('Offline shell missing '+icon.src);
   if(icon.type==='image/png'){
    const png=fs.readFileSync(path.join(root,file));
    if(png.length<24||png.toString('ascii',12,16)!=='IHDR'||icon.sizes!==png.readUInt32BE(16)+'x'+png.readUInt32BE(20))errors.push('Manifest icon size mismatch: '+icon.src);
   }
  }
  if(!(manifest.icons||[]).some(i=>i.purpose==='maskable'&&i.sizes==='512x512'))errors.push('Missing 512px maskable app icon');
  if(!(manifest.icons||[]).some(i=>i.purpose==='any'&&i.sizes==='192x192')||!(manifest.icons||[]).some(i=>i.purpose==='any'&&i.sizes==='512x512'))errors.push('Missing standard PWA icon sizes');
 }catch(e){errors.push('Branding asset validation failed: '+e.message)}
}

for(const w of [...new Set(warnings)])console.warn('WARN',w);
for(const e of [...new Set(errors)])console.error('FAIL',e);
console.log('Checked '+htmlFiles.length+' HTML files and '+jsFiles.length+' JavaScript files.');
if(errors.length){console.error(errors.length+' check(s) failed');process.exit(1);}
console.log('PASS Linguistico static checks.');
