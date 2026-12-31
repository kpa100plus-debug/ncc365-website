import {wireCardArt} from './art-loader.mjs?v=20261230-full78';
import {ui} from './ui-text.mjs';
import {topicActions,reflectionQuestion} from './topic-actions.mjs';
import {MODES,THEMES,countFor,day,seed,deal,parse,urlFor,normalizeSaved,signature,cleanQuestion,questionProfile,publicReadingState} from './engine-deep.mjs?v=20261231-private-share';
import {readCard,makeReading,positions} from './deep-reading.mjs';
import {copy} from './deep-copy.mjs';
import {readerLabels,readers,readerById,readerDisplay} from './reader-shop.mjs';
import {profileCopy,validName,validBirth,symbolicNumber,validSymbol,symbolPrompt,privateDrawSeed} from './profile-private.mjs';
const D=await fetch('/arcana-locales-v2.json').then(r=>{if(!r.ok)throw Error('locale data unavailable');return r.json()});
const root=document.querySelector('#root'),hub=document.querySelector('#editorial-hub'),langKey='arcana-locale',saveKey='arcana-readings-v2',returnKey='arcana-return-day-v1';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const esc=s=>String(s??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
function getLocale(v){const l=(v||'').toLowerCase().replace('_','-').split('-')[0];return D.w.some(x=>x.code===l)?l:null}
let pref;try{pref=localStorage.getItem(langKey)}catch{}
const params=new URLSearchParams(location.search),locale=getLocale(params.get('lang'))||getLocale(pref)||(navigator.languages||[]).map(getLocale).find(Boolean)||'en';
let selectedReader=null,readerError='';
let privateProfile={name:'',birth:''},privateSalt=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(36)).join('.'),privateKey=null,profileError='',resultName='';
let state=parse(location.href,locale),picked=[],flipping=false,phase=state.chosen.length?'ready':'pending',animation=0,activeVideo=null,compareIndex=null,showExamples=false;
const t=()=>ui[state.locale],old=()=>D.te[state.locale],cp=()=>copy(state.locale),themelabel=(s=state)=>D.re[state.locale][Math.max(0,THEMES.indexOf(s.theme))],modeLabel=m=>m==='deep'?cp()[1]:t()[MODES.indexOf(m)];
const meaning=(c,theme=state.theme)=>readCard(c,state.locale,Math.max(0,THEMES.indexOf(theme)));
const name=id=>meaning({id,reversed:false}).name;
const image=id=>'/deck-v2/'+String(id).padStart(2,'0')+'.webp';
const artAttrs=c=>' data-card-art="'+String(c.id).padStart(2,'0')+'" loading="eager" decoding="async" width="600" height="900"';
const busy=()=>phase==='film'||flipping;
const saves=()=>{let a=read(saveKey,[]);return Array.isArray(a)?a.map(normalizeSaved).filter(Boolean):[]};
const reading=s=>makeReading({...s,locale:state.locale},{themeLabel:themelabel(s)});
function sync(){history.replaceState({},'',urlFor(state,location.href))}
function currentDeck(){return deal(state.date,state.mode,state.theme,privateKey||state.seed,state.deck)}
// Old links retain public card metadata. Discard previously exposed inferred private classifications.
const publicQuery=new Set(['lang','mode','theme','date','seed','cards','deck']);
const navigationHashes=new Set(['','#top','#reader-shop','#reading','#saved','#story','#guide','#editorial-hub']);
if([...params.keys()].some(k=>!publicQuery.has(k))||!navigationHashes.has(location.hash))sync()
function focus(sel){root.querySelector(sel)?.focus({preventScroll:true})}
function setStatus(text){const p=root.querySelector('#save-status');if(p)p.textContent=text}
function nextDay(){const d=new Date();d.setDate(d.getDate()+1);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const examplesKO=[
 ['새로운 인연을 위해 어떤 태도로 대화할까?','지금 관계에서 어떤 경계를 지켜야 할까?'],
 ['이번 달 지출에서 무엇부터 점검할까?','충동적으로 결정하지 않으려면 무엇을 비교할까?'],
 ['새 프로젝트를 시작하기 전에 무엇을 확인할까?','일의 우선순위를 바꿀 때 어떤 기준을 적용할까?'],
 ['반복되는 습관에서 무엇을 바꿀까?','오늘 내 감정을 어떻게 돌볼까?'],
 ['상대와 오해를 줄이려면 어떻게 말할까?','관계에서 부담을 느낄 때 지킬 경계는 무엇일까?'],
 ['가족 간 역할을 어떻게 조율할까?','어떤 도움을 요청하거나 함께 나눌까?'],
 ['오늘 무리하지 않는 루틴은 무엇일까?','내가 쉴 시간을 어떻게 지킬까?'],
 ['첫 발걸음을 작게 시작하려면 무엇이 필요할까?','새로운 계획의 실제 조건을 무엇부터 확인할까?'],
 ['두 가지 선택지를 어떤 기준으로 비교할까?','조금 더 기다릴지 지금 결정할지 무엇을 확인할까?'],
 ['이번 이동에서 시간과 안전을 어떻게 준비할까?','계획에 변화가 생긴다면 어떤 대안을 둘까?'],
 ['공부를 시작하기 전에 무엇을 준비할까?','최근 학습에서 어떤 실수를 줄일까?'],
 ['작품의 초안을 어떻게 시작할까?','평가보다 어떤 표현에 집중할까?']
];
const examplesEN=[
 ['How can I approach a new connection in conversation?','What boundary matters in my relationship?'],
 ['What should I check first in this month’s spending?','Which criteria can I compare before spending impulsively?'],
 ['What should I verify before beginning a new project?','What should guide a change in my priorities?'],
 ['What could I change in a repeated habit?','How can I care for my feelings today?'],
 ['How could I communicate to reduce misunderstanding?','What limit matters when a relationship feels demanding?'],
 ['How could we coordinate responsibilities in the family?','What support could I request or share?'],
 ['What is a manageable routine today?','How can I protect time to rest?'],
 ['What do I need for a small first step?','Which practical condition should I verify for a new plan?'],
 ['Which criteria help me compare two options?','What should I check before deciding whether to wait?'],
 ['How can I plan timing and safety for this journey?','What alternative can I prepare if plans change?'],
 ['What do I need before beginning study?','Which repeated learning mistake could I reduce?'],
 ['How could I begin a draft?','What expression matters beyond external judgment?']
];
function examples(){const i=THEMES.indexOf(state.theme),l=state.locale;return l==='ko'?examplesKO[i]:l==='en'?examplesEN[i]:[reflectionQuestion[l](topicActions[l][i],themelabel()),reflectionQuestion[l](themelabel(),t()[15])]}
function profileMarkup(){
 const p=profileCopy(state.locale),locked=busy()||phase==='ready'||phase==='preview-room'||state.chosen.length>0;
 // A shared/legacy recipient is not required to identify themselves.
 if(state.chosen.length&&!resultName)return '';
 return `<section class="personal-profile" aria-labelledby="personal-profile-title"><div class="personal-profile-top"><h3 id="personal-profile-title">${esc(p[0])}</h3><button id="clear-profile" type="button" ${busy()?'disabled':''}>${esc(p[5])}</button></div><p>${esc(p[3])}</p><div class="personal-profile-fields"><label for="profile-name">${esc(p[1])} <span aria-hidden="true">*</span><input id="profile-name" type="text" maxlength="50" autocomplete="off" autocapitalize="words" spellcheck="false" required aria-required="true" ${locked?'disabled':''} value="${esc(privateProfile.name)}"></label><label for="profile-birth">${esc(p[2])} <span aria-hidden="true">*</span><input id="profile-birth" type="date" min="1900-01-01" max="${day()}" autocomplete="off" required aria-required="true" ${locked?'disabled':''} value="${esc(privateProfile.birth)}"></label></div><p id="profile-privacy">${esc(p[4])} ${esc(p[12])}</p><p id="profile-error" role="alert" ${profileError?'':'hidden'}>${esc(profileError)}</p></section>`;
}
function personalResult(r){
 const n=state.privateSymbol;if(!validSymbol(n))return '';const p=profileCopy(state.locale);
 const intro=(resultName?p[9]:p[11]).replace('{name}',resultName).replace('{number}',String(n));
 return `<section class="symbolic-reflection" aria-label="${esc(p[8])}"><p class="eyebrow">PRIVATE REFLECTION</p><h3>${esc(p[8])}</h3><p>${esc(intro)}</p><p>${esc(symbolPrompt(n,state.locale))}</p><p class="notice">${esc(p[10])}</p></section>`;
}
const questionMarkup=()=>{
 const c=cp(),ex=examples();return `<div class="question-block"><label for="reading-question">${esc(c[5])}</label><textarea id="reading-question" maxlength="180" rows="2" ${busy()||state.chosen.length?'disabled':''} placeholder="${esc(c[6])}">${esc(state.question)}</textarea><div class="question-footer"><p>${esc(c[8])}</p><button id="question-examples" type="button" ${busy()||state.chosen.length?'disabled':''} aria-expanded="${showExamples}">${esc(c[7])} ${showExamples?'−':'+'}</button></div>${showExamples?'<div class="question-examples-list">'+ex.map((x,i)=>'<button type="button" data-example="'+i+'">'+esc(x)+'</button>').join('')+'</div>':''}</div>`
};
function cardHTML(card,i){
 const opened=state.chosen.length>0||flipping,selected=picked.includes(i),pos=countFor(state.mode)===3&&(opened||selected)?positions(state.locale,state.mode)[opened?i:picked.indexOf(i)]:'';
 return `<button type="button" class="deck-card ${selected?'selected':''} ${opened?'is-open':''}" data-index="${i}" ${opened||busy()||phase!=='ready'?'disabled':''} aria-pressed="${selected||opened}" aria-label="${esc(opened?name(card.id)+' '+(card.reversed?old().reversed:old().upright):old().closed+' '+(i+1))}"><span class="card-inner"><span class="back-face" aria-hidden="true"><img src="/deck-v2/back.webp" alt=""></span><span class="front-face">${opened?'<img'+artAttrs(card)+' alt="'+esc(name(card.id))+'" src="'+image(card.id)+'" data-orientation="'+(card.reversed?'reversed':'upright')+'">':''}</span></span>${pos?'<span class="position">'+esc(pos)+'</span>':''}</button>`
}
function resultHTML(){
 if(!state.chosen.length||flipping)return '';const c=cp(),u=t(),o=old(),r=reading(state),fav=saves().some(x=>signature(x)===signature(state)&&x.favorite);
 return `<section class="results" id="results" aria-live="polite"><div class="result-top"><div><p class="eyebrow">${esc(state.date)} · ${esc(modeLabel(state.mode))}</p><h2 tabindex="-1">${esc(o.message)}</h2></div><span class="topic-badge">${esc(themelabel())}</span></div>${state.question?'<div class="private-question"><b>'+esc(c[5])+'</b><p>'+esc(state.question)+'</p><small>'+esc(c[8])+'</small></div>':''}<div class="deep-cards">${r.cards.map(a=>`<article class="result-card"><div class="result-art"><img${artAttrs(a)} src="${image(a.id)}" alt="${esc(a.name)}" data-orientation="${a.reversed?'reversed':'upright'}"></div><div class="result-copy"><p class="eyebrow">${esc(a.position)} · ${esc(a.reversed?o.reversed:o.upright)}</p><h3>${esc(a.name)}</h3>${a.symbol?'<p class="symbols"><b>'+esc(u[13])+'</b><br>'+esc(a.symbol)+'</p>':''}<p class="interpretation"><b>${esc(u[14])}</b><br>${esc(a.interpretation)}</p><p><b>${esc(c[10])}</b><br>${esc(a.context)}</p><p><b>${esc(c[11])}</b><br>${esc(a.possibility)}</p><p class="caution-copy"><b>${esc(c[12])}</b><br>${esc(a.caution)}</p></div></article>`).join('')}</div><section class="synthesis"><p class="eyebrow">SYNTHESIS</p><h3>${esc(c[13])}</h3><p>${esc(r.main)}</p>${r.pairs.length?'<div class="pair-list"><h4>'+esc(c[14])+'</h4>'+r.pairs.map(p=>'<article><p class="eyebrow">'+esc(p.label)+'</p><h5>'+esc(p.name)+'</h5><p>'+esc(p.text)+'</p></article>').join('')+'</div>':''}</section>${personalResult(r)}<section class="practical"><p class="eyebrow">PRACTICE JOURNAL</p><h3>${esc(c[15])} · ${esc(themelabel())}</h3><div class="practice-grid"><article><h4>${esc(c[16])}</h4><p>${esc(r.practice.first)}</p></article><article><h4>${esc(c[17])}</h4><p>${esc(r.practice.avoid)}</p></article></div><article class="practice-steps"><h4>${esc(c[18])}</h4><ol>${r.practice.steps.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol></article><article><h4>${esc(c[19])}</h4><p>${esc(r.practice.reflection)}</p></article><article><h4>${esc(c[20])}</h4><p>${esc(r.practice.review)}</p></article><label for="practice-journal" class="journal-label">${esc(c[35])}</label><textarea id="practice-journal" rows="2" maxlength="500" placeholder="${esc(c[19])}">${esc(state.journal||'')}</textarea></section><div class="result-actions"><button id="save-reading">${esc(u[9])}</button><button id="favorite-reading" aria-pressed="${fav}">${fav?'★':'☆'} ${esc(c[fav?22:21])}</button><button id="share-reading" class="gold">${esc(o.share)} ↗</button><button id="download-reading">${esc(c[26])}</button><button id="return-tomorrow">${esc(c[25])}</button><button id="new-reading">${esc(o.again)}</button></div><p class="notice">${esc(u[20])}</p><p class="notice">${esc(u[21])} ${esc(c[36])}</p><p id="save-status" role="status"></p></section>`
}
function savedHTML(){
 const rows=saves(),u=t(),c=cp(),same=state.chosen.length?signature(state):null;const order=rows.map((s,i)=>({s,i})).sort((a,b)=>Number(b.s.favorite)-Number(a.s.favorite)||a.i-b.i);
 const comparisons=state.chosen.length?rows.map((s,i)=>({s,i})).filter(x=>signature(x.s)!==same):[];
 const selected=comparisons.find(x=>x.i===compareIndex),current=state.chosen.length?reading(state):null;
 const tomorrow=read(returnKey,'');
 return `<section class="saved" id="saved"><div class="section-heading"><h2>${esc(u[10])}</h2><button id="clear-records" ${rows.length&&!busy()?'':'disabled'}>${esc(u[12])}</button></div>${tomorrow?'<p class="return-note">✦ '+esc(c[25])+' · '+esc(tomorrow)+'</p>':''}${rows.length?'<div class="saved-list">'+order.map(({s,i})=>'<article class="saved-entry"><button data-saved="'+i+'" class="saved-row" '+(busy()?'disabled':'')+'><span>'+esc(s.date)+' · '+esc(modeLabel(s.mode))+' · '+esc(themelabel(s))+'</span><strong>'+s.chosen.map(c=>esc(name(c.id))).join(' · ')+'</strong><span>↗</span></button><button type="button" class="favorite-entry" data-favorite="'+i+'" aria-pressed="'+s.favorite+'" aria-label="'+esc(c[s.favorite?22:21])+'" '+(busy()?'disabled':'')+'>'+ (s.favorite?'★':'☆')+'</button></article>').join('')+'</div>':'<p class="notice">'+esc(u[18])+'</p>'}${comparisons.length?'<div class="compare-block"><h3>'+esc(c[23])+'</h3><label for="compare-select">'+esc(c[24])+'</label><select id="compare-select"><option value="">—</option>'+comparisons.map(({s,i})=>'<option value="'+i+'" '+(compareIndex===i?'selected':'')+'>'+esc(s.date)+' · '+esc(themelabel(s))+' · '+esc(s.chosen.map(a=>name(a.id)).join(' / '))+'</option>').join('')+'</select>'+ (selected?'<div class="compare-grid"><article><h4>'+esc(c[31])+'</h4><p>'+esc(reading(selected.s).main)+'</p><p>'+esc(reading(selected.s).practice.first)+'</p></article><article><h4>'+esc(c[32])+'</h4><p>'+esc(current.main)+'</p><p>'+esc(current.practice.first)+'</p></article></div><p class="notice">'+esc(c[33])+'</p>':'')+'</div>':''}</section>`
}
// This is an explicitly isolated preview: each matching reader clip is unavailable.
function readerShopMarkup(){
 if(state.chosen.length&&!selectedReader)return '';
 const q=readerLabels(state.locale);
 return `<section class="reader-shop" id="reader-shop" aria-labelledby="reader-shop-title"><header><p class="eyebrow">01 / PICK YOUR TAROT MASTER</p><h2 id="reader-shop-title">${esc(q[1])}</h2><p class="reader-description">${state.locale==='ko'?'<span class="copy-line">가상의 타로 마스터입니다.</span><span class="copy-line">실제 상담사가 아니며 해석 기준은 같습니다.</span>':esc(q[2])}</p><p class="reader-preview-note">✦ ${esc(q[7])}</p><p id="reader-error" role="alert" ${readerError?'':'hidden'}>${esc(readerError)}</p></header><div class="reader-grid">${readers.map((r,i)=>{const d=readerDisplay(r,state.locale),active=selectedReader?.id===r.id;return `<article class="reader-card ${active?'active':''}" data-persona="${esc(r.id)}"><button type="button" class="reader-select" data-reader="${esc(r.id)}" aria-label="${esc(q[3]+' · '+d.name)}" aria-pressed="${active}" ${busy()?'disabled':''}><span class="reader-image"><img src="${esc(r.image)}" alt="${esc(q[13]+' · '+d.name+' · '+d.scene)}" loading="eager" decoding="async" width="900" height="600"></span><span class="reader-meta"><small class="reader-scene">${esc(d.scene)}</small><strong>${esc(d.name)}${state.locale==='ko'?'<small class="reader-latin">'+esc(r.latin)+'</small>':''}</strong><span class="reader-trait">${esc(d.trait)}</span><span class="reader-choose">${active?'✓ '+esc(q[4]):esc(q[3])+' →'}</span></span></button></article>`}).join('')}</div></section>`;
}
function readerContextMarkup(){
 if(!selectedReader)return '';const q=readerLabels(state.locale),d=readerDisplay(selectedReader,state.locale);
 return `<section class="reader-picked" aria-label="${esc(q[5])}" data-selected-reader="${esc(selectedReader.id)}"><img src="${esc(selectedReader.image)}" alt="${esc(q[13]+' · '+d.name)}" width="180" height="120" loading="eager"><div><p class="eyebrow">${esc(q[5])}</p><h3>${esc(d.name)}</h3><p>${esc(d.scene)} · ${esc(d.trait)}</p><span class="reader-fiction">${esc(q[13])}</span></div><a class="reader-change" href="#reader-shop">${esc(q[6])}</a></section>`;
}
function ritualHTML(deck){
 const c=cp(),q=readerLabels(state.locale),mode=state.mode,d=selectedReader?readerDisplay(selectedReader,state.locale):null,room=phase==='preview-room';
 // A static portrait is labeled as such. There is no unrelated video, no fake motion.
 const shown=room&&selectedReader?`<div class="reader-room-still" data-room-id="${esc(selectedReader.id)}"><img src="${esc(selectedReader.room)}" alt="${esc(q[13]+' · '+d.name+' · '+d.scene)}" width="900" height="600"><span class="reader-still-label">${esc(q[12])}</span></div>`:phase==='ready'||flipping?'':'<div class="preview-room-empty" aria-hidden="true"></div>';
 const control=room?`<p role="status">${esc(q[9])}</p><button type="button" id="reader-test-static" class="gold">${esc(q[10])} →</button>`:phase==='pending'?`<button id="start-ritual" class="gold">${esc(q[8])} →</button>`:`<p role="status">${esc(old().pick)} · ${esc(q[7])}</p>`;
 return `<div class="ritual-stage reader-preview-ritual" ${state.chosen.length&&!flipping?'hidden':''} data-phase="${flipping?'flip':phase}">${shown}<div class="deck-v2 ${countFor(mode)===3?'three':''} ${state.chosen.length?'opened':''} ${flipping?'flipping':''}">${deck.map(cardHTML).join('')}</div><div class="ritual-info" id="ritual-status">${control}</div></div>`;
}
function render({focusResult=false}={}){
 const u=t(),o=old(),c=cp(),l=state.locale,loc=D.w.find(x=>x.code===l),max=countFor(state.mode);document.documentElement.lang=loc.tag;document.documentElement.dir=['ar','ur'].includes(l)?'rtl':'ltr';try{localStorage.setItem(langKey,l)}catch{}
 const deck=state.chosen.length?state.chosen:currentDeck().slice(0,max===3?7:5);
 root.innerHTML=`<div class="arcana"><header class="topbar"><a class="brand" href="#top"><span aria-hidden="true">✦</span> ARCANA DAY</a><nav aria-label="Arcana Day"><a href="#reading">${esc(o.nav1)}</a><a href="#saved">${esc(u[10])}</a><a href="#story">${esc(o.nav3)}</a></nav><label class="language"><select aria-label="Language" id="locale" ${busy()?'disabled':''}>${D.w.map(x=>'<option value="'+x.code+'" '+(x.code===l?'selected':'')+'>'+esc(x.label)+'</option>').join('')}</select></label></header><main><section class="hero-v2" id="top"><div class="hero-copy"><p class="eyebrow">ARCANA DAY · ${esc(state.date)}</p><h1>${esc(o.title)}<br><em>${esc(o.em)}</em></h1><p class="hero-desc">${l==='ko'?'<span class="copy-line">마음이 가는 타로 마스터를 골라보세요.</span><span class="copy-line">카드와 함께 오늘의 질문을 살펴보세요.</span>':esc(o.desc)}</p><a class="gold hero-cta" href="${state.chosen.length&&!selectedReader?'#reading':'#reader-shop'}">${esc(state.chosen.length&&!selectedReader?o.cta:readerLabels(l)[0])} <span>↓</span></a></div><div class="hero-visual" aria-hidden="true"><img src="/deck-v2/back.webp" class="hero-left" alt=""><img src="/deck-v2/back.webp" class="hero-middle" alt=""><img src="/deck-v2/back.webp" class="hero-right" alt=""></div></section>${readerShopMarkup()}<section id="reading" class="reading-v2"><header><p class="eyebrow">01 / ARCANA RITUAL</p><h2>${esc(o.reading)}</h2><p class="reading-intro">${l==='ko'?'<span class="copy-line">미래를 단정하지 않습니다.</span><span class="copy-line">지금의 질문과 마음을 살펴보세요.</span>':esc(u[21])}</p></header>${readerContextMarkup()}<fieldset class="topic-grid"><legend>${esc(c[0])}</legend>${THEMES.map((x,i)=>'<button type="button" data-topic="'+x+'" aria-pressed="'+(state.theme===x)+'" '+(state.theme===x?'class="active"':'')+' '+(busy()?'disabled':'')+'>'+esc(D.re[l][i])+'</button>').join('')}</fieldset><div class="modes" role="group" aria-label="${esc(o.reading)}">${MODES.map((m,i)=>'<button type="button" data-mode="'+m+'" aria-pressed="'+(m===state.mode)+'" '+(m===state.mode?'class="active"':'')+' '+(busy()?'disabled':'')+'><span>0'+(i+1)+'</span>'+esc(modeLabel(m))+'</button>').join('')}</div>${profileMarkup()}${questionMarkup()}<div class="deck-heading" ${state.chosen.length&&!flipping?'hidden':''}><div><h3>${esc(max===3?modeLabel(state.mode):o.pick)}</h3><p>${esc(o.hint)}</p></div><button id="shuffle" ${busy()?'disabled':''}>${esc(u[6])} ↻</button></div>${ritualHTML(deck)}${!state.chosen.length?'<div class="selection-bar"><span role="status">'+picked.length+' / '+max+'</span><button id="reveal" class="gold" '+(picked.length===max&&phase==='ready'&&!flipping?'':'disabled')+'>'+esc(u[8])+' ✦</button></div>':''}${resultHTML()}</section>${savedHTML()}<section id="story" class="story-v2"><div><p class="eyebrow">02 / ARCANA JOURNAL</p><h2>${esc(o.story)}</h2><p>${esc(o.storyDesc)}</p><p>${esc(u[21])}</p></div><img src="/tarot-spread.png" alt="Arcana Day" data-story-art></section><section id="guide" class="steps-v2"><h2>${esc(o.nav3)}</h2>${[o.step1,o.step2,o.step3].map((x,i)=>'<article><b>0'+(i+1)+'</b><p>'+esc(x)+'</p></article>').join('')}</section></main><footer><a class="brand" href="#top">✦ ARCANA DAY</a><p>${esc(o.footer)}</p><div><a href="/about/">About</a><a href="/editorial-policy/">Editorial</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/contact/">Contact</a></div><small>© 2026 ISEA GROUP. All rights reserved.</small></footer></div>`;
 if(hub){root.querySelector('main').append(hub);hub.hidden=l!=='ko';if(l!=='ko'){const p=document.createElement('p');p.className='guide-link';p.innerHTML='<a href="/guide/major-arcana-meanings/">'+esc(c[13])+' · 한국어 ↗</a>';root.querySelector('#guide').append(p)}}
 wireCardArt(root);bind();if(focusResult)focus('#results h2')
}
function updateQuestion(value){state.question=cleanQuestion(value);Object.assign(state,questionProfile({...state,intent:'general',aspect:'general',detail:'general'}))}
function reset({mode=state.mode,theme=state.theme,redraw=false,keepQuestion=true}={}){
 if(busy())return;activeVideo?.pause();++animation;state={...state,mode,theme,date:day(),seed:mode==='daily'&&!redraw?'daily':seed(),deck:'full',chosen:[],question:keepQuestion?state.question:'',intent:keepQuestion?state.intent:'general',aspect:keepQuestion?state.aspect:'general',detail:keepQuestion?state.detail:'general',journal:'',favorite:false,privateSymbol:null};privateKey=null;resultName='';profileError='';
 picked=[];phase='pending';flipping=false;compareIndex=null;showExamples=false;sync();render()
}
function finishRitual(token){if(token!==animation||phase!=='film')return;++animation;activeVideo?.pause();activeVideo=null;phase='ready';render();focus('.deck-card:not(:disabled)')}
function failRitual(token){if(token!==animation||phase!=='film')return;++animation;activeVideo?.pause();activeVideo=null;phase='error';render();focus('#retry-ritual')}
function startRitual(redraw=false){
 if(busy()||state.chosen.length)return;
 const q=readerLabels(state.locale);if(!selectedReader){readerError=q[11];render();root.querySelector('#reader-shop')?.scrollIntoView();focus('.reader-select');return}
 const p=profileCopy(state.locale);if(!validName(privateProfile.name)||!validBirth(privateProfile.birth,day())){const badName=!validName(privateProfile.name);profileError=p[badName?6:7];render();focus(badName?'#profile-name':'#profile-birth');return}
 profileError='';if(redraw||!privateKey){state={...state,date:day(),seed:seed(),chosen:[],deck:'full',readerId:selectedReader.id};privateKey=privateDrawSeed(privateProfile,state.seed,privateSalt);picked=[];sync()}
 phase='preview-room';render();root.querySelector('.reader-preview-ritual')?.scrollIntoView();focus('#reader-test-static')
}
function persist(favorite){
 const all=saves(),prior=all.find(x=>signature(x)===signature(state)),val={...state,chosen:state.chosen.map(c=>({...c})),favorite:typeof favorite==='boolean'?favorite:!!prior?.favorite};
 const next=[val,...all.filter(x=>signature(x)!==signature(val))].slice(0,Math.max(100,all.length+1));if(!write(saveKey,next))return false;state.favorite=val.favorite;return true
}
async function resultImage(){
 const safe=publicReadingState(state),canvas=document.createElement('canvas'),n=safe.chosen.length;canvas.width=1080;canvas.height=n===3?1060:990;const ctx=canvas.getContext('2d');
 const grad=ctx.createLinearGradient(0,0,1080,canvas.height);grad.addColorStop(0,'#241620');grad.addColorStop(1,'#0d0b12');ctx.fillStyle=grad;ctx.fillRect(0,0,1080,canvas.height);ctx.strokeStyle='#d3ac65';ctx.lineWidth=3;ctx.strokeRect(30,30,1020,canvas.height-60);
 ctx.textAlign='center';ctx.fillStyle='#e9c478';ctx.font='bold 32px sans-serif';ctx.fillText('✦ ARCANA DAY',540,100);
 ctx.font='24px sans-serif';ctx.fillStyle='#f6e9ce';ctx.fillText(safe.date+' · '+themelabel(safe),540,153,930);
 const w=n===3?250:370,h=w*1.5,y=190,gap=38,x0=(1080-(n*w+(n-1)*gap))/2;
 const load=id=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>{const f=new Image();f.onload=()=>resolve(f);f.onerror=reject;f.src='/deck-v2/fallback/'+String(id).padStart(2,'0')+'.jpg'};i.src=image(id)});
 for(let i=0;i<n;i++){const card=safe.chosen[i],a={...card,name:readCard(card,safe.locale,Math.max(0,THEMES.indexOf(safe.theme))).name},im=await load(a.id),x=x0+i*(w+gap);ctx.drawImage(im,x,y,w,h);ctx.fillStyle='#f7e9d0';ctx.font='bold 23px sans-serif';ctx.fillText(a.name,x+w/2,y+h+43,w+25);ctx.font='18px sans-serif';ctx.fillText(a.reversed?old().reversed:old().upright,x+w/2,y+h+73,w+25)}
 ctx.fillStyle='#d5b57f';ctx.font='20px sans-serif';ctx.fillText(t()[21],540,canvas.height-92,940);ctx.fillText('arcana-day.pages.dev',540,canvas.height-55,940);
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('image unavailable')),'image/png'))
}
function downloadBlob(blob){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='arcana-day-'+state.date+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function bind(){
 root.querySelectorAll('[data-reader]').forEach(b=>b.onclick=()=>{if(busy())return;const r=readerById(b.dataset.reader);if(!r)return;const changed=selectedReader?.id!==r.id;selectedReader=r;readerError='';state.readerId=r.id;if(changed)reset({keepQuestion:false});else render();root.querySelector('#reading')?.scrollIntoView();focus('[data-topic="'+state.theme+'"]')});
 const staticRoom=root.querySelector('#reader-test-static');if(staticRoom)staticRoom.onclick=()=>{if(!selectedReader||!privateKey||phase!=='preview-room')return;phase='ready';render();focus('.deck-card:not(:disabled)')};
 const storyArt=root.querySelector('[data-story-art]');
 if(storyArt){
  const fallback=()=>{if(storyArt.getAttribute('src')!=='/ritual/poster.webp')storyArt.src='/ritual/poster.webp'};
  storyArt.addEventListener('error',fallback,{once:true});if(storyArt.complete&&!storyArt.naturalWidth)fallback();
 }
 const pname=root.querySelector('#profile-name'),pbirth=root.querySelector('#profile-birth'),pclear=root.querySelector('#clear-profile');
 const updateProfile=()=>{if(busy()||phase==='ready')return;privateProfile={name:String(pname?.value||'').slice(0,50),birth:String(pbirth?.value||'')};profileError='';const msg=root.querySelector('#profile-error');if(msg){msg.hidden=true;msg.textContent=''}privateKey=null};
 if(pname)pname.oninput=updateProfile;if(pbirth)pbirth.oninput=updateProfile;
 if(pclear)pclear.onclick=()=>{if(busy())return;privateProfile={name:'',birth:''};privateKey=null;resultName='';profileError='';state.privateSymbol=null;
  if(!state.chosen.length){phase='pending';picked=[]}render();focus('#profile-name')};
 root.querySelector('#locale').onchange=e=>{if(busy())return;state.locale=e.target.value;sync();render();focus('#locale')};
 root.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{if(!busy()&&state.theme!==b.dataset.topic){reset({theme:b.dataset.topic});focus('[data-topic="'+state.theme+'"]')}});
 root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(!busy()&&state.mode!==b.dataset.mode){reset({mode:b.dataset.mode});focus('[data-mode="'+state.mode+'"]')}});
 const q=root.querySelector('#reading-question');if(q){q.oninput=e=>updateQuestion(e.target.value);q.onchange=()=>{}}
 const examplesButton=root.querySelector('#question-examples');if(examplesButton)examplesButton.onclick=()=>{if(!busy()&&!state.chosen.length){showExamples=!showExamples;render();focus('#question-examples')}};
 root.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{if(state.chosen.length)return;updateQuestion(examples()[Number(b.dataset.example)]);showExamples=false;render();focus('#reading-question')});
 const journal=root.querySelector('#practice-journal');if(journal)journal.oninput=e=>state.journal=String(e.target.value).slice(0,500);
 const start=root.querySelector('#start-ritual');if(start)start.onclick=()=>startRitual();
 const retry=root.querySelector('#retry-ritual');if(retry)retry.onclick=()=>startRitual();
 const staticButton=root.querySelector('#static-ritual');if(staticButton)staticButton.onclick=()=>{if(privateKey&&(phase==='error'||phase==='reduced')){phase='ready';render();focus('.deck-card:not(:disabled)')}};
 root.querySelector('#shuffle').onclick=()=>{if(!busy())startRitual(true)};
 root.querySelectorAll('.deck-card:not(:disabled)').forEach(b=>b.onclick=()=>{if(phase!=='ready'||flipping)return;let i=Number(b.dataset.index),max=countFor(state.mode);if(picked.includes(i))picked=picked.filter(x=>x!==i);else if(picked.length===max){if(max===1)picked=[i];else return}else picked.push(i);render();focus('[data-index="'+i+'"]')});
 const reveal=root.querySelector('#reveal');if(reveal)reveal.onclick=()=>{if(phase!=='ready'||flipping||picked.length!==countFor(state.mode))return;const deck=currentDeck();state.chosen=picked.map(i=>deck[i]);state.privateSymbol=symbolicNumber(privateProfile.birth);resultName=privateProfile.name.trim();flipping=true;sync();render();const token=++animation;setTimeout(()=>{if(token!==animation)return;flipping=false;render({focusResult:true});root.querySelector('#results')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})},matchMedia('(prefers-reduced-motion: reduce)').matches?0:600)};
 const save=root.querySelector('#save-reading');if(save)save.onclick=()=>{if(persist()){render();focus('#save-reading');setStatus(t()[11])}else setStatus('Storage unavailable')};
 const fav=root.querySelector('#favorite-reading');if(fav)fav.onclick=()=>{const oldFav=saves().some(x=>signature(x)===signature(state)&&x.favorite);if(persist(!oldFav)){render();focus('#favorite-reading');setStatus(cp()[oldFav?22:21])}};
 const share=root.querySelector('#share-reading');if(share)share.onclick=()=>{const safe=publicReadingState(state),url=urlFor(safe,location.href),text=safe.chosen.map(c=>{const card=readCard(c,safe.locale,Math.max(0,THEMES.indexOf(safe.theme)));return card.name+' · '+card.text}).join('\n');window.arcanaShare({title:'Arcana Day',text,url},old().share,old().copied,state.locale)};
 const download=root.querySelector('#download-reading');if(download)download.onclick=async()=>{download.disabled=true;try{const b=await resultImage();downloadBlob(b);const file=new File([b],'arcana-day-'+state.date+'.png',{type:'image/png'});if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:'Arcana Day'})}catch{}}setStatus(cp()[26])}catch{setStatus(t()[21])}finally{download.disabled=false}};
 const tomorrow=root.querySelector('#return-tomorrow');if(tomorrow)tomorrow.onclick=()=>{if(persist()&&write(returnKey,nextDay())){render();focus('#return-tomorrow');setStatus(cp()[25]+' · '+nextDay())}else setStatus('Storage unavailable')};
 const fresh=root.querySelector('#new-reading');if(fresh)fresh.onclick=()=>{reset({redraw:true,keepQuestion:false});root.querySelector('#reading')?.scrollIntoView()};
 root.querySelector('#clear-records').onclick=()=>{if(!busy()&&confirm(t()[12]+'?')&&write(saveKey,[])){compareIndex=null;render()}};
 root.querySelectorAll('[data-saved]').forEach(b=>b.onclick=()=>{if(busy())return;const s=saves()[Number(b.dataset.saved)];if(!s)return;state={...s,locale:state.locale};selectedReader=readerById(s.readerId);privateKey=null;resultName='';phase='ready';picked=[];compareIndex=null;sync();render({focusResult:true});root.querySelector('#results')?.scrollIntoView()});
 root.querySelectorAll('[data-favorite]').forEach(b=>b.onclick=()=>{if(busy())return;const rows=saves(),i=Number(b.dataset.favorite);if(rows[i]){rows[i].favorite=!rows[i].favorite;if(write(saveKey,rows)){render();focus('[data-favorite="'+i+'"]')}}});
 const compare=root.querySelector('#compare-select');if(compare)compare.onchange=e=>{compareIndex=e.target.value===''?null:Number(e.target.value);render();focus('#compare-select')}
}
render();
root.addEventListener('dragstart',e=>{if(e.target instanceof HTMLImageElement)e.preventDefault()});
root.addEventListener('contextmenu',e=>{if(e.target instanceof Element&&!e.target.closest('a,button,input,select,textarea,[contenteditable]'))e.preventDefault()});
