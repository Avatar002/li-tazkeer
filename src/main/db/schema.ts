/**
 * Append-only migration list. Index i migrates user_version i -> i+1.
 * Never edit a shipped migration; add a new one.
 */
export const MIGRATIONS: string[] = [
  `
  CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;

  CREATE TABLE cities (
    id INTEGER PRIMARY KEY,
    name_en TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    country_code TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    timezone TEXT NOT NULL
  );
  CREATE INDEX idx_cities_name ON cities(name_en);

  CREATE TABLE prayer_log (
    date TEXT NOT NULL,
    prayer TEXT NOT NULL CHECK (prayer IN ('fajr','dhuhr','asr','maghrib','isha')),
    completed_at INTEGER NOT NULL,
    PRIMARY KEY (date, prayer)
  ) WITHOUT ROWID;

  CREATE TABLE adhkar (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL CHECK (category IN ('dua','dhikr','salawat','morning','evening')),
    text_ar TEXT NOT NULL,
    translation_en TEXT,
    source TEXT,
    repeat_count INTEGER NOT NULL DEFAULT 1,
    enabled INTEGER NOT NULL DEFAULT 1,
    sort INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID;
  CREATE INDEX idx_adhkar_category ON adhkar(category, enabled);

  CREATE TABLE dhikr_items (
    id TEXT PRIMARY KEY,
    text_ar TEXT NOT NULL,
    text_en TEXT NOT NULL,
    hotkey TEXT,
    sort INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID;

  CREATE TABLE dhikr_counts (
    date TEXT NOT NULL,
    item_id TEXT NOT NULL REFERENCES dhikr_items(id) ON DELETE CASCADE,
    count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (date, item_id)
  ) WITHOUT ROWID;

  CREATE TABLE radio_streams (
    id TEXT PRIMARY KEY,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    country_code TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    builtin INTEGER NOT NULL DEFAULT 0,
    sort INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID;

  CREATE TABLE surahs (
    number INTEGER PRIMARY KEY,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    revelation TEXT NOT NULL CHECK (revelation IN ('meccan','medinan')),
    ayah_count INTEGER NOT NULL
  );

  -- id = surah * 1000 + ayah (e.g. 2255 = Ayat al-Kursi) so joins need no lookups
  CREATE TABLE ayahs (
    id INTEGER PRIMARY KEY,
    surah INTEGER NOT NULL REFERENCES surahs(number),
    ayah INTEGER NOT NULL,
    juz INTEGER NOT NULL,
    page INTEGER NOT NULL,
    text_ar TEXT NOT NULL,
    UNIQUE (surah, ayah)
  );
  CREATE INDEX idx_ayahs_juz ON ayahs(juz, id);
  CREATE INDEX idx_ayahs_page ON ayahs(page, id);
  CREATE VIRTUAL TABLE ayahs_fts USING fts5(text_norm, tokenize = 'unicode61');

  CREATE TABLE text_sources (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('tafsir','translation')),
    name TEXT NOT NULL,
    lang TEXT NOT NULL,
    author TEXT
  ) WITHOUT ROWID;

  CREATE TABLE ayah_texts (
    source_id TEXT NOT NULL REFERENCES text_sources(id) ON DELETE CASCADE,
    ayah_id INTEGER NOT NULL,
    text TEXT NOT NULL,
    PRIMARY KEY (source_id, ayah_id)
  ) WITHOUT ROWID;

  CREATE TABLE bookmarks (
    ayah_id INTEGER PRIMARY KEY,
    note TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE khatma (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    ayah_id INTEGER NOT NULL,
    started_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE khatma_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at INTEGER NOT NULL,
    completed_at INTEGER NOT NULL
  );

  CREATE TABLE journal_habits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    sort INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE journal_entries (
    date TEXT PRIMARY KEY,
    mood INTEGER CHECK (mood BETWEEN 1 AND 5),
    reflection TEXT NOT NULL DEFAULT '',
    repentance TEXT NOT NULL DEFAULT '',
    gratitude TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE TABLE journal_checks (
    date TEXT NOT NULL,
    habit_id INTEGER NOT NULL REFERENCES journal_habits(id) ON DELETE CASCADE,
    done INTEGER NOT NULL,
    PRIMARY KEY (date, habit_id)
  ) WITHOUT ROWID;

  CREATE TABLE occasions (
    id TEXT PRIMARY KEY,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('ramadan','sacred-month','eid','ashura','white-days','blessed-day')),
    hijri_month INTEGER,
    hijri_day INTEGER NOT NULL,
    lead_days TEXT NOT NULL DEFAULT '0',
    enabled INTEGER NOT NULL DEFAULT 1
  ) WITHOUT ROWID;

  CREATE TABLE encyclopedia (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL CHECK (category IN ('prophets','sahaba','scholars')),
    sort INTEGER NOT NULL DEFAULT 0,
    meta TEXT NOT NULL DEFAULT '{}'
  ) WITHOUT ROWID;
  CREATE INDEX idx_encyclopedia_category ON encyclopedia(category, sort);
  CREATE TABLE encyclopedia_text (
    entry_id TEXT NOT NULL REFERENCES encyclopedia(id) ON DELETE CASCADE,
    lang TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (entry_id, lang)
  ) WITHOUT ROWID;
  CREATE VIRTUAL TABLE encyclopedia_fts USING fts5(text_norm, entry_id UNINDEXED, tokenize = 'unicode61');
  `,

  `
  CREATE TABLE hadith_collections (
    id TEXT PRIMARY KEY,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    author_ar TEXT,
    author_en TEXT
  ) WITHOUT ROWID;
  CREATE TABLE hadith_categories (
    id TEXT PRIMARY KEY,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    sort INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID;
  -- Only graded-authentic narrations are storable; source_ref (e.g. "Sahih al-Bukhari 1") is mandatory.
  CREATE TABLE hadiths (
    id TEXT PRIMARY KEY,
    collection_id TEXT NOT NULL REFERENCES hadith_collections(id) ON DELETE CASCADE,
    number TEXT NOT NULL,
    book TEXT,
    kind TEXT NOT NULL DEFAULT 'hadith' CHECK (kind IN ('hadith','athar')),
    grade TEXT NOT NULL CHECK (grade IN ('sahih','hasan')),
    narrator TEXT,
    source_ref TEXT NOT NULL,
    text_ar TEXT NOT NULL,
    explanation_ar TEXT,
    sort INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID;
  CREATE INDEX idx_hadiths_collection ON hadiths(collection_id, sort);
  CREATE TABLE hadith_category_map (
    hadith_id TEXT NOT NULL REFERENCES hadiths(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES hadith_categories(id) ON DELETE CASCADE,
    PRIMARY KEY (hadith_id, category_id)
  ) WITHOUT ROWID;
  CREATE INDEX idx_hadith_map_cat ON hadith_category_map(category_id);
  CREATE TABLE hadith_i18n (
    hadith_id TEXT NOT NULL REFERENCES hadiths(id) ON DELETE CASCADE,
    lang TEXT NOT NULL,
    text TEXT NOT NULL,
    explanation TEXT,
    PRIMARY KEY (hadith_id, lang)
  ) WITHOUT ROWID;
  CREATE VIRTUAL TABLE hadith_fts USING fts5(text_norm, hadith_id UNINDEXED, tokenize = 'unicode61');

  CREATE TABLE fatwa_categories (
    id TEXT PRIMARY KEY,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    sort INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID;
  -- Every ruling must cite a recognised authority and a verifiable reference.
  CREATE TABLE fatwas (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL REFERENCES fatwa_categories(id),
    verdict TEXT NOT NULL CHECK (verdict IN ('halal','haram','makruh','mustahabb','wajib','permissible-with-conditions','scholars-differ')),
    authority TEXT NOT NULL CHECK (authority IN ('azhar','dar-al-ifta-egypt','saudi-senior-scholars','other')),
    source_ref TEXT NOT NULL,
    source_url TEXT,
    issued_at TEXT,
    sort INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID;
  CREATE INDEX idx_fatwas_category ON fatwas(category_id, sort);
  CREATE TABLE fatwa_i18n (
    fatwa_id TEXT NOT NULL REFERENCES fatwas(id) ON DELETE CASCADE,
    lang TEXT NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    PRIMARY KEY (fatwa_id, lang)
  ) WITHOUT ROWID;
  CREATE VIRTUAL TABLE fatwa_fts USING fts5(text_norm, fatwa_id UNINDEXED, tokenize = 'unicode61');

  CREATE TABLE zakat_channels (
    id TEXT PRIMARY KEY,
    country_code TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('government','supervised','registered-ngo')),
    website TEXT,
    phone TEXT,
    notes_ar TEXT,
    notes_en TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    sort INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID;
  CREATE TABLE zakat_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at INTEGER NOT NULL,
    currency TEXT NOT NULL,
    input TEXT NOT NULL,
    result TEXT NOT NULL,
    paid INTEGER NOT NULL DEFAULT 0
  );
  `,
];
