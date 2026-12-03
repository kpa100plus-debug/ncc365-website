import {planAtomicExcellent,commitAtomicExcellent} from './commit.mjs';
import {nextExcellentNumber} from './numbering.mjs';
const decode=doc=>Object.fromEntries(Object.entries(doc?.fields??{}).map(([k,v])=>[k,v.stringValue??v.booleanValue??v.timestampValue]));
const logId=f=>'ec-v1-'+f.slice(0,32);
const isNum=n=>/^NCC-EC-20\d{2}-\d{4}$/.test(n);
const isHash=f=>/^[a-f0-9]{64}$/.test(f??'');
export function makeLedgerStore({projectId,issuerEmail,fetchImpl=fetch,readPrivateReceipt}){
 if(!/^[a-z][a-z0-9-]{4,29}$/.test(projectId||'')||!issuerEmail||typeof readPrivateReceipt!=='function')throw Error('LEDGER_NOT_CONFIGURED');
 const base='https://firestore.googleapis.com/v1/projects/'+projectId+'/databases/(default)/documents/';
 function assertActor(a){if(!a?.uid||a.isIssuer!==true||a.emailVerified!==true||a.disabled||a.email.toLowerCase()!==issuerEmail.toLowerCase()||!a.idToken)throw Error('ISSUER_REQUIRED');}
 async function read(path,a,maybeMissing=false){
  assertActor(a);
  const r=await fetchImpl(base+path,{method:'GET',cache:'no-store',headers:{authorization:'Bearer '+a.idToken}});
  if(r.status===404&&maybeMissing)return null;
  if(!r.ok)throw Error('LEDGER_READ_FAILED');
  return r.json();
 }
 async function readConfirmedLedger(a,issuedAt){
  const ids=new Set(),tokens=new Set();
  let next='',pages=0;
  do{
   if(++pages>80||tokens.has(next))throw Error('LEDGER_INCOMPLETE');
   tokens.add(next);
   const p=await read('certificates?pageSize=250&mask.fieldPaths=certificateNumber'+(next?'&pageToken='+encodeURIComponent(next):''),a);
   for(const doc of p.documents??[]){
    const id=doc.name?.split('/').at(-1),n=decode(doc).certificateNumber;
    if(!id||!n)throw Error('INVALID_LEDGER_RECORD');
    ids.add(id);ids.add(n);
   }
   next=p.nextPageToken||'';
  }while(next);
  return {complete:true,ids:[...ids]};
 }
 async function getReceipt(f,a){
  if(!isHash(f))throw Error('INVALID_FINGERPRINT');
  const audit=await read('certificateLogs/'+logId(f),a,true);
  if(!audit)return null;
  const row=decode(audit),n=row.certificateNumber;
  if(row.eventType!=='created'||!isNum(n))throw Error('AUDIT_INVALID');
  const cert=decode(await read('certificates/'+n,a));
  if(cert.certificateType!=='excellent_company'||cert.certificateNumber!==n)throw Error('CERTIFICATE_INVALID');
  const asset=await readPrivateReceipt(n,f);
  if(asset?.fingerprint!==f||asset.certificateNumber!==n||asset.recipientName!==cert.recipientName||asset.issuedAt!==cert.issuedAt||!isHash(asset.outputSha256))throw Error('PRIVATE_ARTIFACT_MISSING');
  return {...asset,public:false};
 }
 async function commitCreateOnly(p,a){
  assertActor(a);
  if(p.public!==false||!isHash(p.fingerprint)||!isNum(p.certificateNumber))throw Error('INVALID_COMMIT');
  const ledger=await readConfirmedLedger(a,p.issuedAt);
  const artifact=await readPrivateReceipt(p.certificateNumber,p.fingerprint);
  const verified=artifact?.fingerprint===p.fingerprint&&artifact?.certificateNumber===p.certificateNumber&&artifact.recipientName===p.recipientName&&artifact.issuedAt===p.issuedAt&&artifact.outputSha256===p.outputSha256;
  if(!verified)throw Error('PRIVATE_ARTIFACT_MISSING');
  if(nextExcellentNumber(p.issuedAt,ledger.ids)!==p.certificateNumber)throw Error("REVIEW_NEW_NUMBER");
  const plan=planAtomicExcellent({projectId,admin:a,resultOfRenderer:artifact,recipientName:p.recipientName,issuedAt:p.issuedAt,requestId:p.fingerprint.slice(0,32),ledgerIds:ledger.ids,expectedAdminEmail:issuerEmail});
  if(plan.number!==p.certificateNumber)throw Error('REVIEW_NEW_NUMBER');
  plan.writes[0].update.fields.issuer.stringValue='전국소비자클럽 소비자선정위원회';
  await commitAtomicExcellent(plan,{fetchImpl,idToken:a.idToken});
  return p;
 }
 return {readConfirmedLedger,getReceipt,commitCreateOnly};
}
