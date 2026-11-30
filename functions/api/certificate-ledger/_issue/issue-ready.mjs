import {makeIssuerAuthentication,createIssueEndpoint} from './endpoint.mjs';
import {makeLedgerStore} from './firestore-store.mjs';
import {makePrivateArtifactStore} from './private-store.mjs';
import {nextExcellentNumber} from './numbering.mjs';
import {wrapped,digest} from './wrapped-material.mjs';
const same=(x,y)=>x?.certificateNumber===y?.certificateNumber&&x?.recipientName===y?.recipientName&&x?.issuedAt===y?.issuedAt;
const ready=Object.freeze({certificateNumber:'NCC-EC-2026-1501',recipientName:'지금봄 TONEEDUS',issuedAt:'2026-12-01'});
const label='NCC official issued-design TONEEDUS 2026-1501';
const previewKey='excellent-company/stamped-preview-base-20261201-v1.png';
const te=new TextEncoder();
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
const hosts=new Set(['ncc365-website.pages.dev','ncc365.com','www.ncc365.com']);
const headers={'cache-control':'private, no-store, max-age=0','vary':'Authorization','x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow'};
const respond=(json,status=200)=>Response.json(json,{headers,status});
const fingerprint=()=>sha(te.encode(JSON.stringify(['excellent-company-v1',ready.recipientName,ready.issuedAt])));
async function renderOnce(kv){
 const preview=await kv.get(previewKey,'arrayBuffer');
 if(!preview||await sha(preview)!=='8e2c9a24b1d619409a8ec9d9d9de5c8dd939589fd44fdc404f6260585ae73b21')throw Error('PRIVATE_ARTIFACT_SOURCE_UNAVAILABLE');
 const raw=new Uint8Array(preview);raw.reverse();
 const seed=await crypto.subtle.digest('SHA-256',raw);
 const material=await crypto.subtle.importKey('raw',seed,'HKDF',false,['deriveKey']);
 const payload=Uint8Array.from(atob(wrapped),c=>c.charCodeAt(0)),iv=payload.slice(0,12),info=te.encode(label);
 const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:iv,info},material,{name:'AES-GCM',length:256},false,['decrypt']);
 const out=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:info},key,payload.slice(12)));
 if(await sha(out)!==digest||out[0]!==82||out[8]!==87)throw Error('ARTIFACT_UNVERIFIED');
 return out;
}
export function makeLiveIssueHandler(fetchImpl=fetch){
 return async function handle({request,env}){
  const u=new URL(request.url),mode=u.searchParams.get('mode');
  if(u.protocol!=='https:'||!hosts.has(u.host)||request.headers.get('sec-fetch-site')==='cross-site')return respond({code:'ORIGIN_DENIED'},403);
  if(request.method!=='GET'&&request.method!=='POST')return respond({code:'METHOD_DENIED'},405);
  if(!env?.ADMIN_EMAIL||!env?.FIREBASE_API_KEY)return respond({code:'ISSUANCE_NOT_CONFIGURED'},503);
  let stage='account';
  try{
   const auth=makeIssuerAuthentication({expectedAdminEmail:env.ADMIN_EMAIL,apiKey:env.FIREBASE_API_KEY,fetchImpl});
   const actor=await auth(request);
   stage='private_storage';
   const kv=env.NCC_CERT_PRIVATE_ASSETS,store=makePrivateArtifactStore(kv);
   const ledger=makeLedgerStore({projectId:'ncc-member',issuerEmail:env.ADMIN_EMAIL,fetchImpl,readPrivateReceipt:store.readPrivateReceipt});
   if(request.method==='GET'){
    if(![null,'download'].includes(mode))return respond({code:'BAD_MODE'},400);
    stage='saved_ledger';
    const f=await fingerprint(),receipt=await ledger.getReceipt(f,actor);
    if(mode==='download'){
     if(!same(ready,receipt))return respond({code:'NOT_ISSUED'},404);
     const rendered=await store.fetchIssued(receipt.certificateNumber,f);
     if(!rendered)return respond({code:'FILE_NOT_FOUND'},503);
     return new Response(rendered.value,{headers:{...headers,'content-type':'image/webp','content-disposition':'attachment; filename="NCC-EC-2026-1501.webp"'}});
    }
    if(same(ready,receipt))return respond({state:'issued',...ready});
    stage='next_number';
    const {ids}=await ledger.readConfirmedLedger(actor,ready.issuedAt);
    if(nextExcellentNumber(ready.issuedAt,ids)!==ready.certificateNumber)return respond({state:'number_conflict'},409);
    stage='document';
    await renderOnce(kv);
    return respond({state:'ready',...ready});
   }
   const issue=createIssueEndpoint({...ledger,authenticate:async()=>actor,renderFinal:async(fields,a)=>{
    if(!same(ready,fields)||fields.fingerprint!==await fingerprint())throw Error('OTHER_DOCUMENT_NOT_PREPARED');
    const bytes=await renderOnce(kv),proof={...fields,version:'ncc-plum-2026-1501-v1',outputSha256:digest};
    await store.persistPrivate(proof,bytes,a);
    return {...proof,storedPrivate:true};
   }});
   return issue(request);
  }catch(e){
   const code=e?.message;
   if(code==='LOGIN_REQUIRED'||code==='LOGIN_UNVERIFIED')return respond({code},401);
   if(code==='ISSUER_REQUIRED')return respond({code},403);
   if(code==='LEDGER_READ_FAILED')return respond({code:'LEDGER_UNAVAILABLE'},503);
   return respond({code:'ISSUANCE_NOT_READY',stage},503);
  }
 };
}
