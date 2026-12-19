import { app } from 'electron';
import { Core } from './core';
import { registerIpc } from './ipc';
import { registerAudioProtocol, registerSchemePrivileges } from './protocol';

registerSchemePrivileges();

// Lean runtime: no GPU process wake-ups for a tray app, no background network features.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion,HardwareMediaKeyHandling,MediaSessionService');
app.setAppUserModelId('com.litazkeer.app');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let core: Core | null = null;

  app.on('second-instance', () => core?.windows.showMain());
  // Tray app: closing windows never quits; Core quits explicitly when closeToTray is off.
  app.on('window-all-closed', () => undefined);
  app.on('before-quit', () => {
    if (core) core.windows.quitting = true;
  });
  app.on('will-quit', () => core?.dispose());

  void app.whenReady().then(() => {
    core = new Core();
    registerAudioProtocol(() => core?.settings.get().adhan.customPath ?? null);
    registerIpc(core);
    core.start(process.argv.includes('--hidden'));
  });
}
