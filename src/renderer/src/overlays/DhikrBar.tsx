import { useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { DhikrToday } from '@shared/types';
import { call, useAsync, useEvent } from '../lib/api';

const drag = { WebkitAppRegion: 'drag' } as CSSProperties;
const noDrag = { WebkitAppRegion: 'no-drag' } as CSSProperties;

export default function DhikrBar(): JSX.Element {
  const { t } = useTranslation();
  const items = useAsync(() => call('dhikr:items'), []);
  const [today, setToday] = useState<DhikrToday>({ date: '', counts: {} });
  const [flash, setFlash] = useState<{ id: string; n: number } | null>(null);

  useEffect(() => {
    void call('dhikr:today').then(setToday);
  }, []);
  useEvent('dhikr:changed', (d) => {
    setToday((prev) => {
      const changed = Object.keys(d.counts).find((k) => d.counts[k] !== prev.counts[k]);
      if (changed) setFlash((f) => ({ id: changed, n: (f?.n ?? 0) + 1 }));
      return d;
    });
  });

  return (
    <div className="flex h-screen w-screen items-center p-1">
      <div className="flex h-full w-full items-center gap-1 rounded-full border border-line bg-surface/90 px-2 shadow-xl backdrop-blur" style={drag} title={t('bar.drag')}>
        <span className="px-1 text-muted" aria-hidden="true">⋮⋮</span>
        {(items.data ?? []).map((it) => (
          <button
            key={it.id} type="button" style={noDrag} onClick={() => void call('dhikr:increment', it.id, 1)}
            className="relative flex min-w-0 flex-1 items-center justify-center gap-1 rounded-full px-1.5 py-1 transition hover:bg-accent/15 active:scale-95"
            aria-label={`${it.textEn}: ${today.counts[it.id] ?? 0}`}
          >
            {flash?.id === it.id && <span key={flash.n} className="absolute inset-0 animate-pulse-ring rounded-full border border-accent" />}
            <span className="truncate font-quran text-[13px] leading-none" dir="rtl">{it.textAr}</span>
            <span className="text-[11px] font-semibold tabular-nums text-accent">{today.counts[it.id] ?? 0}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
