import { randomUUID } from 'node:crypto';
import type {
  Adhkar, AdhkarCategory, City, EncyclopediaCategory, EncyclopediaDetail, EncyclopediaItem, Occasion, OccasionKind, RadioStream,
} from '@shared/types';
import type { DB } from '../index';
import { toFtsQuery } from '../normalize';

export class CityRepo {
  constructor(private db: DB) {}
  all(): City[] {
    return (this.db.prepare('SELECT id, name_en, name_ar, country_code, latitude, longitude, timezone FROM cities ORDER BY name_en').all() as {
      id: number; name_en: string; name_ar: string; country_code: string; latitude: number; longitude: number; timezone: string;
    }[]).map((c) => ({
      id: c.id, nameEn: c.name_en, nameAr: c.name_ar, countryCode: c.country_code, latitude: c.latitude, longitude: c.longitude, timezone: c.timezone,
    }));
  }
}

interface AdhkarRow { id: string; category: AdhkarCategory; text_ar: string; translation_en: string | null; source: string | null; repeat_count: number }
const toAdhkar = (r: AdhkarRow): Adhkar => ({
  id: r.id, category: r.category, textAr: r.text_ar, translationEn: r.translation_en, source: r.source, repeatCount: r.repeat_count,
});

export class AdhkarRepo {
  constructor(private db: DB) {}

  list(category?: string): Adhkar[] {
    const rows = category
      ? this.db.prepare('SELECT * FROM adhkar WHERE enabled = 1 AND category = ? ORDER BY sort').all(category)
      : this.db.prepare('SELECT * FROM adhkar WHERE enabled = 1 ORDER BY sort').all();
    return (rows as AdhkarRow[]).map(toAdhkar);
  }

  random(categories: AdhkarCategory[]): Adhkar | null {
    const marks = categories.map(() => '?').join(',');
    const row = this.db.prepare(`SELECT * FROM adhkar WHERE enabled = 1 AND category IN (${marks}) ORDER BY RANDOM() LIMIT 1`).get(...categories) as AdhkarRow | undefined;
    return row ? toAdhkar(row) : null;
  }

  randomTexts(limit: number): string[] {
    return (this.db.prepare("SELECT text_ar FROM adhkar WHERE enabled = 1 AND category IN ('dua','dhikr') ORDER BY RANDOM() LIMIT ?").all(limit) as { text_ar: string }[]).map((r) => r.text_ar);
  }
}

interface RadioRow { id: string; name_ar: string; name_en: string; country_code: string; url: string; enabled: number; builtin: number; sort: number }
const toRadio = (r: RadioRow): RadioStream => ({
  id: r.id, nameAr: r.name_ar, nameEn: r.name_en, countryCode: r.country_code, url: r.url, enabled: r.enabled === 1, builtin: r.builtin === 1, sort: r.sort,
});

export function isSafeStreamUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export class RadioRepo {
  constructor(private db: DB) {}

  list(): RadioStream[] {
    return (this.db.prepare('SELECT * FROM radio_streams ORDER BY sort, name_en').all() as RadioRow[]).map(toRadio);
  }

  get(id: string): RadioStream | null {
    const r = this.db.prepare('SELECT * FROM radio_streams WHERE id = ?').get(id) as RadioRow | undefined;
    return r ? toRadio(r) : null;
  }

  upsert(s: { id?: string; nameAr: string; nameEn: string; url: string }): RadioStream[] {
    if (!isSafeStreamUrl(s.url)) return this.list();
    if (s.id && this.get(s.id)) {
      this.db.prepare('UPDATE radio_streams SET name_ar = ?, name_en = ?, url = ? WHERE id = ?').run(s.nameAr, s.nameEn, s.url, s.id);
    } else {
      const sort = (this.db.prepare('SELECT COALESCE(MAX(sort), -1) + 1 AS n FROM radio_streams').get() as { n: number }).n;
      this.db
        .prepare('INSERT INTO radio_streams (id, name_ar, name_en, country_code, url, enabled, builtin, sort) VALUES (?, ?, ?, \'\', ?, 1, 0, ?)')
        .run(randomUUID(), s.nameAr, s.nameEn, s.url, sort);
    }
    return this.list();
  }

  remove(id: string): RadioStream[] {
    this.db.prepare('DELETE FROM radio_streams WHERE id = ? AND builtin = 0').run(id);
    return this.list();
  }
}

