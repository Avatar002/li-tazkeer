import { EventEmitter } from 'node:events';
import { CALC_METHODS, DEFAULT_SETTINGS, LANGS, type DeepPartial, type Settings } from '@shared/types';
import type { DB } from '../db';

const KEY = 'app';
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function merge<T>(base: T, patch: unknown): T {
  if (!isObject(base) || !isObject(patch)) return (patch === undefined ? base : (patch as T));
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    out[k] = isObject(out[k]) && isObject(v) ? merge(out[k], v) : v;
  }
  return out as T;
}

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo));
const int = (n: number, lo: number, hi: number): number => Math.round(clamp(n, lo, hi));

function sanitize(s: Settings): Settings {
  const d = DEFAULT_SETTINGS;
  s.language = LANGS.includes(s.language) ? s.language : d.language;
  s.theme = ['dark', 'light', 'system'].includes(s.theme) ? s.theme : d.theme;
  s.location.latitude = clamp(s.location.latitude, -90, 90);
  s.location.longitude = clamp(s.location.longitude, -180, 180);
  if (!s.location.timezone) s.location.timezone = d.location.timezone;
  s.prayer.method = CALC_METHODS.includes(s.prayer.method) ? s.prayer.method : d.prayer.method;
  s.prayer.hijriOffset = int(s.prayer.hijriOffset, -2, 2);
  for (const k of Object.keys(s.prayer.adjustments) as (keyof Settings['prayer']['adjustments'])[]) {
    s.prayer.adjustments[k] = int(s.prayer.adjustments[k], -60, 60);
  }
  s.adhan.volume = clamp(s.adhan.volume, 0, 1);
  s.adhan.snoozeMinutes = int(s.adhan.snoozeMinutes, 1, 60);
  s.preAlert.minutes = int(s.preAlert.minutes, 1, 180);
  s.periodic.intervalMinutes = int(s.periodic.intervalMinutes, 5, 240);
  s.periodic.volume = clamp(s.periodic.volume, 0, 1);
  s.periodic.toastSeconds = int(s.periodic.toastSeconds, 3, 60);
  if (!HHMM.test(s.periodic.activeFrom)) s.periodic.activeFrom = d.periodic.activeFrom;
  if (!HHMM.test(s.periodic.activeTo)) s.periodic.activeTo = d.periodic.activeTo;
  s.idle.thresholdMinutes = int(s.idle.thresholdMinutes, 1, 180);
  s.dhikrBar.opacity = clamp(s.dhikrBar.opacity, 0.2, 1);
  s.radio.volume = clamp(s.radio.volume, 0, 1);
  s.occasions.notifyHour = int(s.occasions.notifyHour, 0, 23);
  s.zakat.nisabBasis = s.zakat.nisabBasis === 'silver' ? 'silver' : 'gold';
  const price = (n: number | null): number | null => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null);
  s.zakat.goldPricePerGram = price(s.zakat.goldPricePerGram);
  s.zakat.silverPricePerGram = price(s.zakat.silverPricePerGram);
  s.zakat.goldPriceKarat = [24, 22, 21, 18, 14].includes(s.zakat.goldPriceKarat) ? s.zakat.goldPriceKarat : 21;
  s.zakat.currency = (s.zakat.currency || 'EGP').trim().slice(0, 4).toUpperCase();
  return s;
}

export class SettingsStore extends EventEmitter {
  private cache: Settings;

  constructor(private db: DB) {
    super();
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(KEY) as { value: string } | undefined;
    let stored: unknown = {};
    try {
      stored = row ? JSON.parse(row.value) : {};
    } catch {
      stored = {};
    }
    this.cache = sanitize(merge(structuredClone(DEFAULT_SETTINGS), stored));
  }

  get(): Settings {
    return this.cache;
  }

  patch(p: DeepPartial<Settings>): Settings {
    const prev = this.cache;
    const next = sanitize(merge(structuredClone(prev), p));
    this.cache = next;
    this.db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(KEY, JSON.stringify(next));
    this.emit('changed', next, prev);
    return next;
  }

  onChange(fn: (next: Settings, prev: Settings) => void): void {
    this.on('changed', fn);
  }
}
