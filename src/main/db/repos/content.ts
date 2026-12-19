import type {
  FatwaAuthority, FatwaCategory, FatwaItem, FatwaVerdict, HadithCategory, HadithCollection, HadithGrade, HadithItem, HadithQuery,
  ZakatChannel, ZakatInput, ZakatRecord, ZakatResult,
} from '@shared/types';
import type { DB } from '../index';
import { toFtsQuery } from '../normalize';

interface HadithRow {
  id: string; collection_id: string; collection_name: string; number: string; book: string | null; kind: 'hadith' | 'athar';
  grade: HadithGrade; narrator: string | null; source_ref: string; text_ar: string; tr_text: string | null;
  tr_expl: string | null; explanation_ar: string | null;
}

const HADITH_SELECT = `
  SELECT h.id, h.collection_id, h.number, h.book, h.kind, h.grade, h.narrator, h.source_ref, h.text_ar, h.explanation_ar,
         CASE WHEN @lang = 'ar' THEN c.name_ar ELSE c.name_en END AS collection_name,
         t.text AS tr_text, t.explanation AS tr_expl
  FROM hadiths h
  JOIN hadith_collections c ON c.id = h.collection_id
  LEFT JOIN hadith_i18n t ON t.hadith_id = h.id AND t.lang = @lang`;

export class HadithRepo {
  constructor(private db: DB) {}

  collections(): HadithCollection[] {
    return (this.db.prepare('SELECT * FROM hadith_collections ORDER BY name_en').all() as {
      id: string; name_ar: string; name_en: string; author_ar: string | null; author_en: string | null;
    }[]).map((r) => ({ id: r.id, nameAr: r.name_ar, nameEn: r.name_en, authorAr: r.author_ar, authorEn: r.author_en }));
  }

  categories(): HadithCategory[] {
    return (this.db.prepare('SELECT id, name_ar, name_en, sort FROM hadith_categories ORDER BY sort').all() as {
      id: string; name_ar: string; name_en: string; sort: number;
    }[]).map((r) => ({ id: r.id, nameAr: r.name_ar, nameEn: r.name_en, sort: r.sort }));
  }

  private hydrate(rows: HadithRow[]): HadithItem[] {
    if (rows.length === 0) return [];
    const marks = rows.map(() => '?').join(',');
    const maps = this.db
      .prepare(`SELECT hadith_id, category_id FROM hadith_category_map WHERE hadith_id IN (${marks})`)
      .all(...rows.map((r) => r.id)) as { hadith_id: string; category_id: string }[];
    const byId = new Map<string, string[]>();
    for (const m of maps) byId.set(m.hadith_id, [...(byId.get(m.hadith_id) ?? []), m.category_id]);
    return rows.map((r) => ({
      id: r.id, collectionId: r.collection_id, collectionName: r.collection_name, number: r.number, book: r.book, kind: r.kind,
      grade: r.grade, narrator: r.narrator, sourceRef: r.source_ref, textAr: r.text_ar,
      text: r.tr_text, explanation: r.tr_expl ?? r.explanation_ar, categoryIds: byId.get(r.id) ?? [],
    }));
  }

  list(q: HadithQuery, lang: string): HadithItem[] {
    const limit = Math.min(Math.max(q.limit ?? 30, 1), 100);
    const offset = Math.max(q.offset ?? 0, 0);
    const rows = this.db
      .prepare(
        `${HADITH_SELECT}
         WHERE (@collectionId IS NULL OR h.collection_id = @collectionId)
           AND (@kind IS NULL OR h.kind = @kind)
           AND (@categoryId IS NULL OR EXISTS (SELECT 1 FROM hadith_category_map m WHERE m.hadith_id = h.id AND m.category_id = @categoryId))
         ORDER BY h.collection_id, h.sort LIMIT @limit OFFSET @offset`,
      )
      .all({ lang, collectionId: q.collectionId ?? null, kind: q.kind ?? null, categoryId: q.categoryId ?? null, limit, offset }) as HadithRow[];
    return this.hydrate(rows);
  }

  get(id: string, lang: string): HadithItem | null {
    const row = this.db.prepare(`${HADITH_SELECT} WHERE h.id = @id`).get({ lang, id }) as HadithRow | undefined;
    return row ? this.hydrate([row])[0] : null;
  }

  search(input: string, lang: string, limit = 40): HadithItem[] {
    const q = toFtsQuery(input);
    if (!q) return [];
    const ids = (this.db.prepare('SELECT DISTINCT hadith_id FROM hadith_fts WHERE hadith_fts MATCH ? LIMIT ?').all(q, Math.min(limit, 100)) as { hadith_id: string }[]).map((r) => r.hadith_id);
    return ids.map((id) => this.get(id, lang)).filter((h): h is HadithItem => h !== null);
  }
}

