const SHA_TEMPLATE='bbca807dbbb94b02cc1df463923e61ef3070b0e877f007b31b8d0d64a0e194d9';
const SHA_SEAL='c1bf336630f628a5e65072c9a3d26cd5d623fc446d2f585ec5b8456c742b1adb';
const width=1055,height=1491;
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
const bytesAsBase64=b=>{let out='';for(let k=0;k<b.length;k+=12000)out+=String.fromCharCode(...b.subarray(k,k+12000));return btoa(out);};
const imgUri=b=>'data:image/png;base64,'+bytesAsBase64(b);
const parseDate=d=>{const [y,m,n]=d.split('-').map(Number);return y+'년 '+m+'월 '+n+'일';};
function typography(font,value,x,y,size,max){
 for(const c of value)if(c!==' '&&!font.charToGlyphIndex(c))throw Error('UNSUPPORTED_RENDER_GLYPH');
 const m=n=>font.getAdvanceWidth(value,n,{kerning:true});
 while(size>17&&m(size)>max)size--;
 if(m(size)>max)throw Error('NAME_DOES_NOT_FIT');
 const opts={kerning:true},p=font.getPath(value,x-m(size)/2,y,size,opts);
 return '<path d="'+p.toPathData(2)+'" fill="#f6da99"/>';
}
export function makePrivateRenderer({loadAssets,parseFont,rasterize,persistPrivate}){
 return async (fields,actor)=>{
  if(actor?.isIssuer!==true||actor.emailVerified!==true||!actor.uid)throw Error('ISSUER_REQUIRED');
  const {template,seal,fontData,fontSha256}=await loadAssets();
  if(!(template instanceof Uint8Array)||!(seal instanceof Uint8Array)||!(fontData instanceof Uint8Array)||
   await hash(template)!==SHA_TEMPLATE||await hash(seal)!==SHA_SEAL||!fontSha256||await hash(fontData)!==fontSha256)throw Error('APPROVED_ASSETS_REQUIRED');
  const font=parseFont(fontData.buffer.slice(fontData.byteOffset,fontData.byteOffset+fontData.byteLength));
  const n=fields.certificateNumber,d=fields.issuedAt,r=fields.recipientName;
  if(!/^NCC-EC-20\d{2}-\d{4}$/.test(n)||!/^20\d{2}-\d{2}-\d{2}$/.test(d)||typeof r!=='string')throw Error('INVALID_FIELDS');
  if(!/^[a-f0-9]{64}$/.test(fields.fingerprint||''))throw Error('INVALID_FINGERPRINT');
  let artwork='';
  if(font.getAdvanceWidth(r,35,{kerning:true})>735){
   const chars=Array.from(r),left=Math.ceil(chars.length/2);
   const split=chars.length>85?Math.ceil(chars.length/3):left;
   const lines=[];for(let i=0;i<chars.length;i+=split)lines.push(chars.slice(i,i+split).join("").trim());
   artwork=lines.map((line,i)=>typography(font,line,528,(lines.length===3?970:980)+i*(lines.length===3?41:51),46,735)).join("");
  }else artwork=typography(font,r,528,1025,82,735);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1055" height="1491">'+
   '<defs><filter id="s"><feFlood flood-color="#e9c974"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>'+
   '<image width="1055" height="1491" xlink:href="'+imgUri(template)+'"/>'+
   '<image x="795" y="1228" width="154" height="154" filter="url(#s)" xlink:href="'+imgUri(seal)+'"/>'+
   typography(font,'인증번호 : '+n,528,122,31,620)+artwork+typography(font,parseDate(d),528,1157,38,650)+'</svg>';
  const png=await rasterize(svg);
  const dim=new DataView(png.buffer,png.byteOffset,png.byteLength);
  if(png.byteLength<4096||dim.getUint32(0)!==0x89504e47||dim.getUint32(16)!==width||dim.getUint32(20)!==height)throw Error('RENDER_FAILED');
  const outputSha256=await hash(png), proof={...fields,version:'ncc-private-gold-v1',outputSha256};
  const result=await persistPrivate(proof,png,actor);
  if(!result?.storedPrivate||result.outputSha256!==outputSha256)throw Error('PRIVATE_RENDER_NOT_CONFIRMED');
  return {...proof,storedPrivate:true};
 };
}
