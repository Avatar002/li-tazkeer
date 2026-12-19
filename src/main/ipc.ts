import { app, dialog, ipcMain, shell } from 'electron';
import { randomUUID } from 'node:crypto';
import type { InvokeArgs, InvokeChannel, InvokeResult, SendMap } from '@shared/ipc';
import type { AudioEvent } from '@shared/types';
import type { Core } from './core';
import { calculateZakat } from './services/zakat';
import { detectLocation } from './services/location';

export function registerIpc(core: Core): void {
  const handle = <K extends InvokeChannel>(
    channel: K,
    fn: (...args: InvokeArgs<K>) => InvokeResult<K> | Promise<InvokeResult<K>>,
  ): void => {
    ipcMain.handle(channel, (_e, ...args) => fn(...(args as InvokeArgs<K>)));
  };

  const lang = (): string => core.settings.get().language;

  handle('app:version', () => app.getVersion());
  handle('app:quit', () => core.quit());
  handle('app:open-external', async (url) => {
    try {
      const u = new URL(url);
      if (u.protocol === 'https:' || u.protocol === 'http:') await shell.openExternal(u.toString());
    } catch {
      /* ignore malformed URLs */
    }
  });
  handle('dialog:pick-audio', async () => {
    const r = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: 'Audio', extensions: ['mp3', 'ogg', 'wav', 'm4a', 'aac'] }] });
    return r.canceled || r.filePaths.length === 0 ? null : r.filePaths[0];
  });

  handle('settings:get', () => core.settings.get());
  handle('settings:patch', (p) => core.settings.patch(p));

  handle('location:cities', () => core.cities.all());
  handle('location:detect', () => detectLocation());

  handle('prayer:snapshot', () => core.prayer.snapshot());
  handle('prayer:log-get', (date) => core.prayerLog.get(date));
  handle('prayer:log-set', (prayer, done, date) => core.setPrayed(prayer, done, date));
  handle('prayer:log-range', (from, to) => core.prayerLog.range(from, to));

  handle('quran:surahs', () => core.quran.surahs());
  handle('quran:ayahs', (q) => core.quran.ayahs(q));
  handle('quran:search', (q, limit) => core.quran.search(q, limit));
  handle('quran:sources', () => core.quran.sources());
  handle('quran:texts', (source, surah) => core.quran.texts(source, surah));
  handle('quran:bookmarks', () => core.quran.bookmarks());
  handle('quran:bookmark-toggle', (id, note) => core.quran.toggleBookmark(id, note));
  handle('quran:khatma-get', () => core.quran.khatma());
  handle('quran:khatma-set', (id) => core.quran.setKhatma(id));

  handle('dhikr:items', () => core.dhikr.items());
  handle('dhikr:today', () => core.dhikr.today(core.prayer.todayKey()));
  handle('dhikr:increment', (id, delta) => core.incrementDhikr(id, delta ?? 1));

  handle('journal:get', (date) => core.journal.get(date));
  handle('journal:save', (date, patch) => core.journal.save(date, patch));
  handle('journal:habits', () => core.journal.habits());
  handle('journal:habit-upsert', (h) => core.journal.upsertHabit(h));
  handle('journal:check', (date, habitId, done) => core.journal.check(date, habitId, done));
  handle('journal:range', (from, to) => core.journal.range(from, to));

  handle('radio:list', () => core.radio.list());
  handle('radio:upsert', (s) => core.radio.upsert(s));
  handle('radio:remove', (id) => {
    if (core.audio.radioStatus.streamId === id) core.audio.stopRadio();
    return core.radio.remove(id);
  });
  handle('radio:play', (id) => core.audio.playRadio(id));
  handle('radio:stop', () => core.audio.stopRadio());
  handle('radio:state', () => core.audio.radioStatus);
  handle('radio:volume', (v) => core.audio.setRadioVolume(v));

  handle('adhkar:list', (category) => core.adhkar.list(category));
  handle('occasions:list', () => core.occasionRepo.list());
  handle('occasions:upcoming', (days) => core.occasions.upcoming(Date.now(), Math.min(Math.max(days, 1), 400)));
  handle('occasions:toggle', (id, enabled) => core.occasionRepo.setEnabled(id, enabled));

  handle('encyclopedia:list', (category) => core.encyclopedia.list(category, lang()));
  handle('encyclopedia:get', (id) => core.encyclopedia.get(id, lang()));
  handle('encyclopedia:search', (q) => core.encyclopedia.search(q, lang()));

  handle('hadith:collections', () => core.hadith.collections());
  handle('hadith:categories', () => core.hadith.categories());
  handle('hadith:list', (q) => core.hadith.list(q, lang()));
  handle('hadith:get', (id) => core.hadith.get(id, lang()));
  handle('hadith:search', (q) => core.hadith.search(q, lang()));

  handle('fatwa:categories', () => core.fatwa.categories());
  handle('fatwa:list', (category) => core.fatwa.list(category, lang()));
  handle('fatwa:get', (id) => core.fatwa.get(id, lang()));
  handle('fatwa:search', (q) => core.fatwa.search(q, lang()));

  handle('zakat:calculate', (input) => calculateZakat(input, core.settings.get().zakat));
  handle('zakat:save', (input) => core.zakat.save(input, calculateZakat(input, core.settings.get().zakat)));
  handle('zakat:history', () => core.zakat.history());
  handle('zakat:mark-paid', (id, paid) => core.zakat.markPaid(id, paid));
  handle('zakat:channels', (cc) => core.zakat.channels(cc));

  ipcMain.handle('overlay:payload', (e) => core.windows.payloadFor(e.sender.id));
  handle('toast:action', (id, action) => core.toastAction(id, action));
  handle('idle:dismiss', () => core.windows.hideIdle());
  handle('adhan:stop', () => core.audio.stopAlert());

  handle('dev:trigger', (name) => {
    if (app.isPackaged) return;
    const s = core.settings.get();
    const now = Date.now();
    const base = { id: randomUUID(), durationMs: 10_000, actions: ['dismiss'] as const };
    if (name === 'pre') core.windows.showToast({ ...base, actions: ['dismiss'], kind: 'pre-prayer', prayer: 'asr', minutes: s.preAlert.minutes, at: now + 30 * 60_000 });
    else if (name === 'adhan') {
      core.audio.playAlert('adhan', s.adhan.volume);
      core.windows.showToast({ id: base.id, kind: 'adhan', prayer: 'dhuhr', at: now, durationMs: 0, actions: ['mute', 'snooze', 'mark-prayed', 'dismiss'] });
    } else if (name === 'salawat') {
      core.audio.playAlert('salawat', s.periodic.volume);
      core.windows.showToast({ ...base, actions: ['dismiss'], kind: 'salawat', textAr: 'صَلِّ عَلَى مُحَمَّدٍ ﷺ' });
    } else if (name === 'idle') core.scheduler.triggerIdleNow();
  });

  const onSend = <K extends keyof SendMap>(channel: K, fn: (webContentsId: number, ...args: SendMap[K]) => void): void => {
    ipcMain.on(channel, (e, ...args) => fn(e.sender.id, ...(args as SendMap[K])));
  };
  onSend('audio:ready', (id) => core.audio.handleReady(id));
  onSend('audio:event', (_id, ev: AudioEvent) => core.audio.handleEvent(ev));
}
