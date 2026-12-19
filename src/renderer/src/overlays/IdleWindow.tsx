import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IdlePayload, OverlayPayload } from '@shared/types';
import { call } from '../lib/api';
import { fmtTime } from '../lib/format';
import { useNow } from '../lib/hooks';
import { useS } from '../store/settings';

const BEADS = 33;
const AUTO_MS = 3600;
const DUA_MS = 12_000;
const isIdle = (p: OverlayPayload | null): p is IdlePayload => p !== null && 'duas' in p;

export default function IdleWindow(): JSX.Element {
  const { t } = useTranslation();
  const s = useS();
  const now = useNow(30_000);
  const [payload, setPayload] = useState<IdlePayload>({ duas: [], interactive: false });
  const [count, setCount] = useState(0);
  const [duaIndex, setDuaIndex] = useState(0);
  const [pulse, setPulse] = useState(0);
  const countRef = useRef(0);

  useEffect(() => {
    void call('overlay:payload').then((p) => isIdle(p) && setPayload(p));
  }, []);

  const bump = (): void => {
    countRef.current += 1;
    setCount(countRef.current);
    setPulse((n) => n + 1);
  };

  useEffect(() => {
    if (payload.interactive) return undefined;
    const id = window.setInterval(bump, AUTO_MS);
    return () => window.clearInterval(id);
  }, [payload.interactive]);

  useEffect(() => {
    if (payload.duas.length < 2) return undefined;
    const id = window.setInterval(() => setDuaIndex((i) => (i + 1) % payload.duas.length), DUA_MS);
    return () => window.clearInterval(id);
  }, [payload.duas.length]);

  useEffect(() => {
    if (!payload.interactive) return undefined;
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === 'Space') {
        e.preventDefault();
        bump();
      } else if (e.code === 'Escape') {
        void call('idle:dismiss');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload.interactive]);

  const stars = useMemo(
    () => Array.from({ length: 48 }, (_, i) => ({ id: i, x: (i * 37 + 11) % 100, y: (i * 53 + 7) % 100, d: (i % 7) * 0.9, s: 1 + (i % 3) })),
    [],
  );
  const inRound = count % BEADS;
  const round = Math.floor(count / BEADS) + 1;
  const R = 150;
  const C = 2 * Math.PI * R;

  return (
    <div
      className="relative h-screen w-screen select-none overflow-hidden bg-black text-white"
      onClick={payload.interactive ? bump : undefined} role={payload.interactive ? 'button' : undefined}
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(20,70,62,0.35),transparent_65%)]" />
      {stars.map((st) => (
        <span key={st.id} className="absolute animate-twinkle rounded-full bg-white" style={{ left: `${st.x}%`, top: `${st.y}%`, width: st.s, height: st.s, animationDelay: `${st.d}s` }} />
      ))}

      <div className="absolute inset-0 flex animate-drift flex-col items-center justify-center gap-10 px-10">
        <div className="text-sm tabular-nums tracking-widest text-white/40" dir="ltr">{fmtTime(now, s.location.timezone, s.language)}</div>

        <div className="relative flex items-center justify-center">
          <svg width={340} height={340} className="-rotate-90">
            <circle cx={170} cy={170} r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={6} />
            <circle cx={170} cy={170} r={R} fill="none" stroke="rgb(45 212 177)" strokeWidth={6} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - inRound / BEADS)} style={{ transition: 'stroke-dashoffset 0.6s ease' }} />
          </svg>
          <div key={pulse} className="absolute h-72 w-72 animate-pulse-ring rounded-full border border-emerald-300/30" />
          <div className="absolute text-center">
            <div className="text-7xl font-light tabular-nums" dir="ltr">{inRound === 0 && count > 0 ? BEADS : inRound}</div>
            <div className="mt-1 text-xs text-white/40">{t('idle.round', { n: round })} · {t('idle.total')} {count}</div>
          </div>
        </div>

        <div className="h-28 max-w-3xl text-center">
          <p key={duaIndex} className="animate-fade-up font-quran text-3xl leading-[2] text-white/85" dir="rtl">{payload.duas[duaIndex] ?? 'سُبْحَانَ اللَّهِ'}</p>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-6 text-center text-xs text-white/30">{payload.interactive ? t('idle.exit') : t('idle.move')}</div>
      {payload.interactive && (
        <button type="button" className="absolute end-5 top-5 rounded-full border border-white/20 px-3 py-1 text-xs text-white/60 hover:text-white" onClick={(e) => { e.stopPropagation(); void call('idle:dismiss'); }}>
          {t('common.close')}
        </button>
      )}
    </div>
  );
}
