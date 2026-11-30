import test from 'node:test';import assert from 'node:assert/strict';
import {makeLedgerStore} from './firestore-store.mjs';
const a={uid:'owner',email:'owner@example.test',idToken:'synthetic',emailVerified:true,isIssuer:true};
const fingerprint='c'.repeat(64),outputSha256='d'.repeat(64),certificateNumber='NCC-EC-2026-0001',recipientName='검수 기업',issuedAt='2026-12-01';
const draft={fingerprint,outputSha256,certificateNumber,recipientName,issuedAt,public:false};
const proof={...draft,version:'test-fixture'};
const reply=d=>Response.json(d);
const doc=(id,fields)=>({name:'projects/a-project/whatever/'+id,fields:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,{stringValue:v}]))});
const make=(fetchImpl,readPrivateReceipt=async()=>proof)=>makeLedgerStore({projectId:'ncc-fixture',issuerEmail:a.email,fetchImpl,readPrivateReceipt});
test('real REST schema maps deploy allowlist, uses verified token and creates cert+receipt atomically',async()=>{
 let writes;
 const x=make(async(u,opts)=>{assert.equal(opts.headers.authorization,'Bearer synthetic');
  if(u.includes(':commit')){writes=JSON.parse(opts.body).writes;return reply({commitTime:'fixture',writeResults:[{},{}]});}
  return reply({documents:[]});
 });
 assert.equal((await x.commitCreateOnly(draft,a)).certificateNumber,certificateNumber);
 assert.equal(writes.length,2);assert(writes.every(w=>w.currentDocument.exists===false));
 assert.equal(writes[0].update.fields.public.booleanValue,false);
 assert.equal(writes[0].update.fields.issuer.stringValue,'전국소비자클럽 소비자선정위원회');
 assert.match(writes[1].update.name,/certificateLogs\/ec-v1-c{32}$/);
});
test('no mutation after missing private artifact, newer occupied candidate, or unverified actor',async()=>{
 let posts=0;
 const look=async(url,opts)=>{if(opts.method==='POST')posts++;return reply({documents:[doc(certificateNumber,{certificateNumber})]});};
 await assert.rejects(make(look).commitCreateOnly(draft,a),/REVIEW_NEW_NUMBER/);
 await assert.rejects(make(look,async()=>({})).commitCreateOnly(draft,a),/PRIVATE_ARTIFACT_MISSING/);
 await assert.rejects(make(look).commitCreateOnly(draft,{...a,isIssuer:false}),/ISSUER_REQUIRED/);
 assert.equal(posts,0);
});
test('ledger pagination confirms all records, never repeats page tokens',async()=>{
 let pages=0;const x=make(async()=>{pages++;return reply({documents:[],nextPageToken:'abc'});});
 await assert.rejects(x.readConfirmedLedger(a,issuedAt),/LEDGER_INCOMPLETE/);assert.equal(pages,2);
});
test('durable receipt reads record and proof, never treats unknown audit as issued',async()=>{
 const x=make(async(url)=>url.includes('certificateLogs')?reply(doc('audit',{eventType:'created',certificateNumber})):reply(doc(certificateNumber,{certificateNumber,certificateType:'excellent_company',recipientName,issuedAt})));
 const found=await x.getReceipt(fingerprint,a);assert.equal(found.certificateNumber,certificateNumber);
 const absent=make(async()=>new Response(null,{status:404}));
 assert.equal(await absent.getReceipt(fingerprint,a),null);
});
