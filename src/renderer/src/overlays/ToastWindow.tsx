import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { OverlayPayload, ToastAction, ToastPayload } from '@shared/types';
import { call, useAsync } from '../lib/api';
import { fmtTime } from '../lib/format';
import { useS } from '../store/settings';
import { Icon } from '../components/Icon';

const isToast = (p: OverlayPayload | null): p is ToastPayload => p !== null && 'kind' in p;

export default function ToastWindow(): JSX.Element | null {
  const { t, i18n } = useTranslation();
  const s = useS();
  const [payload, setPayload] = useState<ToastPayload | null>(null);
  const occasions = useAsync(() => call('occasions:list'), []);

  useEffect(() => {
    void call('overlay:payload').then((p) => isToast(p) && setPayload(p));
  }, []);
  if (!payload) return null;

  const prayer = payload.prayer ? t(`prayer.${payload.prayer}`) : '';
  const occasion = occasions.data?.find((o) => o.id === payload.occasionId);
  let title = '';
  let body = '';
  let arabic = payload.textAr ?? '';
  switch (payload.kind) {
    case 'pre-prayer':
      title = t('toast.preTitle', { prayer, minutes: payload.minutes ?? 0 });
      body = payload.at ? t('toast.preBody', { time: fmtTime(payload.at, s.location.timezone, s.language) }) : '';
      break;
    case 'adhan':
      title = payload.snoozed ? t('toast.adhanSnoozed', { prayer }) : t('toast.adhanTitle', { prayer });
      body = t('toast.adhanBody');
      arabic = '';
      break;
    case 'salawat':
      title = t('toast.salawat');
      break;
    case 'dua':
      title = t('toast.dua');
      body = i18n.language === 'en' ? payload.translationEn ?? '' : '';
      break;
    case 'adhkar':
      title = t('toast.adhkar');
      body = i18n.language === 'en' ? payload.translationEn ?? '' : '';
      break;
    case 'occasion':
      title = occasion ? (i18n.language === 'ar' ? occasion.nameAr : occasion.nameEn) : t('toast.occasion');
      body = payload.daysUntil === 0 ? t('toast.occasionToday') : payload.daysUntil === 1 ? t('toast.occasionTomorrow') : t('toast.occasionIn', { count: payload.daysUntil ?? 0 });
      break;
    default:
      title = t('app.name');
  }
  const label: Record<ToastAction, string> = { dismiss: t('toast.dismiss'), mute: t('toast.mute'), snooze: t('toast.snooze'), 'mark-prayed': t('toast.prayed') };
  const act = (a: ToastAction): void => void call('toast:action', payload.id, a);

  return (
    <div className="h-screen w-screen p-2">
      <div className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface/95 shadow-2xl backdrop-blur animate-fade-up">
        <div className="absolute inset-y-0 start-0 w-1.5 bg-accent" />
        <div className="flex min-h-0 flex-1 items-start gap-3 py-3 pe-4 ps-5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent"><Icon name={payload.kind === 'adhan' || payload.kind === 'pre-prayer' ? 'prayers' : 'stories'} className="h-5 w-5" /></div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold leading-6">{title}</div>
            {arabic && <p className="line-clamp-3 font-quran text-xl leading-[1.9]" dir="rtl">{arabic}</p>}
            {body && <p className="line-clamp-2 text-xs leading-5 text-muted">{body}</p>}
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2 px-4 pb-3">
          {payload.actions.map((a) => (
            <button key={a} type="button" className={`btn !px-3 !py-1 text-xs ${a === 'mark-prayed' ? 'btn-primary' : ''}`} onClick={() => act(a)}>{label[a]}</button>
          ))}
        </div>
        {payload.durationMs > 0 && <div className="h-0.5 origin-left bg-accent rtl:origin-right" style={{ animation: `shrink ${payload.durationMs}ms linear forwards` }} />}
      </div>
    </div>
  );
}
