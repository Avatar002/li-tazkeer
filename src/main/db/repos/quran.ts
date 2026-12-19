import type { Ayah, AyahHit, Bookmark, KhatmaState, Surah, TextSource } from '@shared/types';
import type { DB } from '../index';
import { toFtsQuery } from '../normalize';

interface AyahRow { id: number; surah: number; ayah: number; juz: number; page: number; text_ar: string }
const toAyah = (r: AyahRow): Ayah => ({ id: r.id, surah: r.surah, ayah: r.ayah, juz: r.juz, page: r.page, text: r.text_ar });

export class QuranRepo {
  constructor(private db: DB) {}

  surahs(): Surah[] {
    return (this.db.prepare('SELECT number, name_ar, name_en, revelation, ayah_count FROM surahs ORDER BY number').all() as {
      number: number; name_ar: string; name_en: string; revelation: 'meccan' | 'medinan'; ayah_count: number;
    }[]).map((r) => ({ number: r.number, nameAr: r.name_ar, nameEn: r.name_en, revelation: r.revelation, ayahCount: r.ayah_count }));
  }

  ayahs(q: { surah?: number; juz?: number; page?: number }): Ayah[] {
    const col = q.surah != null ? 'surah' : q.juz != null ? 'juz' : q.page != null ? 'page' : null;
    if (!col) return [];
    const value = q.surah ?? q.juz ?? q.page;
    return (this.db.prepare(`SELECT id, surah, ayah, juz, page, text_ar FROM ayahs WHERE ${col} = ? ORDER BY id`).all(value) as AyahRow[]).map(toAyah);
  }

  search(input: string, limit = 50): AyahHit[] {
    const q = toFtsQuery(input);
    if (!q) return [];
    const rows = this.db
      .prepare(
        `SELECT a.id, a.surah, a.ayah, a.juz, a.page, a.text_ar, s.name_ar AS surah_name
         FROM ayahs_fts f JOIN ayahs a ON a.id = f.rowid JOIN surahs s ON s.number = a.surah
         WHERE ayahs_fts MATCH ? ORDER BY a.id LIMIT ?`,
      )
      .all(q, Math.min(Math.max(limit, 1), 200)) as (AyahRow & { surah_name: string })[];
    return rows.map((r) => ({ ...toAyah(r), surahNameAr: r.surah_name }));
  }

  sources(): TextSource[] {
    return this.db.prepare('SELECT id, kind, name, lang, author FROM text_sources ORDER BY kind, name').all() as TextSource[];
  }

  texts(sourceId: string, surah: number): Record<number, string> {
    const rows = this.db
      .prepare('SELECT ayah_id, text FROM ayah_texts WHERE source_id = ? AND ayah_id BETWEEN ? AND ?')
      .all(sourceId, surah * 1000, surah * 1000 + 999) as { ayah_id: number; text: string }[];
    return Object.fromEntries(rows.map((r) => [r.ayah_id, r.text]));
  }

  bookmarks(): Bookmark[] {
    return (this.db.prepare('SELECT ayah_id, note, created_at FROM bookmarks ORDER BY created_at DESC').all() as {
      ayah_id: number; note: string | null; created_at: number;
    }[]).map((r) => ({ ayahId: r.ayah_id, note: r.note, createdAt: r.created_at }));
  }

  /** Returns true when the bookmark exists after the call. */
  toggleBookmark(ayahId: number, note?: string): boolean {
    const del = this.db.prepare('DELETE FROM bookmarks WHERE ayah_id = ?').run(ayahId);
    if (del.changes > 0) return false;
    this.db.prepare('INSERT INTO bookmarks (ayah_id, note, created_at) VALUES (?, ?, ?)').run(ayahId, note ?? null, Date.now());
    return true;
  }

  khatma(): KhatmaState {
    const k = this.db.prepare('SELECT ayah_id, started_at FROM khatma WHERE id = 1').get() as { ayah_id: number; started_at: number };
    const total = (this.db.prepare('SELECT COUNT(*) AS n FROM ayahs').get() as { n: number }).n;
    const done = (this.db.prepare('SELECT COUNT(*) AS n FROM ayahs WHERE id <= ?').get(k.ayah_id) as { n: number }).n;
    const completions = (this.db.prepare('SELECT COUNT(*) AS n FROM khatma_history').get() as { n: number }).n;
    return {
      ayahId: k.ayah_id,
      surah: Math.floor(k.ayah_id / 1000),
      ayah: k.ayah_id % 1000,
      percent: total > 0 ? Math.min(100, Math.round((done / total) * 1000) / 10) : 0,
      startedAt: k.started_at,
      completions,
    };
  }

  /** Moves the bookmark of progress. Reaching the final ayah records a completed khatma and restarts at Al-Fatihah. */
  setKhatma(ayahId: number): KhatmaState {
    const last = (this.db.prepare('SELECT MAX(id) AS id FROM ayahs').get() as { id: number | null }).id;
    const now = Date.now();
    this.db.transaction(() => {
      const cur = this.db.prepare('SELECT started_at FROM khatma WHERE id = 1').get() as { started_at: number };
      if (last != null && ayahId >= last) {
        this.db.prepare('INSERT INTO khatma_history (started_at, completed_at) VALUES (?, ?)').run(cur.started_at, now);
        this.db.prepare('UPDATE khatma SET ayah_id = 1001, started_at = ?, updated_at = ? WHERE id = 1').run(now, now);
      } else {
        this.db.prepare('UPDATE khatma SET ayah_id = ?, updated_at = ? WHERE id = 1').run(ayahId, now);
      }
    })();
    return this.khatma();
  }
}
