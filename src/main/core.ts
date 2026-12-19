import { app } from 'electron';
import { randomUUID } from 'node:crypto';
import type { PrayerName, ToastAction } from '@shared/types';
import { openDatabase, type DB } from './db';
import { importContent } from './db/importer';
import { AdhkarRepo, CityRepo, EncyclopediaRepo, OccasionRepo, RadioRepo } from './db/repos/library';
import { FatwaRepo, HadithRepo, ZakatRepo } from './db/repos/content';
import { QuranRepo } from './db/repos/quran';
import { DhikrRepo, JournalRepo, PrayerLogRepo } from './db/repos/tracking';
import { seedBuiltins } from './db/seed';
import { dataDir } from './paths';
import { AudioService } from './services/audio';
import { HotkeyService } from './services/hotkeys';
import { OccasionService } from './services/occasions';
import { PrayerService } from './services/prayer';
import { Scheduler } from './services/scheduler';
import { SettingsStore } from './services/settings';
import { TrayService } from './services/tray';
import { WindowManager } from './services/windows';

export class Core {
  readonly db: DB;
  readonly settings: SettingsStore;
  readonly prayer: PrayerService;
  readonly cities: CityRepo;
  readonly adhkar: AdhkarRepo;
  readonly radio: RadioRepo;
  readonly occasionRepo: OccasionRepo;
  readonly encyclopedia: EncyclopediaRepo;
  readonly quran: QuranRepo;
  readonly hadith: HadithRepo;
  readonly fatwa: FatwaRepo;
  readonly zakat: ZakatRepo;
  readonly prayerLog: PrayerLogRepo;
  readonly dhikr: DhikrRepo;
  readonly journal: JournalRepo;
  readonly occasions: OccasionService;
  readonly windows: WindowManager;
  readonly audio: AudioService;
  readonly scheduler: Scheduler;
  readonly tray: TrayService;
  readonly hotkeys: HotkeyService;

  constructor() {
    this.db = openDatabase();
    seedBuiltins(this.db);
    importContent(this.db, dataDir());

    this.settings = new SettingsStore(this.db);
    this.prayer = new PrayerService(this.settings);
    this.cities = new CityRepo(this.db);
    this.adhkar = new AdhkarRepo(this.db);
    this.radio = new RadioRepo(this.db);
    this.occasionRepo = new OccasionRepo(this.db);
    this.encyclopedia = new EncyclopediaRepo(this.db);
    this.quran = new QuranRepo(this.db);
    this.hadith = new HadithRepo(this.db);
    this.fatwa = new FatwaRepo(this.db);
    this.zakat = new ZakatRepo(this.db);
    this.prayerLog = new PrayerLogRepo(this.db);
    this.dhikr = new DhikrRepo(this.db);
    this.journal = new JournalRepo(this.db);
    this.occasions = new OccasionService(this.occasionRepo, this.settings);

    this.windows = new WindowManager(this.settings, () => this.quit());
    this.audio = new AudioService(this.settings, this.radio);
    this.audio.onRadioState = (s) => this.windows.broadcast('radio:state', s);
    this.audio.onAlertEnded = (kind) => {
      if (kind !== 'adhan') return;
      const t = this.windows.activeToast();
      if (t?.kind === 'adhan') setTimeout(() => this.windows.dismissToast(t.id), 5000);
    };

    this.scheduler = new Scheduler({
      db: this.db, settings: this.settings, prayer: this.prayer, occasions: this.occasions, adhkar: this.adhkar,
      windows: this.windows, audio: this.audio, onMinute: () => this.tray.refresh(),
    });
    this.tray = new TrayService(this.settings, this.prayer, this.windows, this.audio, this.scheduler, () => this.quit());
    this.hotkeys = new HotkeyService(this.settings, this.dhikr, (id) => this.incrementDhikr(id, 1));

    this.settings.onChange((n, p) => {
      this.windows.broadcast('settings:changed', n);
      if (n.system.autoStart !== p.system.autoStart || n.system.startHidden !== p.system.startHidden) this.applyAutoStart();
    });
  }

  start(startHidden: boolean): void {
    this.tray.init();
    this.hotkeys.sync();
    this.windows.syncBar();
    this.scheduler.start();
    this.applyAutoStart();
    if (!startHidden && !this.settings.get().system.startHidden) this.windows.showMain();
  }

  applyAutoStart(): void {
    const s = this.settings.get().system;
    app.setLoginItemSettings({ openAtLogin: s.autoStart, args: s.autoStart ? ['--hidden'] : [] });
  }

  incrementDhikr(id: string, delta = 1) {
    const today = this.dhikr.increment(this.prayer.todayKey(), id, delta);
    this.windows.broadcast('dhikr:changed', today);
    return today;
  }

  setPrayed(prayer: PrayerName, done: boolean, date?: string): PrayerName[] {
    const key = date ?? this.prayer.todayKey();
    const list = this.prayerLog.set(key, prayer, done);
    this.windows.broadcast('prayer:log-changed', key);
    return list;
  }

  toastAction(id: string, action: ToastAction): void {
    const t = this.windows.activeToast();
    if (!t || t.id !== id) return;
    if (action === 'mute') this.audio.stopAlert();
    if (action === 'snooze' && t.prayer) {
      const prayer = t.prayer;
      this.audio.stopAlert();
      this.scheduler.addOneShot(Date.now() + this.settings.get().adhan.snoozeMinutes * 60_000, () =>
        this.windows.showToast({
          id: randomUUID(), kind: 'adhan', prayer, snoozed: true, durationMs: 12_000, actions: ['mark-prayed', 'dismiss'],
        }),
      );
    }
    if (action === 'mark-prayed' && t.prayer) this.setPrayed(t.prayer, true);
    this.windows.dismissToast(id);
  }

  quit(): void {
    this.windows.quitting = true;
    app.quit();
  }

  dispose(): void {
    this.scheduler.stop();
    this.hotkeys.dispose();
    this.tray.dispose();
    this.audio.dispose();
    this.windows.disposeAll();
    this.db.close();
  }
}
