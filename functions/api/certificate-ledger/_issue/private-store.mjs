const cert=n=>/^NCC-EC-20\d{2}-\d{4}$/.test(n);
const digest=s=>/^[a-f0-9]{64}$/.test(s);
const pngHash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
const assetKey=(n,f)=>{
 if(!cert(n)||!digest(f))throw Error('BAD_PRIVATE_KEY');
 return 'excellent-company/issued-v1/'+n+'/'+f+'.webp';
};
export function makePrivateArtifactStore(kv){
 if(!kv?.getWithMetadata||!kv?.put)throw Error('PRIVATE_ARTIFACT_STORE_NOT_READY');
 async function fetchIssued(n,f){
  const {value,metadata:p}=await kv.getWithMetadata(assetKey(n,f),{type:'arrayBuffer'});
  if(!value)return null;
  if(!p||p.fingerprint!==f||p.certificateNumber!==n||!digest(p.outputSha256)||p.outputSha256!==await pngHash(value))throw Error('PRIVATE_ARTIFACT_CORRUPT');
  return {p,value};
 }
 async function persistPrivate(p,png,actor){
  if(actor?.isIssuer!==true||actor.emailVerified!==true||!actor.uid)throw Error('ISSUER_REQUIRED');
  if(!digest(p.outputSha256)||p.outputSha256!==await pngHash(png)||!(png instanceof Uint8Array)||png.byteLength>6000000)throw Error('RENDER_CORRUPT');
  const key=assetKey(p.certificateNumber,p.fingerprint);
  const exists=await fetchIssued(p.certificateNumber,p.fingerprint);
  if(exists&&exists.p.outputSha256!==p.outputSha256)throw Error('PRIVATE_ARTIFACT_COLLISION');
  if(!exists)await kv.put(key,png.buffer.slice(png.byteOffset,png.byteOffset+png.byteLength),{metadata:p});
  const stored=await fetchIssued(p.certificateNumber,p.fingerprint);
  if(!stored||stored.p.outputSha256!==p.outputSha256)throw Error('PRIVATE_ARTIFACT_WRITE_NOT_CONFIRMED');
  return {storedPrivate:true,outputSha256:p.outputSha256};
 }
 return {fetchIssued,readPrivateReceipt:async(n,f)=>(await fetchIssued(n,f))?.p??null,persistPrivate};
}
