import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes, Qibla, type CalculationParameters } from 'adhan';
import { PRAYER_NAMES, type CalcMethodId, type PrayerName, type PrayerSnapshot, type Settings, type TimelineName } from '@shared/types';
import { addDaysKey, dateKey, keyToLocalDate } from '../time';
import { hijriDate } from './hijri';
import type { SettingsStore } from './settings';

const METHODS: Record<CalcMethodId, () => CalculationParameters> = {
  MuslimWorldLeague: () => CalculationMethod.MuslimWorldLeague(),
  Egyptian: () => CalculationMethod.Egyptian(),
  Karachi: () => CalculationMethod.Karachi(),
  UmmAlQura: () => CalculationMethod.UmmAlQura(),
  Dubai: () => CalculationMethod.Dubai(),
  MoonsightingCommittee: () => CalculationMethod.MoonsightingCommittee(),
  NorthAmerica: () => CalculationMethod.NorthAmerica(),
  Kuwait: () => CalculationMethod.Kuwait(),
  Qatar: () => CalculationMethod.Qatar(),
  Singapore: () => CalculationMethod.Singapore(),
  Tehran: () => CalculationMethod.Tehran(),
  Turkey: () => CalculationMethod.Turkey(),
};

export type DayTimes = Record<TimelineName, number>;

export class PrayerService {
  private cache = new Map<string, DayTimes>();
  private coords!: Coordinates;
  private params!: CalculationParameters;

  constructor(private settings: SettingsStore) {
    this.rebuild();
    settings.onChange((next, prev) => {
      if (next.location !== prev.location || next.prayer !== prev.prayer) this.rebuild();
    });
  }

  private rebuild(): void {
    const s: Settings = this.settings.get();
    this.coords = new Coordinates(s.location.latitude, s.location.longitude);
    const p = METHODS[s.prayer.method]();
    p.madhab = s.prayer.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
    p.highLatitudeRule =
      s.prayer.highLatitudeRule === 'middle-of-the-night' ? HighLatitudeRule.MiddleOfTheNight
      : s.prayer.highLatitudeRule === 'seventh-of-the-night' ? HighLatitudeRule.SeventhOfTheNight
      : s.prayer.highLatitudeRule === 'twilight-angle' ? HighLatitudeRule.TwilightAngle
      : HighLatitudeRule.recommended(this.coords);
    p.adjustments.fajr = s.prayer.adjustments.fajr;
    p.adjustments.sunrise = s.prayer.adjustments.sunrise;
    p.adjustments.dhuhr = s.prayer.adjustments.dhuhr;
    p.adjustments.asr = s.prayer.adjustments.asr;
    p.adjustments.maghrib = s.prayer.adjustments.maghrib;
    p.adjustments.isha = s.prayer.adjustments.isha;
    this.params = p;
    this.cache.clear();
  }

  get timeZone(): string {
    return this.settings.get().location.timezone;
  }

  todayKey(now = Date.now()): string {
    return dateKey(now, this.timeZone);
  }

  timesFor(key: string): DayTimes {
    const hit = this.cache.get(key);
    if (hit) return hit;
    const t = new PrayerTimes(this.coords, keyToLocalDate(key), this.params);
    const times: DayTimes = {
      fajr: t.fajr.getTime(), sunrise: t.sunrise.getTime(), dhuhr: t.dhuhr.getTime(),
      asr: t.asr.getTime(), maghrib: t.maghrib.getTime(), isha: t.isha.getTime(),
    };
    if (this.cache.size > 8) this.cache.clear();
    this.cache.set(key, times);
    return times;
  }

  /** The next obligatory prayer strictly after `now`, looking into tomorrow when today's are over. */
  next(now = Date.now()): { name: PrayerName; at: number } | null {
    const today = this.todayKey(now);
    for (const key of [today, addDaysKey(today, 1)]) {
      const times = this.timesFor(key);
      for (const name of PRAYER_NAMES) if (times[name] > now) return { name, at: times[name] };
    }
    return null;
  }

  snapshot(now = Date.now()): PrayerSnapshot {
    const key = this.todayKey(now);
    const times = this.timesFor(key);
    let current: PrayerName | null = null;
    if (now < times.fajr) current = 'isha';
    else if (now >= times.sunrise && now < times.dhuhr) current = null;
    else for (const name of PRAYER_NAMES) if (times[name] <= now) current = name;
    return {
      date: key,
      times,
      next: this.next(now),
      current,
      qibla: Math.round(Qibla(this.coords) * 10) / 10,
      hijri: hijriDate(now, this.timeZone, this.settings.get().prayer.hijriOffset),
    };
  }
}
