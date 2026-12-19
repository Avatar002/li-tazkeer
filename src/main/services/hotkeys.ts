import { globalShortcut } from 'electron';
import type { DhikrRepo } from '../db/repos/tracking';
import type { SettingsStore } from './settings';

export class HotkeyService {
  constructor(private settings: SettingsStore, private dhikr: DhikrRepo, private onIncrement: (itemId: string) => void) {
    settings.onChange((n, p) => {
      if (n.dhikrBar.hotkeysEnabled !== p.dhikrBar.hotkeysEnabled) this.sync();
    });
  }

  sync(): void {
    globalShortcut.unregisterAll();
    if (!this.settings.get().dhikrBar.hotkeysEnabled) return;
    for (const item of this.dhikr.items()) {
      if (!item.hotkey) continue;
      try {
        if (!globalShortcut.register(item.hotkey, () => this.onIncrement(item.id))) console.warn(`[hotkeys] ${item.hotkey} is taken by another app`);
      } catch (e) {
        console.warn('[hotkeys] invalid accelerator', item.hotkey, e);
      }
    }
  }

  dispose(): void {
    globalShortcut.unregisterAll();
  }
}
