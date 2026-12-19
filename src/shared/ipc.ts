import type {
  Adhkar, AudioCommand, AudioEvent, Ayah, AyahHit, Bookmark, City, DeepPartial, DetectedLocation, DhikrItem, DhikrToday,
  EncyclopediaCategory, EncyclopediaDetail, EncyclopediaItem, Habit, JournalEntry, JournalRange, KhatmaState, Occasion,
  FatwaCategory, FatwaItem, HadithCategory, HadithCollection, HadithItem, HadithQuery, OverlayPayload, PrayerName, PrayerSnapshot, RadioState, RadioStream, Settings, Surah, TextSource, ToastAction,
  UpcomingOccasion, ZakatChannel, ZakatInput, ZakatRecord, ZakatResult,
} from './types';

type Call<A extends unknown[], R> = { args: A; result: R };

export interface InvokeMap {
  'app:version': Call<[], string>;
  'app:quit': Call<[], void>;
  'app:open-external': Call<[string], void>;
  'dialog:pick-audio': Call<[], string | null>;
  'dev:trigger': Call<[string], void>;

  'settings:get': Call<[], Settings>;
  'settings:patch': Call<[DeepPartial<Settings>], Settings>;

  'location:cities': Call<[], City[]>;
  'location:detect': Call<[], DetectedLocation>;

  'prayer:snapshot': Call<[], PrayerSnapshot>;
  'prayer:log-get': Call<[string], PrayerName[]>;
  'prayer:log-set': Call<[PrayerName, boolean, string | undefined], PrayerName[]>;
  'prayer:log-range': Call<[string, string], { date: string; prayer: PrayerName }[]>;

  'quran:surahs': Call<[], Surah[]>;
  'quran:ayahs': Call<[{ surah?: number; juz?: number; page?: number }], Ayah[]>;
  'quran:search': Call<[string, number | undefined], AyahHit[]>;
  'quran:sources': Call<[], TextSource[]>;
  'quran:texts': Call<[string, number], Record<number, string>>;
  'quran:bookmarks': Call<[], Bookmark[]>;
  'quran:bookmark-toggle': Call<[number, string | undefined], boolean>;
  'quran:khatma-get': Call<[], KhatmaState>;
  'quran:khatma-set': Call<[number], KhatmaState>;

  'dhikr:items': Call<[], DhikrItem[]>;
  'dhikr:today': Call<[], DhikrToday>;
  'dhikr:increment': Call<[string, number | undefined], DhikrToday>;

  'journal:get': Call<[string], { entry: JournalEntry | null; checks: Record<number, boolean> }>;
  'journal:save': Call<[string, Partial<Omit<JournalEntry, 'date' | 'updatedAt'>>], JournalEntry>;
  'journal:habits': Call<[], Habit[]>;
  'journal:habit-upsert': Call<[{ id?: number; name: string; active?: boolean }], Habit[]>;
  'journal:check': Call<[string, number, boolean], void>;
  'journal:range': Call<[string, string], JournalRange>;

  'radio:list': Call<[], RadioStream[]>;
  'radio:upsert': Call<[Pick<RadioStream, 'nameAr' | 'nameEn' | 'url'> & { id?: string }], RadioStream[]>;
  'radio:remove': Call<[string], RadioStream[]>;
  'radio:play': Call<[string], void>;
  'radio:stop': Call<[], void>;
  'radio:state': Call<[], RadioState>;
  'radio:volume': Call<[number], void>;

  'adhkar:list': Call<[string | undefined], Adhkar[]>;
  'occasions:list': Call<[], Occasion[]>;
  'occasions:upcoming': Call<[number], UpcomingOccasion[]>;
  'occasions:toggle': Call<[string, boolean], Occasion[]>;

  'encyclopedia:list': Call<[EncyclopediaCategory | null], EncyclopediaItem[]>;
  'encyclopedia:get': Call<[string], EncyclopediaDetail | null>;
  'encyclopedia:search': Call<[string], EncyclopediaItem[]>;

  'hadith:collections': Call<[], HadithCollection[]>;
  'hadith:categories': Call<[], HadithCategory[]>;
  'hadith:list': Call<[HadithQuery], HadithItem[]>;
  'hadith:get': Call<[string], HadithItem | null>;
  'hadith:search': Call<[string], HadithItem[]>;

  'fatwa:categories': Call<[], FatwaCategory[]>;
  'fatwa:list': Call<[string | null], FatwaItem[]>;
  'fatwa:get': Call<[string], FatwaItem | null>;
  'fatwa:search': Call<[string], FatwaItem[]>;

  'zakat:calculate': Call<[ZakatInput], ZakatResult>;
  'zakat:save': Call<[ZakatInput], ZakatRecord>;
  'zakat:history': Call<[], ZakatRecord[]>;
  'zakat:mark-paid': Call<[number, boolean], ZakatRecord[]>;
  'zakat:channels': Call<[string | undefined], ZakatChannel[]>;

  'overlay:payload': Call<[], OverlayPayload | null>;
  'toast:action': Call<[string, ToastAction], void>;
  'idle:dismiss': Call<[], void>;
  'adhan:stop': Call<[], void>;
}

export interface SendMap {
  'audio:ready': [];
  'audio:event': [AudioEvent];
}

export interface EventMap {
  'settings:changed': [Settings];
  'radio:state': [RadioState];
  'dhikr:changed': [DhikrToday];
  'prayer:log-changed': [string];
  'audio:cmd': [AudioCommand];
}

export type InvokeChannel = keyof InvokeMap;
export type InvokeArgs<K extends InvokeChannel> = InvokeMap[K]['args'];
export type InvokeResult<K extends InvokeChannel> = InvokeMap[K]['result'];

export interface RendererApi {
  invoke<K extends InvokeChannel>(channel: K, ...args: InvokeArgs<K>): Promise<InvokeResult<K>>;
  send<K extends keyof SendMap>(channel: K, ...args: SendMap[K]): void;
  on<K extends keyof EventMap>(channel: K, listener: (...args: EventMap[K]) => void): () => void;
}
