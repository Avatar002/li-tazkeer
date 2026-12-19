import { app } from 'electron';
import { join } from 'node:path';

export const preloadPath = join(__dirname, '../preload/index.js');

export function audioDir(): string {
  return app.isPackaged ? join(process.resourcesPath, 'audio') : join(app.getAppPath(), 'src/assets/audio');
}

export function dataDir(): string {
  return app.isPackaged ? join(process.resourcesPath, 'data') : join(app.getAppPath(), 'resources/data');
}