interface OccasionRow { id: string; name_ar: string; name_en: string; kind: OccasionKind; hijri_month: number | null; hijri_day: number; lead_days: string; enabled: number }
const toOccasion = (r: OccasionRow): Occasion => ({
  id: r.id, nameAr: r.name_ar, nameEn: r.name_en, kind: r.kind, hijriMonth: r.hijri_month, hijriDay: r.hijri_day,
  leadDays: r.lead_days.split(',').map(Number).filter((n) => Number.isFinite(n)), enabled: r.enabled === 1,
});

export class OccasionRepo {
  constructor(private db: DB) {}
  list(): Occasion[] {
    return (this.db.prepare('SELECT * FROM occasions ORDER BY COALESCE(hijri_month, 99), hijri_day').all() as OccasionRow[]).map(toOccasion);
  }
  setEnabled(id: string, enabled: boolean): Occasion[] {
    this.db.prepare('UPDATE occasions SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id);
    return this.list();
  }
}

interface EncRow { id: string; category: EncyclopediaCategory; sort: number; meta: string; lang: string; title: string; summary: string; body?: string }
const parseMeta = (s: string): Record<string, string> => {
  try {
    return JSON.parse(s) as Record<string, string>;
  } catch {
    return {};
  }
};
const toItem = (r: EncRow): EncyclopediaItem => ({ id: r.id, category: r.category, sort: r.sort, meta: parseMeta(r.meta), lang: r.lang, title: r.title, summary: r.summary });

const ENC_JOIN = `
  FROM encyclopedia e
  JOIN encyclopedia_text t ON t.entry_id = e.id AND t.lang = CASE
    WHEN EXISTS (SELECT 1 FROM encyclopedia_text x WHERE x.entry_id = e.id AND x.lang = @lang) THEN @lang
    WHEN EXISTS (SELECT 1 FROM encyclopedia_text x WHERE x.entry_id = e.id AND x.lang = 'ar') THEN 'ar'
    ELSE (SELECT MIN(x.lang) FROM encyclopedia_text x WHERE x.entry_id = e.id) END`;

export class EncyclopediaRepo {
  constructor(private db: DB) {}

  list(category: EncyclopediaCategory | null, lang: string): EncyclopediaItem[] {
    const rows = this.db
      .prepare(`SELECT e.id, e.category, e.sort, e.meta, t.lang, t.title, t.summary ${ENC_JOIN} WHERE (@category IS NULL OR e.category = @category) ORDER BY e.sort, e.id`)
      .all({ lang, category }) as EncRow[];
    return rows.map(toItem);
  }

  get(id: string, lang: string): EncyclopediaDetail | null {
    const r = this.db
      .prepare(`SELECT e.id, e.category, e.sort, e.meta, t.lang, t.title, t.summary, t.body ${ENC_JOIN} WHERE e.id = @id`)
      .get({ lang, id }) as EncRow | undefined;
    return r ? { ...toItem(r), body: r.body ?? '' } : null;
  }

  search(input: string, lang: string): EncyclopediaItem[] {
    const q = toFtsQuery(input);
    if (!q) return [];
    const ids = (this.db.prepare('SELECT DISTINCT entry_id FROM encyclopedia_fts WHERE encyclopedia_fts MATCH ? LIMIT 50').all(q) as { entry_id: string }[]).map((r) => r.entry_id);
    if (ids.length === 0) return [];
    const wanted = new Set(ids);
    return this.list(null, lang).filter((i) => wanted.has(i.id));
  }
}
