import { PRAYER_NAMES, type LangCode, type PrayerName } from '@shared/types';

interface Strings {
  open: string;
  next: string;
  stopAudio: string;
  dhikrBar: string;
  pause: string;
  resume: string;
  quit: string;
  prayers: Record<PrayerName, string>;
}

const P = (a: string, b: string, c: string, d: string, e: string): Record<PrayerName, string> => ({ fajr: a, dhuhr: b, asr: c, maghrib: d, isha: e });
const latin = P('Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha');

export const TRAY_STRINGS: Record<LangCode, Strings> = {
  ar: { open: 'فتح لِلتَّذْكِير', next: 'الصلاة القادمة', stopAudio: 'إيقاف الصوت', dhikrBar: 'شريط الذكر السريع', pause: 'إيقاف التذكيرات ساعة', resume: 'استئناف التذكيرات', quit: 'إنهاء', prayers: P('الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء') },
  en: { open: 'Open Li-Tazkeer', next: 'Next prayer', stopAudio: 'Stop audio', dhikrBar: 'Quick dhikr bar', pause: 'Pause reminders for 1 hour', resume: 'Resume reminders', quit: 'Quit', prayers: latin },
  es: { open: 'Abrir Li-Tazkeer', next: 'Próxima oración', stopAudio: 'Detener audio', dhikrBar: 'Barra de dhikr rápida', pause: 'Pausar recordatorios 1 hora', resume: 'Reanudar recordatorios', quit: 'Salir', prayers: latin },
  fr: { open: 'Ouvrir Li-Tazkeer', next: 'Prochaine prière', stopAudio: 'Arrêter le son', dhikrBar: 'Barre de dhikr rapide', pause: 'Suspendre les rappels 1 h', resume: 'Reprendre les rappels', quit: 'Quitter', prayers: latin },
  ur: { open: 'لِلتَّذْكِير کھولیں', next: 'اگلی نماز', stopAudio: 'آواز بند کریں', dhikrBar: 'فوری ذکر بار', pause: 'ایک گھنٹے کے لیے یاد دہانیاں روکیں', resume: 'یاد دہانیاں بحال کریں', quit: 'بند کریں', prayers: P('فجر', 'ظہر', 'عصر', 'مغرب', 'عشاء') },
  id: { open: 'Buka Li-Tazkeer', next: 'Salat berikutnya', stopAudio: 'Hentikan audio', dhikrBar: 'Bilah zikir cepat', pause: 'Jeda pengingat 1 jam', resume: 'Lanjutkan pengingat', quit: 'Keluar', prayers: P('Subuh', 'Zuhur', 'Asar', 'Magrib', 'Isya') },
  tr: { open: 'Li-Tazkeer\u2019i aç', next: 'Sonraki namaz', stopAudio: 'Sesi durdur', dhikrBar: 'Hızlı zikir çubuğu', pause: 'Hatırlatıcıları 1 saat duraklat', resume: 'Hatırlatıcıları sürdür', quit: 'Çık', prayers: P('Sabah', 'Öğle', 'İkindi', 'Akşam', 'Yatsı') },
  de: { open: 'Li-Tazkeer öffnen', next: 'Nächstes Gebet', stopAudio: 'Audio stoppen', dhikrBar: 'Schnelle Dhikr-Leiste', pause: 'Erinnerungen 1 Std. pausieren', resume: 'Erinnerungen fortsetzen', quit: 'Beenden', prayers: latin },
};

export { PRAYER_NAMES };
