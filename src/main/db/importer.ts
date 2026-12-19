import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { metaGet, metaSet, type DB } from './index';
import { normalizeText } from './normalize';

/**
 * Data contract (all UTF-8 JSON under <dataDir>):
 *   quran.json                 { surahs: [{number,nameAr,nameEn,revelation,ayahCount}], ayahs: [{surah,ayah,juz,page,text,search?}] }
 *                              (`search` = modern spelling of the same verse, indexed alongside the Uthmani `text`)
 *   tafsir/<id>.json           { id, name, lang, author?, entries: [{surah,ayah,text}] }
 *   translations/<id>.json     same shape as tafsir
 *   encyclopedia/<name>.json   { category, entries: [{ id, sort?, meta?: {k:v}, texts: { <lang>: {title,summary,body} } }] }
 *   hadith/<name>.json         { collection:{id,nameAr,nameEn,authorAr?,authorEn?}, categories?:[{id,nameAr,nameEn}],
 *                                hadiths:[{id,number,book?,kind?,grade:'sahih'|'hasan',narrator?,sourceRef,categories?:[id],
 *                                          textAr,explanationAr?,i18n?:{<lang>:{text,explanation?}}}] }
 *   fatwa/<name>.json          { categories?:[{id,nameAr,nameEn}], fatwas:[{id,category,verdict,authority,sourceRef,sourceUrl?,
 *                                issuedAt?,texts:{<lang>:{question,answer}}}] }
 *   zakat-channels.json        [{id,countryCode,nameAr,nameEn,kind,website?,phone?,notesAr?,notesEn?}]
 * Hadith without a sahih/hasan grade or source reference, and fatwas without a recognised authority, verdict and
 * source reference, are skipped (counted in the returned report) so unverified content never reaches the UI.
 * Files are re-imported only when their size/mtime signature changes.
 */

interface QuranFile {
  surahs: { number: number; nameAr: string; nameEn: string; revelation: 'meccan' | 'medinan'; ayahCount: number }[];
  ayahs: { surah: number; ayah: number; juz: number; page: number; text: string; search?: string }[];
}
interface TextFile {
  id: string;
  name: string;
  lang: string;
  author?: string;
  entries: { surah: number; ayah: number; text: string }[];
}
interface EncyclopediaFile {
  category: 'prophets' | 'sahaba' | 'scholars';
  entries: { id: string; sort?: number; meta?: Record<string, string>; texts: Record<string, { title: string; summary?: string; body?: string }> }[];
}

function jsonFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => join(dir, f));
}

function changed(db: DB, path: string): boolean {
  const st = statSync(path);
  const sig = `${st.size}:${Math.floor(st.mtimeMs)}`;
  const key = `import:${path}`;
  if (metaGet(db, key) === sig) return false;
  metaSet(db, key, sig);
  return true;
}

function read<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function importQuran(db: DB, path: string): void {
  const file = read<QuranFile>(path);
  db.transaction(() => {
    db.exec('DELETE FROM ayahs_fts; DELETE FROM ayahs; DELETE FROM surahs;');
    const s = db.prepare('INSERT INTO surahs (number, name_ar, name_en, revelation, ayah_count) VALUES (?, ?, ?, ?, ?)');
    for (const x of file.surahs) s.run(x.number, x.nameAr, x.nameEn, x.revelation, x.ayahCount);
    const a = db.prepare('INSERT INTO ayahs (id, surah, ayah, juz, page, text_ar) VALUES (?, ?, ?, ?, ?, ?)');
    const f = db.prepare('INSERT INTO ayahs_fts (rowid, text_norm) VALUES (?, ?)');
    for (const x of file.ayahs) {
      const id = x.surah * 1000 + x.ayah;
      a.run(id, x.surah, x.ayah, x.juz, x.page, x.text);
      f.run(id, normalizeText(x.search ? `${x.text} ${x.search}` : x.text));
    }
  })();
}

function importTexts(db: DB, path: string, kind: 'tafsir' | 'translation'): void {
  const file = read<TextFile>(path);
  db.transaction(() => {
    db.prepare('DELETE FROM text_sources WHERE id = ?').run(file.id);
    db.prepare('INSERT INTO text_sources (id, kind, name, lang, author) VALUES (?, ?, ?, ?, ?)').run(file.id, kind, file.name, file.lang, file.author ?? null);
    const ins = db.prepare('INSERT INTO ayah_texts (source_id, ayah_id, text) VALUES (?, ?, ?)');
    for (const e of file.entries) ins.run(file.id, e.surah * 1000 + e.ayah, e.text);
  })();
}

