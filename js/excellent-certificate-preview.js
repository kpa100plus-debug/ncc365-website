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
export function cleanSealCenter(ctx){
 const left=28,top=47,w=65,h=28;
 const patch=ctx.getImageData(left,top,w,h),d=patch.data;
 for(let y=1;y<h-1;y++)for(let x=0;x<w;x++){
  const edge=Math.min(1,x/4,(w-1-x)/4,y/3,(h-1-y)/3);
  const i=(y*w+x)*4;
  for(let c=0;c<3;c++)d[i+c]=d[i+c]*(1-edge)+[53,17,38][c]*edge;
 }
 ctx.putImageData(patch,left,top);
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
 cleanSealCenter(base);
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
    let img;
    try{img=await createImageBitmap(blob);}
    catch{
     const url=URL.createObjectURL(blob);
     try{img=new Image(); img.src=url; await img.decode();}
     finally{URL.revokeObjectURL(url);}
    }
    if(admin.hidden||getAuth().currentUser!==user){img.close?.();throw Error('LOGIN_CHANGED');}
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