interface FatwaRow {
  id: string; category_id: string; verdict: FatwaVerdict; authority: FatwaAuthority; source_ref: string;
  source_url: string | null; issued_at: string | null; lang: string; question: string; answer: string;
}

const FATWA_SELECT = `
  SELECT f.id, f.category_id, f.verdict, f.authority, f.source_ref, f.source_url, f.issued_at, t.lang, t.question, t.answer
  FROM fatwas f
  JOIN fatwa_i18n t ON t.fatwa_id = f.id AND t.lang = CASE
    WHEN EXISTS (SELECT 1 FROM fatwa_i18n x WHERE x.fatwa_id = f.id AND x.lang = @lang) THEN @lang
    WHEN EXISTS (SELECT 1 FROM fatwa_i18n x WHERE x.fatwa_id = f.id AND x.lang = 'ar') THEN 'ar'
    ELSE (SELECT MIN(x.lang) FROM fatwa_i18n x WHERE x.fatwa_id = f.id) END`;

const toFatwa = (r: FatwaRow): FatwaItem => ({
  id: r.id, categoryId: r.category_id, verdict: r.verdict, authority: r.authority, sourceRef: r.source_ref,
  sourceUrl: r.source_url, issuedAt: r.issued_at, lang: r.lang, question: r.question, answer: r.answer,
});

export class FatwaRepo {
  constructor(private db: DB) {}

  categories(): FatwaCategory[] {
    return (this.db.prepare('SELECT id, name_ar, name_en, sort FROM fatwa_categories ORDER BY sort').all() as {
      id: string; name_ar: string; name_en: string; sort: number;
    }[]).map((r) => ({ id: r.id, nameAr: r.name_ar, nameEn: r.name_en, sort: r.sort }));
  }

  list(categoryId: string | null, lang: string): FatwaItem[] {
    return (this.db.prepare(`${FATWA_SELECT} WHERE (@categoryId IS NULL OR f.category_id = @categoryId) ORDER BY f.sort, f.id LIMIT 200`).all({ lang, categoryId }) as FatwaRow[]).map(toFatwa);
  }

  get(id: string, lang: string): FatwaItem | null {
    const r = this.db.prepare(`${FATWA_SELECT} WHERE f.id = @id`).get({ lang, id }) as FatwaRow | undefined;
    return r ? toFatwa(r) : null;
  }

  search(input: string, lang: string): FatwaItem[] {
    const q = toFtsQuery(input);
    if (!q) return [];
    const ids = (this.db.prepare('SELECT DISTINCT fatwa_id FROM fatwa_fts WHERE fatwa_fts MATCH ? LIMIT 50').all(q) as { fatwa_id: string }[]).map((r) => r.fatwa_id);
    return ids.map((id) => this.get(id, lang)).filter((f): f is FatwaItem => f !== null);
  }
}

export class ZakatRepo {
  constructor(private db: DB) {}

  save(input: ZakatInput, result: ZakatResult): ZakatRecord {
    const createdAt = Date.now();
    const info = this.db
      .prepare('INSERT INTO zakat_records (created_at, currency, input, result, paid) VALUES (?, ?, ?, ?, 0)')
      .run(createdAt, result.currency, JSON.stringify(input), JSON.stringify(result));
    return { id: Number(info.lastInsertRowid), createdAt, currency: result.currency, input, result, paid: false };
  }

  history(limit = 50): ZakatRecord[] {
    return (this.db.prepare('SELECT * FROM zakat_records ORDER BY created_at DESC LIMIT ?').all(limit) as {
      id: number; created_at: number; currency: string; input: string; result: string; paid: number;
    }[]).map((r) => ({
      id: r.id, createdAt: r.created_at, currency: r.currency, input: JSON.parse(r.input) as ZakatInput,
      result: JSON.parse(r.result) as ZakatResult, paid: r.paid === 1,
    }));
  }

  markPaid(id: number, paid: boolean): ZakatRecord[] {
    this.db.prepare('UPDATE zakat_records SET paid = ? WHERE id = ?').run(paid ? 1 : 0, id);
    return this.history();
  }

  channels(countryCode?: string): ZakatChannel[] {
    const rows = this.db
      .prepare('SELECT * FROM zakat_channels WHERE enabled = 1 AND (@cc IS NULL OR country_code = @cc) ORDER BY country_code, sort')
      .all({ cc: countryCode ?? null }) as {
      id: string; country_code: string; name_ar: string; name_en: string; kind: ZakatChannel['kind'];
      website: string | null; phone: string | null; notes_ar: string | null; notes_en: string | null;
    }[];
    return rows.map((r) => ({
      id: r.id, countryCode: r.country_code, nameAr: r.name_ar, nameEn: r.name_en, kind: r.kind, website: r.website,
      phone: r.phone, notesAr: r.notes_ar, notesEn: r.notes_en,
    }));
  }
}
