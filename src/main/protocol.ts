import { net, protocol } from 'electron';
import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { AUDIO_FILES } from '@shared/types';
import { audioDir } from './paths';

export const SCHEME = 'litazkeer';
const ALLOWED = Object.values(AUDIO_FILES) as string[];

/** Must run before app 'ready'. */
export function registerSchemePrivileges(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
  ]);
}

/**
 * litazkeer://audio/<bundled-file>  -> bundled alert audio (whitelisted names only)
 * litazkeer://custom/adhan          -> the single user-chosen adhan file from settings
 */
export function registerAudioProtocol(customAdhanPath: () => string | null): void {
  protocol.handle(SCHEME, (req) => {
    const url = new URL(req.url);
    let file: string | null = null;
    if (url.hostname === 'audio') {
      const name = basename(decodeURIComponent(url.pathname));
      if (ALLOWED.includes(name)) file = join(audioDir(), name);
    } else if (url.hostname === 'custom') {
      file = customAdhanPath();
    }
    if (!file || !existsSync(file)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString(), { headers: req.headers, bypassCustomProtocolHandlers: true });
  });
}
