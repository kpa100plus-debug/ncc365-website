import {nextExcellentNumber} from './numbering.mjs';
export function createIssuanceCoordinator(deps){
 return async function issue(input,context){
  const actor=await deps.authenticate(context);
  if(!actor?.uid||actor.emailVerified!==true||actor.disabled||actor.isIssuer!==true)throw Error('ISSUER_REQUIRED');
  if(!input||typeof input.recipientName!=='string'||typeof input.issuedAt!=='string'||typeof input.expectedNumber!=='string'||Object.keys(input).some(k=>!['recipientName','issuedAt','expectedNumber'].includes(k)))throw Error('INVALID_ISSUANCE_REQUEST');
  const recipient=input.recipientName.normalize('NFC').trim().replace(/\s+/gu,' ');
  if(!recipient||Array.from(recipient).length>120||/[\p{C}<>]/u.test(recipient))throw Error('INVALID_RECIPIENT');
  const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(['excellent-company-v1',recipient,input.issuedAt])))),n=>n.toString(16).padStart(2,'0')).join('');
  const same=r=>r?.fingerprint===fingerprint&&r.recipientName===recipient&&r.issuedAt===input.issuedAt&&r.public===false;
  const replay=await deps.getReceipt(fingerprint,actor);
  if(replay){if(!same(replay))throw Error('RECEIPT_MISMATCH');return replay;}
  const ledger=await deps.readConfirmedLedger(actor,input.issuedAt);
  if(!ledger?.complete||!Array.isArray(ledger.ids))throw Error('LEDGER_NOT_CONFIRMED');
  const number=nextExcellentNumber(input.issuedAt,ledger.ids);
  if(number!==input.expectedNumber)throw Error('REVIEW_NEW_NUMBER');
  const render=await deps.renderFinal({certificateNumber:number,recipientName:recipient,issuedAt:input.issuedAt,fingerprint},actor);
  if(!render?.storedPrivate||render.certificateNumber!==number||render.recipientName!==recipient||render.issuedAt!==input.issuedAt||!/^[a-f0-9]{64}$/.test(render.outputSha256??''))throw Error('PRIVATE_RENDER_NOT_CONFIRMED');
  const proposed={fingerprint,certificateNumber:number,recipientName:recipient,issuedAt:input.issuedAt,outputSha256:render.outputSha256,public:false};
  // Production adapter contract: atomically create number, fingerprint/receipt and audit log, never update.
  try{
   const saved=await deps.commitCreateOnly(proposed,actor);
   if(!same(saved)||saved.certificateNumber!==number||saved.outputSha256!==render.outputSha256)throw Error('COMMIT_NOT_CONFIRMED');
   return saved;
  } catch(error){
   const replay=await deps.getReceipt(fingerprint,actor);
   if(same(replay))return replay;
   throw error;
  }
 };
}

