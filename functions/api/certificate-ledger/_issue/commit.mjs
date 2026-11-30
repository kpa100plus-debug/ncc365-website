import {issuedYear,nextExcellentNumber} from './numbering.mjs';
const prefix='ec-v1-';
const issuer='전국소비자클럽';
const certTitle='소비자선정 우수기업 인증서';
const validatedName=(input)=>{
  if(typeof input!=='string'||/[\p{C}<>]/u.test(input))throw Error('INVALID_RECIPIENT');
  const name=input.normalize('NFC').trim().replace(/\s+/gu,' ');
  if(!name||name.length>120)throw Error('INVALID_RECIPIENT');
  return name;
};
function toFields(data){
  return Object.fromEntries(Object.entries(data).map(([key,v])=>[key,typeof v==='boolean' ? {booleanValue:v} : {stringValue:v}]));
}
function create(name,record,timeFields){
  return {
    update:{name,fields:toFields(record)},
    currentDocument:{exists:false},
    updateTransforms:timeFields.map(fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'})),
  };
}
export function planAtomicExcellent({projectId,admin,resultOfRenderer,recipientName,issuedAt,requestId,ledgerIds,expectedAdminEmail}){
  if(!/^[a-z][a-z0-9-]{4,29}$/u.test(projectId || ''))throw Error('PROJECT_REQUIRED');
  if(!admin?.uid||!admin?.email||admin.disabled||!expectedAdminEmail||admin.email.toLowerCase()!==expectedAdminEmail.trim().toLowerCase())throw Error('ISSUER_ADMIN_REQUIRED');
  if(!/^[a-f0-9]{32}$/u.test(requestId||''))throw Error('REQUEST_ID_REQUIRED');
  const year=issuedYear(issuedAt);
  const name=validatedName(recipientName);
  const number=nextExcellentNumber(issuedAt,ledgerIds);
  if(number.slice(7,11)!==year)throw Error('NUMBER_YEAR_MISMATCH');
  // Must be created from a private, approved renderer in a server coordinator, NOT HTTP request fields.
  if(!resultOfRenderer?.version || resultOfRenderer.certificateNumber!==number ||
     resultOfRenderer.recipientName!==name || resultOfRenderer.issuedAt!==issuedAt ||
     !/^[a-f0-9]{64}$/u.test(resultOfRenderer.outputSha256 || ''))throw Error('VERIFIED_PRIVATE_RENDER_REQUIRED');
  const db='projects/'+projectId+'/databases/(default)';
  const base=db+'/documents/';
  const certificate={
    certificateNumber:number, certificateType:'excellent_company', title:certTitle, recipientName:name,
    representativeName:'', selectionNumber:'', category:'', region:'', evaluationGroup:'',
    issuedAt, validUntil:'', issuer, imageUrl:'', status:'active', public:false,
  };
  const log={certificateNumber:number,eventType:'created',status:'active',public:false,actorEmail:admin.email};
  return {db,number,logId:prefix+requestId,writes:[
    create(base+'certificates/'+number,certificate,['createdAt','updatedAt']),
    create(base+'certificateLogs/'+prefix+requestId,log,['createdAt']),
  ]};
}
// Not registered as a Pages handler. Trusted coordinator must provide an authenticated read+render,
// handle reparsing concurrent candidates, and reread the same replay log before retrying a commit.
export async function commitAtomicExcellent(plan,{fetchImpl,idToken}) {
  if(typeof fetchImpl!=='function'||typeof idToken!=='string'||!idToken)throw Error('AUTH_TRANSPORT_REQUIRED');
  const response=await fetchImpl('https://firestore.googleapis.com/v1/'+plan.db+'/documents:commit',{
    method:'POST',headers:{authorization:'Bearer '+idToken,'content-type':'application/json'},
    body:JSON.stringify({writes:plan.writes}),
  });
  if(!response.ok){
    const body=await response.json().catch(()=>({}));
    if(['ALREADY_EXISTS','ABORTED','FAILED_PRECONDITION'].includes(body.error?.status)) throw Error('RECHECK_LEDGER_AND_REPLAY');
    throw Error('COMMIT_NOT_CONFIRMED');
  }
  const data=await response.json();
  if(!data?.commitTime||data?.writeResults?.length!==2)throw Error('COMMIT_NOT_CONFIRMED_REPLAY_LOOKUP_REQUIRED');
  return {certificateNumber:plan.number,logId:plan.logId,committedAt:data.commitTime};
}
