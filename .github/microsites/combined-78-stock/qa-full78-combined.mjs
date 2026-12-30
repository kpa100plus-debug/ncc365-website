import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);const {chromium}=require(process.env.QA_PLAYWRIGHT);
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);await fs.mkdir(out,{recursive:true});
const src=await import(pathToFileURL(path.join(root,'deck-v2/engine-full.mjs')));
const {minorMeaning,minor,fullDeckReady}=await import(pathToFileURL(path.join(root,'deck-v2/minor-deck.mjs')));assert(fullDeckReady);assert.equal(minor.length,56);
const {galleryTitle,deckLabels}=await import(pathToFileURL(path.join(root,'deck-v2/deck-labels.mjs')));
const {cards}=await import(pathToFileURL(path.join(root,'deck-v2/meanings.mjs')));
const {ui,localNames,localMeaning}=await import(pathToFileURL(path.join(root,'deck-v2/ui-text.mjs')));
const {topicActions,reflectionQuestion}=await import(pathToFileURL(path.join(root,'deck-v2/topic-actions.mjs')));
const D=JSON.parse(await fs.readFile(path.join(root,'arcana-locales-v2.json'),'utf8'));
for(const l of D.w){assert.equal(ui[l.code].length,22);assert.equal(D.re[l.code].length,12);assert.equal(new Set(topicActions[l.code]).size,12);if(!['ko','en'].includes(l.code)){assert.equal(localNames[l.code].length,22);assert.equal(localMeaning[l.code].length,22)}}
const meanings=new Set();let roundtrips=0,contexts=0;
for(const l of D.w)for(let i=0;i<78;i++)for(const reversed of [false,true]){
 const state={mode:'topic',theme:'love',date:'2026-11-30',seed:'abc',locale:l.code,deck:i<22?'major':'full',chosen:[{id:i,reversed}]};
 assert.deepEqual(src.parse(src.urlFor(state,'https://arcana-day.pages.dev/'),l.code),state);roundtrips++;
 const m=i>=22?minorMeaning(i,reversed,l.code,0).text:l.code==='ko'?cards[i][reversed?2:1]:l.code==='en'?cards[i][reversed?7:6]:localMeaning[l.code][i][Number(reversed)];
 assert(!meanings.has(l.code+':'+m));meanings.add(l.code+':'+m);
 for(const theme of src.THEMES){assert(reflectionQuestion[l.code](m,D.re[l.code][src.THEMES.indexOf(theme)]).includes(m));contexts++}
}
for(let i=0;i<500;i++){const args=['2026-12-30',src.MODES[i%3],src.THEMES[i%12],i.toString(36)],deck=src.deal(...args);assert.equal(new Set(deck.map(c=>c.id)).size,22);assert.deepEqual(src.deal(...args),deck);const full=src.deal(...args,'full');assert.equal(new Set(full.map(c=>c.id)).size,78);assert.deepEqual(src.deal(...args,'full'),full)}
assert.equal(src.parse('https://arcana-day.pages.dev/?mode=three&cards=1r.1u.2r','en').chosen.length,0);
assert.equal(src.parse('https://arcana-day.pages.dev/?cards=22r','en').chosen.length,0);
assert.equal(src.parse('https://arcana-day.pages.dev/?theme=love&spread=2&card=1','en').chosen.length,1);
const manifest=JSON.parse(await fs.readFile(path.join(root,'deck-v2/art-manifest.json'),'utf8'));
assert.equal(manifest.filter(x=>Number.isInteger(x.id)).length,22);
const crypto=await import('node:crypto');
 const minorManifest=(await Promise.all(['wands','cups','swords','pentacles'].map(async g=>JSON.parse(await fs.readFile(path.join(root,'deck-v2/minor-'+g+'-art-manifest.json'),'utf8'))))).flat();assert.equal(minorManifest.length,56);for(const x of minorManifest){const b=await fs.readFile(path.join(root,'deck-v2',x.asset));assert.equal(crypto.createHash('sha256').update(b).digest('hex'),x.asset_sha256)}
 const fallbacks=JSON.parse(await fs.readFile(path.join(root,'deck-v2/fallback-manifest.json'),'utf8'));assert.equal(fallbacks.length,78);for(const x of fallbacks){const b=await fs.readFile(path.join(root,'deck-v2',x.fallback));assert.equal(crypto.createHash('sha256').update(b).digest('hex'),x.fallbackSha256)}for(const x of manifest){const b=await fs.readFile(path.join(root,'deck-v2',x.asset));assert.equal(b.byteLength,x.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),x.asset_sha256)}
