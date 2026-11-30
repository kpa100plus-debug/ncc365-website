// Transport only. Intentionally not registered until the private renderer and
// artifact store are bound and the end-to-end deployment can be verified.
import {createIssuanceCoordinator} from './issuance-coordinator.mjs';
const adminHosts=new Set(['ncc365-website.pages.dev','ncc365.com','www.ncc365.com']);
const headers={'cache-control':'private, no-store, max-age=0','x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow','vary':'Authorization'};
const status=(code,s)=>Response.json({code},{status:s,headers});
const known={ISSUER_REQUIRED:403,LOGIN_REQUIRED:401,LOGIN_UNVERIFIED:401,INVALID_ISSUANCE_REQUEST:400,INVALID_RECIPIENT:400,INVALID_ISSUE_DATE:400,REVIEW_NEW_NUMBER:409,RECHECK_LEDGER_AND_REPLAY:409};
const tokenFrom=r=>r.headers.get('authorization')?.match(/^Bearer ([\w.-]{30,8192})$/u)?.[1];
export function makeIssuerAuthentication({expectedAdminEmail,apiKey,fetchImpl=fetch}){
 if(!expectedAdminEmail||!apiKey)throw Error('AUTH_NOT_CONFIGURED');
 return async request=>{
  const idToken=tokenFrom(request);
  if(!idToken)throw Error('LOGIN_REQUIRED');
  const r=await fetchImpl('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(apiKey),{
   method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idToken})
  });
  if(!r.ok)throw Error(r.status>=500?'AUTH_UNAVAILABLE':'LOGIN_UNVERIFIED');
  const user=(await r.json()).users?.[0];
  if(!user?.localId||user.disabled||user.emailVerified!==true||user.email?.toLowerCase()!==expectedAdminEmail.trim().toLowerCase())throw Error('ISSUER_REQUIRED');
  return {uid:user.localId,email:user.email,emailVerified:true,disabled:false,isIssuer:true,idToken};
 };
}
async function jsonUnderLimit(req){
 if(!req.body||Number(req.headers.get('content-length'))>2048)throw Error('INVALID_ISSUANCE_REQUEST');
 const chunks=new Uint8Array(2048); let count=0;
 const reader=req.body.getReader();
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(chunks.slice(0,count)));
   if(count+value.byteLength>chunks.byteLength){await reader.cancel();throw Error('INVALID_ISSUANCE_REQUEST');}
   chunks.set(value,count);count+=value.byteLength;
  }
 }catch{throw Error('INVALID_ISSUANCE_REQUEST');}
 finally{reader.releaseLock();}
}
export function createIssueEndpoint(deps){
 const issue=createIssuanceCoordinator({...deps,authenticate:async a=>a});
 return async req=>{
  if(req.method!=='POST')return status('METHOD_DENIED',405);
  const url=new URL(req.url);
  if(url.protocol!=='https:'||!adminHosts.has(url.host)||url.search||req.headers.get('origin')!==url.origin||req.headers.get('sec-fetch-site')==='cross-site')return status('ORIGIN_DENIED',403);
  if(req.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return status('JSON_REQUIRED',415);
  try{
   const actor=await deps.authenticate(req);
   const input=await jsonUnderLimit(req);
   const record=await issue(input,actor);
   return Response.json({certificateNumber:record.certificateNumber,public:false},{headers});
  }catch(e){
   const code=e?.message;
   if(!Object.hasOwn(known,code))return status('ISSUANCE_NOT_CONFIRMED',503);
   return status(code,known[code]);
  }
 };
}
