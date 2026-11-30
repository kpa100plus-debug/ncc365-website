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
export const sealColors={plum:[232,197,131],navy:[223,197,146],emerald:[224,195,139],ruby:[238,202,137],onyx:[235,204,145],sapphire:[228,204,156],royal:[233,202,156],espresso:[238,201,137],teal:[223,201,149],pine:[235,207,146]};
export function tintSeal(data,rgb){
 let visible=0,clear=0;
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]>0)visible++;
  if(data[i+3]===0)clear++;
  for(let k=0;k<3;k++)data[i+k]=rgb[k];
 }
 return visible>0&&clear>0;
}
export async function loadSeal(file){
 if(file.size<33||file.size>4*1024*1024)throw Error('4MB 이하의 투명 PNG를 선택해 주세요.');
 const header=new DataView(await file.slice(0,24).arrayBuffer());
 if(header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a||header.getUint32(12)!==0x49484452||
    [header.getUint32(16),header.getUint32(20)].some(size=>size<16||size>2048))throw Error('가로·세로 16~2048px 범위의 PNG를 선택해 주세요.');
 return createImageBitmap(file);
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
 let sourcePromise=null,valid=false,serial=0,timer,seal=null,sealToken=0;
 const sealField=form.elements.seal,sealStatus=doc.querySelector('#excellent-seal-status');
 const disableSave=()=>{valid=false;save.disabled=true;};
 const cancel=()=>{serial++;clearTimeout(timer);disableSave();};
 const active=()=>admin&&!admin.hidden&&ctx&&(!panel||panel.open);
 function imageSource(){
  if(!sourcePromise){
   const image=new Image();
   image.src=new URL('../images/excellent-certificate-preview.jpg',import.meta.url).href;
   sourcePromise=image.decode().then(()=>image).catch(err=>{sourcePromise=null;throw err;});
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
   const artwork=await imageSource();
   if(id!==serial||!active())return;
   ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(artwork,0,0,canvas.width,canvas.height);
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
   tintBackground(pixels.data,selected[2],canvas.width,canvas.height);
   ctx.putImageData(pixels,0,0);
   ctx.fillStyle='#f6da99';drawName(validName?value:'기업명');
   ctx.font='38px "Batang","Noto Serif KR",serif';
   if(validDate){
    const [y,m,d]=date.split('-').map(Number);
    ctx.fillText(y+'년 '+m+'월 '+d+'일',528,1157);
   }else ctx.fillText('인증일',528,1157);
   if(seal){
    const layer=doc.createElement('canvas');
    const scale=144/Math.max(seal.width,seal.height);
    layer.width=Math.max(1,Math.round(seal.width*scale));layer.height=Math.max(1,Math.round(seal.height*scale));
    const ink=layer.getContext('2d',{willReadFrequently:true});
    ink.drawImage(seal,0,0,layer.width,layer.height);
    const mask=ink.getImageData(0,0,layer.width,layer.height);
    if(tintSeal(mask.data,sealColors[selected[0]])){
     ink.putImageData(mask,0,0);
     ctx.drawImage(layer,867-layer.width/2,1275-layer.height/2);
     ctx.fillStyle='#20180e';ctx.fillRect(827,1261,80,28);
     ctx.fillStyle='#ffedc9';ctx.font='bold 18px sans-serif';ctx.textAlign='center';ctx.fillText('미발급',867,1282);
    }else if(sealStatus)sealStatus.textContent='배경이 투명한 직인 PNG를 선택해 주세요.';
   }
   ctx.fillStyle='#f6da99';
   ctx.font='20px "Malgun Gothic",sans-serif';ctx.fillText('정식 인증번호 미배정',528,1427);
   canvas.setAttribute('aria-label',(validName?value+' ':'')+'우수기업 인증서 미리보기 · '+selected[1]+' · 발급되지 않음');
   canvas.hidden=false;
   valid=validName&&validDate&&form.checkValidity();
   save.disabled=!valid;
   const message=valid?'':'기업명과 인증일을 입력하면 미리보기를 저장할 수 있습니다.';
   if(status.textContent!==message)status.textContent=message;
  }catch{
   if(id!==serial||!active())return;
   canvas.hidden=true;
   status.textContent='서식 이미지를 불러오지 못했습니다. 배색을 다시 골라 주세요.';
  }
 }
 panel?.addEventListener('toggle',()=>{if(panel.open)void render();else cancel();});
 sealField?.addEventListener('change',async()=>{
  const token=++sealToken;
  seal?.close();seal=null;void render();
  if(sealStatus)sealStatus.textContent='';
  const file=sealField.files?.[0];if(!file)return;
  try{
   const bitmap=await loadSeal(file);
   if(token!==sealToken||!active()){bitmap.close();return;}
   seal=bitmap;void render();
  }catch(error){if(token===sealToken&&sealStatus)sealStatus.textContent=error.message||'직인 파일을 읽을 수 없습니다.';}
 });
 if(admin&&sealField&&typeof MutationObserver!=='undefined')new MutationObserver(()=>{
  if(!admin.hidden)return;
  sealToken++;seal?.close();seal=null;sealField.value='';
  if(sealStatus)sealStatus.textContent='';
  cancel();ctx?.clearRect(0,0,canvas.width,canvas.height);
 }).observe(admin,{attributes:true,attributeFilter:['hidden']});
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
