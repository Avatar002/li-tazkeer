import { BrowserWindow, type WebPreferences } from 'electron';
import { join } from 'node:path';
import { preloadPath } from '../paths';

export type Page = 'index' | 'audio';

export function prefs(extra: Partial<WebPreferences> = {}): WebPreferences {
  return { preload: preloadPath, contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, ...extra };
}

/** Blocks popups and any navigation away from the bundled renderer. */
export function guard(win: BrowserWindow): void {
  const devUrl = process.env['ELECTRON_RENDERER_URL'];
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => {
    const ok = url.startsWith('file://') || (devUrl !== undefined && url.startsWith(devUrl));
    if (!ok) e.preventDefault();
  });
}

export function loadRenderer(win: BrowserWindow, page: Page, route = ''): Promise<void> {
  const devUrl = process.env['ELECTRON_RENDERER_URL'];
  const hash = route ? `#${route}` : '';
  if (devUrl) return win.loadURL(`${devUrl}/${page === 'audio' ? 'audio.html' : ''}${hash}`);
  return win.loadFile(join(__dirname, `../renderer/${page}.html`), route ? { hash: route } : undefined);
}
