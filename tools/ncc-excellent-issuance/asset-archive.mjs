const binding='NCC official sealed renderer assets v1';
const te=new TextEncoder();
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
async function deriveKey(preview,nonce,usage){
 const seed=await crypto.subtle.digest('SHA-256',new Uint8Array(preview).slice().reverse());
 const material=await crypto.subtle.importKey('raw',seed,'HKDF',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:nonce,info:te.encode(binding)},material,{name:'AES-GCM',length:256},false,[usage]);
}
const put=(b)=>new Uint8Array(b.buffer,b.byteOffset,b.byteLength);
export async function packageAssets(preview,assets){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const lens=assets.map(x=>x.length),plain=new Uint8Array(12+lens.reduce((a,b)=>a+b,0)),v=new DataView(plain.buffer);let at=12;
 for(let i=0;i<3;i++){v.setUint32(i*4,lens[i]);plain.set(assets[i],at);at+=lens[i];}
 const key=await deriveKey(preview,iv,'encrypt');
 const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(binding)},key,plain));
 const out=new Uint8Array(12+data.length);out.set(iv);out.set(data,12);plain.fill(0);
 return out;
}
export async function openPrivateAssets(preview,blob,expectedArchiveHash,expectedFontHash){
 if(!(blob instanceof ArrayBuffer)||blob.byteLength>14000000||await digest(blob)!==expectedArchiveHash)throw Error('PRIVATE_PACKAGE_UNVERIFIED');
 const bytes=new Uint8Array(blob),iv=bytes.slice(0,12),key=await deriveKey(preview,iv,'decrypt');
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:te.encode(binding)},key,bytes.slice(12));
 const v=new DataView(plain),tl=v.getUint32(0),sl=v.getUint32(4),fl=v.getUint32(8);
 if(!tl||!sl||!fl||12+tl+sl+fl!==plain.byteLength)throw Error('PRIVATE_PACKAGE_BAD_LENGTH');
 return {template:new Uint8Array(plain,12,tl),seal:new Uint8Array(plain,12+tl,sl),fontData:new Uint8Array(plain,12+tl+sl,fl),fontSha256:expectedFontHash};
}
