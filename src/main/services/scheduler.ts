import { powerMonitor } from 'electron';
import { randomUUID } from 'node:crypto';
import { PRAYER_NAMES, type AdhkarCategory, type PrayerName, type Settings } from '@shared/types';
import { metaGet, metaSet, type DB } from '../db';
import type { AdhkarRepo } from '../db/repos/library';
import { addDaysKey, minutesOfDay } from '../time';
import type { AudioService } from './audio';
import type { OccasionService } from './occasions';
import type { PrayerService } from './prayer';
import type { SettingsStore } from './settings';
import type { WindowManager } from './windows';

const MAX_SLEEP_MS = 10_000;
const IDLE_ACTIVE_POLL_MS = 500;
const CATCHUP_WINDOW_MS = 90_000;
const ACTIVITY_SECONDS = 2;

interface Deps {
  db: DB;
  settings: SettingsStore;
  prayer: PrayerService;
  occasions: OccasionService;
  adhkar: AdhkarRepo;
  windows: WindowManager;
  audio: AudioService;
  onMinute: () => void;
}

/**
 * One timer drives everything. It sleeps until the next known event (capped at 10 s so clock changes,
 * DST and sleep/resume self-correct) and handles every event that fell inside (lastTick, now].
 */
export class Scheduler {
  private timer: NodeJS.Timeout | null = null;
  private last = Date.now();
  private oneShots: { at: number; run: () => void }[] = [];
  private pausedUntil = 0;
  private locked = false;
  private suppressIdle = false;
  private lastMinute = -1;
  private periodicCount = 0;
  private occasionDay: string;

  constructor(private d: Deps) {
    this.occasionDay = metaGet(d.db, 'occasions_notified') ?? '';
  }

