import { Menu, Tray, nativeImage } from 'electron';
import type { AudioService } from './audio';
import type { PrayerService } from './prayer';
import type { Scheduler } from './scheduler';
import type { SettingsStore } from './settings';
import type { WindowManager } from './windows';
import { TRAY_STRINGS } from './tray-i18n';

const ICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABdUlEQVR42mNgIAP8//9fH4jt0bA+Ay0B0IJ4IF4PxO//4wbvoWriqW3x/f+kg/sUOQSoWR6IzxNj08M3r/9XrF3236az/r9AXhI6Pg/E8uTE8XtiLI6aPRmbpej4PRDrU9XyLRfP/pcrzybGcuIdAQ12gpYvPXGEFIvRHSGPzwEE4/zS44ek+hwjTeBL7QQBjoRGKo7H5oD7NAx6dHyfLN97T+qklgNQQwFaeuEFH75+pablILwe2QEEU/7hW9ep7YD3yPmeIJi2fxe1HfAfXC5AazKCoH3bBlo4wJ5oB1AxB5DnABqkAdIcAAK0coA+sQ4gsuYjLRESmw1pEA3vSSqIaBAK60kuimElIoW1IfYKiZR2HxWq5PtkV8fIjiCnagY5HFioxZPdIMFWQhITGiA1oIbrm8+fzlPcJMOWLkAlZeaSOShVNogNSrQgOZAaqNnyVGmUkgHeE917ooEjiLecnI4JAXCeYLAPyq7ZoOmc0rp7DgAsWtv77AHl5wAAAABJRU5ErkJggg==';

export class TrayService {
  private tray: Tray | null = null;

  constructor(
    private settings: SettingsStore,
    private prayer: PrayerService,
    private windows: WindowManager,
    private audio: AudioService,
    private scheduler: Scheduler,
    private quit: () => void,
  ) {}

  init(): void {
    this.tray = new Tray(nativeImage.createFromDataURL(ICON));
    this.tray.on('click', () => this.windows.showMain());
    this.settings.onChange((n, p) => {
      if (n.language !== p.language || n.dhikrBar.enabled !== p.dhikrBar.enabled) this.refresh();
    });
    this.refresh();
  }

  /** Cheap; called once per minute by the scheduler and on state changes. */
  refresh(): void {
    if (!this.tray) return;
    const s = this.settings.get();
    const t = TRAY_STRINGS[s.language];
    const next = this.prayer.next();
    const time = next
      ? new Intl.DateTimeFormat(`${s.language}-u-nu-latn`, { hour: '2-digit', minute: '2-digit', timeZone: s.location.timezone }).format(next.at)
      : '';
    const nextLabel = next ? `${t.next}: ${t.prayers[next.name]} ${time}` : t.next;
    this.tray.setToolTip(`Li-Tazkeer — ${nextLabel}`);
    const paused = this.scheduler.isPaused();
    this.tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: t.open, click: () => this.windows.showMain() },
        { label: nextLabel, enabled: false },
        { type: 'separator' },
        { label: t.stopAudio, click: () => { this.audio.stopAlert(); this.audio.stopRadio(); } },
        {
          label: t.dhikrBar, type: 'checkbox', checked: s.dhikrBar.enabled,
          click: (i) => { this.settings.patch({ dhikrBar: { enabled: i.checked } }); },
        },
        {
          label: paused ? t.resume : t.pause,
          click: () => { if (paused) this.scheduler.resume(); else this.scheduler.pause(3_600_000); this.refresh(); },
        },
        { type: 'separator' },
        { label: t.quit, click: this.quit },
      ]),
    );
  }

  dispose(): void {
    this.tray?.destroy();
    this.tray = null;
  }
}
