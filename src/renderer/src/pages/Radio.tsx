import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { call, useAsync } from '../lib/api';
import { useS, useSettings } from '../store/settings';
import { Icon } from '../components/Icon';
import { useRadio } from '../components/RadioPlayer';
import { Badge, Field, PageHeader } from '../components/ui';

export default function Radio(): JSX.Element {
  const { t, i18n } = useTranslation();
  const s = useS();
  const patch = useSettings((st) => st.patch);
  const streams = useAsync(() => call('radio:list'), []);
  const { state, play, stop } = useRadio();
  const [form, setForm] = useState({ nameAr: '', nameEn: '', url: '' });
  const [invalid, setInvalid] = useState(false);
  const ar = i18n.language === 'ar';

  const add = (): void => {
    if (!/^https?:\/\/.+/i.test(form.url.trim()) || !(form.nameAr.trim() || form.nameEn.trim())) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    void call('radio:upsert', { nameAr: form.nameAr.trim() || form.nameEn.trim(), nameEn: form.nameEn.trim() || form.nameAr.trim(), url: form.url.trim() }).then((list) => {
      streams.setData(list);
      setForm({ nameAr: '', nameEn: '', url: '' });
    });
  };

  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <PageHeader title={t('radio.title')} subtitle={t('radio.subtitle')} />
      <section className="card mb-6">
        <div className="mb-5 flex items-center gap-4">
          <Icon name="radio" className="h-5 w-5 text-muted" />
          <span className="text-sm text-muted">{t('radio.volume')}</span>
          <input
            type="range" min={0} max={1} step={0.05} value={s.radio.volume} className="h-1.5 flex-1 accent-[rgb(var(--accent))]"
            onChange={(e) => void call('radio:volume', Number(e.target.value))} aria-label={t('radio.volume')}
          />
          <span className="w-10 text-end text-sm tabular-nums">{Math.round(s.radio.volume * 100)}%</span>
        </div>
        <ul className="space-y-3">
          {(streams.data ?? []).map((st) => {
            const active = state.streamId === st.id && state.status !== 'stopped';
            return (
              <li key={st.id} className={`flex items-center gap-4 rounded-2xl border p-4 ${active ? 'border-accent/60 bg-accent/10' : 'border-line'}`}>
                <button type="button" className={`btn !h-12 !w-12 !rounded-full !p-0 ${active ? 'btn-primary' : ''}`} onClick={() => (active ? stop() : play(st.id))} aria-label={active ? t('common.stop') : t('common.play')}>
                  <Icon name={active ? 'stop' : 'play'} filled className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold">{ar ? st.nameAr : st.nameEn}</span>
                    {st.builtin && <Badge tone="gold">{t('radio.builtin')}</Badge>}
                  </div>
                  <div className={`text-sm ${active && state.status === 'error' ? 'text-danger' : 'text-muted'}`}>{t(`radio.status.${active ? state.status : 'stopped'}`)}</div>
                </div>
                {active && state.status === 'playing' && (
                  <span className="flex h-6 items-end gap-0.5" aria-hidden="true">
                    {[0, 1, 2, 3].map((i) => <span key={i} className="w-1 animate-pulse rounded bg-accent" style={{ height: `${40 + i * 15}%`, animationDelay: `${i * 150}ms` }} />)}
                  </span>
                )}
                {!st.builtin && (
                  <button type="button" className="btn !px-2.5" aria-label={t('common.remove')} onClick={() => void call('radio:remove', st.id).then(streams.setData)}>
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <h2 className="mb-4 font-semibold">{t('radio.addStream')}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('radio.nameAr')}><input className="input" dir="rtl" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} /></Field>
          <Field label={t('radio.nameEn')}><input className="input" dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label={t('radio.url')}><input className="input" dir="ltr" placeholder="https://" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></Field></div>
        </div>
        {invalid && <p className="mt-2 text-sm text-danger">{t('radio.invalid')}</p>}
        <button type="button" className="btn btn-primary mt-4" onClick={add}><Icon name="plus" className="h-4 w-4" />{t('common.add')}</button>
      </section>
    </div>
  );
}
