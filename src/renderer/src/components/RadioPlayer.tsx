import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RadioState } from '@shared/types';
import { call, useAsync, useEvent } from '../lib/api';
import { useS } from '../store/settings';
import { Icon } from './Icon';

export function useRadio(): { state: RadioState; play: (id: string) => void; stop: () => void } {
  const [state, setState] = useState<RadioState>({ status: 'stopped', streamId: null });
  useEffect(() => {
    void call('radio:state').then(setState);
  }, []);
  useEvent('radio:state', (st) => setState(st));
  return { state, play: (id) => void call('radio:play', id), stop: () => void call('radio:stop') };
}

export function RadioPlayer({ compact = false }: { compact?: boolean }): JSX.Element {
  const { t, i18n } = useTranslation();
  const s = useS();
  const streams = useAsync(() => call('radio:list'), []);
  const { state, play, stop } = useRadio();
  const ar = i18n.language === 'ar';
  const live = state.status === 'playing' || state.status === 'buffering';
  return (
    <div className="space-y-2">
      {(streams.data ?? []).filter((x) => x.enabled).slice(0, compact ? 4 : 99).map((st) => {
        const active = state.streamId === st.id && state.status !== 'stopped';
        return (
          <div key={st.id} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${active ? 'border-accent/50 bg-accent/10' : 'border-line'}`}>
            <button
              type="button" className={`btn !h-9 !w-9 !rounded-full !p-0 ${active ? 'btn-primary' : ''}`} aria-label={active ? t('common.stop') : t('common.play')}
              onClick={() => (active ? stop() : play(st.id))}
            >
              <Icon name={active ? 'stop' : 'play'} filled className="h-4 w-4" />
            </button>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{ar ? st.nameAr : st.nameEn}</div>
              <div className="text-xs text-muted">{active ? t(`radio.status.${state.status}`) : t('radio.status.stopped')}</div>
            </div>
            {active && state.status === 'playing' && <span className="h-2 w-2 animate-pulse rounded-full bg-danger" />}
          </div>
        );
      })}
      {live && !compact && <p className="sr-only">{s.radio.volume}</p>}
    </div>
  );
}
