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
export function tintBackground(data,target){
 if(target===palettes[0][2])return;
 for(let i=0;i<data.length;i+=4){
  const r=data[i],g=data[i+1],b=data[i+2], max=Math.max(r,g,b);
  // Keep gold engraving, cream lettering and light detail intact.
  const a=Math.min(1,Math.max(0,(113-max)/70))*Math.min(1,Math.max(0,(b-g+20)/28));
  if(a>0){
   data[i]=r+(target[0]-41)*a;data[i+1]=g+(target[1]-9)*a;data[i+2]=b+(target[2]-30)*a;
  }
 }
}
const ymd=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
export function mount(doc=globalThis.document){
 const form=doc?.querySelector('#excellent-form');if(!form)return;
 const admin=doc.querySelector('#adminArea'),status=doc.querySelector('#excellent-status');
 const canvas=doc.querySelector('#excellent-canvas'),select=doc.querySelector('#excellent-palette'),save=doc.querySelector('#excellent-download');
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 for(const [key,label] of palettes)select.add(new Option(label,key));
 form.elements.date.value=ymd();
 let artwork=null,valid=false,serial=0;
 const clear=(message='')=>{
  serial++;valid=false;save.disabled=true;canvas.hidden=true;
  canvas.setAttribute('aria-label','인증서 미리보기');
  ctx?.clearRect(0,0,canvas.width,canvas.height);
  status.textContent=message;
 };
 const fieldsChanged=()=>clear('입력값을 바꿨습니다. 미리보기를 다시 만들어 주세요.');
 form.addEventListener('input',fieldsChanged); form.addEventListener('change',fieldsChanged);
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
 form.addEventListener('submit',async event=>{
  event.preventDefault();clear();if(!admin||admin.hidden||!ctx)return;
  const id=serial, value=(form.elements.name.value||'').normalize('NFC').trim().replace(/\s+/gu,' '), date=form.elements.date.value;
  if(!value||Array.from(value).length>120||/[\p{C}<>]/u.test(value)||!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!form.checkValidity()){
   status.textContent='기업명과 인증일을 확인하세요.';return;
  }
  const selected=palettes.find(([name])=>name===select.value);if(!selected)return;
  try{
   if(!artwork){
    artwork=new Image();
    artwork.src=new URL('../images/excellent-certificate-preview.jpg',import.meta.url).href;
   }
   await artwork.decode();
   if(id!==serial||admin.hidden)return;
   ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(artwork,0,0,canvas.width,canvas.height);
   if(selected[0]!=='plum'){
    const p=ctx.getImageData(0,0,canvas.width,canvas.height);tintBackground(p.data,selected[2]);ctx.putImageData(p,0,0);
   }
   ctx.fillStyle='#f6da99';drawName(value);
   ctx.font='38px "Batang","Noto Serif KR",serif';
   const [y,m,d]=date.split('-').map(Number);
   ctx.fillText(y+'년 '+m+'월 '+d+'일',528,1157);
   ctx.font='20px "Malgun Gothic",sans-serif';ctx.fillText('정식 인증번호 미배정',528,1427);
   canvas.setAttribute('aria-label',value+' 우수기업 인증서 미리보기 · '+selected[1]+' · 발급되지 않음');
   canvas.hidden=false;save.disabled=false;valid=true;
   status.textContent='미리보기를 만들었습니다. 번호는 배정되지 않았습니다.';
  }catch{if(id!==serial||admin.hidden)return;artwork=null;status.textContent='서식 이미지를 불러오지 못했습니다. 다시 시도해 주세요.';}
 });
 save.addEventListener('click',()=>{
  if(!valid||!admin||admin.hidden)return;
  const id=serial;
  canvas.toBlob(blob=>{if(!blob||id!==serial||admin.hidden)return;const link=doc.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download='NCC-우수기업-미리보기.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);},'image/png');
 });
}
if(typeof document!=='undefined')mount();
