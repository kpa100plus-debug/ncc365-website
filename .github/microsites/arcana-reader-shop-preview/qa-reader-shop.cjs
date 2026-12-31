const {chromium}=require(process.env.QA_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.ARCANA_BASE||'http://127.0.0.1:18762',out=process.env.QA_OUT||'reader-shop-proof';fs.mkdirSync(out,{recursive:true});
const namesByLocale={ko:/마스터/,en:/master/i,ja:/マスター/,zh:/大师/,es:/maestra|master/i,fr:/master/i,de:/master/i,pt:/master/i,id:/master/i,ms:/master/i,hi:/मास्टर/,th:/มาสเตอร์/,vi:/master/i,ar:/ماستر/,bn:/মাস্টার/,ur:/ماسٹر/,tr:/master/i,ru:/мастер/i};
const staleByLocale={ko:/리더/,en:/\breader\b/i,ja:/リーダー/,zh:/解读者/,es:/lector/i,fr:/lecteur/i,de:/leser/i,pt:/leitor/i,id:/pembaca/i,ms:/pembaca/i,hi:/रीडर/,th:/นักอ่าน/,vi:/người đọc/i,ar:/قارئ/,bn:/রিডার/,ur:/ریڈر/,tr:/okuyucu/i,ru:/читател/i};
const ids=['seorin-hanok','hanbyeol-observatory','yura-art-deco','eleanor-conservatory','isabella-palace-terrace','grace-fireside-study','amara-ruby-salon','zuri-desert-pavilion','maya-garden-room','valentina-flower-courtyard','lucia-stained-glass','camila-sunset-observatory'];
(async()=>{const b=await chromium.launch({headless:true,...(process.env.QA_CHROME?{executablePath:process.env.QA_CHROME}:{}),args:['--no-sandbox','--disable-dev-shm-usage']}),widths=[],readerCases=[],locales=[];
try{
 for(const width of [320,390,430,768,1280]){
  const ctx=await b.newContext({viewport:{width,height:width>=768?900:844},locale:'ko-KR',reducedMotion:'reduce',acceptDownloads:true});
  await ctx.grantPermissions(['clipboard-read','clipboard-write']);
  const p=await ctx.newPage(),errors=[],requests=[];p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>requests.push(r.url()));
  await p.goto(base+'/?lang=ko',{waitUntil:'domcontentloaded'});await p.locator('#reader-shop').waitFor();await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('[data-reader]').count(),12);assert((await p.locator('.hero-cta').innerText()).includes('타로 마스터'));assert(!(await p.locator('#reader-shop').innerText()).includes('리더'));
  assert.deepEqual(await p.locator('[data-reader]').evaluateAll(a=>a.map(x=>x.dataset.reader)),ids);
  assert.equal(await p.locator('[data-reader][aria-pressed=true]').count(),0);
  assert.equal(await p.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow,noarchive');
  await p.locator('.hero-cta').click();assert.equal(new URL(p.url()).hash,'#reader-shop');
  await p.locator('[data-reader]').first().waitFor();await p.locator('[data-reader] img').evaluateAll(async a=>{await Promise.all(a.map(i=>i.decode()))});await p.screenshot({path:path.join(out,'shop-top-'+width+'.png')});
  for(const id of ids){const im=p.locator('[data-reader="'+id+'"] img');await im.scrollIntoViewIfNeeded();await im.evaluate(i=>i.decode());assert.equal(await im.evaluate(i=>getComputedStyle(i).objectFit),'contain');assert(await im.evaluate(i=>i.naturalWidth>0&&i.naturalHeight>0));}
  await p.locator('#reader-shop').screenshot({path:path.join(out,'gallery-'+width+'.png')});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
  // Direct navigation cannot bypass reader selection.
  await p.locator('#start-ritual').click();assert(await p.locator('#reader-error').isVisible());assert.equal(await p.locator('#reader-test-static').count(),0);
  const cases=width===390?ids:[ids[0],ids[11]];
  for(const [n,id] of cases.entries()){
   await p.locator('[data-reader="'+id+'"]').click();await p.locator('[data-selected-reader="'+id+'"]').waitFor();assert.equal(await p.locator('[data-reader][aria-pressed=true]').count(),1);assert((await p.locator('[data-selected-reader]').innerText()).includes('마스터'));assert(!(await p.locator('[data-selected-reader]').innerText()).includes('리더'));assert((await p.locator('[data-reader="'+id+'"]').getAttribute('aria-label')).includes('마스터'));
   assert.equal(await p.locator('[data-reader="'+id+'"]').getAttribute('aria-pressed'),'true');
   assert((await p.locator('[data-selected-reader="'+id+'"] img').getAttribute('src')).includes(id));
   if(n===0){await p.locator('[data-selected-reader]').screenshot({path:path.join(out,'selected-context-'+width+'.png')});await p.locator('#start-ritual').click();assert(await p.locator('#profile-error').isVisible());await p.locator('#profile-name').fill('PREVIEW_PRIVATE_NAME');await p.locator('#profile-birth').fill('1990-02-28')}
   await p.locator('#start-ritual').click();await p.locator('[data-room-id="'+id+'"]').waitFor();
   assert.equal(await p.locator('video').count(),0);assert.equal(await p.locator('.reader-still-label').innerText(),'정지 이미지 · 영상 아님');
   assert((await p.locator('[data-room-id="'+id+'"] img').getAttribute('src')).endsWith('/'+id+'.webp'));assert((await p.locator('[data-room-id="'+id+'"] img').getAttribute('alt')).includes('마스터'));assert(!(await p.locator('.reader-preview-ritual').innerText()).includes('리더'));
   await p.locator('[data-room-id="'+id+'"] img').evaluate(i=>i.decode());
   assert.equal(await p.locator('.deck-card:not(:disabled)').count(),0);
   if(width===390)await p.locator('.reader-preview-ritual').screenshot({path:path.join(out,'room-'+id+'.png')});
   readerCases.push({width,id,matchingStill:true,noVideo:true,selectionActive:true});
  }
  await p.locator('#reader-test-static').click();await p.locator('.deck-card:not(:disabled)').first().waitFor();await p.locator('[data-index="0"]').click();await p.locator('#reveal').click();await p.locator('#results').waitFor();
  assert.equal(await p.locator('.result-card').count(),1);assert(!decodeURIComponent(p.url()).includes('PREVIEW_PRIVATE_NAME'));await p.locator('#results').screenshot({path:path.join(out,'result-'+width+'.png')});
  assert(!/readerId=|focus=|aspect=|detail=|birth=|name=/.test(p.url()));
  await p.locator('#save-reading').click();await p.locator('[data-saved]').first().click();assert.equal(await p.locator('[data-selected-reader="'+cases.at(-1)+'"]').count(),1);
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('arcana-readings-v2'))[0]);assert.equal(saved.readerId,cases.at(-1));assert(!JSON.stringify(saved).includes('PREVIEW_PRIVATE_NAME'));assert(!JSON.stringify(saved).includes('1990-02-28'));
  await p.locator('#share-reading').click();await p.locator('.share-copy').click();await p.waitForFunction(()=>document.querySelector('.share-status')?.textContent?.length>0);const share=await p.evaluate(()=>navigator.clipboard.readText());assert(!/readerId=|focus=|aspect=|detail=|PREVIEW_PRIVATE_NAME|1990-02-28/.test(share));
  await p.locator('.share-close').click();const receiverContext=await b.newContext({locale:'ko-KR',viewport:{width,height:844}}),receiver=await receiverContext.newPage();await receiver.goto(share);await receiver.locator('#results').waitFor();assert.equal(await receiver.locator('[data-selected-reader]').count(),0);assert.equal(await receiver.locator('#profile-name').count(),0);assert.equal(await receiver.locator('.symbolic-reflection').count(),0);await receiverContext.close();
  if(width===390){
   await p.locator('#new-reading').click();await p.locator('[data-reader="'+ids[0]+'"]').click();await p.locator('[data-mode="deep"]').click();await p.locator('[data-topic="career"]').click();await p.locator('#reading-question').fill('새 프로젝트를 시작하기 전에 확인할 점');
   await p.locator('#start-ritual').click();await p.locator('[data-room-id="'+ids[0]+'"]').waitFor();await p.locator('#reader-test-static').click();
   for(const i of [0,1,2])await p.locator('[data-index="'+i+'"]').click();await p.locator('#reveal').click();await p.locator('#results').waitFor();assert.equal(await p.locator('.result-card').count(),3);assert.equal(await p.locator('.practice-steps li').count(),3);await p.locator('#results').screenshot({path:path.join(out,'result-deep-390.png')});
  }
  assert.equal(requests.filter(u=>/\.mp4(?:\?|$)/.test(u)).length,0);assert.equal(errors.length,0,errors.join('\n'));
  widths.push({width,pass:true,allPortraitsLoaded:12,profileValidation:true,matchingRoomSelection:true,saveAndShare:true,noFilmRequests:true});await ctx.close();
 }
 for(const l of ['ko','en','ja','zh','es','fr','de','pt','id','ms','hi','th','vi','ar','bn','ur','tr','ru']){const c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();await p.goto(base+'/?lang='+l);await p.locator('#reader-shop').waitFor();assert.equal(await p.locator('[data-reader]').count(),12);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.evaluate(()=>document.fonts.ready);if(l==='ja'||l==='zh'){const glyph=l==='ja'?'ロ繊':'细丰',family=l==='ja'?'ArcanaJP':'ArcanaSC',token=l==='ja'?'30ED':'7EC6';await p.evaluate(({glyph,family})=>document.fonts.load('400 16px '+family,glyph),{glyph,family});const loaded=await p.evaluate(({family,token})=>[...document.fonts].some(f=>f.family===family&&f.unicodeRange.toUpperCase().includes(token)&&f.status==='loaded'),{family,token});assert(loaded,l+' supplemental font')};const scope=await p.locator('#reader-shop').innerText(),cta=await p.locator('.hero-cta').innerText(),label=await p.locator('[data-reader]').first().getAttribute('aria-label');assert(namesByLocale[l].test(scope)&&namesByLocale[l].test(cta)&&namesByLocale[l].test(label),l+' master name');assert(!staleByLocale[l].test(scope)&&!staleByLocale[l].test(cta)&&!staleByLocale[l].test(label),l+' old name');await p.locator('[data-reader]').first().click();const selected=await p.locator('[data-selected-reader]').innerText(),selectedAria=await p.locator('[data-selected-reader]').getAttribute('aria-label');assert(namesByLocale[l].test(selected)&&namesByLocale[l].test(selectedAria)&&!staleByLocale[l].test(selected),l+' selected context');assert.equal(await p.locator('[data-reader][aria-pressed=true]').count(),1);locales.push({locale:l,pass:true,masterName:true,oldNameAbsent:true,selectionAndAria:true});await c.close()}
 const report={status:'PASS',widths,readerCases,locales,actualVideoClipsValidated:0,videoPending:12,previewOnly:true};fs.writeFileSync(path.join(out,'reader-shop-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({status:'PASS',widths:widths.length,readerCases:readerCases.length,locales:locales.length,videoPending:12},null,2));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
