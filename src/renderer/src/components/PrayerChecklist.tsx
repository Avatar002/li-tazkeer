import { useTranslation } from 'react-i18next';
import { PRAYER_NAMES } from '@shared/types';
import { useTodayPrayers, usePrayerSnapshot } from '../lib/hooks';
import { useS } from '../store/settings';
import { fmtTime } from '../lib/format';
import { Icon } from './Icon';

export function PrayerChecklist(): JSX.Element {
  const { t } = useTranslation();
  const s = useS();
  const snap = usePrayerSnapshot();
  const { done, toggle } = useTodayPrayers();
  return (
    <ul className="space-y-2">
      {PRAYER_NAMES.map((p) => {
        const checked = done.includes(p);
        const isNext = snap?.next?.name === p;
        return (
          <li key={p}>
            <button
              type="button" onClick={() => toggle(p)} role="checkbox" aria-checked={checked}
              className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-start transition ${
                checked ? 'border-accent/40 bg-accent/10' : isNext ? 'border-gold/50 bg-gold/5' : 'border-line hover:border-accent/40'
              }`}
            >
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${checked ? 'border-accent bg-accent text-accent-fg' : 'border-line'}`}>
                {checked && <Icon name="check" className="h-4 w-4" />}
              </span>
              <span className="flex-1 text-sm font-medium">{t(`prayer.${p}`)}</span>
              {snap && <span className="text-sm tabular-nums text-muted">{fmtTime(snap.times[p], s.location.timezone, s.language)}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