function importEncyclopedia(db: DB, path: string): void {
  const file = read<EncyclopediaFile>(path);
  db.transaction(() => {
    const entry = db.prepare(
      'INSERT INTO encyclopedia (id, category, sort, meta) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET category = excluded.category, sort = excluded.sort, meta = excluded.meta',
    );
    const delText = db.prepare('DELETE FROM encyclopedia_text WHERE entry_id = ?');
    const delFts = db.prepare('DELETE FROM encyclopedia_fts WHERE entry_id = ?');
    const text = db.prepare('INSERT INTO encyclopedia_text (entry_id, lang, title, summary, body) VALUES (?, ?, ?, ?, ?)');
    const fts = db.prepare('INSERT INTO encyclopedia_fts (text_norm, entry_id) VALUES (?, ?)');
    file.entries.forEach((e, i) => {
      entry.run(e.id, file.category, e.sort ?? i, JSON.stringify(e.meta ?? {}));
      delText.run(e.id);
      delFts.run(e.id);
      for (const [lang, t] of Object.entries(e.texts)) {
        text.run(e.id, lang, t.title, t.summary ?? '', t.body ?? '');
        fts.run(normalizeText(`${t.title} ${t.summary ?? ''} ${t.body ?? ''}`), e.id);
      }
    });
  })();
}

interface HadithFile {
  collection: { id: string; nameAr: string; nameEn: string; authorAr?: string; authorEn?: string };
  categories?: { id: string; nameAr: string; nameEn: string }[];
  hadiths: {
    id: string; number: string | number; book?: string; kind?: 'hadith' | 'athar'; grade: string; narrator?: string; sourceRef: string;
    categories?: string[]; textAr: string; explanationAr?: string; i18n?: Record<string, { text: string; explanation?: string }>;
  }[];
}
interface FatwaFile {
  categories?: { id: string; nameAr: string; nameEn: string }[];
  fatwas: {
    id: string; category: string; verdict: string; authority: string; sourceRef: string; sourceUrl?: string; issuedAt?: string;
    texts: Record<string, { question: string; answer: string }>;
  }[];
}
interface ChannelFile {
  id: string; countryCode: string; nameAr: string; nameEn: string; kind: string; website?: string; phone?: string; notesAr?: string; notesEn?: string;
}

const GRADES = new Set(['sahih', 'hasan']);
const VERDICTS = new Set(['halal', 'haram', 'makruh', 'mustahabb', 'wajib', 'permissible-with-conditions', 'scholars-differ']);
const AUTHORITIES = new Set(['azhar', 'dar-al-ifta-egypt', 'saudi-senior-scholars', 'other']);
const CHANNEL_KINDS = new Set(['government', 'supervised', 'registered-ngo']);

export interface ImportReport { skippedHadith: number; skippedFatwas: number }

function importHadith(db: DB, path: string, report: ImportReport): void {
  const file = read<HadithFile>(path);
  db.transaction(() => {
    const c = file.collection;
    db.prepare(
      `INSERT INTO hadith_collections (id, name_ar, name_en, author_ar, author_en) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name_ar = excluded.name_ar, name_en = excluded.name_en, author_ar = excluded.author_ar, author_en = excluded.author_en`,
    ).run(c.id, c.nameAr, c.nameEn, c.authorAr ?? null, c.authorEn ?? null);
    const cat = db.prepare('INSERT OR IGNORE INTO hadith_categories (id, name_ar, name_en, sort) VALUES (?, ?, ?, 999)');
    for (const x of file.categories ?? []) cat.run(x.id, x.nameAr, x.nameEn);

    const upsert = db.prepare(
      `INSERT INTO hadiths (id, collection_id, number, book, kind, grade, narrator, source_ref, text_ar, explanation_ar, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET number = excluded.number, book = excluded.book, kind = excluded.kind, grade = excluded.grade,
         narrator = excluded.narrator, source_ref = excluded.source_ref, text_ar = excluded.text_ar,
         explanation_ar = excluded.explanation_ar, sort = excluded.sort`,
    );
    const delMap = db.prepare('DELETE FROM hadith_category_map WHERE hadith_id = ?');
    const map = db.prepare('INSERT OR IGNORE INTO hadith_category_map (hadith_id, category_id) SELECT ?, id FROM hadith_categories WHERE id = ?');
    const delI18n = db.prepare('DELETE FROM hadith_i18n WHERE hadith_id = ?');
    const i18n = db.prepare('INSERT INTO hadith_i18n (hadith_id, lang, text, explanation) VALUES (?, ?, ?, ?)');
    const fts = db.prepare('INSERT INTO hadith_fts (text_norm, hadith_id) VALUES (?, ?)');
    // hadith_id is UNINDEXED, so a per-row DELETE would scan the whole FTS table (O(n²)); clear the collection once instead.
    db.prepare('DELETE FROM hadith_fts WHERE hadith_id IN (SELECT id FROM hadiths WHERE collection_id = ?)').run(c.id);

    file.hadiths.forEach((h, i) => {
      if (!GRADES.has(h.grade) || !h.sourceRef?.trim() || !h.textAr?.trim()) {
        report.skippedHadith++;
        return;
      }
      upsert.run(h.id, c.id, String(h.number), h.book ?? null, h.kind ?? 'hadith', h.grade, h.narrator ?? null, h.sourceRef, h.textAr, h.explanationAr ?? null, i);
      delMap.run(h.id);
      for (const k of h.categories ?? []) map.run(h.id, k);
      delI18n.run(h.id);
      let searchable = `${h.textAr} ${h.explanationAr ?? ''}`;
      for (const [lang, t] of Object.entries(h.i18n ?? {})) {
        i18n.run(h.id, lang, t.text, t.explanation ?? null);
        searchable += ` ${t.text} ${t.explanation ?? ''}`;
      }
      fts.run(normalizeText(searchable), h.id);
    });
  })();
}

