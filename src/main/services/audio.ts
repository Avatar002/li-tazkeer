import { BrowserWindow } from 'electron';
import { AUDIO_FILES, type AlertKind, type AudioCommand, type AudioEvent, type RadioState } from '@shared/types';
import type { RadioRepo } from '../db/repos/library';
import type { SettingsStore } from './settings';
import { guard, loadRenderer, prefs } from './window-utils';

/**
 * Audio lives in a hidden window that exists only while something is playing (alert or radio),
 * so the idle-state RAM cost of the whole app stays minimal.
 */
export class AudioService {
  onRadioState: (s: RadioState) => void = () => undefined;
  onAlertEnded: (k: AlertKind) => void = () => undefined;

  private win: BrowserWindow | null = null;
  private ready: Promise<void> | null = null;
  private resolveReady: (() => void) | null = null;
  private closeTimer: NodeJS.Timeout | null = null;
  private alert: AlertKind | null = null;
  private radioState: RadioState = { status: 'stopped', streamId: null };

  constructor(private settings: SettingsStore, private radio: RadioRepo) {}

  get alertActive(): AlertKind | null {
    return this.alert;
  }

  get radioStatus(): RadioState {
    return this.radioState;
  }

  private async ensureWindow(): Promise<BrowserWindow> {
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.closeTimer = null;
    if (!this.win || this.win.isDestroyed()) {
      const win = new BrowserWindow({
        show: false, width: 1, height: 1, skipTaskbar: true,
        webPreferences: prefs({ autoplayPolicy: 'no-user-gesture-required', backgroundThrottling: false }),
      });
      guard(win);
      this.win = win;
      this.ready = new Promise<void>((res) => (this.resolveReady = res));
      win.on('closed', () => {
        if (this.win !== win) return;
        this.win = null;
        this.ready = null;
        this.alert = null;
        if (this.radioState.status !== 'stopped') this.setRadio({ status: 'stopped', streamId: null });
      });
      void loadRenderer(win, 'audio');
    }
    const win = this.win;
    const timeout = new Promise<void>((_, rej) => setTimeout(() => rej(new Error('audio window not ready')), 6000));
    await Promise.race([this.ready, timeout]);
    return win;
  }

  handleReady(webContentsId: number): void {
    if (this.win && !this.win.isDestroyed() && this.win.webContents.id === webContentsId) this.resolveReady?.();
  }

  private send(cmd: AudioCommand): void {
    this.ensureWindow()
      .then((w) => w.webContents.send('audio:cmd', cmd))
      .catch((e: unknown) => console.error('[audio]', e));
  }

  private alertUrl(kind: AlertKind): string {
    if (kind === 'adhan' && this.settings.get().adhan.customPath) return 'litazkeer://custom/adhan';
    return `litazkeer://audio/${AUDIO_FILES[kind]}`;
  }

  playAlert(kind: AlertKind, volume: number): void {
    this.alert = kind;
    this.send({ type: 'alert-play', kind, url: this.alertUrl(kind), volume });
  }

  stopAlert(): void {
    if (!this.alert) return;
    this.send({ type: 'alert-stop' });
  }

  playRadio(streamId: string): void {
    const stream = this.radio.get(streamId);
    if (!stream || !stream.enabled) return;
    this.setRadio({ status: 'buffering', streamId });
    this.settings.patch({ radio: { lastStreamId: streamId } });
    this.send({ type: 'radio-play', streamId, url: stream.url, volume: this.settings.get().radio.volume });
  }

  stopRadio(): void {
    if (this.win && !this.win.isDestroyed()) this.send({ type: 'radio-stop' });
    this.setRadio({ status: 'stopped', streamId: null });
    this.scheduleClose();
  }

  setRadioVolume(volume: number): void {
    const s = this.settings.patch({ radio: { volume } });
    if (this.win && !this.win.isDestroyed()) this.send({ type: 'radio-volume', volume: s.radio.volume });
  }

  handleEvent(e: AudioEvent): void {
    if (e.channel === 'alert') {
      if (e.state === 'ended' || e.state === 'error') {
        this.alert = null;
        this.onAlertEnded(e.kind);
        this.scheduleClose();
      }
      return;
    }
    const streamId = this.radioState.streamId;
    if (e.state === 'stopped') this.setRadio({ status: 'stopped', streamId: null });
    else if (e.state === 'error') this.setRadio({ status: 'error', streamId, message: e.message });
    else this.setRadio({ status: e.state, streamId });
    if (e.state === 'stopped' || e.state === 'error') this.scheduleClose();
  }

  private setRadio(s: RadioState): void {
    this.radioState = s;
    this.onRadioState(s);
  }

  private scheduleClose(): void {
    const radioBusy = this.radioState.status === 'playing' || this.radioState.status === 'buffering';
    if (this.alert || radioBusy) return;
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => {
      if (this.win && !this.win.isDestroyed()) this.win.destroy();
    }, 3000);
  }

  dispose(): void {
    if (this.win && !this.win.isDestroyed()) this.win.destroy();
  }
}
