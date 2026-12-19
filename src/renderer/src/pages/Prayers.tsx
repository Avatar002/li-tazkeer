import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { PRAYER_NAMES, type PrayerName } from '@shared/types';
import { call, useAsync, useEvent } from '../lib/api';
import { addDaysKey, weekdayShort } from '../lib/date';
import { fmtNumber, fmtTime } from '../lib/format';
import { usePrayerSnapshot } from '../lib/hooks';
import { useS } from '../store/settings';
import { Icon } from '../components/Icon';
import { PageHeader, ProgressRing } from '../components/ui';

export default function Prayers(): JSX.Element {
  const { t } = useTranslation();
  const s = useS();
  const snap = usePrayerSnapshot();
  const today = snap?.date ?? '';
  const from = today ? addDaysKey(today, -29) : '';
  const log = useAsync(() => (today ? call('prayer:log-range', from, today) : Promise.resolve([])), [today]);
  useEvent('prayer:log-changed', () => log.reload());

  const set = useMemo(() => new Set((log.data ?? []).map((r) => `${r.date}|${r.prayer}`)), [log.data]);
  const days = useMemo(() => (today ? Array.from({ length: 7 }, (_, i) => addDaysKey(today, i - 6)) : []), [today]);
  const full = (d: string): boolean => PRAYER_NAMES.every((p) => set.has(`${d}|${p}`));

  let streak = 0;
  if (today) {
    let d = full(today) ? today : addDaysKey(today, -1);
    while (full(d) && streak < 30) {
      streak++;
      d = addDaysKey(d, -1);
    }
  }
  const total30 = today ? Array.from({ length: 30 }, (_, i) => addDaysKey(today, -i)).reduce((n, d) => n + PRAYER_NAMES.filter((p) => set.has(`${d}|${p}`)).length, 0) : 0;
  const rate = Math.round((total30 / 150) * 100);

  const toggle = (d: string, p: PrayerName): void => {
    void call('prayer:log-set', p, !set.has(`${d}|${p}`), d).then(() => log.reload());
  };

  return (
    <div className="mx-auto max-w-5xl animate-fade-up">
      <PageHeader title={t('prayers.title')} subtitle={t('prayers.subtitle')} />
      <div className="mb-6 grid gap-6 sm:grid-cols-3">
        <div className="card flex items-center gap-4">
          <ProgressRing percent={rate} size={84} stroke={8}><span className="text-lg font-bold">{rate}%</span></ProgressRing>
          <div className="text-sm text-muted">{t('prayers.rate30')}</div>
        </div>
        <div className="card">
          <div className="text-sm text-muted">{t('prayers.streak')}</div>
          <div className="mt-1 text-3xl font-bold text-gold">{t('prayers.days', { count: streak })}</div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-line">
            <Icon name="compass" className="absolute h-16 w-16 text-line" />
            <div className="transition-transform duration-700" style={{ transform: `rotate(${snap?.qibla ?? 0}deg)` }}>
              <Icon name="flag" className="h-7 w-7 -translate-y-3 text-accent" />
            </div>
          </div>
          <div>
            <div className="text-sm text-muted">{t('prayers.qibla')}</div>
            <div className="text-2xl font-bold tabular-nums">{snap ? `${fmtNumber(snap.qibla, s.language)}°` : '—'}</div>
            <div className="text-xs text-muted">{t('prayers.qiblaHint')}</div>
          </div>
        </div>
      </div>

      <section className="card overflow-x-auto">
        <h2 className="mb-4 font-semibold">{t('prayers.last7')}</h2>
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="text-muted">
              <th className="pb-3 text-start font-medium" />
              {days.map((d) => (
                <th key={d} className={`pb-3 text-center font-medium ${d === today ? 'text-accent' : ''}`}>{weekdayShort(d, s.language)}<div className="text-xs font-normal">{d.slice(8)}</div></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PRAYER_NAMES.map((p) => (
              <tr key={p} className="border-t border-line">
                <td className="py-3 pe-3 font-medium">
                  {t(`prayer.${p}`)}
                  {snap && <span className="ms-2 text-xs tabular-nums text-muted" dir="ltr">{fmtTime(snap.times[p], s.location.timezone, s.language)}</span>}
                </td>
                {days.map((d) => {
                  const on = set.has(`${d}|${p}`);
                  return (
                    <td key={d} className="py-2 text-center">
                      <button
                        type="button" role="checkbox" aria-checked={on} aria-label={`${t(`prayer.${p}`)} ${d}`} onClick={() => toggle(d, p)}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${on ? 'border-accent bg-accent text-accent-fg' : 'border-line hover:border-accent/50'}`}
                      >
                        {on && <Icon name="check" className="h-4 w-4" />}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
