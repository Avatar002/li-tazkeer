import { metaGet, metaSet, type DB } from './index';

const SEED_VERSION = '2';

type CitySeed = [nameEn: string, nameAr: string, cc: string, lat: number, lon: number, tz: string];
const CITIES: CitySeed[] = [
  ['Cairo', 'القاهرة', 'EG', 30.0444, 31.2357, 'Africa/Cairo'],
  ['Giza', 'الجيزة', 'EG', 30.0131, 31.2089, 'Africa/Cairo'],
  ['Alexandria', 'الإسكندرية', 'EG', 31.2001, 29.9187, 'Africa/Cairo'],
  ['Luxor', 'الأقصر', 'EG', 25.6872, 32.6396, 'Africa/Cairo'],
  ['Aswan', 'أسوان', 'EG', 24.0889, 32.8998, 'Africa/Cairo'],
  ['Makkah', 'مكة المكرمة', 'SA', 21.3891, 39.8579, 'Asia/Riyadh'],
  ['Madinah', 'المدينة المنورة', 'SA', 24.5247, 39.5692, 'Asia/Riyadh'],
  ['Riyadh', 'الرياض', 'SA', 24.7136, 46.6753, 'Asia/Riyadh'],
  ['Jeddah', 'جدة', 'SA', 21.4858, 39.1925, 'Asia/Riyadh'],
  ['Dubai', 'دبي', 'AE', 25.2048, 55.2708, 'Asia/Dubai'],
  ['Abu Dhabi', 'أبوظبي', 'AE', 24.4539, 54.3773, 'Asia/Dubai'],
  ['Doha', 'الدوحة', 'QA', 25.2854, 51.531, 'Asia/Qatar'],
  ['Kuwait City', 'مدينة الكويت', 'KW', 29.3759, 47.9774, 'Asia/Kuwait'],
  ['Manama', 'المنامة', 'BH', 26.2285, 50.586, 'Asia/Bahrain'],
  ['Muscat', 'مسقط', 'OM', 23.588, 58.3829, 'Asia/Muscat'],
  ['Baghdad', 'بغداد', 'IQ', 33.3152, 44.3661, 'Asia/Baghdad'],
  ['Amman', 'عمّان', 'JO', 31.9454, 35.9284, 'Asia/Amman'],
  ['Jerusalem', 'القدس', 'PS', 31.7683, 35.2137, 'Asia/Jerusalem'],
  ['Damascus', 'دمشق', 'SY', 33.5138, 36.2765, 'Asia/Damascus'],
  ['Beirut', 'بيروت', 'LB', 33.8938, 35.5018, 'Asia/Beirut'],
  ['Sanaa', 'صنعاء', 'YE', 15.3694, 44.191, 'Asia/Aden'],
  ['Khartoum', 'الخرطوم', 'SD', 15.5007, 32.5599, 'Africa/Khartoum'],
  ['Tripoli', 'طرابلس', 'LY', 32.8872, 13.1913, 'Africa/Tripoli'],
  ['Tunis', 'تونس', 'TN', 36.8065, 10.1815, 'Africa/Tunis'],
  ['Algiers', 'الجزائر', 'DZ', 36.7538, 3.0588, 'Africa/Algiers'],
  ['Casablanca', 'الدار البيضاء', 'MA', 33.5731, -7.5898, 'Africa/Casablanca'],
  ['Rabat', 'الرباط', 'MA', 34.0209, -6.8416, 'Africa/Casablanca'],
  ['Istanbul', 'إسطنبول', 'TR', 41.0082, 28.9784, 'Europe/Istanbul'],
  ['Ankara', 'أنقرة', 'TR', 39.9334, 32.8597, 'Europe/Istanbul'],
  ['Tehran', 'طهران', 'IR', 35.6892, 51.389, 'Asia/Tehran'],
  ['Karachi', 'كراتشي', 'PK', 24.8607, 67.0011, 'Asia/Karachi'],
  ['Lahore', 'لاهور', 'PK', 31.5497, 74.3436, 'Asia/Karachi'],
  ['Islamabad', 'إسلام آباد', 'PK', 33.6844, 73.0479, 'Asia/Karachi'],
  ['Dhaka', 'دكا', 'BD', 23.8103, 90.4125, 'Asia/Dhaka'],
  ['Delhi', 'دلهي', 'IN', 28.6139, 77.209, 'Asia/Kolkata'],
  ['Jakarta', 'جاكرتا', 'ID', -6.2088, 106.8456, 'Asia/Jakarta'],
  ['Kuala Lumpur', 'كوالالمبور', 'MY', 3.139, 101.6869, 'Asia/Kuala_Lumpur'],
  ['Singapore', 'سنغافورة', 'SG', 1.3521, 103.8198, 'Asia/Singapore'],
  ['London', 'لندن', 'GB', 51.5074, -0.1278, 'Europe/London'],
  ['Paris', 'باريس', 'FR', 48.8566, 2.3522, 'Europe/Paris'],
  ['Berlin', 'برلين', 'DE', 52.52, 13.405, 'Europe/Berlin'],
  ['Frankfurt', 'فرانكفورت', 'DE', 50.1109, 8.6821, 'Europe/Berlin'],
  ['Madrid', 'مدريد', 'ES', 40.4168, -3.7038, 'Europe/Madrid'],
  ['New York', 'نيويورك', 'US', 40.7128, -74.006, 'America/New_York'],
  ['Los Angeles', 'لوس أنجلوس', 'US', 34.0522, -118.2437, 'America/Los_Angeles'],
  ['Toronto', 'تورونتو', 'CA', 43.6532, -79.3832, 'America/Toronto'],
  ['Sydney', 'سيدني', 'AU', -33.8688, 151.2093, 'Australia/Sydney'],
];

