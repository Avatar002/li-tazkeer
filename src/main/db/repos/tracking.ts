import type { DhikrItem, DhikrToday, Habit, JournalEntry, JournalRange, PrayerName } from '@shared/types';
import type { DB } from '../index';

export class PrayerLogRepo {
  constructor(private db: DB) {}

  get(date: string): PrayerName[] {
    return (this.db.prepare('SELECT prayer FROM prayer_log WHERE date = ?').all(date) as { prayer: PrayerName }[]).map((r) => r.prayer);
  }

  set(date: string, prayer: PrayerName, done: boolean): PrayerName[] {
    if (done) {
      this.db.prepare('INSERT OR IGNORE INTO prayer_log (date, prayer, completed_at) VALUES (?, ?, ?)').run(date, prayer, Date.now());
    } else {
      this.db.prepare('DELETE FROM prayer_log WHERE date = ? AND prayer = ?').run(date, prayer);
    }
    return this.get(date);
  }

  range(from: string, to: string): { date: string; prayer: PrayerName }[] {
    return this.db.prepare('SELECT date, prayer FROM prayer_log WHERE date BETWEEN ? AND ? ORDER BY date').all(from, to) as {
      date: string; prayer: PrayerName;
    }[];
  }
}

export class DhikrRepo {
  constructor(private db: DB) {}

  items(): DhikrItem[] {
    return (this.db.prepare('SELECT id, text_ar, text_en, hotkey, sort FROM dhikr_items ORDER BY sort').all() as {
      id: string; text_ar: string; text_en: string; hotkey: string | null; sort: number;
    }[]).map((r) => ({ id: r.id, textAr: r.text_ar, textEn: r.text_en, hotkey: r.hotkey, sort: r.sort }));
  }

  today(date: string): DhikrToday {
    const rows = this.db.prepare('SELECT item_id, count FROM dhikr_counts WHERE date = ?').all(date) as { item_id: string; count: number }[];
    return { date, counts: Object.fromEntries(rows.map((r) => [r.item_id, r.count])) };
  }

  increment(date: string, itemId: string, delta = 1): DhikrToday {
    this.db
      .prepare(
        `INSERT INTO dhikr_counts (date, item_id, count) VALUES (?, ?, MAX(0, ?))
         ON CONFLICT(date, item_id) DO UPDATE SET count = MAX(0, count + ?)`,
      )
      .run(date, itemId, delta, delta);
    return this.today(date);
  }
}

interface EntryRow { date: string; mood: number | null; reflection: string; repentance: string; gratitude: string; updated_at: number }
const toEntry = (r: EntryRow): JournalEntry => ({
  date: r.date, mood: r.mood, reflection: r.reflection, repentance: r.repentance, gratitude: r.gratitude, updatedAt: r.updated_at,
});

export class JournalRepo {
  constructor(private db: DB) {}

  get(date: string): { entry: JournalEntry | null; checks: Record<number, boolean> } {
    const row = this.db.prepare('SELECT * FROM journal_entries WHERE date = ?').get(date) as EntryRow | undefined;
    const checks = this.db.prepare('SELECT habit_id, done FROM journal_checks WHERE date = ?').all(date) as { habit_id: number; done: number }[];
    return { entry: row ? toEntry(row) : null, checks: Object.fromEntries(checks.map((c) => [c.habit_id, c.done === 1])) };
  }

  save(date: string, patch: Partial<Omit<JournalEntry, 'date' | 'updatedAt'>>): JournalEntry {
    const prev = (this.db.prepare('SELECT * FROM journal_entries WHERE date = ?').get(date) as EntryRow | undefined) ?? {
      date, mood: null, reflection: '', repentance: '', gratitude: '', updated_at: 0,
    };
    const mood = patch.mood === undefined ? prev.mood : patch.mood;
    const next: EntryRow = {
      date,
      mood: mood == null ? null : Math.min(5, Math.max(1, Math.round(mood))),
      reflection: patch.reflection ?? prev.reflection,
      repentance: patch.repentance ?? prev.repentance,
      gratitude: patch.gratitude ?? prev.gratitude,
      updated_at: Date.now(),
    };
    this.db
      .prepare(
        `INSERT INTO journal_entries (date, mood, reflection, repentance, gratitude, updated_at)
         VALUES (@date, @mood, @reflection, @repentance, @gratitude, @updated_at)
         ON CONFLICT(date) DO UPDATE SET mood = @mood, reflection = @reflection, repentance = @repentance,
           gratitude = @gratitude, updated_at = @updated_at`,
      )
      .run(next);
    return toEntry(next);
  }

  habits(): Habit[] {
    return (this.db.prepare('SELECT id, name, sort, active FROM journal_habits ORDER BY sort, id').all() as {
      id: number; name: string; sort: number; active: number;
    }[]).map((h) => ({ id: h.id, name: h.name, sort: h.sort, active: h.active === 1 }));
  }

  upsertHabit(h: { id?: number; name: string; active?: boolean }): Habit[] {
    const name = h.name.trim().slice(0, 120);
    if (!name) return this.habits();
    if (h.id != null) {
      this.db.prepare('UPDATE journal_habits SET name = ?, active = COALESCE(?, active) WHERE id = ?').run(name, h.active == null ? null : h.active ? 1 : 0, h.id);
    } else {
      const sort = (this.db.prepare('SELECT COALESCE(MAX(sort), -1) + 1 AS n FROM journal_habits').get() as { n: number }).n;
      this.db.prepare('INSERT INTO journal_habits (name, sort, active) VALUES (?, ?, 1)').run(name, sort);
    }
    return this.habits();
  }

  check(date: string, habitId: number, done: boolean): void {
    this.db
      .prepare('INSERT INTO journal_checks (date, habit_id, done) VALUES (?, ?, ?) ON CONFLICT(date, habit_id) DO UPDATE SET done = excluded.done')
      .run(date, habitId, done ? 1 : 0);
  }

  range(from: string, to: string): JournalRange {
    const entries = (this.db.prepare('SELECT * FROM journal_entries WHERE date BETWEEN ? AND ? ORDER BY date').all(from, to) as EntryRow[]).map(toEntry);
    const checks = (this.db.prepare('SELECT date, habit_id, done FROM journal_checks WHERE date BETWEEN ? AND ? ORDER BY date').all(from, to) as {
      date: string; habit_id: number; done: number;
    }[]).map((c) => ({ date: c.date, habitId: c.habit_id, done: c.done === 1 }));
    return { entries, checks };
  }
}
