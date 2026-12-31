// Visible action starts the complete preparation ritual, never the ambient loop.
const rows={
 ko:['카드 선택 시작','카드를 섞고 펼치는 중입니다…','기다리는 화면입니다. 카드 선택 시작을 누르면 본 연출이 시작됩니다.'],
 en:['Start card selection','Shuffling and laying out the cards…','This is the waiting scene. Start card selection to begin the full ritual.'],
 ja:['カード選択を始める','カードをシャッフルしています…','待機画面です。カード選択を始めるとリーディングが始まります。'],
 zh:['开始选牌','正在洗牌并整理牌面…','这是等待画面。开始选牌时将开始完整流程。'],
 es:['Empezar a elegir cartas','Barajando y colocando las cartas…','Esta es la escena de espera. Empieza a elegir para iniciar el ritual completo.'],
 fr:['Commencer le choix des cartes','Mélange et disposition des cartes…','C’est la scène d’attente. Commencez le choix pour lancer le rituel complet.'],
 de:['Kartenauswahl beginnen','Die Karten werden gemischt und ausgelegt…','Dies ist die Warteszene. Starte die Auswahl für das vollständige Ritual.'],
 pt:['Começar a escolher cartas','Embaralhando e dispondo as cartas…','Esta é a cena de espera. Comece a escolha para iniciar o ritual completo.'],
 id:['Mulai memilih kartu','Mengocok dan menata kartu…','Ini adegan menunggu. Mulai pilihan untuk ritual lengkap.'],
 ms:['Mula memilih kad','Mengocok dan menyusun kad…','Ini adegan menunggu. Mula pilihan untuk ritual lengkap.'],
 hi:['कार्ड चुनना शुरू करें','कार्ड फेंटकर बिछाए जा रहे हैं…','यह प्रतीक्षा दृश्य है। पूरी प्रक्रिया के लिए कार्ड चुनना शुरू करें।'],
 th:['เริ่มเลือกไพ่','กำลังสับและวางไพ่…','นี่คือฉากรอ เริ่มเลือกไพ่เพื่อเข้าสู่ขั้นตอนเต็ม'],
 vi:['Bắt đầu chọn bài','Đang xáo và trải bài…','Đây là cảnh chờ. Bắt đầu chọn bài để vào nghi thức đầy đủ.'],
 ar:['ابدأ اختيار البطاقات','جارٍ خلط البطاقات وترتيبها…','هذا مشهد الانتظار. ابدأ الاختيار لبدء الطقس الكامل.'],
 bn:['কার্ড বাছাই শুরু করুন','কার্ড মেশানো ও সাজানো হচ্ছে…','এটি অপেক্ষার দৃশ্য। পূর্ণ প্রক্রিয়ার জন্য কার্ড বাছাই শুরু করুন।'],
 ur:['کارڈ چننا شروع کریں','کارڈ ملائے اور بچھائے جا رہے ہیں…','یہ انتظار کا منظر ہے۔ مکمل عمل کے لیے کارڈ چننا شروع کریں۔'],
 tr:['Kart seçimine başla','Kartlar karıştırılıyor ve diziliyor…','Bu bekleme sahnesi. Tam ritüel için kart seçimine başla.'],
 ru:['Начать выбор карт','Карты перемешиваются и раскладываются…','Это сцена ожидания. Начните выбор карт для полного ритуала.']
};
const toggles={"ko": ["대기 동작 멈추기", "대기 동작 켜기"], "en": ["Pause ambient motion", "Resume ambient motion"], "ja": ["待機の動きを止める", "待機の動きを再開する"], "zh": ["暂停等待画面", "继续等待画面"], "es": ["Pausar escena de espera", "Reanudar escena de espera"], "fr": ["Mettre la scène en pause", "Reprendre la scène"], "de": ["Warteszene anhalten", "Warteszene fortsetzen"], "pt": ["Pausar cena de espera", "Retomar cena de espera"], "id": ["Jeda adegan menunggu", "Lanjutkan adegan menunggu"], "ms": ["Jeda adegan menunggu", "Sambung adegan menunggu"], "hi": ["प्रतीक्षा दृश्य रोकें", "प्रतीक्षा दृश्य फिर चलाएँ"], "th": ["หยุดฉากรอชั่วคราว", "เล่นฉากรอต่อ"], "vi": ["Tạm dừng cảnh chờ", "Tiếp tục cảnh chờ"], "ar": ["أوقف مشهد الانتظار مؤقتًا", "استأنف مشهد الانتظار"], "bn": ["অপেক্ষার দৃশ্য থামান", "অপেক্ষার দৃশ্য চালু করুন"], "ur": ["انتظار کا منظر روکیں", "انتظار کا منظر جاری کریں"], "tr": ["Bekleme sahnesini duraklat", "Bekleme sahnesini sürdür"], "ru": ["Приостановить сцену ожидания", "Продолжить сцену ожидания"]};
export const ritualWaitCopy=l=>[...(rows[l]||rows.en),...(toggles[l]||toggles.en)];
