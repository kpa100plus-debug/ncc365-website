const {chromium}=require(process.env.QA_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.ARCANA_BASE||'http://127.0.0.1:18762',out=process.env.QA_OUT||'idle-motion-proof';fs.mkdirSync(out,{recursive:true});
const frame=(p,id)=>p.evaluate(id=>{const v=document.querySelector(id),c=document.createElement('canvas');c.width=64;c.height=36;const g=c.getContext('2d');g.drawImage(v,0,0,64,36);return c.toDataURL()},id);
(async()=>{const b=await chromium.launch({headless:true,...(process.env.QA_CHROME?{executablePath:process.env.QA_CHROME}:{}),args:['--no-sandbox','--disable-dev-shm-usage']}),cases=[],fallbacks=[],locales=[];
try{
 for(const width of [320,390,430,1280]){
  const ctx=await b.newContext({viewport:{width,height:width>=768?900:844},locale:'ko-KR',reducedMotion:'no-preference'});const p=await ctx.newPage(),errors=[],requests=[];p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>requests.push(r.url()));
  await p.goto(base+'/?lang=ko',{waitUntil:'domcontentloaded'});await p.locator('#start-ritual').waitFor({state:'attached'});assert.equal(await p.locator('#start-ritual').getAttribute('aria-label'),'카드 선택 시작');assert.equal(await p.locator('#ritual-idle').count(),1);assert.equal(await p.locator('#ritual-idle').getAttribute('src'),null);assert(!requests.some(u=>u.includes('/ritual/idle.mp4')));
  // Fill identities before the ambient scene enters the viewport; mandatory validation remains.
  await p.locator('#profile-name').fill('QA 마스터');await p.locator('#profile-birth').fill('1990-02-28');await p.locator('.ritual-stage').scrollIntoViewIfNeeded();
  await p.waitForFunction(()=>{const v=document.querySelector('#ritual-idle');return v&&v.currentTime>.3&&!v.paused},null,{timeout:20000});
  const first=await frame(p,'#ritual-idle');await p.waitForFunction(()=>document.querySelector('#ritual-idle')?.currentTime>1.6);const second=await frame(p,'#ritual-idle');assert.notEqual(first,second);
  const meta=await p.evaluate(()=>{const v=document.querySelector('#ritual-idle');return {loop:v.loop,muted:v.muted,inline:v.playsInline,duration:v.duration,paused:v.paused,source:v.getAttribute('src'),state:v.dataset.idleState}});
  assert(meta.loop&&meta.muted&&meta.inline&&!meta.paused&&meta.source==='/ritual/idle.mp4'&&meta.duration>3.5&&meta.duration<4.2);
  await p.waitForFunction(()=>document.querySelector('#ritual-idle')?.currentTime>3.25);
  await p.waitForFunction(()=>{const v=document.querySelector('#ritual-idle');return v&&v.currentTime<.85&&!v.paused},null,{timeout:8000});
  await p.locator('#idle-motion-toggle').click();await p.waitForFunction(()=>document.querySelector('#ritual-idle')?.paused===true);assert.equal(await p.locator('#idle-motion-toggle').getAttribute('aria-label'),'대기 동작 켜기');await p.locator('#idle-motion-toggle').click();await p.waitForFunction(()=>document.querySelector('#ritual-idle')?.paused===false);assert.equal(await p.locator('.deck-card:not(:disabled)').count(),0);assert.equal(await p.locator('#ritual-film').count(),0);assert(!requests.some(u=>u.includes('/ritual/ritual.mp4')));
  await p.locator('.ritual-stage').screenshot({path:path.join(out,'idle-'+width+'.png')});
  // Offscreen pause avoids needless device power; returning resumes the same decorative loop.
  await p.evaluate(()=>window.scrollTo(0,0));await p.waitForFunction(()=>document.querySelector('#ritual-idle')?.paused===true,null,{timeout:8000});await p.locator('.ritual-stage').scrollIntoViewIfNeeded();await p.waitForFunction(()=>document.querySelector('#ritual-idle')?.paused===false,null,{timeout:8000});
  await p.locator('#start-ritual').click();await p.locator('#ritual-film').waitFor();assert.equal(await p.locator('#ritual-idle').count(),0);assert.equal(await p.locator('.film-credit').count(),0);assert.equal(await p.locator('#ritual-skip,#static-ritual').count(),0);assert.equal(await p.locator('.deck-card:not(:disabled)').count(),0);assert(await p.locator('#locale').isDisabled());
  await p.waitForFunction(()=>document.querySelector('#ritual-film')?.currentTime>.4,null,{timeout:20000});const f1=await frame(p,'#ritual-film');await p.waitForFunction(()=>document.querySelector('#ritual-film')?.currentTime>2.5,null,{timeout:10000});const f2=await frame(p,'#ritual-film');assert.notEqual(f1,f2);assert(!(await p.locator('.ritual-stage').innerText()).includes('Pexels'));
  await p.locator('.ritual-stage').screenshot({path:path.join(out,'full-ritual-'+width+'.png')});
  await p.locator('.ritual-stage[data-phase=ready]').waitFor({timeout:35000});assert.equal(await p.locator('#ritual-film').count(),0);await p.locator('[data-index="0"]').click();await p.locator('#reveal').click();await p.locator('#results').waitFor();assert.equal(await p.locator('.result-card').count(),1);
  assert(!decodeURIComponent(p.url()).includes('QA 마스터'));assert.equal(errors.length,0,errors.join('\n'));cases.push({width,pass:true,idleChangedFrames:true,naturalLoop:true,offscreenPaused:true,fullRitualChangedFrames:true,noOrdinarySkip:true,actualCardReveal:true,noCreditOverlay:true,meta});await ctx.close();
 }
 // Accessibility / data saver / autoplay-denial all retain the mandatory user click path.
 for(const kind of ['reduced','dataSaver','autoplayBlocked']){
  const ctx=await b.newContext({viewport:{width:390,height:844},locale:'ko-KR',reducedMotion:kind==='reduced'?'reduce':'no-preference'});
  if(kind==='dataSaver')await ctx.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true},configurable:true}));
  if(kind==='autoplayBlocked')await ctx.addInitScript(()=>{const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return this.id==='ritual-idle'?Promise.reject(new DOMException('Synthetic blocked autoplay','NotAllowedError')):original.call(this)}});
  const p=await ctx.newPage();await p.goto(base+'/?lang=ko');await p.locator('#start-ritual').waitFor({state:'attached'});await p.locator('.ritual-stage').scrollIntoViewIfNeeded();
  if(kind==='autoplayBlocked'){await p.waitForFunction(()=>document.querySelector('#ritual-idle')?.dataset.idleState==='blocked');assert(await p.locator('#start-ritual').isEnabled())}
  else assert.equal(await p.locator('#ritual-idle').count(),0);
  await p.locator('#profile-name').fill('QA');await p.locator('#profile-birth').fill('1990-02-28');await p.locator('#start-ritual').click();
  if(kind==='reduced'){await p.locator('#static-ritual').waitFor();assert.equal(await p.locator('#ritual-film').count(),0);await p.locator('#static-ritual').click()}
  else{await p.locator('#ritual-film').waitFor();await p.waitForFunction(()=>document.querySelector('#ritual-film')?.currentTime>.3,null,{timeout:20000});assert.equal(await p.locator('#ritual-skip,#static-ritual').count(),0);await p.locator('.ritual-stage[data-phase=ready]').waitFor({timeout:35000})}
  await p.locator('[data-index="0"]').click();await p.locator('#reveal').click();await p.locator('#results').waitFor();fallbacks.push({kind,pass:true,cardReveal:true,fullFilmRequired:kind!=='reduced'});await ctx.close();
 }
 for(const lang of ['ko','en','ja','zh','es','fr','de','pt','id','ms','hi','th','vi','ar','bn','ur','tr','ru']){const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),p=await c.newPage();await p.goto(base+'/?lang='+lang,{waitUntil:'domcontentloaded'});await p.locator('#start-ritual').waitFor({state:'attached'});const label=await p.locator('#start-ritual').getAttribute('aria-label');assert(label&&label.length>2);assert(!/Play the preparation film|영상 재생|영상재생/.test(label));locales.push({lang,label});await c.close()}
 const report={status:'PASS',cases,fallbacks,locales};fs.writeFileSync(path.join(out,'idle-motion-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({status:'PASS',widths:cases.map(x=>x.width),fallbacks:fallbacks.length,locales:locales.length},null,2));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
