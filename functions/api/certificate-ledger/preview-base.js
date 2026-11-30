const hosts = new Set(['ncc365-website.pages.dev','ncc365.com','www.ncc365.com']);
const key = 'excellent-company/stamped-preview-base-20261201-v1.png';
const bytes = 3024437;
const checksum = '8e2c9a24b1d619409a8ec9d9d9de5c8dd939589fd44fdc404f6260585ae73b21';
const common = {
  'cache-control':'private, no-store, max-age=0',
  'vary':'Authorization',
  'x-content-type-options':'nosniff',
  'x-robots-tag':'noindex, nofollow',
};
const json = (status,code) => Response.json({code},{status,headers:common});
const authorizedHost = (u) => u.protocol==='https:'&&hosts.has(u.host);
const verified = async (asset) => asset instanceof ArrayBuffer && asset.byteLength===bytes &&
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',asset)),b=>b.toString(16).padStart(2,'0')).join('')===checksum;
async function readExact(body){
  if(!body)return null;
  const output=new Uint8Array(bytes),r=body.getReader();
  let offset=0;
  try{
    for(;;){
      const {done,value}=await r.read();
      if(done)return offset===bytes?output.buffer:null;
      if(offset+value.byteLength>bytes){await r.cancel();return null;}
      output.set(value,offset);offset+=value.byteLength;
    }
  }finally{r.releaseLock();}
}
async function verifyAdmin(request,env,lookup){
  const token=request.headers.get('authorization')?.match(/^Bearer ([\w.-]{30,8192})$/u)?.[1];
  if(!token)return json(401,'LOGIN_REQUIRED');
  if(!env.ADMIN_EMAIL||!env.FIREBASE_API_KEY)return json(503,'AUTH_NOT_CONFIGURED');
  const r=await lookup('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(env.FIREBASE_API_KEY),{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idToken:token})
  });
  if(!r.ok)return json(r.status>=500?503:401,'LOGIN_UNVERIFIED');
  const actor=(await r.json()).users?.[0];
  if(!actor?.localId||actor.disabled||actor.emailVerified!==true||
    String(actor.email).toLowerCase()!==String(env.ADMIN_EMAIL).trim().toLowerCase())return json(403,'ADMIN_REQUIRED');
}
export function createPreviewHandler(lookup=fetch,clock=Date.now){
  return async ({request,env})=>{
    try{
      if(!['GET','PUT'].includes(request.method))return json(405,'METHOD_DENIED');
      const url=new URL(request.url);
      if(!authorizedHost(url)||url.search||request.headers.get('sec-fetch-site')==='cross-site')return json(403,'ORIGIN_DENIED');
      if(request.method==='PUT'&&request.headers.get('origin')!==url.origin)return json(403,'ORIGIN_DENIED');
      const denied=await verifyAdmin(request,env,lookup);
      if(denied)return denied;
      const kv=env.NCC_CERT_PRIVATE_ASSETS;
      if(!kv?.get)return json(503,'PREVIEW_NOT_READY');
      if(request.method==='PUT'){
        // One-time, exact preapproved watermarked render only. No raw seal and no ledger.
        if(clock()>=Date.parse('2026-12-01T02:00:00Z')||!kv.put)return json(403,'PROVISIONING_CLOSED');
        if(request.headers.get('content-type')!=='image/png')return json(415,'PNG_REQUIRED');
        if(Number(request.headers.get('content-length'))>bytes)return json(413,'UPLOAD_TOO_LARGE');
        const present=await kv.get(key,'arrayBuffer');
        if(present)return json(await verified(present)?200:409,await verified(present)?'ALREADY_READY':'DO_NOT_OVERWRITE');
        const asset=await readExact(request.body);
        if(!await verified(asset))return json(400,'UNAPPROVED_PREVIEW');
        await kv.put(key,asset);
        return json(201,'PREVIEW_SAVED');
      }
      const asset=await kv.get(key,'arrayBuffer');
      if(!await verified(asset))return json(503,'PREVIEW_NOT_READY');
      return new Response(asset,{headers:{...common,'content-type':'image/png'}});
    }catch{return json(503,'PREVIEW_UNAVAILABLE');}
  };
}
export const onRequest=createPreviewHandler();
