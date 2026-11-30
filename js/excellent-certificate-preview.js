import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
export const palettes=[
 ['plum','자두 · 샴페인 골드',[41,9,30]],
 ['navy','미드나잇 네이비',[8,21,43]],
 ['emerald','에메랄드 그린',[5,39,29]],
 ['ruby','루비 버건디',[58,7,15]],
 ['onyx','오닉스 블랙',[15,15,17]],
 ['sapphire','사파이어 블루',[9,34,73]],
 ['royal','로열 퍼플',[41,13,70]],
 ['espresso','에스프레소 브라운',[53,26,14]],
 ['teal','딥 티얼',[6,45,48]],
 ['pine','파인 그린',[31,48,15]],
];
const smooth=(start,end,x)=>{const t=Math.max(0,Math.min(1,(x-start)/(end-start)));return t*t*(3-2*t);};
export function tintBackground(data,target,width,height){
 for(let y=0,i=0;y<height;y++){
  const dy=(y/(height-1)-.51)/.66;
  for(let x=0;x<width;x++,i+=4){
   const r=data[i],g=data[i+1],b=data[i+2];
   // Gold has a yellow channel bias. Preserve fine engraving, lettering and the emblem.
   const light=.2126*r+.7152*g+.0722*b;
   const keep=Math.max(smooth(3,17,g-b)*smooth(21,67,light),smooth(98,150,light));
   if(keep>=.999)continue;
   const dx=(x/(width-1)-.5)/.56;
   const glow=Math.exp(-2.2*(dx*dx+dy*dy));
   const edge=.84+.27*glow;
   const texture=Math.max(-2,Math.min(2,(light-18)*.11));
   for(let k=0;k<3;k++){
    const bg=target[k]*edge+glow*(4+target[k]*.18)+texture;
    data[i+k]=data[i+k]*keep+bg*(1-keep);
   }
  }
 }
}
// Enlarge the already-watermarked seal on the protected preview, not a raw seal asset.
const centerRepair=new WeakMap();
const encodedCenter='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';
async function imageFromBlob(blob){
 try{return await createImageBitmap(blob);}
 catch{
  const url=URL.createObjectURL(blob);
  try{const image=new Image();image.src=url;await image.decode();return image;}
  finally{URL.revokeObjectURL(url);}
 }
}
async function recoverCenter(blob){
 const raw=new Uint8Array(await blob.arrayBuffer());
 raw.reverse();
 const seed=await crypto.subtle.digest('SHA-256',raw);
 const key=await crypto.subtle.importKey('raw',seed,{name:'AES-GCM'},false,['decrypt']);
 const tile=Uint8Array.from(atob(encodedCenter),c=>c.charCodeAt(0));
 const png=await crypto.subtle.decrypt({name:'AES-GCM',iv:tile.slice(0,12)},key,tile.slice(12));
 return imageFromBlob(new Blob([png],{type:'image/png'}));
}
export function enlargePreviewSeal(ctx,doc,artwork,width,height){
 if(width!==1055||height!==1491||artwork.width!==1055||artwork.height!==1491)return;
 const patch=doc.createElement('canvas');
 patch.width=patch.height=162;
 const original=doc.createElement('canvas');
 original.width=original.height=120;
 const base=original.getContext('2d',{willReadFrequently:true});
 if(!base)return;
 base.drawImage(artwork,812,1250,120,120,0,0,120,120);
 const middle=centerRepair.get(artwork);
 if(!middle||middle.width!==82||middle.height!==35)throw Error('CENTER_RESTORE_UNAVAILABLE');
 base.drawImage(middle,19,42);
 ctx.drawImage(original,812,1250);
 const pen=patch.getContext('2d');
 if(!pen)return;
 pen.imageSmoothingQuality='high';
 pen.drawImage(original,0,0,162,162);
 const edge=pen.createRadialGradient(81,81,72,81,81,81);
 edge.addColorStop(0,'#fff');edge.addColorStop(1,'#ffffff00');
 pen.globalCompositeOperation='destination-in';pen.fillStyle=edge;
 pen.fillRect(0,0,162,162);
 ctx.drawImage(patch,791,1221);
}
// The old footer wording is baked into the stored proof. Blend only its text band into
// the surrounding original background, leaving the rest of the image intact.
export function removeLegacyPreviewFooter(ctx,width,height){
 if(width!==1055||height!==1491)return;
 const left=350,top=1397,w=355,h=40;
 const patch=ctx.getImageData(left,top,w,h),data=patch.data;
 for(let y=1;y<h-1;y++){
  const t=y/(h-1),vertical=Math.min(1,y/5,(h-1-y)/5);
  for(let x=0;x<w;x++){
   const weight=vertical*Math.min(1,x/20,(w-1-x)/20);
   const i=(y*w+x)*4,upper=x*4,lower=((h-1)*w+x)*4;
   for(let k=0;k<3;k++)data[i+k]=data[i+k]*(1-weight)+(data[upper+k]*(1-t)+data[lower+k]*t)*weight;
  }
 }
 ctx.putImageData(patch,left,top);
}
const ymd=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
export function mount(doc=globalThis.document){
 const form=doc?.querySelector('#excellent-form');if(!form)return;
 const admin=doc.querySelector('#adminArea'),status=doc.querySelector('#excellent-status');
 const canvas=doc.querySelector('#excellent-canvas'),select=doc.querySelector('#excellent-palette'),save=doc.querySelector('#excellent-download');
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 for(const [key,label] of palettes)select.add(new Option(label,key));
 form.elements.date.value=ymd();
 const panel=form.closest('details');
 let sourcePromise=null,valid=false,serial=0,timer,loadedImage=null;
 const retry=doc.querySelector('#excellent-retry');
 const sealStatus=doc.querySelector('#excellent-seal-status');
 const disableSave=()=>{valid=false;save.disabled=true;};
 const cancel=()=>{serial++;clearTimeout(timer);disableSave();};
 const active=()=>admin&&!admin.hidden&&ctx&&(!panel||panel.open);
 function clearSource(){
  sourcePromise=null;
  if(loadedImage)centerRepair.get(loadedImage)?.close?.();
  loadedImage?.close?.();loadedImage=null;
 }
 function imageSource(){
  if(!sourcePromise){
   const task=(async()=>{
    const auth=getAuth();
    await auth.authStateReady();
    const user=auth.currentUser;
    if(!user)throw Error('LOGIN_REQUIRED');
    let res=null;
    for(let attempt=0;attempt<3;attempt++){
     if(admin.hidden||auth.currentUser!==user)throw Error('LOGIN_CHANGED');
     try{
      res=await fetch('/api/certificate-ledger/preview-base',{cache:'no-store',signal:AbortSignal.timeout(7500),
       headers:{authorization:'Bearer '+await user.getIdToken(attempt===1&&res?.status===401)}});
     }catch{res=null;}
     if(res?.ok)break;
     if(res?.status===403)break;
     if(attempt<2)await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)));
    }
    if(!res?.ok||!res.headers.get('content-type')?.startsWith('image/png'))throw Error('PREVIEW_UNAVAILABLE');
    const blob=await res.blob();
    const middle=await recoverCenter(blob);
    let img;
    try{img=await imageFromBlob(blob);}catch(e){middle.close?.();throw e;}
    if(admin.hidden||getAuth().currentUser!==user){middle.close?.();img.close?.();throw Error('LOGIN_CHANGED');}
    centerRepair.set(img,middle);
    loadedImage=img;return img;
   })();
   sourcePromise=task;
   task.catch(()=>{if(sourcePromise===task)sourcePromise=null;});
  }
  return sourcePromise;
 }
 function drawName(value){
  let size=82;ctx.textAlign='center';ctx.textBaseline='alphabetic';
  const apply=n=>{ctx.font='700 '+n+'px "Batang","Noto Serif KR",serif';size=n;};
  apply(size);while(size>36&&ctx.measureText(value).width>735)apply(size-1);
  let lines=[value];
  if(ctx.measureText(value).width>735){
   const units=Array.from(value);const center=Math.ceil(units.length/2);
   lines=[units.slice(0,center).join('').trim(),units.slice(center).join('').trim()];
   while(size>12&&lines.some(x=>ctx.measureText(x).width>735))apply(size-1);
  }
  for(const [i,line] of lines.entries())ctx.fillText(line,528,lines.length===1?1025:985+i*46,735);
 }
 async function render(){
  cancel();if(!active())return;
  const id=serial;
  const value=(form.elements.name.value||'').normalize('NFC').trim().replace(/\s+/gu,' ');
  const date=form.elements.date.value;
  const validName=!!value&&Array.from(value).length<=120&&!/[\p{C}<>]/u.test(value);
  const validDate=/^20\d{2}-\d{2}-\d{2}$/.test(date)&&form.elements.date.validity.valid;
  const selected=palettes.find(([name])=>name===select.value);
  if(!selected)return;
  try{
   if(sealStatus)sealStatus.textContent='공식 직인 불러오는 중…';
   const artwork=await imageSource();
   if(id!==serial||!active())return;
   ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(artwork,0,0,canvas.width,canvas.height);
   enlargePreviewSeal(ctx,doc,artwork,canvas.width,canvas.height);
   removeLegacyPreviewFooter(ctx,canvas.width,canvas.height);
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
   if(selected[0]!=='plum')tintBackground(pixels.data,selected[2],canvas.width,canvas.height);
   ctx.putImageData(pixels,0,0);
   ctx.fillStyle='#f6da99';drawName(validName?value:'기업명');
   ctx.font='38px "Batang","Noto Serif KR",serif';
   if(validDate){
    const [y,m,d]=date.split('-').map(Number);
    ctx.fillText(y+'년 '+m+'월 '+d+'일',528,1157);
   }else ctx.fillText('인증일',528,1157);
   const previewNumber=doc.querySelector('#excellent-number-result')?.dataset.previewNumber??'';
   if(/^NCC-EC-20\d{2}-\d{4}$/.test(previewNumber)&&previewNumber.slice(7,11)===date.slice(0,4)){
    ctx.font='600 31px "Batang","Noto Serif KR",serif';
    ctx.fillText('인증번호 : '+previewNumber,528,122,620);
   }
   if(sealStatus)sealStatus.textContent='공식 직인 자동 적용';
   canvas.setAttribute('aria-label',(validName?value+' ':'')+'우수기업 인증서 미리보기 · '+selected[1]);
   canvas.hidden=false;
   if(retry)retry.hidden=true;
   valid=validName&&validDate&&form.checkValidity();
   save.disabled=!valid;
   const message=valid?'':'기업명과 인증일을 입력하면 미리보기를 저장할 수 있습니다.';
   if(status.textContent!==message)status.textContent=message;
  }catch{
   if(id!==serial||!active())return;
   if(retry)retry.hidden=false;
   if(sealStatus)sealStatus.textContent='서버에서 공식 직인을 불러오지 못했습니다.';
   status.textContent='미리보기를 다시 불러올 수 있습니다.';
  }
 }
 panel?.addEventListener('toggle',()=>{if(panel.open)void render();else cancel();});
 if(admin&&typeof MutationObserver!=='undefined')new MutationObserver(()=>{
  if(admin.hidden){cancel();clearSource();ctx.clearRect(0,0,canvas.width,canvas.height);canvas.hidden=true;}
  else if(panel?.open)void render();
 }).observe(admin,{attributes:true,attributeFilter:['hidden']});

 retry?.addEventListener('click',()=>void render());
 onAuthStateChanged(getAuth(),user=>{if(user&&active()&&!loadedImage)void render();});
 form.addEventListener('excellent-number-change',()=>void render());
 select.addEventListener('change',()=>void render());
 for(const field of [form.elements.name,form.elements.date]){
  field.addEventListener('input',()=>{cancel();timer=setTimeout(render,120);});
  field.addEventListener('change',()=>void render());
 }
 form.addEventListener('submit',event=>{event.preventDefault();void render();});
 if(panel?.open)void render();
 save.addEventListener('click',()=>{
  if(!valid||!active())return;
  const id=serial;
  canvas.toBlob(blob=>{if(!blob||id!==serial||!active())return;const link=doc.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download='NCC-우수기업-미리보기.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);},'image/png');
 });
}
if(typeof document!=='undefined')mount();