function importFatwas(db: DB, path: string, report: ImportReport): void {
  const file = read<FatwaFile>(path);
  db.transaction(() => {
    const cat = db.prepare('INSERT OR IGNORE INTO fatwa_categories (id, name_ar, name_en, sort) VALUES (?, ?, ?, 999)');
    for (const x of file.categories ?? []) cat.run(x.id, x.nameAr, x.nameEn);
    const upsert = db.prepare(
      `INSERT INTO fatwas (id, category_id, verdict, authority, source_ref, source_url, issued_at, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET category_id = excluded.category_id, verdict = excluded.verdict, authority = excluded.authority,
         source_ref = excluded.source_ref, source_url = excluded.source_url, issued_at = excluded.issued_at, sort = excluded.sort`,
    );
    const known = db.prepare('SELECT 1 FROM fatwa_categories WHERE id = ?');
    const delI18n = db.prepare('DELETE FROM fatwa_i18n WHERE fatwa_id = ?');
    const i18n = db.prepare('INSERT INTO fatwa_i18n (fatwa_id, lang, question, answer) VALUES (?, ?, ?, ?)');
    const delFts = db.prepare('DELETE FROM fatwa_fts WHERE fatwa_id = ?');
    const fts = db.prepare('INSERT INTO fatwa_fts (text_norm, fatwa_id) VALUES (?, ?)');
    file.fatwas.forEach((f, i) => {
      const texts = Object.entries(f.texts ?? {});
      if (!VERDICTS.has(f.verdict) || !AUTHORITIES.has(f.authority) || !f.sourceRef?.trim() || texts.length === 0 || !known.get(f.category)) {
        report.skippedFatwas++;
        return;
      }
      upsert.run(f.id, f.category, f.verdict, f.authority, f.sourceRef, f.sourceUrl ?? null, f.issuedAt ?? null, i);
      delI18n.run(f.id);
      delFts.run(f.id);
      let searchable = '';
      for (const [lang, t] of texts) {
        i18n.run(f.id, lang, t.question, t.answer);
        searchable += ` ${t.question} ${t.answer}`;
      }
      fts.run(normalizeText(searchable), f.id);
    });
  })();
}

function importChannels(db: DB, path: string): void {
  const rows = read<ChannelFile[]>(path);
  db.transaction(() => {
    const ins = db.prepare(
      `INSERT INTO zakat_channels (id, country_code, name_ar, name_en, kind, website, phone, notes_ar, notes_en, enabled, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
       ON CONFLICT(id) DO UPDATE SET country_code = excluded.country_code, name_ar = excluded.name_ar, name_en = excluded.name_en,
         kind = excluded.kind, website = excluded.website, phone = excluded.phone, notes_ar = excluded.notes_ar, notes_en = excluded.notes_en`,
    );
    rows.forEach((r, i) => {
      if (CHANNEL_KINDS.has(r.kind)) ins.run(r.id, r.countryCode, r.nameAr, r.nameEn, r.kind, r.website ?? null, r.phone ?? null, r.notesAr ?? null, r.notesEn ?? null, 100 + i);
    });
  })();
}

export function importContent(db: DB, dataDir: string): ImportReport {
  const report: ImportReport = { skippedHadith: 0, skippedFatwas: 0 };
  const quran = join(dataDir, 'quran.json');
  if (existsSync(quran) && changed(db, quran)) importQuran(db, quran);
  for (const f of jsonFiles(join(dataDir, 'tafsir'))) if (changed(db, f)) importTexts(db, f, 'tafsir');
  for (const f of jsonFiles(join(dataDir, 'translations'))) if (changed(db, f)) importTexts(db, f, 'translation');
  for (const f of jsonFiles(join(dataDir, 'encyclopedia'))) if (changed(db, f)) importEncyclopedia(db, f);
  for (const f of jsonFiles(join(dataDir, 'hadith'))) if (changed(db, f)) importHadith(db, f, report);
  for (const f of jsonFiles(join(dataDir, 'fatwa'))) if (changed(db, f)) importFatwas(db, f, report);
  const channels = join(dataDir, 'zakat-channels.json');
  if (existsSync(channels) && changed(db, channels)) importChannels(db, channels);
  if (report.skippedHadith + report.skippedFatwas > 0) console.warn('[import] skipped unverifiable entries', report);
  return report;
}
