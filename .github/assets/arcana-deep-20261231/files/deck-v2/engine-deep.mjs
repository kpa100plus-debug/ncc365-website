// Deep reading extension. Legacy link parsing and deterministic 22/78-card algorithms remain intact.
import {day,seed,deal as legacyDeal,parse as legacyParse,urlFor as legacyUrl,validChosen as originalValid,THEMES,MODES as LEGACY_MODES} from './engine-full.mjs';
export {day,seed,THEMES};
export const MODES=[...LEGACY_MODES,'deep'];
export const INTENTS=['general','start','communicate','compare','wait','release','boundary','practical'];
export const countFor=mode=>['three','deep'].includes(mode)?3:1;
export const validChosen=(chosen,mode,deck)=>originalValid(chosen,countFor(mode)===3?'three':mode,deck);
export const ASPECTS=['general','work','relationship','money','learning','routine','timing','evidence','responsibility','health','investment','legal'];
export const cleanQuestion=v=>String(v??'').replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').replace(/\s+/g,' ').trim().slice(0,180);
const patterns=[
 ['boundary',/경계|거절|부담|압박|통제|boundar|pressure|refus|limit|断る|境界|拒绝|压力|límite|grenze|batas|had |सीमा|حدود|ขอบเขต|giới hạn|সীমা|حد|sınır|границ/i],
 ['release',/그만|포기|마무리|헤어질|떠날|끊을|let go|end |stop|leave|quit|release|やめ|別れ|结束|放下|terminar|soltar|beenden|quitter|berhenti|melepaskan|छोड़|توقف|หยุด|buông|ছেড়ে|چھوڑ|bırak|прекратить/i],
 ['communicate',/말할|말해|연락|대화|고백|소통|표현|talk|communicat|message|contact|conversation|confess|話|連絡|沟通|联系|hablar|mensaje|parler|sprechen|kontakt|berbicara|berbincang|बात|تواصل|สื่อสาร|nói chuyện|কথা|بات|konuş|общени/i],
 ['compare',/비교|선택|결정|어느|이직|고민|둘 중|compare|choose|decid|choice|option|どちら|選ぶ|选择|比较|decidir|choisir|wählen|vergleich|pilih|banding|चुन|तुलना|اختيار|เปรียบเทียบ|chọn|lựa chọn|তুলনা|انتخاب|karşılaştır|выбор/i],
 ['wait',/기다릴|언제|타이밍|기다려|서두르|wait|timing|when|patience|待つ|いつ|等待|何时|esperar|attendre|warten|menunggu|tunggu|प्रतीक्षा|انتظار|รอ|chờ|অপেক্ষা|انتظار|bekle|ждать/i],
 ['start',/시작|새로|도전|첫 |배울|begin|start|new |learn|first |try |始め|新しい|开始|尝试|empezar|nouveau|beginnen|anfang|mulai|belajar|शुरू|بداية|เริ่ม|bắt đầu|শুরু|شروع|başla|начать/i],
 ['practical',/비용|예산|방법|준비|계획|수입|지출|실행|계약|budget|cost|plan|prepare|spend|money|work|予算|計画|预算|计划|planificar|kosten|planung|budget|biaya|rencana|kos|योजना|बजट|تكلفة|งบประมาณ|chi phí|ব্যয়|خرچ|maliyet|расход/i]
];
export function intentFor(question){const q=cleanQuestion(question);return patterns.find(([,r])=>r.test(q))?.[0]||'general'}
const aspects=[
 ['health',/약물|약을|약이|약 먹|약 복|약 중단|복용|처방|진단|병원|수술|치료|medication|dose|doctor|diagnos|treat|surgery|薬|診断|药物|治疗|médic|medicament|Medikament|obat|ubat|दवा|دواء|ยา|thuốc|ওষুধ|دوا|ilaç|лекарств/i],
 ['investment',/투자|대출|주식|몰빵|코인|레버리지|파산|invest|borrow|stock|loan|leverag|crypto|投資|投资|借贷|inversi|investir|Anlage|saham|निवेश|استثمار|ลงทุน|đầu tư|বিনিয়োগ|سرمایہ|yatırım|инвест/i],
 ['legal',/소송|법률|합법|불법|변호사|고소|계약 분쟁|legal|lawsuit|lawyer|court|法的|訴訟|法律|诉讼|abogado|jurid|Rechtsanwalt|hukum|कानून|قانون|กฎหมาย|pháp lý|আইন|قانون|hukuk|суд/i],
 ['work',/이직|직장|사업|직업|업무|프로젝트|회의|동료|팀 |상사|취업|job|career|boss|team|work|project|meeting|転職|仕事|職場|工作|职场|proyecto|emploi|Arbeit|pekerjaan|kerja|काम|عمل|งาน|công việc|কাজ|کام|iş |работ/i],
 ['relationship',/결혼|연인|가족|친구|상대|갈등|사랑|데이트|소개팅|답장|관계|고백|marry|marriage|partner|date|friend|conflict|relationship|family|結婚|恋愛|关系|婚姻|pareja|relation|Beziehung|keluarga|hubungan|रिश्ता|علاقة|ความสัมพันธ์|quan hệ|সম্পর্ক|رشتہ|ilişki|отношен/i],
 ['money',/예산|비용|지출|소비|저축|돈 |재정|salary|cost|budget|spend|savings|money|予算|支出|预算|花费|presupuesto|gasto|dépense|Geld|biaya|wang|पैसा|ميزانية|งบ|chi tiêu|টাকা|پیسہ|bütçe|бюджет/i],
 ['learning',/공부|학습|시험|합격|수업|배울|learning|study|exam|school|勉強|試験|学习|考试|estudi|étud|Lernen|belajar|पढ़|دراسة|เรียน|học|পড়াশোনা|مطالعہ|öğren|учеб/i],
 ['routine',/습관|루틴|수면|휴식|스트레스|운동|routine|habit|rest|sleep|stress|習慣|睡眠|习惯|休息|hábito|repos|Gewohnheit|rutin|आदत|عادة|พัก|thói quen|অভ্যাস|عادت|alışkanlık|привыч/i],
 ['timing',/언제|기한|시간|일정|마감|기간|when|deadline|schedule|timing|time|いつ|期限|时间|何时|cuándo|quand|Zeit|waktu|समय|وقت|เวลา|thời gian|সময়|وقت|zaman|врем/i],
 ['evidence',/근거|사실|확인|검증|정보|증거|evidence|fact|verify|information|確認|事実|事实|证据|evidencia|preuve|Beleg|bukti|तथ्य|دليل|หลักฐาน|bằng chứng|প্রমাণ|ثبوت|kanıt|доказ/i],
 ['responsibility',/책임|의무|약속|협의|권한|역할|responsib|promise|duty|commitment|責任|約束|负责|责任|responsab|Verantwort|tanggung|जिम्मेदारी|مسؤولية|ความรับผิดชอบ|trách nhiệm|দায়িত্ব|ذمہ|sorumluluk|ответствен/i]
];
export function aspectFor(question){const q=cleanQuestion(question);return aspects.find(([,r])=>r.test(q))?.[0]||'general'}
const DETAILS=['general','pay','travel','load','manager','contact','consent','timeline'];
const detailPatterns=[
 ['pay',/보수|연봉|급여|월급|임금|수당|salary|pay|wage|compensation|給与|薪资|salario|salaire|Gehalt/i],
 ['travel',/출퇴근|통근|이동거리|교통|commute|transport|travel time|通勤|通勤时间|trajet|Arbeitsweg/i],
 ['load',/업무량|일의 범위|과로|부담|workload|work scope|overtime|残業|工作量|charge de travail|Arbeitslast/i],
 ['manager',/상사|관리자|팀장|매니저|동료|manager|supervisor|boss|colleague|上司|经理|chef|Vorgesetzte/i],
 ['contact',/답장|연락|답변|메시지|message|reply|response|連絡|回复|mensaje|réponse/i],
 ['consent',/동의|합의|허락|consent|agreement|permission|同意|合意|acuerdo|accord/i],
 ['timeline',/마감|기한|일정|deadline|schedule|期限|截止日期|fecha límite|délai/i]
];
export function questionProfile(state){const q=cleanQuestion(state.question);return {intent:q?intentFor(q):INTENTS.includes(state.intent)?state.intent:'general',aspect:q?aspectFor(q):ASPECTS.includes(state.aspect)?state.aspect:'general',detail:q?(detailPatterns.find(([,r])=>r.test(q))?.[0]||'general'):DETAILS.includes(state.detail)?state.detail:'general'}}

