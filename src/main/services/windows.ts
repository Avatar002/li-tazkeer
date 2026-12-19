import { BrowserWindow, screen } from 'electron';
import type { EventMap } from '@shared/ipc';
import type { IdlePayload, OverlayPayload, ToastPayload } from '@shared/types';
import type { SettingsStore } from './settings';
import { guard, loadRenderer, prefs } from './window-utils';

const TOAST_W = 420;
const TOAST_H = 190;
const TOAST_MARGIN = 16;
const BAR_W = 460;
const BAR_H = 48;

function floatOnTop(win: BrowserWindow): void {
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
}

export class WindowManager {
  quitting = false;
  idleShownAt = 0;

  private main: BrowserWindow | null = null;
  private toast: BrowserWindow | null = null;
  private toastTimer: NodeJS.Timeout | null = null;
  private currentToast: ToastPayload | null = null;
  private toastQueue: ToastPayload[] = [];
  private idle: BrowserWindow | null = null;
  private bar: BrowserWindow | null = null;
  private barMoveTimer: NodeJS.Timeout | null = null;
  private payloads = new Map<number, OverlayPayload>();

  constructor(private settings: SettingsStore, private onMainClosedWithoutTray: () => void) {
    settings.onChange((next, prev) => {
      if (next.dhikrBar !== prev.dhikrBar) this.syncBar();
    });
  }

  /* ---------- main window (destroyed when hidden to tray to free RAM) ---------- */

  showMain(): void {
    if (this.main && !this.main.isDestroyed()) {
      if (this.main.isMinimized()) this.main.restore();
      this.main.show();
      this.main.focus();
      return;
    }
    const win = new BrowserWindow({
      width: 1100, height: 720, minWidth: 820, minHeight: 560, show: false, backgroundColor: '#0b0f14',
      title: 'Li-Tazkeer', autoHideMenuBar: true, webPreferences: prefs(),
    });
    guard(win);
    win.once('ready-to-show', () => win.show());
    win.on('closed', () => {
      this.main = null;
      if (!this.quitting && !this.settings.get().system.closeToTray) this.onMainClosedWithoutTray();
    });
    this.main = win;
    void loadRenderer(win, 'index');
  }

  get mainOpen(): boolean {
    return this.main !== null && !this.main.isDestroyed();
  }

  /* ---------- toast overlay ---------- */

  showToast(p: ToastPayload): void {
    if (this.currentToast) {
      if (this.toastQueue.length >= 3) this.toastQueue.shift();
      this.toastQueue.push(p);
      return;
    }
    this.presentToast(p);
  }

  private presentToast(p: ToastPayload): void {
    this.currentToast = p;
    const wa = screen.getPrimaryDisplay().workArea;
    const win = new BrowserWindow({
      width: TOAST_W, height: TOAST_H,
      x: wa.x + wa.width - TOAST_W - TOAST_MARGIN, y: wa.y + wa.height - TOAST_H - TOAST_MARGIN,
      frame: false, transparent: true, resizable: false, movable: false, skipTaskbar: true, focusable: false,
      show: false, alwaysOnTop: true, hasShadow: false, webPreferences: prefs(),
    });
    guard(win);
    floatOnTop(win);
    const id = win.webContents.id;
    this.payloads.set(id, p);
    this.toast = win;
    win.webContents.once('did-finish-load', () => {
      if (!win.isDestroyed()) win.showInactive();
    });
    win.on('closed', () => {
      this.payloads.delete(id);
      if (this.toast === win) this.toast = null;
    });
    void loadRenderer(win, 'index', '/toast');
    if (p.durationMs > 0) this.toastTimer = setTimeout(() => this.dismissToast(p.id), p.durationMs);
  }

  activeToast(): ToastPayload | null {
    return this.currentToast;
  }

  dismissToast(id?: string): void {
    if (!this.currentToast || (id !== undefined && this.currentToast.id !== id)) return;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = null;
    this.currentToast = null;
    if (this.toast && !this.toast.isDestroyed()) this.toast.destroy();
    this.toast = null;
    const next = this.toastQueue.shift();
    if (next) setTimeout(() => this.showToast(next), 300);
  }

  /* ---------- idle overlay ---------- */

  get idleVisible(): boolean {
    return this.idle !== null && !this.idle.isDestroyed();
  }

  showIdle(payload: IdlePayload): void {
    if (this.idleVisible) return;
    const b = screen.getPrimaryDisplay().bounds;
    const win = new BrowserWindow({
      x: b.x, y: b.y, width: b.width, height: b.height, frame: false, backgroundColor: '#000000', skipTaskbar: true,
      show: false, resizable: false, movable: false, fullscreenable: false, hasShadow: false,
      focusable: payload.interactive, alwaysOnTop: true, webPreferences: prefs(),
    });
    guard(win);
    floatOnTop(win);
    const id = win.webContents.id;
    this.payloads.set(id, payload);
    win.webContents.once('did-finish-load', () => {
      if (!win.isDestroyed()) win.showInactive();
    });
    win.on('closed', () => {
      this.payloads.delete(id);
      if (this.idle === win) this.idle = null;
    });
    this.idle = win;
    this.idleShownAt = Date.now();
    void loadRenderer(win, 'index', '/idle');
  }

  hideIdle(): void {
    if (this.idle && !this.idle.isDestroyed()) this.idle.destroy();
    this.idle = null;
  }

  /* ---------- floating dhikr bar ---------- */

  syncBar(): void {
    const s = this.settings.get().dhikrBar;
    if (!s.enabled) {
      if (this.bar && !this.bar.isDestroyed()) this.bar.destroy();
      this.bar = null;
      return;
    }
    if (this.bar && !this.bar.isDestroyed()) {
      this.bar.setOpacity(s.opacity);
      return;
    }
    const wa = screen.getPrimaryDisplay().workArea;
    const win = new BrowserWindow({
      width: BAR_W, height: BAR_H,
      x: s.x ?? Math.round(wa.x + (wa.width - BAR_W) / 2), y: s.y ?? wa.y + wa.height - BAR_H - 12,
      frame: false, transparent: true, resizable: false, skipTaskbar: true, focusable: false, show: false,
      alwaysOnTop: true, hasShadow: false, webPreferences: prefs(),
    });
    guard(win);
    floatOnTop(win);
    win.setOpacity(s.opacity);
    win.webContents.once('did-finish-load', () => {
      if (!win.isDestroyed()) win.showInactive();
    });
    win.on('move', () => {
      if (this.barMoveTimer) clearTimeout(this.barMoveTimer);
      this.barMoveTimer = setTimeout(() => {
        if (win.isDestroyed()) return;
        const [x, y] = win.getPosition();
        this.settings.patch({ dhikrBar: { x, y } });
      }, 400);
    });
    win.on('closed', () => {
      if (this.bar === win) this.bar = null;
    });
    this.bar = win;
    void loadRenderer(win, 'index', '/dhikr-bar');
  }

  /* ---------- shared ---------- */

  payloadFor(webContentsId: number): OverlayPayload | null {
    return this.payloads.get(webContentsId) ?? null;
  }

  broadcast<K extends keyof EventMap>(channel: K, ...args: EventMap[K]): void {
    for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send(channel, ...args);
  }

  disposeAll(): void {
    for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.destroy();
  }
}
