export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends readonly unknown[] ? T[K] : T[K] extends object ? DeepPartial<T[K]> : T[K];
};

export const PRAYER_NAMES = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type PrayerName = (typeof PRAYER_NAMES)[number];
export type TimelineName = PrayerName | 'sunrise';

export const CALC_METHODS = [
  'MuslimWorldLeague', 'Egyptian', 'Karachi', 'UmmAlQura', 'Dubai', 'MoonsightingCommittee',
  'NorthAmerica', 'Kuwait', 'Qatar', 'Singapore', 'Tehran', 'Turkey',
] as const;
export type CalcMethodId = (typeof CALC_METHODS)[number];

export const LANGS = ['ar', 'en', 'es', 'fr', 'ur', 'id', 'tr', 'de'] as const;
export type LangCode = (typeof LANGS)[number];
export const RTL_LANGS: readonly LangCode[] = ['ar', 'ur'];

export const AUDIO_FILES = { adhan: '044--.mp3', salawat: 'saly-3ala-mo7amad.mp3' } as const;
export type AlertKind = keyof typeof AUDIO_FILES;

export interface Settings {
  language: LangCode;
  theme: 'dark' | 'light' | 'system';
  location: {
    mode: 'auto' | 'manual';
    cityId: number | null;
    name: string;
    latitude: number;
    longitude: number;
    timezone: string;
  };
  prayer: {
    method: CalcMethodId;
    madhab: 'shafi' | 'hanafi';
    highLatitudeRule: 'auto' | 'middle-of-the-night' | 'seventh-of-the-night' | 'twilight-angle';
    adjustments: Record<TimelineName, number>;
    hijriOffset: number;
  };
  adhan: {
    enabled: boolean;
    perPrayer: Record<PrayerName, boolean>;
    volume: number;
    snoozeMinutes: number;
    customPath: string | null;
  };
  preAlert: { enabled: boolean; minutes: number };
  periodic: {
    enabled: boolean;
    intervalMinutes: number;
    mode: 'salawat' | 'dua' | 'mixed';
    playAudio: boolean;
    volume: number;
    activeFrom: string;
    activeTo: string;
    toastSeconds: number;
  };
  idle: { enabled: boolean; thresholdMinutes: number; interactive: boolean };
  dhikrBar: { enabled: boolean; opacity: number; x: number | null; y: number | null; hotkeysEnabled: boolean };
  radio: { lastStreamId: string | null; volume: number };
  occasions: { enabled: boolean; notifyHour: number };
  system: { autoStart: boolean; startHidden: boolean; closeToTray: boolean };
  zakat: {
    nisabBasis: 'gold' | 'silver';
    goldPricePerGram: number | null;
    /** Carat the entered gold price refers to; the nisab is 85 g of gold of this carat (Dar Al-Ifta uses 21). */
    goldPriceKarat: number;
    silverPricePerGram: number | null;
    currency: string;
    pricesUpdatedAt: number | null;
  };
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'ar',
  theme: 'dark',
  location: { mode: 'manual', cityId: null, name: 'Cairo', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo' },
  prayer: {
    method: 'Egyptian',
    madhab: 'shafi',
    highLatitudeRule: 'auto',
    adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    hijriOffset: 0,
  },
  adhan: {
    enabled: true,
    perPrayer: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
    volume: 0.8,
    snoozeMinutes: 10,
    customPath: null,
  },
  preAlert: { enabled: true, minutes: 30 },
  periodic: {
    enabled: true,
    intervalMinutes: 30,
    mode: 'mixed',
    playAudio: true,
    volume: 0.6,
    activeFrom: '07:00',
    activeTo: '23:00',
    toastSeconds: 8,
  },
  idle: { enabled: true, thresholdMinutes: 15, interactive: false },
  dhikrBar: { enabled: false, opacity: 0.6, x: null, y: null, hotkeysEnabled: true },
  radio: { lastStreamId: null, volume: 0.8 },
  occasions: { enabled: true, notifyHour: 9 },
  system: { autoStart: false, startHidden: false, closeToTray: true },
  zakat: { nisabBasis: 'gold', goldPricePerGram: null, goldPriceKarat: 21, silverPricePerGram: null, currency: 'EGP', pricesUpdatedAt: null },
};

export interface PrayerSnapshot {
  date: string;
  times: Record<TimelineName, number>;
  next: { name: PrayerName; at: number } | null;
  current: PrayerName | null;
  qibla: number;
  hijri: { year: number; month: number; day: number };
}

export interface City {
  id: number;
  nameEn: string;
  nameAr: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  timezone: string;
}
export interface DetectedLocation {
  latitude: number;
  longitude: number;
  city: string;
  countryCode: string;
  timezone: string;
}

export interface Surah {
  number: number;
  nameAr: string;
  nameEn: string;
  revelation: 'meccan' | 'medinan';
  ayahCount: number;
}
export interface Ayah {
  id: number;
  surah: number;
  ayah: number;
  juz: number;
  page: number;
  text: string;
}
export interface AyahHit extends Ayah {
  surahNameAr: string;
}
export interface TextSource {
  id: string;
  kind: 'tafsir' | 'translation';
  name: string;
  lang: string;
  author: string | null;
}
export interface Bookmark {
  ayahId: number;
  note: string | null;
  createdAt: number;
}
export interface KhatmaState {
  ayahId: number;
  surah: number;
  ayah: number;
  percent: number;
  startedAt: number;
  completions: number;
}

export interface DhikrItem {
  id: string;
  textAr: string;
  textEn: string;
  hotkey: string | null;
  sort: number;
}
export interface DhikrToday {
  date: string;
  counts: Record<string, number>;
}

export interface Habit {
  id: number;
  name: string;
  sort: number;
  active: boolean;
}
export interface JournalEntry {
  date: string;
  mood: number | null;
  reflection: string;
  repentance: string;
  gratitude: string;
  updatedAt: number;
}
export interface JournalRange {
  entries: JournalEntry[];
  checks: { date: string; habitId: number; done: boolean }[];
}

export interface RadioStream {
  id: string;
  nameAr: string;
  nameEn: string;
  countryCode: string;
  url: string;
  enabled: boolean;
  builtin: boolean;
  sort: number;
}
export interface RadioState {
  status: 'stopped' | 'buffering' | 'playing' | 'error';
  streamId: string | null;
  message?: string;
}

export type AdhkarCategory = 'dua' | 'dhikr' | 'salawat' | 'morning' | 'evening';
export interface Adhkar {
  id: string;
  category: AdhkarCategory;
  textAr: string;
  translationEn: string | null;
  source: string | null;
  repeatCount: number;
}

export type OccasionKind = 'ramadan' | 'sacred-month' | 'eid' | 'ashura' | 'white-days' | 'blessed-day';
export interface Occasion {
  id: string;
  nameAr: string;
  nameEn: string;
  kind: OccasionKind;
  hijriMonth: number | null;
  hijriDay: number;
  leadDays: number[];
  enabled: boolean;
}
export interface UpcomingOccasion {
  occasion: Occasion;
  date: string;
  daysUntil: number;
}

export type EncyclopediaCategory = 'prophets' | 'sahaba' | 'scholars';
export interface EncyclopediaItem {
  id: string;
  category: EncyclopediaCategory;
  sort: number;
  meta: Record<string, string>;
  lang: string;
  title: string;
  summary: string;
}
export interface EncyclopediaDetail extends EncyclopediaItem {
  body: string;
}

export type ToastKind = 'pre-prayer' | 'adhan' | 'salawat' | 'dua' | 'adhkar' | 'occasion' | 'info';
export type ToastAction = 'dismiss' | 'mute' | 'snooze' | 'mark-prayed';
export interface ToastPayload {
  id: string;
  kind: ToastKind;
  prayer?: PrayerName;
  minutes?: number;
  at?: number;
  snoozed?: boolean;
  textAr?: string;
  translationEn?: string | null;
  occasionId?: string;
  daysUntil?: number;
  durationMs: number;
  actions: ToastAction[];
}
export interface IdlePayload {
  duas: string[];
  interactive: boolean;
}
export type OverlayPayload = ToastPayload | IdlePayload;

export type AudioCommand =
  | { type: 'alert-play'; kind: AlertKind; url: string; volume: number }
  | { type: 'alert-stop' }
  | { type: 'radio-play'; streamId: string; url: string; volume: number }
  | { type: 'radio-stop' }
  | { type: 'radio-volume'; volume: number };

export type AudioEvent =
  | { channel: 'alert'; state: 'playing' | 'ended' | 'error'; kind: AlertKind }
  | { channel: 'radio'; state: 'buffering' | 'playing' | 'stopped' | 'error'; message?: string };

export type HadithGrade = 'sahih' | 'hasan';
export interface HadithCollection { id: string; nameAr: string; nameEn: string; authorAr: string | null; authorEn: string | null }
export interface HadithCategory { id: string; nameAr: string; nameEn: string; sort: number }
export interface HadithItem {
  id: string;
  collectionId: string;
  collectionName: string;
  number: string;
  book: string | null;
  kind: 'hadith' | 'athar';
  grade: HadithGrade;
  narrator: string | null;
  sourceRef: string;
  textAr: string;
  /** Translation in the UI language when available (null for Arabic or when missing). */
  text: string | null;
  /** Explanation (sharh) in the UI language, falling back to Arabic. */
  explanation: string | null;
  categoryIds: string[];
}
export interface HadithQuery { categoryId?: string; collectionId?: string; kind?: 'hadith' | 'athar'; limit?: number; offset?: number }

export type FatwaVerdict = 'halal' | 'haram' | 'makruh' | 'mustahabb' | 'wajib' | 'permissible-with-conditions' | 'scholars-differ';
export type FatwaAuthority = 'azhar' | 'dar-al-ifta-egypt' | 'saudi-senior-scholars' | 'other';
export interface FatwaCategory { id: string; nameAr: string; nameEn: string; sort: number }
export interface FatwaItem {
  id: string;
  categoryId: string;
  verdict: FatwaVerdict;
  authority: FatwaAuthority;
  sourceRef: string;
  sourceUrl: string | null;
  issuedAt: string | null;
  lang: string;
  question: string;
  answer: string;
}

export interface ZakatInput {
  cash: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthsHeld: number;
  goldGrams: number;
  goldKarat: number;
  silverGrams: number;
  tradeGoods: number;
  receivables: number;
  debts: number;
  hawlCompleted: boolean;
}
export interface ZakatResult {
  currency: string;
  nisabBasis: 'gold' | 'silver';
  nisabGrams: number;
  nisabValue: number;
  pureGoldGrams: number;
  goldPriceKarat: number;
  goldValue: number;
  silverValue: number;
  cash: number;
  incomeSurplus: number;
  tradeGoods: number;
  receivables: number;
  totalAssets: number;
  debts: number;
  netWealth: number;
  reachedNisab: boolean;
  hawlCompleted: boolean;
  due: boolean;
  rate: number;
  zakat: number;
  missingPrices: ('gold' | 'silver')[];
}
export interface ZakatRecord { id: number; createdAt: number; currency: string; input: ZakatInput; result: ZakatResult; paid: boolean }
export interface ZakatChannel {
  id: string;
  countryCode: string;
  nameAr: string;
  nameEn: string;
  kind: 'government' | 'supervised' | 'registered-ngo';
  website: string | null;
  phone: string | null;
  notesAr: string | null;
  notesEn: string | null;
}
