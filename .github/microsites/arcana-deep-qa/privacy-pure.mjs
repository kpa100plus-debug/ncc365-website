import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const load=f=>import(pathToFileURL(path.join(path.resolve(process.argv[2]),'deck-v2',f)).href);const E=await load('engine-deep.mjs');const {makeReading}=await load('deep-reading.mjs');
const base='https://arcana-day.pages.dev/?question=STAGED_PRIVATE_TEXT&focus=compare&aspect=health&detail=pay&journal=SECRET#reading';
const allowed=['lang','mode','theme','date','seed','cards','deck'];
const privateQuestions=[
 ['약을 복용 중단해도 되나요? PRIVATE_HEALTH','health'],
 ['주식 투자 레버리지 대출이 가능할까요? PRIVATE_FINANCE','investment'],
 ['법률 소송에서 이길까요? PRIVATE_LEGAL','legal'],
 ['이직 연봉을 비교해 볼까요? PRIVATE_PAY','work']
];
let counts=0;
for(const locale of ['ko','en','ja','ar','th','fr','de','es','pt','id','ms','hi','bn','ur','vi','zh','tr','ru'])for(const mode of E.MODES)for(const theme of E.THEMES)for(const [question,aspect] of privateQuestions){
 const chosen=E.countFor(mode)===3?[{id:2,reversed:false},{id:77,reversed:true},{id:4,reversed:false}]:[{id:77,reversed:true}];
 const saved=E.normalizeSaved({locale,mode,theme,deck:'full',date:'2026-12-31',seed:'synthetic1',chosen,question,journal:'PRIVATE_JOURNAL',favorite:true});
 assert.equal(saved.aspect,aspect);assert.equal(saved.question,question);assert.equal(saved.journal,'PRIVATE_JOURNAL');
 const exported=E.publicReadingState(saved);assert.deepEqual(Object.keys(exported).sort(),['chosen','date','deck','locale','mode','seed','theme']);
 const link=E.urlFor(saved,base),p=new URL(link);assert([...p.searchParams.keys()].every(x=>allowed.includes(x)));
 assert(!/PRIVATE_|focus=|aspect=|detail=|journal=|question=|intent=/i.test(decodeURIComponent(link)));
 const recv=E.parse(link,locale);assert.deepEqual(recv.chosen,chosen);assert.equal(recv.mode,mode);assert.equal(recv.theme,theme);assert.equal(recv.date,saved.date);assert.equal(recv.seed,saved.seed);assert.equal(recv.locale,locale);assert.equal(recv.question,'');assert.equal(recv.intent,'general');assert.equal(recv.aspect,'general');assert.equal(recv.detail,'general');
 assert.deepEqual(E.urlFor(saved,base),E.urlFor({...saved,question:'Different PRIVATE',intent:'start',aspect:'general',detail:'manager'},base));
 const r=makeReading(saved);assert.equal(r.aspect,aspect);assert(makeReading(recv).aspect==='general');
 counts++;
}
const oldLink='https://arcana-day.pages.dev/?lang=ko&mode=deep&theme=career&deck=full&date=2026-12-31&seed=old&cards=2u.77r.4u&focus=boundary&aspect=health&detail=pay#reading';
const old=E.parse(oldLink,'ko');assert.equal(old.intent,'general');assert.equal(old.aspect,'general');assert.equal(old.detail,'general');assert.equal(old.chosen.length,3);
const safe=E.urlFor(old,oldLink);assert(!/[?&](focus|aspect|detail)=/.test(safe));assert.deepEqual(E.parse(safe,'ko').chosen,old.chosen);
console.log(JSON.stringify({pass:true,contexts:counts,legacyPublicInboundPreserved:true,legacyPrivateClassesNeutralized:true,shareProjectionAllowlist:true,privateLocalRecordPreserved:true,sanitizedOldLink:true},null,2));
const P=await load('profile-private.mjs');
assert(P.validName('가'));assert(P.validName('TEST_NICK'));assert(!P.validName('  '));assert(!P.validName('x\n'));
assert(P.validBirth('2000-02-29','2026-12-31'));for(const x of ['2001-02-29','2027-01-01','1899-12-31','2000-13-01',''])assert(!P.validBirth(x,'2026-12-31'));
const identity={name:'PRIVATE_NAME',birth:'1988-02-29'},pubseed='abc123',salt='PRIVATE_SALT_A';
const a=P.privateDrawSeed(identity,pubseed,salt),b=P.privateDrawSeed({...identity,name:'OTHER'},pubseed,salt),c=P.privateDrawSeed({...identity,birth:'1988-03-01'},pubseed,salt);
assert.notEqual(a,b);assert.notEqual(a,c);assert.notEqual(a,pubseed);assert.equal(a,P.privateDrawSeed(identity,pubseed,salt));
assert.notEqual(a,P.privateDrawSeed(identity,pubseed,'PRIVATE_SALT_B'));
assert.equal(P.symbolicNumber(identity.birth),3); // 1+9+8+8+0+2+2+9=39 -> 3
let count=0;for(const l of ['ko','en','ja','ar','th','fr','de','es','pt','id','ms','hi','bn','ur','vi','zh','tr','ru']){
 assert.equal(P.profileCopy(l).length,13);for(let i=1;i<=9;i++){assert(P.symbolPrompt(i,l));count++}
 assert.equal(new Set(Array.from({length:9},(_,i)=>P.symbolPrompt(i+1,l))).size,9);
}
const identityState=E.normalizeSaved({locale:'ko',mode:'daily',theme:'self',deck:'full',date:'2026-12-31',seed:pubseed,chosen:[{id:77,reversed:true}],name:identity.name,birth:identity.birth,privateProfile:identity,privateSymbol:P.symbolicNumber(identity.birth)});
assert(!JSON.stringify(identityState).includes(identity.name));assert(!JSON.stringify(identityState).includes(identity.birth));assert.equal(identityState.privateSymbol,3);
const link=E.urlFor(identityState,base);assert(!link.includes(identity.name)&&!link.includes(identity.birth)&&!link.includes(a));assert(!JSON.stringify(E.publicReadingState(identityState)).includes('privateSymbol'));
console.log(JSON.stringify({profileValidation:true,localeSymbolPrompts:count,privateSaltAndIdentityAffectDeck:true,fullIdentifiersExcludedFromRecord:true,legacyResultNoIdentityRequired:true},null,2));
