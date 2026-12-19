import { useEffect, useState } from 'react';
import type { PrayerName, PrayerSnapshot } from '@shared/types';
import { call, useAsync, useEvent } from './api';
import { useSettings } from '../store/settings';

/** Ticks while the window is visible; pauses when hidden so a minimised app costs nothing. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let id: number | undefined;
    const start = (): void => {
      setNow(Date.now());
      id = window.setInterval(() => setNow(Date.now()), intervalMs);
    };
    const onVis = (): void => {
      window.clearInterval(id);
      if (document.visibilityState === 'visible') start();
    };
    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [intervalMs]);
  return now;
}

export function usePrayerSnapshot(): PrayerSnapshot | null {
  const settings = useSettings((s) => s.settings);
  const now = useNow(1000);
  const snap = useAsync(() => call('prayer:snapshot'), [settings?.location, settings?.prayer]);
  const nextAt = snap.data?.next?.at ?? 0;
  const dayKey = snap.data?.date;
  useEffect(() => {
    if (snap.data && ((nextAt && now >= nextAt) || (dayKey && new Date(now).getHours() === 0 && new Date(now).getMinutes() === 0 && new Date(now).getSeconds() < 2))) {
      snap.reload();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.floor(now / 1000)]);
  return snap.data;
}

export function useTodayPrayers(): { done: PrayerName[]; toggle: (p: PrayerName) => void } {
  const snap = usePrayerSnapshot();
  const date = snap?.date;
  const log = useAsync(() => (date ? call('prayer:log-get', date) : Promise.resolve<PrayerName[]>([])), [date]);
  useEvent('prayer:log-changed', () => log.reload());
  const done = log.data ?? [];
  const toggle = (p: PrayerName): void => {
    void call('prayer:log-set', p, !done.includes(p), undefined).then((next) => log.setData(next));
  };
  return { done, toggle };
}
