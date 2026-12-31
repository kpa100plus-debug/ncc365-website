import {cards as major} from './meanings.mjs';
import {minorMeaning} from './minor-deck.mjs';
import {identify} from './engine-full.mjs';
import {THEMES,INTENTS,countFor,validChosen,questionProfile} from './engine-deep.mjs';
import {ui,localMeaning,localNames} from './ui-text.mjs';
import {topicActions,reflectionQuestion} from './topic-actions.mjs';
import {majorHooks,dimensions} from './deep-card-context.mjs';
import {copy} from './deep-copy.mjs';
import {localizedSymbols} from './symbol-locales.mjs';
import {languageThemes,profileAdvice} from './profile-copy.mjs';
const names={
 ko:'바보|마법사|여사제|여황제|황제|교황|연인|전차|힘|은둔자|운명의 수레바퀴|정의|매달린 사람|죽음|절제|악마|탑|별|달|태양|심판|세계'.split('|'),
 en:'The Fool|The Magician|The High Priestess|The Empress|The Emperor|The Hierophant|The Lovers|The Chariot|Strength|The Hermit|Wheel of Fortune|Justice|The Hanged Man|Death|Temperance|The Devil|The Tower|The Star|The Moon|The Sun|Judgement|The World'.split('|')
};
const topics={
 ko:'연애·인연|재물·소비|직장·사업|나 자신|인간관계|가족|건강·루틴|새로운 시작|중요한 선택|여행·이동|공부·시험|창작·영감'.split('|'),
 en:'Love & connection|Money & spending|Work & business|Self|Relationships|Family|Wellness & routine|New beginnings|Important decisions|Travel|Study|Creativity'.split('|')
};
const positionTalk={
 ko:['지나온 경험에서 현재까지 이어진 요소를 짚습니다. 이미 끝난 일을 바꾸기보다 반복할 필요가 없는 방식과 남길 교훈을 구분하세요.','지금 실제로 선택할 수 있는 지점입니다. 상대의 행동이나 상황 전체를 내 뜻대로 바꾸려 하기보다 내가 확인하고 조절할 수 있는 일을 좁히세요.','지금의 선택이 달라질 때 탐색할 수 있는 가능성입니다. 미래의 확정된 사건이 아니라 조건을 바꾸어 관찰할 다음 방향으로 읽으세요.','지금 질문에서 확인할 수 있는 사실과 나의 반응을 구분할 출발점입니다.','문제가 커지기 전에 걸림돌이 무엇인지 확인하세요. 실제 장애와 내가 붙인 해석은 다를 수 있습니다.','앞선 상황과 걸림돌을 검토한 뒤 작은 행동으로 연결할 자리입니다. 그 결과를 기록하여 다음 선택의 근거로 삼으세요.','오늘 살펴볼 중심 주제입니다. 일상의 구체적인 장면 하나에서 카드의 상징이 어떻게 연결되는지 확인하세요.'],
 en:['Trace a pattern from what has already happened. Rather than trying to change the past, identify which lessons to keep and which patterns to interrupt.','This is the part you can act on now. Narrow your attention to what you can verify or influence instead of attempting to control the entire situation.','This is a possibility to explore if current choices change, not a certain future event. Treat it as a conditional direction to observe.','Begin by distinguishing current facts from your reactions to them.','Identify what is getting in the way before it becomes larger. The actual obstacle and your interpretation may differ.','Turn your understanding of the situation and obstacle into a small testable step; record its outcome to guide the next choice.','This is the central theme to examine today. Identify one specific everyday situation where the symbol might apply.']
};
const intentText={
 ko:{
 general:'확인할 사실 한 가지와 지금 조절할 수 있는 행동 한 가지를 분리해 적으세요.',
 start:'첫 시도는 작고 되돌릴 수 있도록 범위와 종료 기준을 정하세요.',
 communicate:'먼저 내 생각을 한 문장으로 정리한 뒤 열린 질문을 하세요. 상대의 답을 있는 그대로 기록하세요.',
 compare:'대안 두 가지를 같은 기준과 조건으로 비교하고 확인하지 못한 항목을 표시하세요.',
 wait:'기다리는 동안 확인할 사실과 다시 판단할 시점을 정하세요.',
 release:'무엇을 정리할지, 무엇을 보존할지 각각 적고 바로 바꿔도 되는 작은 것부터 시작하세요.',
 boundary:'지킬 범위와 양보할 범위를 구분하고 필요한 경우 차분하게 거절 의사를 전달하세요.',
 practical:'시간·비용·필요한 조건을 적고 첫 작업에 필요한 준비부터 확인하세요.'
 },
 en:{
 general:'Write down one fact to verify and one action you can control.',
 start:'Define a small reversible first step and a stopping criterion.',
 communicate:'Write your concern in one sentence, ask an open question, and record the response without interpretation.',
 compare:'Compare two options by the same criteria and mark anything not yet verified.',
 wait:'Choose what to verify while waiting and when to reassess.',
 release:'List what to close and what to preserve. Start with something safely reversible.',
 boundary:'Separate firm boundaries from flexible details, and communicate a limit calmly if needed.',
 practical:'Write down time, costs and prerequisites, then check what is needed for the first task.'
 }
};
const dimensionsText={
 ko:['행동·추진','관찰·성찰','관계·감정','구조·현실','변화·전환','회복·돌봄','조율·균형','위험·제약'],
 en:['action and momentum','observation and reflection','relationships and feelings','structure and reality','change and transition','recovery and care','coordination and balance','risk and limits']
};
// Local labels keep the connective role readable even outside Korean/English.
const relationRows={
 ko:'이어지는 흐름|서로 보완하는 역할|속도를 조절할 긴장|확인할 조건',
 en:'A reinforcing pattern|Complementary roles|A tension to manage|A condition to check',
 ja:'重なる流れ|補い合う役割|調整すべき緊張|確認する条件',
 zh:'相互加强的趋势|互补的作用|需要协调的张力|应核实的条件',
 es:'Patrón que se refuerza|Funciones complementarias|Tensión que ajustar|Condición a comprobar',
 fr:'Tendance renforcée|Rôles complémentaires|Tension à ajuster|Condition à vérifier',
 de:'Verstärkendes Muster|Ergänzende Rollen|Spannung ausgleichen|Bedingung prüfen',
 pt:'Padrão reforçado|Papéis complementares|Tensão a ajustar|Condição a verificar',
 id:'Pola yang saling menguatkan|Peran yang saling melengkapi|Ketegangan yang dikelola|Syarat yang diperiksa',
 ms:'Corak yang saling menguatkan|Peranan saling melengkapi|Ketegangan yang diurus|Syarat yang disemak',
 hi:'एक दूसरे को मजबूत करने वाला क्रम|पूरक भूमिकाएँ|संतुलित करने वाला तनाव|जाँचने की शर्त',
 th:'แนวโน้มที่เสริมกัน|บทบาทที่เติมเต็ม|ความตึงเครียดที่ต้องปรับ|เงื่อนไขที่ต้องตรวจสอบ',
 vi:'Xu hướng củng cố lẫn nhau|Vai trò bổ sung|Căng thẳng cần điều chỉnh|Điều kiện cần kiểm tra',
 ar:'نمط يعزز بعضه|أدوار متكاملة|توتر يحتاج إلى ضبط|شرط ينبغي التحقق منه',
 bn:'একে অপরকে শক্তিশালী করার ধারা|পরিপূরক ভূমিকা|সামঞ্জস্য করার টানাপোড়েন|পরীক্ষার শর্ত',
 ur:'ایک دوسرے کو مضبوط کرنے والا رجحان|تکمیلی کردار|توازن طلب کشمکش|جانچنے کی شرط',
 tr:'Birbirini güçlendiren örüntü|Tamamlayıcı roller|Dengelenmesi gereken gerilim|Kontrol edilecek koşul',
 ru:'Взаимное усиление|Дополняющие роли|Напряжение, требующее настройки|Условие для проверки'
};
const relationCopy=Object.fromEntries(Object.entries(relationRows).map(([l,v])=>[l,v.split('|')]));
const contrast=(a,b)=>((a===0&&b===1)||(a===1&&b===0)||(a===0&&b===5)||(a===5&&b===0)||(a===3&&b===4)||(a===4&&b===3)||(a===2&&b===7)||(a===7&&b===2));
function posIndex(mode,i){return mode==='deep'?i+3:mode==='three'?i:6}
export function positions(locale,mode){return mode==='deep'?copy(locale).slice(2,5):mode==='three'?ui[locale].slice(3,6):[copy(locale)[32]]}
export function readCard(c,locale,themeIndex){
 if(c.id>=22){const m=minorMeaning(c.id,c.reversed,locale,themeIndex);return {...m,symbol:m.symbol||localizedSymbols(c.id,locale)}}
 const m=major[c.id];if(!m)throw Error('Unknown card');
 if(locale==='ko'||locale==='en'){const o=locale==='ko'?0:5;return {name:names[locale][c.id],symbol:m[o],text:m[o+(c.reversed?2:1)],action:m[o+(c.reversed?4:3)],topic:majorHooks[locale][c.id][themeIndex]}}
 return {name:localNames[locale][c.id],symbol:localizedSymbols(c.id,locale),text:localMeaning[locale][c.id][c.reversed?1:0],action:null,topic:null}
}
function sentence(s){return String(s||'').replace(/[.!?。！？]+$/,'')}
function pairType(a,b){
 if(contrast(a.dim[0],b.dim[0]))return 2;
 if(a.dim[0]===b.dim[0])return a.reversed!==b.reversed?1:0;
 if(a.dim[0]===7||b.dim[0]===7)return 3;
 if(a.dim.some(x=>b.dim.includes(x)))return a.reversed!==b.reversed?1:0;return 1
}
const rel={
 '1,0':['관찰한 근거를 하나 확보한 후 되돌릴 수 있는 작은 실험을 하세요.','Verify one observation before a small reversible experiment.'],
 '0,1':['추진을 잠시 멈추고 첫 시도의 결과를 검토한 다음 다음 행동을 선택하세요.','Pause momentum, review the first attempt, then decide the next step.'],
 '2,3':['서로 다른 기대를 공정한 역할과 구체적인 약속으로 바꾸세요.','Translate different expectations into fair roles and concrete agreements.'],
 '3,2':['정해진 규칙을 적용하기 전에 실제 영향을 받는 사람의 의견을 들어 보세요.','Hear the people affected before applying the established rule.'],
 '3,4':['유지할 조건과 바꿀 조건을 분리하고 이전 상태로 돌아갈 기준을 마련하세요.','Separate conditions to retain from those to change and define a rollback criterion.'],
 '4,3':['전환 과정에서 맡을 책임과 필요한 자원을 명확히 정리하세요.','Clarify responsibilities and resources during the transition.'],
 '0,5':['속도를 늦추고 다음 시도 전에 회복할 시간과 범위를 확보하세요.','Slow down and reserve time and capacity for recovery before the next attempt.'],
 '5,0':['회복 상태를 확인하고 부담이 적은 범위부터 다시 움직이세요.','Check recovery and restart with a manageable effort.'],
 '7,0':['실행하기 전에 손실·부담의 한도와 멈출 기준을 확인하세요.','Check downside limits and stopping criteria before taking action.'],
 '0,7':['서두르기 전에 첫 시도의 위험 신호를 검토하고 필요한 제한을 설정하세요.','Review warning signs from the first attempt and establish necessary limits.'],
 '2,7':['상대의 생각을 추정하지 말고 동의와 개인적인 한계를 확인하세요.','Do not assume feelings; verify consent and personal limits.'],
 '7,2':['부담이나 위험을 솔직히 설명하고 서로 허용 가능한 수준을 확인하세요.','State risks honestly and check mutually acceptable boundaries.'],
 '0,6':['우선순위를 한 가지로 좁히고 남은 일을 재배분하세요.','Choose one priority and redistribute the remaining work.'],
 '6,0':['조율한 약속을 담당자와 기한이 있는 작은 행동으로 바꾸세요.','Turn the negotiated agreement into a small action with an owner and deadline.'],
 '1,4':['예전과 다른 점을 기록하고 바꿀 조건을 하나만 검증하세요.','Record what has changed and test just one condition.'],
 '4,5':['바뀐 상황에서 무리한 복구보다 회복에 필요한 자원을 먼저 마련하세요.','Secure recovery resources before attempting a forced return to the old state.']
};
function pairRelation(a,b,l){return rel[a.dim[0]+','+b.dim[0]]?.[l==='ko'?0:l==='en'?1:-1]||''}
// A pair has one connective instruction, not two repeated card prompts.
// Each localized sentence explicitly names its ordered meanings and roles.
// Different dimension transitions choose a second-stage action, independent of orientation.
const pairGuidance={
 ja:'「{a}」から「{b}」へ続く流れでは、共通する行動を見つけ、無理のない範囲で試してください。|「{a}」で確認した条件を、「{b}」の新しい役割につなげてください。|「{a}」と「{b}」が求めることの違いを整理し、どちらを先に確かめるか決めてください。|「{a}」から「{b}」へ進む前に、実際の制約と中止する基準を確認してください。',
 zh:'从“{a}”到“{b}”，找出共同的方向，并在可承受范围内尝试。|先确认“{a}”所提示的条件，再连接“{b}”的新作用。|理清“{a}”和“{b}”之间不同的要求，确定先核查哪一项。|从“{a}”走向“{b}”之前，先确认实际限制和停止的标准。',
 es:'De «{a}» a «{b}», identifica la dirección compartida y pruébala en un ámbito manejable.|Comprueba las condiciones señaladas por «{a}» antes de incorporar la función de «{b}».|Distingue lo que requieren «{a}» y «{b}» y decide qué verificar primero.|Antes de pasar de «{a}» a «{b}», comprueba las limitaciones reales y un criterio de parada.',
 fr:'De « {a} » à « {b} », repérez leur direction commune et essayez-la à une échelle raisonnable.|Vérifiez les conditions signalées par « {a} » avant d’intégrer le rôle de « {b} ».|Distinguez les exigences de « {a} » et « {b} », puis déterminez laquelle vérifier en premier.|Avant de passer de « {a} » à « {b} », vérifiez les contraintes réelles et un critère d’arrêt.',
 de:'Von „{a}“ zu „{b}“: Erkenne die gemeinsame Richtung und erprobe sie in einem machbaren Rahmen.|Prüfe die Bedingungen von „{a}“, bevor du die ergänzende Rolle von „{b}“ einbeziehst.|Unterscheide die Anforderungen von „{a}“ und „{b}“ und entscheide, was zuerst zu prüfen ist.|Prüfe reale Grenzen und ein Abbruchkriterium, bevor du von „{a}“ zu „{b}“ übergehst.',
 pt:'De «{a}» a «{b}», identifique a direção comum e teste-a num âmbito viável.|Verifique as condições indicadas por «{a}» antes de incorporar a função de «{b}».|Distinga o que «{a}» e «{b}» exigem e decida o que verificar primeiro.|Antes de passar de «{a}» a «{b}», verifique os limites reais e um critério de interrupção.',
 id:'Dari “{a}” menuju “{b}”, temukan arah yang sama dan uji dalam lingkup yang sanggup dijalani.|Periksa syarat dari “{a}” sebelum menghubungkannya dengan peran baru “{b}”.|Bedakan tuntutan “{a}” dan “{b}”, lalu tentukan yang perlu diperiksa lebih dahulu.|Sebelum beralih dari “{a}” ke “{b}”, periksa batas nyata dan kriteria untuk berhenti.',
 ms:'Daripada “{a}” kepada “{b}”, kenal pasti arah bersama dan uji dalam skop yang mampu ditangani.|Semak syarat daripada “{a}” sebelum menghubungkannya dengan peranan baharu “{b}”.|Bezakan tuntutan “{a}” dan “{b}”, kemudian tentukan yang perlu disemak dahulu.|Sebelum beralih daripada “{a}” kepada “{b}”, semak had sebenar dan kriteria untuk berhenti.',
 hi:'“{a}” से “{b}” की ओर बढ़ते हुए साझा दिशा खोजें और उसे सीमित दायरे में आज़माएँ।|“{b}” की नई भूमिका जोड़ने से पहले “{a}” में बताई गई स्थितियाँ जाँचें।|“{a}” और “{b}” की अलग माँगें समझें और तय करें कि पहले क्या जाँचना है।|“{a}” से “{b}” की ओर बढ़ने से पहले वास्तविक सीमाएँ और रुकने का मापदंड तय करें।',
 th:'จาก “{a}” ไปสู่ “{b}” ให้หาแนวทางร่วมกันและทดลองในขอบเขตที่รับไหว|ตรวจสอบเงื่อนไขที่ “{a}” ชี้ให้เห็นก่อนเชื่อมโยงกับบทบาทใหม่ของ “{b}”|แยกข้อเรียกร้องของ “{a}” และ “{b}” แล้วตัดสินใจว่าจะตรวจสอบสิ่งใดก่อน|ก่อนเปลี่ยนจาก “{a}” ไปสู่ “{b}” ให้ตรวจสอบข้อจำกัดจริงและเกณฑ์การหยุด',
 vi:'Từ “{a}” đến “{b}”, hãy tìm hướng chung và thử trong phạm vi có thể kiểm soát.|Hãy kiểm tra các điều kiện do “{a}” gợi ra trước khi kết nối với vai trò mới của “{b}”.|Phân biệt yêu cầu của “{a}” và “{b}”, rồi quyết định nội dung cần kiểm tra trước.|Trước khi chuyển từ “{a}” sang “{b}”, hãy kiểm tra giới hạn thực tế và tiêu chí dừng.',
 ar:'من «{a}» إلى «{b}»، حدد الاتجاه المشترك واختبره ضمن نطاق يمكن تحمله.|تحقق من الشروط التي توحي بها «{a}» قبل ربطها بالدور الجديد لـ«{b}».|ميّز بين متطلبات «{a}» و«{b}»، ثم قرر ما الذي ينبغي التحقق منه أولًا.|قبل الانتقال من «{a}» إلى «{b}»، تحقق من القيود الواقعية ومعيار التوقف.',
 bn:'“{a}” থেকে “{b}”-তে যাওয়ার সময় অভিন্ন দিকটি খুঁজে সীমিত পরিসরে চেষ্টা করুন।|“{b}”-এর নতুন ভূমিকা যুক্ত করার আগে “{a}”-এর নির্দেশিত শর্তগুলো যাচাই করুন।|“{a}” এবং “{b}”-এর ভিন্ন দাবি আলাদা করুন, তারপর ঠিক করুন কোনটি আগে পরীক্ষা করবেন।|“{a}” থেকে “{b}”-তে যাওয়ার আগে বাস্তব সীমা ও থামার মানদণ্ড যাচাই করুন।',
 ur:'«{a}» سے «{b}» کی طرف جاتے ہوئے مشترکہ سمت تلاش کریں اور قابلِ عمل دائرے میں آزمائیں۔|«{b}» کے نئے کردار کو جوڑنے سے پہلے «{a}» کی نشاندہی کردہ شرائط جانچیں۔|«{a}» اور «{b}» کے مختلف تقاضوں میں فرق کریں اور طے کریں کہ پہلے کیا جانچنا ہے۔|«{a}» سے «{b}» کی طرف جانے سے پہلے حقیقی حدود اور رکنے کا معیار جانچیں۔',
 tr:'“{a}”dan “{b}”ye geçerken ortak yönü belirle ve yönetilebilir ölçekte dene.|“{b}”nin yeni rolünü eklemeden önce “{a}”nın işaret ettiği koşulları kontrol et.|“{a}” ile “{b}”nin farklı gerekliliklerini ayır ve önce hangisinin kontrol edileceğine karar ver.|“{a}”dan “{b}”ye geçmeden önce gerçek sınırları ve durma ölçütünü kontrol et.',
 ru:'От «{a}» к «{b}»: определите общее направление и испытайте его в посильном масштабе.|Проверьте условия, на которые указывает «{a}», прежде чем подключать новую роль «{b}».|Различите требования «{a}» и «{b}» и решите, что проверить сначала.|Прежде чем перейти от «{a}» к «{b}», проверьте реальные ограничения и критерий остановки.'
};
const dimensionIntent=['start','general','communicate','practical','release','wait','compare','boundary'];
function foreignPair(a,b,l,theme,kind,label){
 const template=pairGuidance[l].split('|')[kind];
 const relation=template.replace('{a}',sentence(a.text)).replace('{b}',sentence(b.text));
 const direction=dimensionIntent[b.dim[0]]||'general';
 const ti=Math.max(0,languageThemes[l].indexOf(theme));
 // Include one concrete, localized action for the receiving dimension, never two prompts.
 const step=profileAdvice(l,direction,'general',ti).intent;
 return {kind,label,name:a.name+' → '+b.name,relation,text:relation+' '+b.name+' · '+step+'.'};
}
function pairText(a,b,l,theme){
 const kind=pairType(a,b),labels=relationCopy[l],name=a.name+' → '+b.name;
 if(l==='ko'){
 const role=pairRelation(a,b,l)|| (a.reversed!==b.reversed&&kind===1?'한 카드가 보여 주는 제약을 다른 카드의 가능성과 비교하고, 확인할 조건을 구체화하세요.':kind===0?'두 카드가 같은 방향을 비추지만 행동의 순서와 정도는 구분해야 합니다.':kind===1?'첫 카드를 살피지 않고 두 번째 카드로 넘어가기보다 서로 다른 역할을 연결해 보세요.':kind===2?'두 의미를 동시에 밀어붙이면 요구가 충돌할 수 있습니다. 속도와 한도를 정하고 어느 쪽을 먼저 확인할지 결정하세요.':'기대보다 먼저 위험 신호와 실제 제약을 확인해야 합니다.');
 return {kind,label:labels[kind],name,relation:role,text:`${a.name}의 관점(‘${sentence(a.text)}’)에서 ${b.name}의 관점(‘${sentence(b.text)}’)으로 이어집니다. ${role} ${theme}에서는 첫 단계로 ‘${a.hook}’, 다음 단계로 ‘${b.hook}’에 주목하세요.`}
 }
 if(l==='en'){
 const role=pairRelation(a,b,l)|| (kind===0?'The two cards reinforce a theme, but distinguish the pace and order of action.':kind===1?'Connect their distinct roles, rather than treating the second as a replacement for the first.':kind===2?'Trying to satisfy both immediately may create tension; decide the order and a sensible limit.':'Check the concrete constraints and signs of risk before relying on expectations.');
 return {kind,label:labels[kind],name,relation:role,text:`${a.name} suggests “${sentence(a.text)}”; ${b.name} adds “${sentence(b.text)}.” ${role} In ${theme}, consider ${sentence(a.hook)} and then ${sentence(b.hook)}.`}
 }
 return foreignPair(a,b,l,theme,kind,labels[kind])
}
export function makeReading(state,{themeLabel}={}){
 const l=ui[state.locale]?state.locale:'en',ti=Math.max(0,THEMES.indexOf(state.theme)),theme=themeLabel||topics[l]?.[ti]||languageThemes[l][ti],mode=state.mode;
 if(!validChosen(state.chosen,mode,state.deck||'full'))throw Error('Invalid spread');
 const labels=copy(l),p=positions(l,mode),{intent,aspect,detail}=questionProfile(state),profile=profileAdvice(l,intent,aspect,ti,detail);
 const list=state.chosen.map((card,i)=>{
  const m=readCard(card,l,ti),opposite=readCard({...card,reversed:!card.reversed},l,ti),identity=identify(card.id);
  const hook=m.topic||reflectionQuestion[l](m.text,theme),act=m.action||reflectionQuestion[l](m.text,theme);
  const out={...card,...m,hook,action:act,dim:dimensions(card.id,identity.suit,identity.rank,card.reversed),position:p[i]||p[0]};
  const desc=positionTalk[l]?.[posIndex(mode,i)];
  if(l==='ko'){
   out.interpretation=`${m.text}. ${desc}`;
   out.context=`${theme}에서 특히 ‘${hook}’에 주목해 보세요. ${card.reversed?'지금 그 행동을 어렵게 만드는 제약을 확인하고 한 단계 낮춰 시작하세요.':'이미 가능한 자원이나 작은 기회가 있는지 먼저 확인해 보세요.'}`;
   out.possibility=`${act} ${card.reversed?'부담을 줄이고 상황을 다시 선택할 수 있게 만드는 것이 이번 해석의 긍정적 방향입니다.':'결과를 단정하기보다 이 행동이 실제로 어떤 변화를 만드는지 살펴볼 수 있습니다.'}`;
   out.caution=card.reversed?`이 흐름(‘${sentence(m.text)}’)이 반복되는지 살피세요. 반대 극단도 피하세요. ${opposite.action||''}`:`지나치면 반대 방향의 해석(‘${sentence(opposite.text)}’)으로 이어질 수 있습니다. ${opposite.action||''}`;
  }else if(l==='en'){
   out.interpretation=`${m.text}. ${desc}`;
   out.context=`For ${theme}, focus on ${sentence(hook)}. ${card.reversed?'Check what makes this difficult and reduce the scope before beginning.':'Look for one resource or opportunity that is actually available.'}`;
   out.possibility=`${act} ${card.reversed?'The constructive possibility is to lower pressure and restore room to choose.':'Observe what this action actually changes rather than assuming an outcome.'}`;
   out.caution=card.reversed?`Watch for the pattern of ${sentence(m.text)}. Avoid going to the opposite extreme. ${opposite.action||''}`:`If overdone, this can resemble ${sentence(opposite.text)}. ${opposite.action||''}`;
  }else{
   out.interpretation=m.text+'. '+reflectionQuestion[l](m.text,out.position);
   out.context=hook;
   out.possibility=act;out.caution=(card.reversed?m.text:opposite.text)+'. '+(opposite.action||reflectionQuestion[l](opposite.text,theme));
  }
  out.context+=' '+profile.context;
  return out
 });
 const first=list[0],last=list.at(-1),pivot=list.length===3?list[1]:first,pairs=list.slice(1).map((c,i)=>pairText(list[i],c,l,theme));
 const starter=intentText[l]?.[intent]||profile.intent;
 let main,firstAction,avoid,steps,reflection,review;
 if(l==='ko'){
  if(list.length===3){
   main=`출발점은 ${first.name}: ‘${sentence(first.text)}’. ${pivot.position}에서는 ${pivot.name}: ‘${sentence(pivot.text)}’에 주목하세요. ${last.position}의 ${last.name}: ‘${sentence(last.text)}’. ${[...new Set(pairs.map(x=>x.relation))].join(' ')} ${theme}에서는 ‘${pivot.hook}’부터 확인하세요. ${profile.context}`;
  }else main=`${first.name}의 관점: ‘${sentence(first.text)}’. 이 단서를 바탕으로 오늘의 ${theme} 질문을 되돌아보세요. ${first.reversed?'제약이나 반복되는 습관을 먼저 알아차리는 데 집중하세요.':'이미 있는 가능성을 무턱대고 확대하지 말고 구체적인 행동으로 옮겨 보세요.'} 특히 ‘${first.hook}’에 주목하고 실제 상황과 바라는 것을 구분하세요. ${profile.context}`;
  firstAction=`우선 ${first.name}의 ‘${first.hook}’에 관련된 구체적인 상황을 한 가지 적고, 지금 확인 가능한 사실을 지정하세요. ${pairs[0]?.relation||profile.context}`;
  avoid=`${pivot.caution} ${list.length===3?`출발점에서 나타난 반응을 마지막 카드의 가능성에 그대로 적용하지 마세요.`:'같은 질문을 반복해 원하는 답만 고르는 행동은 피하세요.'}`;
  steps=[
   `${first.name}에서 시작합니다. 오늘 실제 경험 중 관련 주제 ‘${first.hook}’에 해당하는 장면 하나를 적고, 관찰한 사실과 추측을 두 칸으로 나눠 보세요.`,
   `${pivot.position}에서 ${pivot.action} ${starter} ${topicActions[l][ti]} ${profile.action}`,
   list.length===3?`${last.name}: ${last.action} ${pairs[1]?.relation||''} 실제 관찰한 변화 한 가지를 기록하고, 기대와 다르면 계획을 조정하세요.`:`시도한 행동의 전후를 비교하세요. ‘${sentence(last.text)}’에서 기대한 변화와 실제 관찰한 결과를 구분하고, 어려웠던 조건을 다음 시도에서 하나만 바꾸세요.`
  ];
  reflection=`${reflectionQuestion[l](pivot.text,theme)} 그 경험에서 내가 직접 바꿀 수 있는 한 가지와 확인 없이는 단정할 수 없는 것은 각각 무엇인가요?`;
  review=`앞으로 이틀에서 사흘 사이 ‘${last.hook}’에 관해 새로 알게 된 일을 기록하세요. 행동했는지·새로운 사실이 생겼는지·부담이 줄었는지 비교하여 다음 선택을 조정하세요.`;
 }else if(l==='en'){
  main=list.length===3?`Begin with ${first.name} and “${sentence(first.text)}”. At ${pivot.position.toLowerCase()}, ${pivot.name} asks you to consider “${sentence(pivot.text)}”. The next possible direction, ${last.name}, highlights “${sentence(last.text)}”. ${pairs.some(x=>x.kind===2)?'These signals can pull in different directions, so adjust your sequence instead of acting on every impulse.':'Give each role its own place in the sequence.'} In ${theme}, first examine ${sentence(pivot.hook)}.`:`${first.name} invites reflection on “${sentence(first.text)}” in relation to ${theme}. ${first.reversed?'Look first at what constrains choice or repeats automatically.':'Turn the possibility into a concrete test instead of expanding it unquestioned.'} Consider ${sentence(first.hook)} and distinguish actual circumstances from hopes.`;
  firstAction=`Write down the point raised by ${pivot.name}: ${sentence(pivot.hook)}. Identify one fact you can verify now. ${pairs[0]?.relation||profile.context}`;
  avoid=`${pivot.caution} ${list.length===3?`Do not carry a reflex suggested by ${first.name} straight into the possibility suggested by ${last.name}.`:'Avoid repeating the same question just to obtain a desired answer.'}`;
  steps=[
   `Start with ${first.name}. Write one real situation related to ${sentence(first.hook)} and separate facts from assumptions.`,
   `Use the focus of ${pivot.name}. ${pivot.action} ${starter} ${profile.action} ${topicActions[l][ti]} Define a realistic time, support need or condition for acting.`,
   list.length===3?`With ${last.name} in mind, ${last.action} ${pairs[1]?.relation||''} Record what you actually observed.`:`Compare your actual outcome with the prior expectation of ${last.name}. Adjust one condition rather than restarting blindly.`
  ];
  reflection=`${reflectionQuestion[l](pivot.text,theme)} What can you change yourself, and what remains uncertain without evidence?`;
  review=`In two or three days, revisit ${sentence(last.hook)}. Record whether you acted, what new information emerged and whether the burden changed; do not treat ${last.name} as a guaranteed outcome.`;
 }else{
  main=list.map(x=>x.position+' — '+x.name+': '+x.text).join(' / ')+(pairs.length?' — '+[...new Set(pairs.map(x=>x.label))].join(' · '):'');
  firstAction=pivot.name+': '+profile.intent+' '+reflectionQuestion[l](pivot.text,theme);
  avoid=pivot.caution;
  steps=[first.name+': '+reflectionQuestion[l](first.text,first.position),pivot.name+': '+starter+' '+profile.action,last.name+': '+reflectionQuestion[l](last.text,last.position)+' '+copy(l)[33]];
  reflection=reflectionQuestion[l](pivot.text,theme);
  review=last.name+': '+last.hook+' '+copy(l)[33];
 }
 if(l!=='ko')main+=' '+profile.context;
 if(profile.safety){main+=' '+profile.safety;avoid+=' '+profile.safety;}
 return {theme,mode,intent,aspect,cards:list,main,pairs,practice:{first:firstAction,avoid,steps,reflection,review}};
}
export {INTENTS,countFor};