export function deal(date,mode,theme,s,deck='full'){return legacyDeal(date,mode,theme,s,deck)}
export function parse(url,locale){
 const original=new URL(url),q=original.searchParams,mode=MODES.includes(q.get('mode'))?q.get('mode'):'daily';
 const theme=THEMES.includes(q.get('theme'))?q.get('theme'):'self';
 // A historical URL without deck=full stays major. A fresh question-first session is full.
 const oldLink=q.has('cards')||q.has('card')||q.has('spread')||q.has('deck')||q.has('seed');
 const deck=oldLink?(q.get('deck')==='full'?'full':'major'):'full';
 const u=new URL(original);if(mode==='deep')u.searchParams.set('mode','three');
 if(deck==='full')u.searchParams.set('deck','full');
 const x=legacyParse(u.toString(),locale);
 const decodedMode=q.has('card')&&!q.has('mode')?x.mode:mode;
 return {...x,mode:decodedMode,theme:decodedMode==='daily'&&oldLink&&deck==='major'?x.theme:theme,deck,chosen:validChosen(x.chosen,decodedMode,deck)?x.chosen:[],question:'',intent:'general',aspect:'general',detail:'general'};
}
// Share and address state has an explicit public allowlist. Inferred focus, aspect,
// detail, personal question, journal and favorites never enter a new URL/export.
export function publicReadingState(state){
 return {date:state.date,mode:state.mode,theme:state.theme,locale:state.locale,
 seed:state.seed,deck:state.deck,chosen:(state.chosen||[]).map(c=>({id:c.id,reversed:c.reversed}))};
}
export function urlFor(state,base){
 const safe=publicReadingState(state),x=new URL(legacyUrl(safe,base));
 if(safe.mode==='deep')x.searchParams.set('mode','deep');
 if(safe.deck==='full')x.searchParams.set('deck','full');
 return x.toString();
}
export function normalizeSaved(x){
 if(!x||!MODES.includes(x.mode)||!THEMES.includes(x.theme))return null;
 const deck=x.deck==='full'?'full':'major'; if(!validChosen(x.chosen,x.mode,deck))return null;
 const profile=questionProfile(x);const date=typeof x.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)?x.date:''; const {name,dob,birth,birthDate,privateProfile,profileName,profileBirth,...stored}=x; const privateSymbol=Number.isInteger(x.privateSymbol)&&x.privateSymbol>=1&&x.privateSymbol<=9?x.privateSymbol:null; return {...stored,deck,date,question:cleanQuestion(x.question),...profile,privateSymbol,favorite:x.favorite===true};
}
export function signature(x){return JSON.stringify([x.date,x.mode,x.theme,x.deck,x.chosen,x.intent||'general',x.aspect||'general',cleanQuestion(x.question),x.privateSymbol||null])}