const contentTypes={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff':'font/woff'};
const server=http.createServer(async(req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let f=path.resolve(root,'.'+p);if(!f.startsWith(root+path.sep)&&f!==root){res.writeHead(403).end();return}if((await fs.stat(f)).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':contentTypes[path.extname(f)]||'application/octet-stream'});res.end(await fs.readFile(f))}catch{res.writeHead(404).end()}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/';
let currentPage=null;const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'ko-KR',permissions:['clipboard-read','clipboard-write'],reducedMotion:'reduce'});
 await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await ctx.newPage(),errs=[];currentPage=p;p.on('pageerror',e=>errs.push(String(e)));p.on('dialog',d=>d.accept());
 const load=async(q)=>{await p.goto(base+q);await p.waitForSelector('.deck-card',{state:'attached'});await p.evaluate(()=>document.fonts.ready);};
 await load('?lang=ko');assert(await p.evaluate(()=>document.fonts.check('16px ArcanaKR','오늘의 리딩')));assert(await p.locator('.hub-card strong').first().evaluate(el=>getComputedStyle(el).fontFamily.includes('ArcanaKR')));
 const widths=[320,390,430,768,1280];
 for(const w of widths){await p.setViewportSize({width:w,height:900});await p.waitForTimeout(70);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`home overflow ${w}`);await p.screenshot({path:path.join(out,`home-${w}.png`),fullPage:true})}
 let actualCards=0;
 for(let id=0;id<78;id++)for(const ori of ['u','r']){
  await fs.writeFile(path.join(out,'progress.txt'),`orientation ${id}${ori}`);await load(`?lang=ko&mode=topic&theme=love&date=2026-11-30&seed=abc&cards=${id}${ori}&deck=${id>=22?'full':'major'}#reading`);const img=p.locator('.result-card img');await img.waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('.result-card img')].every(i=>i.complete&&i.naturalWidth===600));
  assert.equal(await img.getAttribute('src'),'/deck-v2/'+String(id).padStart(2,'0')+'.webp');assert.equal(await img.getAttribute('data-orientation'),ori==='r'?'reversed':'upright');assert.equal(await img.evaluate(el=>getComputedStyle(el).transform),'none');assert.equal(await p.locator('.deck-v2').isVisible(),false);assert.equal(await p.locator('.front-face img').getAttribute('data-orientation'),ori==='r'?'reversed':'upright');assert.equal(await p.locator('.front-face img').evaluate(el=>getComputedStyle(el).transform),'none');assert((await p.locator('.result-card .eyebrow').innerText()).includes(ori==='r'?'역방향':'정방향'));actualCards++;
 }
 let localeChecks=0;const overflowFailures=[];
 for(const {code:l} of D.w){await load(`?lang=${l}&mode=three&theme=family&date=2026-11-30&deck=full&cards=22u.46r.77u#reading`);assert.equal(await p.locator('.result-card').count(),3);assert.equal(await p.locator('#card-library h2').innerText(),galleryTitle[l]);assert.equal(await p.locator('.topbar nav a[href="#card-library"]').textContent(),galleryTitle[l]);assert.equal(await p.locator('html').getAttribute('dir'),['ar','ur'].includes(l)?'rtl':'ltr');assert((await p.locator('.topic-note').innerText()).includes(topicActions[l][5]));for(const w of widths){await p.setViewportSize({width:w,height:844});await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await p.evaluate(()=>document.fonts.ready);const overflow=await p.evaluate(()=>({innerWidth,scroll:document.documentElement.scrollWidth,body:document.body.scrollWidth,media780:matchMedia("(max-width:780px)").matches,navDisplay:getComputedStyle(document.querySelector(".topbar nav")).display,resultColumns:getComputedStyle(document.querySelector(".result-card")).gridTemplateColumns,offenders:[...document.querySelectorAll('body *')].map(el=>{const r=el.getBoundingClientRect();return {tag:el.tagName,cl:String(el.className),text:el.textContent?.trim().slice(0,55),left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),client:el.clientWidth,scroll:el.scrollWidth}}).filter(r=>r.right>innerWidth+1||r.left< -1||r.scroll>r.client+3).sort((a,b)=>Math.max(b.right-innerWidth,-b.left,b.scroll-b.client)-Math.max(a.right-innerWidth,-a.left,a.scroll-a.client)).slice(0,18)}));if(overflow.scroll>overflow.innerWidth){console.log('OVERFLOW',JSON.stringify({l,w,...overflow}));await p.screenshot({path:path.join(out,`overflow-${l}-${w}.png`),fullPage:true})}if(overflow.scroll>overflow.innerWidth)overflowFailures.push([l,w,overflow.scroll]);localeChecks++}}
 const ready=async()=>{await p.evaluate(()=>document.querySelector('.ritual-stage')?.scrollIntoView({block:'center',behavior:'instant'}));await p.waitForFunction(()=>document.querySelector('.ritual-stage')?.dataset.phase==='ready')};
 await load('?lang=ko');await p.setViewportSize({width:390,height:844});
 // genuine motion is present, including actual keyframes and reduced-motion CSS; exercise normal duration separately.
 await p.emulateMedia({reducedMotion:'reduce'});
 await p.locator('[data-deck=full]').click();assert((new URL(p.url())).searchParams.get('deck')==='full');await p.locator('[data-mode=three]').click();await p.locator('#topic').selectOption('career');await ready();await p.locator('#shuffle').click();await ready();
 for(const i of [0,2,4])await p.locator(`[data-index="${i}"]`).click();assert.equal(await p.locator('.deck-card.selected').count(),3);
 await p.locator('#reveal').click();await p.waitForSelector('.result-card');
 assert.equal(await p.locator('.result-card').count(),3);assert(await p.evaluate(()=>document.activeElement===document.querySelector('#results h2')));
 const first=p.url(),imgs=await p.locator('.result-card img').evaluateAll(a=>a.map(x=>x.getAttribute('src')));assert.equal(new Set(imgs).size,3);
 await p.locator('#save-reading').click();assert.equal(await p.locator('.saved-row').count(),1);await p.locator('#save-reading').click();assert.equal(await p.locator('.saved-row').count(),1);
 await p.locator('#share-reading').click();await p.locator('.share-copy').click();assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),first);await p.locator('.share-close').click();
 await p.reload();await p.waitForSelector('.result-card');assert.deepEqual(await p.locator('.result-card img').evaluateAll(a=>a.map(x=>x.getAttribute('src'))),imgs);
 await p.screenshot({path:path.join(out,'result-three-390.png'),fullPage:true});
 const receiver=await ctx.newPage();await receiver.goto(first);await receiver.waitForSelector('.result-card');assert.deepEqual(await receiver.locator('.result-card img').evaluateAll(a=>a.map(x=>x.getAttribute('src'))),imgs);assert.equal(new URL(receiver.url()).searchParams.get('deck'),'full');await receiver.close();
 // Old saved record schema without deck is preserved alongside new full78 records.
 const oldSaved={mode:'daily',theme:'self',date:'2026-11-30',seed:'daily',locale:'ko',chosen:[{id:8,reversed:true}]};
 await p.evaluate(old=>{const a=JSON.parse(localStorage.getItem('arcana-readings-v2'));localStorage.setItem('arcana-readings-v2',JSON.stringify([...a,old]));},oldSaved);
 await p.reload();await p.waitForSelector('.saved-row');assert.equal(await p.locator('.saved-row').count(),2);await p.locator('.saved-row').last().click();assert.equal(await p.locator('.result-card img').getAttribute('data-card-art'),'08');assert.equal(new URL(p.url()).searchParams.has('deck'),false);await p.locator('.saved-row').first().click();assert.equal(new URL(p.url()).searchParams.get('deck'),'full');
 await p.locator('#locale').selectOption('ja');assert.equal(await p.locator('html').getAttribute('lang'),'ja-JP');await p.reload();await p.waitForSelector('.result-card');assert.equal(await p.locator('#locale').inputValue(),'ja');
 await p.locator('#toggle-library').click();const groups=['major','wands','cups','swords','pentacles'],galleryIds=new Set();
 for(const [gi,g] of groups.entries()){
  await p.locator('[data-gallery-group="'+g+'"]').click();
  const count=gi===0?22:14;assert.equal(await p.locator('.library-card').count(),count);assert((await p.locator('#card-library h2').innerText()).includes('78'));
  await p.waitForFunction((n)=>[...document.querySelectorAll('.library-card img')].length===n&&[...document.querySelectorAll('.library-card img')].every(i=>i.complete&&i.naturalWidth===600&&i.dataset.artState==='ready'),count);
  for(const id of await p.locator('.library-card').evaluateAll(a=>a.map(x=>Number(x.dataset.galleryCard))))galleryIds.add(id);
  for(const w of widths){await p.setViewportSize({width:w,height:844});await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await p.evaluate(()=>document.querySelector('#card-library').scrollIntoView());await p.evaluate(()=>document.querySelector('.library-card:last-child').scrollIntoView());assert(await p.locator('.library-card img').evaluateAll(a=>a.every(i=>i.complete&&i.naturalWidth===600&&getComputedStyle(i).transform==='none')));assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
  await p.locator('.library-card').first().click();await p.locator('#gallery-dialog[open]').waitFor();assert.equal(await p.locator('.gallery-detail h3').count(),2);await p.keyboard.press('Escape');await p.locator('#gallery-dialog[open]').waitFor({state:'detached'});
 }
 assert.equal(galleryIds.size,78);await p.locator('#locale').selectOption('ko');await p.setViewportSize({width:390,height:844});await p.screenshot({path:path.join(out,'gallery-pentacles-390.png'),fullPage:true});await p.locator('#locale').selectOption('ja');
 // Force BOTH primary and cache-busted retry for 08 to fail, preserving the exact same artwork via the independent JPEG.
 const fallbackCtx=await browser.newContext({viewport:{width:390,height:844},locale:'ko-KR',reducedMotion:'reduce'});
 let primaryAttempts=0;
 await fallbackCtx.route('**/*',route=>{const u=new URL(route.request().url());if(!route.request().url().startsWith(base))return route.abort();if(['/deck-v2/08.webp','/deck-v2/77.webp'].includes(u.pathname)){primaryAttempts++;return route.abort();}return route.continue()});
 const f=await fallbackCtx.newPage();await f.goto(base+'?lang=ko');await f.waitForSelector('#toggle-library');await f.locator('#toggle-library').click();
 await f.waitForFunction(()=>[...document.querySelectorAll('.library-card img')].length===22&&[...document.querySelectorAll('.library-card img')].every(i=>i.complete&&i.naturalWidth===600&&i.dataset.artState==='ready'));
 assert.equal(primaryAttempts,2);assert((await f.locator('.library-card img[data-card-art="08"]').getAttribute('src')).includes('/fallback/08.jpg'));await f.screenshot({path:path.join(out,'gallery-08-fallback-390.png'),fullPage:true});
 await f.locator('[data-gallery-group=pentacles]').click();await f.waitForFunction(()=>[...document.querySelectorAll('.library-card img')].length===14&&[...document.querySelectorAll('.library-card img')].every(i=>i.complete&&i.naturalWidth===600&&i.dataset.artState==='ready'));assert((await f.locator('.library-card img[data-card-art="77"]').getAttribute('src')).includes('/fallback/77.jpg'));assert.equal(primaryAttempts,4);
 await f.goto(base+'guide/major-arcana-meanings/#card-08');await f.waitForFunction(()=>[...document.querySelectorAll('.guide-card-art')].every(i=>i.complete&&i.naturalWidth===600&&i.dataset.artState==='ready'));
 assert((await f.locator('#card-08 img').getAttribute('src')).includes('/fallback/08.jpg'));await fallbackCtx.close();

 await p.locator('#clear-records').click();assert.equal(await p.locator('.saved-row').count(),0);
 await p.locator('[data-mode=daily]').click();await ready();await p.locator('[data-index="0"]').focus();await p.keyboard.press('Enter');await p.locator('#reveal').click();await p.waitForTimeout(800);assert.equal(await p.locator('.result-card').count(),1);
 await p.locator('[data-mode=topic]').click();await p.locator('#topic').selectOption('study');await ready();await p.locator('[data-index="2"]').click();await p.locator('#reveal').click();await p.waitForTimeout(800);assert.equal(await p.locator('.result-card').count(),1);assert((await p.locator('.topic-note').innerText()).includes(topicActions.ja[10]));
 // Native share explicit cancellation and failure: actual dialog UX with injected API outcomes, never real external share.
 await p.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:()=>Promise.reject(new DOMException('abort','AbortError'))})});
 await p.locator('#share-reading').click();await p.locator('.share-native').click();assert.equal(await p.locator('#arcana-share-dialog[open]').count(),1);assert((await p.locator('.share-status').innerText()).length>0);await p.locator('.share-close').click();
 await p.goto(base+'guide/major-arcana-meanings/#card-19');await p.evaluate(()=>document.fonts.ready);assert.equal(await p.locator('.guide-card-art').count(),22);await p.waitForFunction(()=>[...document.querySelectorAll('.guide-card-art')].every(i=>i.complete&&i.naturalWidth===600&&i.dataset.artState==='ready'));assert.equal(await p.locator('#card-19 img').getAttribute('src'),'/deck-v2/19.webp');for(const w of [320,390,1280]){await p.setViewportSize({width:w,height:844});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:path.join(out,'guide-'+w+'.png')})}assert.deepEqual(errs,[]);assert.deepEqual(overflowFailures,[]);
 const result={widths,actualCards,localeChecks,roundtrips,contexts,deckTests:500,actualModes:3,galleryDecoded:78,guideDecoded:22,galleryFallback08And77:true,allOrientationsUpright:true,save:true,oldSavedMigration:true,receiverExact:true,copy:true,shareCancel:true,keyboard:true,pageErrors:errs};await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}catch(e){await fs.writeFile(path.join(out,'failure.txt'),String(e.stack||e));if(currentPage)await currentPage.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});throw e}finally{await browser.close();server.close()}
