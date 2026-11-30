import {test} from 'node:test';import assert from 'node:assert/strict';import {createIssuanceCoordinator} from './issuance-coordinator.mjs';
const input={recipientName:'TONEEDUS 지금봄',issuedAt:'2026-12-01',expectedNumber:'NCC-EC-2026-0001'};
const actor={uid:'in-memory-test',emailVerified:true,isIssuer:true};
function harness(){const receipts=new Map(),used=new Set();const meter={read:0,render:0,write:0};const deps={
 authenticate:async c=>c,getReceipt:async k=>receipts.get(k),
 readConfirmedLedger:async()=>{meter.read++;return {complete:true,ids:[...used]};},
 renderFinal:async f=>{meter.render++;return {...f,storedPrivate:true,outputSha256:'a'.repeat(64)};},
 commitCreateOnly:async r=>{meter.write++;if(used.has(r.certificateNumber)||receipts.has(r.fingerprint))throw Error('CONFLICT');used.add(r.certificateNumber);receipts.set(r.fingerprint,r);return r;}
 };return {receipts,used,meter,deps};}
test('owner only, stale candidate does not render or write',async()=>{const {meter,deps}=harness(),issue=createIssuanceCoordinator(deps);await assert.rejects(issue(input,{...actor,isIssuer:false}),/ISSUER_REQUIRED/);await assert.rejects(issue({...input,expectedNumber:'NCC-EC-2026-0009'},actor),/REVIEW_NEW_NUMBER/);assert.deepEqual(meter,{read:1,render:0,write:0});});
test('same subject/date replays after confirmed issue and avoids second write',async()=>{const {meter,deps}=harness(),issue=createIssuanceCoordinator(deps);const r=await issue(input,actor);assert.equal(r.certificateNumber,input.expectedNumber);assert.equal(r.public,false);assert.deepEqual(await issue({...input,recipientName:'  TONEEDUS  지금봄 '},actor),r);assert.equal(meter.write,1);});
test('no commit without privately stored matching render and digest',async()=>{const {meter,deps}=harness();deps.renderFinal=async f=>({...f,storedPrivate:false});await assert.rejects(createIssuanceCoordinator(deps)(input,actor),/PRIVATE_RENDER_NOT_CONFIRMED/);assert.equal(meter.write,0);});
test('two distinct recipients cannot obtain same number during race',async()=>{const {used,deps}=harness(),issue=createIssuanceCoordinator(deps);const r=await Promise.allSettled([issue(input,actor),issue({...input,recipientName:'격리 테스트 기업'},actor)]);assert.equal(r.filter(x=>x.status==='fulfilled').length,1);assert.equal(used.size,1);});
test('recover acknowledgement loss by exact matching durable receipt',async()=>{const {deps,meter}=harness();const save=deps.commitCreateOnly;deps.commitCreateOnly=async r=>{await save(r);throw Error('disconnected')};const result=await createIssuanceCoordinator(deps)(input,actor);assert.equal(result.certificateNumber,input.expectedNumber);assert.equal(meter.write,1);});

