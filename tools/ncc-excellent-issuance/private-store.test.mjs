import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {makePrivateArtifactStore} from './private-store.mjs';
import {packageAssets,openPrivateAssets} from './asset-archive.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
test('reopen private package only with authentic server preview bytes and exact package digest',async()=>{
 const preview=new Uint8Array([4,3,2,1]),a=new Uint8Array([3,3,9]),b=new Uint8Array([1]),c=new Uint8Array([22]);
 const sealed=await packageAssets(preview,[a,b,c]);
 const read=await openPrivateAssets(preview,sealed.buffer,hash(sealed),hash(c));
 assert.deepEqual(read.template,a);assert.deepEqual(read.seal,b);assert.deepEqual(read.fontData,c);
 await assert.rejects(openPrivateAssets(preview,sealed.buffer,'f'.repeat(64),hash(c)),/PRIVATE_PACKAGE_UNVERIFIED/);
 await assert.rejects(openPrivateAssets(new Uint8Array([1,3,6]),sealed.buffer,hash(sealed),hash(c)));
});
test('private artifact round-trip, repeat and corrupted read',async()=>{
 const m=new Map(),kv={put:async(k,value,{metadata})=>m.set(k,{value,metadata}),getWithMetadata:async k=>m.get(k)??{value:null}};
 const s=makePrivateArtifactStore(kv),png=new Uint8Array([12,0,1,2]),p={fingerprint:'e'.repeat(64),certificateNumber:'NCC-EC-2026-0001',outputSha256:hash(png)};
 const a={uid:'a',isIssuer:true,emailVerified:true};
 assert.equal((await s.persistPrivate(p,png,a)).storedPrivate,true);
 assert.deepEqual(await s.readPrivateReceipt(p.certificateNumber,p.fingerprint),p);
 await s.persistPrivate(p,png,a);assert.equal(m.size,1);
 const k=m.keys().next().value;m.set(k,{...m.get(k),value:new Uint8Array([89]).buffer});
 await assert.rejects(s.readPrivateReceipt(p.certificateNumber,p.fingerprint),/PRIVATE_ARTIFACT_CORRUPT/);
});
