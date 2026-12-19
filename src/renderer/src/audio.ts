import type { AudioCommand, AudioEvent } from '@shared/types';

const DUCK_FACTOR = 0.25;
const RADIO_RETRIES = 4;

const alertEl = new Audio();
const radioEl = new Audio();
radioEl.preload = 'none';

let alertKind: 'adhan' | 'salawat' = 'adhan';
let radioVolume = 0.8;
let radioUrl: string | null = null;
let retries = 0;
let retryTimer: number | undefined;

const emit = (e: AudioEvent): void => window.api.send('audio:event', e);
const applyRadioVolume = (): void => {
  radioEl.volume = alertEl.paused ? radioVolume : radioVolume * DUCK_FACTOR;
};

alertEl.addEventListener('playing', () => {
  applyRadioVolume();
  emit({ channel: 'alert', state: 'playing', kind: alertKind });
});
alertEl.addEventListener('ended', () => {
  applyRadioVolume();
  emit({ channel: 'alert', state: 'ended', kind: alertKind });
});
alertEl.addEventListener('error', () => {
  applyRadioVolume();
  emit({ channel: 'alert', state: 'error', kind: alertKind });
});

function startRadio(): void {
  if (!radioUrl) return;
  // Re-assigning src forces a fresh connection, which live streams need after a stall.
  radioEl.src = radioUrl;
  radioEl.load();
  applyRadioVolume();
  void radioEl.play().catch(() => scheduleRetry());
}

function scheduleRetry(): void {
  if (!radioUrl) return;
  if (retries >= RADIO_RETRIES) {
    emit({ channel: 'radio', state: 'error', message: 'Stream unavailable' });
    return;
  }
  retries++;
  emit({ channel: 'radio', state: 'buffering' });
  window.clearTimeout(retryTimer);
  retryTimer = window.setTimeout(startRadio, 1500 * retries);
}

function stopRadio(): void {
  radioUrl = null;
  window.clearTimeout(retryTimer);
  radioEl.pause();
  radioEl.removeAttribute('src');
  radioEl.load();
}

radioEl.addEventListener('playing', () => {
  retries = 0;
  emit({ channel: 'radio', state: 'playing' });
});
radioEl.addEventListener('waiting', () => radioUrl && emit({ channel: 'radio', state: 'buffering' }));
radioEl.addEventListener('stalled', () => scheduleRetry());
radioEl.addEventListener('error', () => scheduleRetry());

window.api.on('audio:cmd', (cmd: AudioCommand) => {
  switch (cmd.type) {
    case 'alert-play':
      alertKind = cmd.kind;
      alertEl.src = cmd.url;
      alertEl.volume = cmd.volume;
      applyRadioVolume();
      void alertEl.play().catch(() => emit({ channel: 'alert', state: 'error', kind: cmd.kind }));
      break;
    case 'alert-stop':
      alertEl.pause();
      alertEl.removeAttribute('src');
      applyRadioVolume();
      emit({ channel: 'alert', state: 'ended', kind: alertKind });
      break;
    case 'radio-play':
      retries = 0;
      radioVolume = cmd.volume;
      radioUrl = cmd.url;
      startRadio();
      break;
    case 'radio-stop':
      stopRadio();
      emit({ channel: 'radio', state: 'stopped' });
      break;
    case 'radio-volume':
      radioVolume = cmd.volume;
      applyRadioVolume();
      break;
  }
});

window.api.send('audio:ready');