  start(): void {
    powerMonitor.on('lock-screen', () => {
      this.locked = true;
      this.d.windows.hideIdle();
    });
    powerMonitor.on('unlock-screen', () => {
      this.locked = false;
    });
    powerMonitor.on('suspend', () => this.d.windows.hideIdle());
    powerMonitor.on('resume', () => this.kick());
    this.d.settings.onChange(() => this.kick());
    this.kick();
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  kick(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(this.tick, 0);
  }

  addOneShot(at: number, run: () => void): void {
    this.oneShots.push({ at, run });
    this.kick();
  }

  pause(ms: number): void {
    this.pausedUntil = Date.now() + ms;
    this.d.windows.hideIdle();
  }

  resume(): void {
    this.pausedUntil = 0;
  }

  isPaused(): boolean {
    return Date.now() < this.pausedUntil;
  }

  /** Exposed for the dev harness. */
  triggerIdleNow(): void {
    const s = this.d.settings.get();
    this.d.windows.showIdle({ duas: this.d.adhkar.randomTexts(12), interactive: s.idle.interactive });
  }

  private tick = (): void => {
    this.timer = null;
    const now = Date.now();
    let since = Math.min(this.last, now);
    since = Math.max(since, now - CATCHUP_WINDOW_MS);
    this.last = now;
    try {
      this.runDue(since, now);
    } catch (e) {
      console.error('[scheduler]', e);
    }
    this.timer = setTimeout(this.tick, this.nextDelay(Date.now()));
  };

  private nextDelay(now: number): number {
    if (this.d.windows.idleVisible) return IDLE_ACTIVE_POLL_MS;
    return Math.max(200, Math.min(MAX_SLEEP_MS, this.nextEventAt(now) - now));
  }

  private nextEventAt(now: number): number {
    const s = this.d.settings.get();
    const key = this.d.prayer.todayKey(now);
    let best = Infinity;
    for (const k of [key, addDaysKey(key, 1)]) {
      const times = this.d.prayer.timesFor(k);
      for (const name of PRAYER_NAMES) {
        const at = times[name];
        if (at > now) best = Math.min(best, at);
        const pre = at - s.preAlert.minutes * 60_000;
        if (pre > now) best = Math.min(best, pre);
      }
    }
    if (s.periodic.enabled) {
      const iv = s.periodic.intervalMinutes * 60_000;
      const midnight = new Date(now).setHours(0, 0, 0, 0);
      best = Math.min(best, midnight + (Math.floor((now - midnight) / iv) + 1) * iv);
    }
    for (const o of this.oneShots) best = Math.min(best, o.at);
    return best;
  }

  private runDue(since: number, now: number): void {
    const s = this.d.settings.get();
    const paused = now < this.pausedUntil;

    this.fireOneShots(now);
    this.prayerEvents(since, now, s, paused);
    if (!paused) {
      this.periodic(since, now, s);
      this.occasions(now, s);
    }
    this.idle(now, s, paused);

    const minute = Math.floor(now / 60_000);
    if (minute !== this.lastMinute) {
      this.lastMinute = minute;
      this.d.onMinute();
    }
  }

  private fireOneShots(now: number): void {
    if (this.oneShots.length === 0) return;
    const due = this.oneShots.filter((o) => o.at <= now);
    this.oneShots = this.oneShots.filter((o) => o.at > now);
    for (const o of due) o.run();
  }

  private prayerEvents(since: number, now: number, s: Settings, paused: boolean): void {
    const today = this.d.prayer.todayKey(now);
    const keys = new Set([this.d.prayer.todayKey(since), today, addDaysKey(today, 1)]);
    for (const key of keys) {
      const times = this.d.prayer.timesFor(key);
      for (const name of PRAYER_NAMES) {
        const at = times[name];
        const pre = at - s.preAlert.minutes * 60_000;
        if (!paused && s.preAlert.enabled && since < pre && pre <= now) this.preAlert(name, at, s);
        if (since < at && at <= now) this.adhan(name, at, s);
      }
    }
  }

  private preAlert(prayer: PrayerName, at: number, s: Settings): void {
    this.d.windows.showToast({
      id: randomUUID(), kind: 'pre-prayer', prayer, at, minutes: s.preAlert.minutes, durationMs: 10_000, actions: ['dismiss'],
    });
  }

  private adhan(prayer: PrayerName, at: number, s: Settings): void {
    if (this.d.windows.idleVisible) {
      this.d.windows.hideIdle();
      this.suppressIdle = true;
    }
    const play = s.adhan.enabled && s.adhan.perPrayer[prayer];
    if (play) this.d.audio.playAlert('adhan', s.adhan.volume);
    this.d.windows.showToast({
      id: randomUUID(), kind: 'adhan', prayer, at,
      durationMs: play ? 0 : 12_000,
      actions: play ? ['mute', 'snooze', 'mark-prayed', 'dismiss'] : ['mark-prayed', 'dismiss'],
    });
  }

  private nearPrayer(now: number, radiusMs: number): boolean {
    const key = this.d.prayer.todayKey(now);
    const times = this.d.prayer.timesFor(key);
    return PRAYER_NAMES.some((n) => Math.abs(times[n] - now) <= radiusMs);
  }

  private periodic(since: number, now: number, s: Settings): void {
    const p = s.periodic;
    if (!p.enabled) return;
    const iv = p.intervalMinutes * 60_000;
    const midnight = new Date(now).setHours(0, 0, 0, 0);
    const kNow = Math.floor((now - midnight) / iv);
    const kSince = since < midnight ? -1 : Math.floor((since - midnight) / iv);
    if (kNow <= kSince) return;

    const d = new Date(now);
    const mins = d.getHours() * 60 + d.getMinutes();
    const from = minutesOfDay(p.activeFrom);
    const to = minutesOfDay(p.activeTo);
    const active = from <= to ? mins >= from && mins < to : mins >= from || mins < to;
    if (!active || this.d.audio.alertActive === 'adhan' || this.nearPrayer(now, 120_000)) return;

    this.periodicCount++;
    const salawat = p.mode === 'salawat' || (p.mode === 'mixed' && this.periodicCount % 2 === 1);
    const durationMs = p.toastSeconds * 1000;
    if (salawat) {
      if (p.playAudio) this.d.audio.playAlert('salawat', p.volume);
      this.d.windows.showToast({
        id: randomUUID(), kind: 'salawat', textAr: 'صَلِّ عَلَى مُحَمَّدٍ ﷺ', durationMs, actions: ['dismiss'],
      });
      return;
    }
    const item = this.d.adhkar.random(this.categoriesFor(now));
    if (!item) return;
    this.d.windows.showToast({
      id: randomUUID(), kind: item.category === 'morning' || item.category === 'evening' ? 'adhkar' : 'dua',
      textAr: item.textAr, translationEn: item.translationEn, durationMs, actions: ['dismiss'],
    });
  }

  private categoriesFor(now: number): AdhkarCategory[] {
    const t = this.d.prayer.timesFor(this.d.prayer.todayKey(now));
    if (now >= t.fajr && now < t.dhuhr) return ['morning', 'dua', 'dhikr'];
    if (now >= t.asr && now < t.isha) return ['evening', 'dua', 'dhikr'];
    return ['dua', 'dhikr'];
  }

  private occasions(now: number, s: Settings): void {
    if (!s.occasions.enabled || new Date(now).getHours() < s.occasions.notifyHour) return;
    const key = this.d.prayer.todayKey(now);
    if (this.occasionDay === key) return;
    this.occasionDay = key;
    metaSet(this.d.db, 'occasions_notified', key);
    for (const due of this.d.occasions.due(now)) {
      this.d.windows.showToast({
        id: randomUUID(), kind: 'occasion', occasionId: due.occasion.id, daysUntil: due.daysUntil, durationMs: 15_000, actions: ['dismiss'],
      });
    }
  }

  private idle(now: number, s: Settings, paused: boolean): void {
    const idleSec = powerMonitor.getSystemIdleTime();
    if (idleSec < ACTIVITY_SECONDS) this.suppressIdle = false;

    if (this.d.windows.idleVisible) {
      if (!s.idle.interactive && now - this.d.windows.idleShownAt > 1500 && idleSec < ACTIVITY_SECONDS) this.d.windows.hideIdle();
      return;
    }
    if (!s.idle.enabled || paused || this.locked || this.suppressIdle) return;
    if (idleSec >= s.idle.thresholdMinutes * 60) this.triggerIdleNow();
  }
}