// Streams verified from the stations' public listings; users can add/remove their own in the Radio screen.
type RadioSeed = [id: string, nameAr: string, nameEn: string, cc: string, url: string];
const RADIO: RadioSeed[] = [
  ['quran-cairo', 'إذاعة القرآن الكريم من القاهرة', 'Quran Radio — Cairo', 'EG', 'https://stream.radiojar.com/8s5u5tpdtwzuv'],
  ['quran-saudi', 'إذاعة القرآن الكريم من السعودية', 'Quran Radio — Saudi Arabia', 'SA', 'https://stream.radiojar.com/0tpy1h0kxtzuv'],
];

type AdhkarSeed = [id: string, category: string, ar: string, en: string, source: string, repeat: number];
const ADHKAR: AdhkarSeed[] = [
  ['salawat-1', 'salawat', 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ', 'O Allah, send prayers and peace upon our Prophet Muhammad ﷺ', '', 1],
  ['dhikr-subhan', 'dhikr', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', 'Glory and praise be to Allah; glory be to Allah the Magnificent', 'Bukhari & Muslim', 1],
  ['dhikr-istighfar', 'dhikr', 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ الْحَيَّ الْقَيُّومَ وَأَتُوبُ إِلَيْهِ', 'I seek forgiveness from Allah the Magnificent, there is no god but Him, the Ever-Living, the Sustainer, and I repent to Him', 'Abu Dawud, Tirmidhi', 3],
  ['dhikr-hawqala', 'dhikr', 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'There is no power and no strength except with Allah', 'Bukhari & Muslim', 1],
  ['dua-hasana', 'dua', 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', 'Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire', 'Quran 2:201', 1],
  ['dua-ibadah', 'dua', 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ', 'O Allah, help me to remember You, to thank You, and to worship You well', 'Abu Dawud, Nasai', 1],
  ['dua-sadr', 'dua', 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي', 'My Lord, expand my chest and ease my task for me', 'Quran 20:25-26', 1],
  ['dua-ilm', 'dua', 'رَبِّ زِدْنِي عِلْمًا', 'My Lord, increase me in knowledge', 'Quran 20:114', 1],
  ['dua-afw', 'dua', 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي', 'O Allah, You are Pardoning and love to pardon, so pardon me', 'Tirmidhi, Ibn Majah', 1],
  ['dua-qulub', 'dua', 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ', 'O Turner of hearts, keep my heart firm upon Your religion', 'Tirmidhi', 1],
  ['dua-hasbi', 'dua', 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ', 'Allah is sufficient for me; there is no god but Him; in Him I trust, and He is the Lord of the Mighty Throne', 'Quran 9:129', 7],
  ['dua-yunus', 'dua', 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ', 'There is no god but You; glory be to You; indeed I was among the wrongdoers', 'Quran 21:87', 1],
  ['dua-huda', 'dua', 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى', 'O Allah, I ask You for guidance, piety, chastity and self-sufficiency', 'Muslim', 1],
  ['morning-bika', 'morning', 'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ', 'O Allah, by You we enter the morning and by You we enter the evening; by You we live and die, and to You is the resurrection', 'Tirmidhi', 1],
  ['morning-bismillah', 'morning', 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', 'In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing', 'Abu Dawud, Tirmidhi', 3],
  ['evening-bika', 'evening', 'اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ', 'O Allah, by You we enter the evening and by You we enter the morning; by You we live and die, and to You is the final return', 'Tirmidhi', 1],
  ['evening-bismillah', 'evening', 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', 'In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing', 'Abu Dawud, Tirmidhi', 3],
];

type DhikrSeed = [id: string, ar: string, en: string, hotkey: string];
const DHIKR: DhikrSeed[] = [
  ['subhanallah', 'سُبْحَانَ اللَّهِ', 'SubhanAllah', 'CommandOrControl+Alt+1'],
  ['alhamdulillah', 'الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'CommandOrControl+Alt+2'],
  ['allahu-akbar', 'اللَّهُ أَكْبَرُ', 'Allahu Akbar', 'CommandOrControl+Alt+3'],
  ['astaghfirullah', 'أَسْتَغْفِرُ اللَّهَ', 'Astaghfirullah', 'CommandOrControl+Alt+4'],
  ['salawat', 'صَلِّ عَلَى مُحَمَّدٍ ﷺ', 'Salawat', 'CommandOrControl+Alt+5'],
];

type OccasionSeed = [id: string, ar: string, en: string, kind: string, month: number | null, day: number, lead: string];
const OCCASIONS: OccasionSeed[] = [
  ['muharram', 'شهر الله المحرم (من الأشهر الحرم)', 'Muharram — a sacred month', 'sacred-month', 1, 1, '1,0'],
  ['ashura', 'يوم عاشوراء', 'Day of Ashura', 'ashura', 1, 10, '1,0'],
  ['rajab', 'شهر رجب (من الأشهر الحرم)', 'Rajab — a sacred month', 'sacred-month', 7, 1, '1,0'],
  ['ramadan', 'شهر رمضان المبارك', 'Ramadan', 'ramadan', 9, 1, '7,1,0'],
  ['eid-fitr', 'عيد الفطر المبارك', 'Eid al-Fitr', 'eid', 10, 1, '1,0'],
  ['dhul-qadah', 'شهر ذو القعدة (من الأشهر الحرم)', 'Dhul-Qa\u2019dah — a sacred month', 'sacred-month', 11, 1, '1,0'],
  ['dhul-hijjah', 'شهر ذو الحجة (من الأشهر الحرم)', 'Dhul-Hijjah — a sacred month', 'sacred-month', 12, 1, '1,0'],
  ['arafah', 'يوم عرفة', 'Day of Arafah', 'blessed-day', 12, 9, '1,0'],
  ['eid-adha', 'عيد الأضحى المبارك', 'Eid al-Adha', 'eid', 12, 10, '1,0'],
  ['white-days', 'الأيام البيض (١٣ و١٤ و١٥)', 'The White Days (13th–15th)', 'white-days', null, 13, '1,0'],
];

type NameSeed = [id: string, ar: string, en: string];
const HADITH_CATEGORIES: NameSeed[] = [
  ['iman', 'الإيمان والعقيدة', 'Faith'], ['purity-prayer', 'الطهارة والصلاة', 'Purity & Prayer'], ['fasting', 'الصيام', 'Fasting'],
  ['zakat-charity', 'الزكاة والصدقة', 'Zakat & Charity'], ['hajj', 'الحج والعمرة', 'Hajj & Umrah'], ['akhlaq', 'الأخلاق والآداب', 'Manners & Character'],
  ['family', 'الأسرة والنكاح', 'Family & Marriage'], ['muamalat', 'المعاملات', 'Transactions'], ['knowledge', 'العلم', 'Knowledge'],
  ['dhikr-dua', 'الذكر والدعاء', 'Dhikr & Supplication'], ['prophets-sahaba', 'أخبار الأنبياء والصحابة', 'Prophets & Companions'],
];
const FATWA_CATEGORIES: NameSeed[] = [
  ['purity', 'الطهارة', 'Purity'], ['prayer', 'الصلاة', 'Prayer'], ['fasting', 'الصيام', 'Fasting'], ['zakat', 'الزكاة', 'Zakat'],
  ['hajj-umrah', 'الحج والعمرة', 'Hajj & Umrah'], ['transactions', 'المعاملات والبيوع', 'Transactions & Trade'],
  ['finance-banking', 'المال والبنوك', 'Finance & Banking'], ['food-drink', 'الأطعمة والأشربة', 'Food & Drink'],
  ['family', 'الأسرة والزواج', 'Family & Marriage'], ['manners', 'الآداب والسلوك', 'Manners & Conduct'],
  ['medical', 'المسائل الطبية', 'Medical Matters'], ['work-study', 'العمل والدراسة', 'Work & Study'],
  ['technology', 'التقنية والإنترنت', 'Technology & Internet'],
];

// Only channels whose official status was confirmed from public sources; users/data files can add more.
type ChannelSeed = [id: string, cc: string, ar: string, en: string, kind: string, website: string | null, phone: string | null, notesAr: string, notesEn: string];
const ZAKAT_CHANNELS: ChannelSeed[] = [
  ['eg-zakat-house', 'EG', 'بيت الزكاة والصدقات المصري', 'Egyptian House of Zakat and Charity', 'supervised', null, null, 'هيئة مستقلة يشرف عليها الأزهر الشريف لجمع الزكاة وصرفها', 'Independent body supervised by Al-Azhar that collects and disburses zakat'],
  ['eg-food-bank', 'EG', 'بنك الطعام المصري', 'Egyptian Food Bank', 'registered-ngo', null, null, 'أجازت دار الإفتاء المصرية دفع الزكاة له بشرط وصولها إلى الفقراء والمساكين', 'Dar Al-Ifta permits paying zakat to it provided funds reach the poor and needy'],
  ['eg-misr-el-kheir', 'EG', 'مؤسسة مصر الخير', 'Misr El-Kheir Foundation', 'registered-ngo', null, null, 'جمعية أهلية مسجلة بوزارة التضامن الاجتماعي (قانون ١٤٩ لسنة ٢٠١٩) — تأكد من تسجيل أي جهة قبل الدفع', 'Registered NGO under the Ministry of Social Solidarity (Law 149/2019) — always verify registration before paying'],
  ['sa-ehsan', 'SA', 'المنصة الوطنية للعمل الخيري «إحسان»', 'Ehsan — National Platform for Charitable Work', 'government', 'https://ehsan.sa', '8001247000', 'منصة حكومية تشرف عليها الهيئة السعودية للبيانات والذكاء الاصطناعي (سدايا)', 'Government platform supervised by SDAIA; donations via website, app or call centre'],
];

const HABITS = ['الصلوات في وقتها', 'أذكار الصباح والمساء', 'ورد القرآن', 'الاستغفار', 'صدقة ولو يسيرة'];

export function seedBuiltins(db: DB): void {
  if (metaGet(db, 'seed_version') === SEED_VERSION) return;

  db.transaction(() => {
    const city = db.prepare(
      'INSERT OR IGNORE INTO cities (id, name_en, name_ar, country_code, latitude, longitude, timezone) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    CITIES.forEach((c, i) => city.run(i + 1, c[0], c[1], c[2], c[3], c[4], c[5]));

    const radio = db.prepare(
      'INSERT OR IGNORE INTO radio_streams (id, name_ar, name_en, country_code, url, enabled, builtin, sort) VALUES (?, ?, ?, ?, ?, 1, 1, ?)',
    );
    RADIO.forEach((r, i) => radio.run(r[0], r[1], r[2], r[3], r[4], i));

    const adhkar = db.prepare(
      'INSERT OR IGNORE INTO adhkar (id, category, text_ar, translation_en, source, repeat_count, enabled, sort) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
    );
    ADHKAR.forEach((a, i) => adhkar.run(a[0], a[1], a[2], a[3], a[4] || null, a[5], i));

    const dhikr = db.prepare('INSERT OR IGNORE INTO dhikr_items (id, text_ar, text_en, hotkey, sort) VALUES (?, ?, ?, ?, ?)');
    DHIKR.forEach((d, i) => dhikr.run(d[0], d[1], d[2], d[3], i));

    const occ = db.prepare(
      'INSERT OR IGNORE INTO occasions (id, name_ar, name_en, kind, hijri_month, hijri_day, lead_days, enabled) VALUES (?, ?, ?, ?, ?, ?, ?, 1)',
    );
    OCCASIONS.forEach((o) => occ.run(o[0], o[1], o[2], o[3], o[4], o[5], o[6]));

    const hc = db.prepare('INSERT OR IGNORE INTO hadith_categories (id, name_ar, name_en, sort) VALUES (?, ?, ?, ?)');
    HADITH_CATEGORIES.forEach((c, i) => hc.run(c[0], c[1], c[2], i));
    const fc = db.prepare('INSERT OR IGNORE INTO fatwa_categories (id, name_ar, name_en, sort) VALUES (?, ?, ?, ?)');
    FATWA_CATEGORIES.forEach((c, i) => fc.run(c[0], c[1], c[2], i));
    const zc = db.prepare(
      `INSERT OR IGNORE INTO zakat_channels (id, country_code, name_ar, name_en, kind, website, phone, notes_ar, notes_en, enabled, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    );
    ZAKAT_CHANNELS.forEach((z, i) => zc.run(z[0], z[1], z[2], z[3], z[4], z[5], z[6], z[7], z[8], i));

    const habitCount = (db.prepare('SELECT COUNT(*) AS n FROM journal_habits').get() as { n: number }).n;
    if (habitCount === 0) {
      const habit = db.prepare('INSERT INTO journal_habits (name, sort, active) VALUES (?, ?, 1)');
      HABITS.forEach((h, i) => habit.run(h, i));
    }

    db.prepare('INSERT OR IGNORE INTO khatma (id, ayah_id, started_at, updated_at) VALUES (1, 1001, ?, ?)').run(Date.now(), Date.now());
    metaSet(db, 'seed_version', SEED_VERSION);
  })();
}
