import type { Occasion, UpcomingOccasion } from '@shared/types';
import { addDaysKey, dateKey } from '../time';
import { hijriDate } from './hijri';
import type { OccasionRepo } from '../db/repos/library';
import type { SettingsStore } from './settings';

export class OccasionService {
  constructor(private repo: OccasionRepo, private settings: SettingsStore) {}

  private matches(o: Occasion, at: number): boolean {
    const s = this.settings.get();
    const h = hijriDate(at, s.location.timezone, s.prayer.hijriOffset);
    return h.day === o.hijriDay && (o.hijriMonth == null || h.month === o.hijriMonth);
  }

  /** Occasions that should be announced today (each configured lead time that lands on the occasion). */
  due(now: number): { occasion: Occasion; daysUntil: number }[] {
    const out: { occasion: Occasion; daysUntil: number }[] = [];
    for (const o of this.repo.list()) {
      if (!o.enabled) continue;
      for (const lead of o.leadDays) {
        if (this.matches(o, now + lead * 86_400_000)) {
          out.push({ occasion: o, daysUntil: lead });
          break;
        }
      }
    }
    return out;
  }

  /** Scans forward day by day and reports the first date each enabled occasion falls on within `withinDays`. */
  upcoming(now: number, withinDays: number): UpcomingOccasion[] {
    const tz = this.settings.get().location.timezone;
    const today = dateKey(now, tz);
    const found = new Map<string, UpcomingOccasion>();
    const list = this.repo.list().filter((o) => o.enabled);
    for (let d = 0; d <= withinDays; d++) {
      const at = now + d * 86_400_000;
      for (const o of list) {
        if (!found.has(o.id) && this.matches(o, at)) found.set(o.id, { occasion: o, date: addDaysKey(today, d), daysUntil: d });
      }
    }
    return [...found.values()].sort((a, b) => a.daysUntil - b.daysUntil);
  }
}
