import { useTranslation } from 'react-i18next';
import { call, useAsync } from '../lib/api';
import { fmtCountdown, fmtDate, fmtHijri, fmtTime } from '../lib/format';
import { usePrayerSnapshot, useNow, useTodayPrayers } from '../lib/hooks';
import { navigate } from '../lib/router';
import { useS } from '../store/settings';
import { PrayerChecklist } from '../components/PrayerChecklist';
import { RadioPlayer } from '../components/RadioPlayer';
import { Badge, PageHeader, ProgressRing } from '../components/ui';
import { PRAYER_NAMES } from '@shared/types';

export default function Dashboard(): JSX.Element {
  const { t, i18n } = useTranslation();
  const s = useS();
  const now = useNow(1000);
  const snap = usePrayerSnapshot();
  const { done } = useTodayPrayers();
  const khatma = useAsync(() => call('quran:khatma-get'), []);
  const surahs = useAsync(() => call('quran:surahs'), []);
  const occasions = useAsync(() => call('occasions:upcoming', 60), [s.location, s.prayer.hijriOffset]);

  const tz = s.location.timezone;
  const next = snap?.next;
  const k = khatma.data;
  const surahName = (n: number): string => {
    const x = surahs.data?.find((v) => v.number === n);
    return x ? (i18n.language === 'ar' ? x.nameAr : x.nameEn) : String(n);
  };
  const hasQuran = (surahs.data?.length ?? 0) > 0;
  const started = k !== null && k.ayahId > 1001;

  return (
    <div className="mx-auto max-w-6xl animate-fade-up">
      <PageHeader title={t('dashboard.title')} subtitle={`${t('dashboard.location')}: ${s.location.name}`} />

      <section className="card relative mb-6 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 end-0 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="text-5xl font-bold tabular-nums tracking-tight md:text-6xl" dir="ltr">{fmtTime(now, tz, s.language, true)}</div>
            <div className="mt-2 text-sm text-muted">{fmtDate(now, tz, s.language)}</div>
            <div className="mt-1 text-base font-medium text-gold">{fmtHijri(now, tz, s.language, s.prayer.hijriOffset)}</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface-2 px-6 py-4 text-center md:min-w-[260px]">
            <div className="text-xs font-medium uppercase tracking-wide text-muted">{t('dashboard.nextPrayer')}</div>
            <div className="mt-1 text-2xl font-bold text-accent">{next ? t(`prayer.${next.name}`) : '—'}</div>
            <div className="text-sm tabular-nums text-muted">{next ? fmtTime(next.at, tz, s.language) : ''}</div>
            <div className="mt-2 text-xs text-muted">{t('dashboard.remaining')}</div>
            <div className="text-3xl font-semibold tabular-nums" dir="ltr">{next ? fmtCountdown(next.at - now) : '--:--:--'}</div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">{t('dashboard.prayersToday')}</h2>
            <Badge tone={done.length === 5 ? 'accent' : 'muted'}>{t('dashboard.completed', { done: done.length })}</Badge>
          </div>
          <PrayerChecklist />
        </section>

        <section className="card flex flex-col">
          <h2 className="mb-4 font-semibold">{t('dashboard.quranProgress')}</h2>
          {hasQuran && k ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
              <ProgressRing percent={k.percent} size={132} stroke={11}>
                <span className="text-2xl font-bold tabular-nums">{k.percent}%</span>
              </ProgressRing>
              <div className="text-sm text-muted">
                {started ? t('quran.stoppedAt', { surah: surahName(k.surah), ayah: k.ayah }) : ''}
                <div>{t('quran.completions', { count: k.completions })}</div>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => navigate('quran')}>
                {started ? t('dashboard.continueReading') : t('dashboard.startReading')}
              </button>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
              <ProgressRing percent={0} size={132} stroke={11}><span className="text-2xl font-bold">0%</span></ProgressRing>
              <button type="button" className="btn" onClick={() => navigate('quran')}>{t('dashboard.startReading')}</button>
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="mb-3 font-semibold">{t('dashboard.liveRadio')}</h2>
          <RadioPlayer compact />
        </section>

        <section className="card lg:col-span-2">
          <h2 className="mb-3 font-semibold">{t('dashboard.today')}</h2>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {(['fajr', 'sunrise', ...PRAYER_NAMES.slice(1)] as const).map((p) => (
              <div key={p} className={`rounded-xl border px-2 py-3 text-center ${snap?.current === p ? 'border-accent bg-accent/10' : 'border-line'}`}>
                <div className="text-xs text-muted">{t(`prayer.${p}`)}</div>
                <div className="mt-1 text-lg font-semibold tabular-nums" dir="ltr">{snap ? fmtTime(snap.times[p], tz, s.language) : '--:--'}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h2 className="mb-3 font-semibold">{t('dashboard.occasions')}</h2>
          {(occasions.data ?? []).length === 0 ? (
            <p className="text-sm text-muted">{t('dashboard.noOccasions')}</p>
          ) : (
            <ul className="space-y-2">
              {(occasions.data ?? []).slice(0, 4).map((o) => (
                <li key={o.occasion.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">{i18n.language === 'ar' ? o.occasion.nameAr : o.occasion.nameEn}</span>
                  <Badge tone={o.daysUntil <= 1 ? 'gold' : 'muted'}>
                    {o.daysUntil === 0 ? t('dashboard.todayLabel') : o.daysUntil === 1 ? t('dashboard.tomorrowLabel') : t('dashboard.inDays', { count: o.daysUntil })}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
