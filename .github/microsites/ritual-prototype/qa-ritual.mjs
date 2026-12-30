import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);const {chromium}=require(process.env.QA_PLAYWRIGHT);
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);await fs.mkdir(out,{recursive:true});
const src=await import(pathToFileURL(path.join(root,'deck-v2/engine.mjs')));
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff':'font/woff','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)&&f!==root)return res.writeHead(403).end();if((await fs.stat(f)).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(await fs.readFile(f))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});const results={sizes:[],motion:[],locale:[],actualModes:[],pageErrors:[],skip:false,reduced:false,keyboard:false,clipboard:false,gallery:false,legacy:false,realSeededResults:0};let p;
const write=()=>fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2));
try{
 const ctx=await browser.newContext({viewport:{width:1280,height:960},locale:'ko-KR',permissions:['clipboard-read','clipboard-write'],reducedMotion:'no-preference'});
 await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 p=await ctx.newPage();p.on('pageerror',e=>results.pageErrors.push(String(e)));p.on('dialog',d=>d.accept());
 const stage=p.locator('.ritual-stage'),load=async(q)=>{await p.goto(base+q);await p.waitForSelector('.ritual-stage',{state:'attached'});await p.evaluate(()=>document.fonts.ready)};
 const waitReady=async()=>{await p.waitForFunction(()=>document.querySelector('.ritual-stage')?.dataset.phase==='ready',{},{timeout:6000});assert(await p.locator('.deck-card:not(:disabled)').count()>0)};
 const scrollStage=()=>stage.scrollIntoViewIfNeeded();
 await load('?lang=ko&mode=three&theme=career&date=2026-12-30&seed=ritualqa');
 const cdp=await ctx.newCDPSession(p);const captured=[];await fs.mkdir(path.join(out,'screencast'),{recursive:true});let frameWrites=[];
 cdp.on('Page.screencastFrame',e=>{let seq=captured.length;captured.push({seq,t:e.metadata.timestamp});frameWrites.push(fs.writeFile(path.join(out,'screencast',String(seq).padStart(4,'0')+'.jpg'),Buffer.from(e.data,'base64')));cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:1280,maxHeight:960,everyNthFrame:1});
 await scrollStage();
 await p.waitForFunction(()=>document.querySelector('.ritual-stage')?.dataset.phase==='shuffle');
 const assets=await p.evaluate(async()=>Promise.all(['/ritual/reader.webp','/ritual/felt.webp','/ritual/hand-left.webp','/ritual/hand-right.webp','/deck-v2/back.webp'].map(src=>new Promise(r=>{let i=new Image();i.onload=()=>r(i.naturalWidth);i.onerror=()=>r(0);i.src=src}))));
 assert(assets.every(n=>n>0),JSON.stringify(assets));results.assets=assets;
 const box=await stage.boundingBox();assert(box);
 await fs.mkdir(path.join(out,'frames'),{recursive:true});
 // Capture real compositor frames for three and a half seconds. No manufactured mock screenshots.
 const t0=Date.now();let seq=0;
 while(Date.now()-t0<3900){
  const motion=await p.evaluate(()=>{const s=document.querySelector('.ritual-stage');const hand=s.querySelector('.ritual-hand.right'),cards=[...s.querySelectorAll('.deck-card')];return {phase:s.dataset.phase,hand:getComputedStyle(hand).transform,opacity:+getComputedStyle(hand).opacity,visible:cards.filter(x=>getComputedStyle(x).visibility==='visible').length,cards:cards.map(x=>{const b=x.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top)]})}});
  results.motion.push({ms:Date.now()-t0,...motion});
  await p.screenshot({path:path.join(out,'frames',String(seq++).padStart(3,'0')+'.png'),clip:box});
  await p.waitForTimeout(50);
 }
 await waitReady();
 await cdp.send('Page.stopScreencast');await Promise.all(frameWrites);await fs.writeFile(path.join(out,'screencast.json'),JSON.stringify({box,frames:captured},null,2));results.compositorFrameCount=captured.length;
 await stage.screenshot({path:path.join(out,'ready-1280.png')});
 assert(new Set(results.motion.filter(x=>x.opacity>0).map(x=>x.hand)).size>=5,'hand lacks motion');
 assert(new Set(results.motion.map(x=>x.visible)).size>=3,'cards not sequentially visible');
 assert.equal(await p.locator('.deck-card:not(:disabled)').count(),7);
 // All selected cases correspond to actual seeded card data; no synthetic result.
 async function reveal(indices,mode){
  const state=src.parse(p.url(),'ko'),expected=src.deal(state.date,state.mode,state.theme,state.seed);
  for(const i of indices)await p.locator('[data-index="'+i+'"]').click();
  assert.equal(await p.locator('.deck-card.selected').count(),indices.length);
  await p.locator('#reveal').click();await p.waitForSelector('.result-card');
  const urls=await p.locator('.result-card img').evaluateAll(a=>a.map(x=>[x.getAttribute('src'),x.dataset.orientation,getComputedStyle(x).transform]));
  assert.deepEqual(urls,indices.map(i=>['/deck-v2/'+String(expected[i].id).padStart(2,'0')+'.webp',expected[i].reversed?'reversed':'upright','none']));results.realSeededResults+=indices.length;
  assert(!(await stage.isVisible()),'duplicate table after result');results.actualModes.push(mode);
 }
 await reveal([0,2,5],'three');await p.locator('#save-reading').click();assert.equal(await p.locator('.saved-row').count(),1);
 const shared=p.url();await p.locator('#share-reading').click();await p.locator('.share-copy').click();assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),shared);await p.locator('.share-close').click();results.clipboard=true;
 await p.reload();await p.waitForSelector('.result-card');assert.equal(await p.locator('.result-card').count(),3);
 for(const w of [320,390,430,768,1280]){
  await p.setViewportSize({width:w,height:900});await p.emulateMedia({reducedMotion:'reduce'});
  await load('?lang=ko&mode=three&date=2026-12-30&seed=ritualqa');await scrollStage();await waitReady();
  let bounds=await stage.evaluate(s=>{let a=s.getBoundingClientRect();let r=[...s.querySelectorAll('.deck-card')].map(e=>e.getBoundingClientRect());return {stage:{left:a.left,right:a.right,top:a.top,bottom:a.bottom},cards:r.map(b=>({left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width})),overflow:document.documentElement.scrollWidth>innerWidth}});
  assert(!bounds.overflow);assert(bounds.cards.every(b=>b.left>=bounds.stage.left-1&&b.right<=bounds.stage.right+1&&b.bottom<=bounds.stage.bottom+1&&b.width>=44));
  await stage.screenshot({path:path.join(out,'table-'+w+'.png')});results.sizes.push(w);
  if(w===390){await reveal([0,3,5],'three-mobile');await p.screenshot({path:path.join(out,'reading-390.png'),fullPage:false})}
 }
 results.reduced=true;
 await p.setViewportSize({width:390,height:844});await p.emulateMedia({reducedMotion:'no-preference'});await load('?lang=ko&mode=daily');await scrollStage();await p.waitForFunction(()=>document.querySelector('.ritual-stage')?.dataset.phase==='shuffle');await p.locator('#ritual-skip').click();await waitReady();assert(await p.locator('.deck-card:not(:disabled)').first().evaluate(e=>document.activeElement===e));results.skip=true;
 const st=src.parse(p.url(),'ko'),daily=src.deal(st.date,st.mode,st.theme,st.seed)[0];await p.keyboard.press('Enter');await p.locator('#reveal').click();await p.waitForSelector('.result-card');assert.equal(await p.locator('.result-card img').getAttribute('src'),'/deck-v2/'+String(daily.id).padStart(2,'0')+'.webp');results.keyboard=true;results.actualModes.push('daily');
 await p.emulateMedia({reducedMotion:'reduce'});await load('?lang=ko&mode=topic&theme=love&date=2026-12-30&seed=ritualqa');await scrollStage();await waitReady();await reveal([2],'topic');
 for(const l of ['ko','en','ja','zh','ar','ur','hi','fr','de','id','th','vi','tr','ms','pt','es','bn','ru']){await load('?lang='+l+'&mode=three');await scrollStage();await waitReady();assert((await p.locator('#ritual-status').innerText()).length>3);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));results.locale.push(l)}
 await load('?lang=ko&mode=topic&theme=love&date=2026-11-30&cards=8r#reading');assert(await p.locator('.result-card').isVisible());assert.equal(await p.locator('.result-card img').evaluate(el=>getComputedStyle(el).transform),'none');results.legacy=true;
 await p.locator('#toggle-library').click();await p.waitForFunction(()=>[...document.querySelectorAll('.library-card img')].length===22&&[...document.querySelectorAll('.library-card img')].every(i=>i.complete&&i.naturalWidth===600));results.gallery=true;
 assert.deepEqual(results.pageErrors,[]);await write();console.log(JSON.stringify({...results,motion:results.motion.length}));
}catch(e){await write();await fs.writeFile(path.join(out,'failure.txt'),String(e.stack||e));if(p)await p.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});throw e}finally{await browser.close();server.close()}
