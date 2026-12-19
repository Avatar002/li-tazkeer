import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ZakatInput, ZakatResult } from '@shared/types';
import { call, useAsync } from '../lib/api';
import { fmtMoney } from '../lib/format';
import { useS, useSettings } from '../store/settings';
import { Icon } from '../components/Icon';
import { Badge, Field, NumberInput, PageHeader, Segmented, Toggle } from '../components/ui';

type Tab = 'calc' | 'channels' | 'history';
const BLANK: ZakatInput = { cash: 0, monthlyIncome: 0, monthlyExpenses: 0, monthsHeld: 0, goldGrams: 0, goldKarat: 24, silverGrams: 0, tradeGoods: 0, receivables: 0, debts: 0, hawlCompleted: true };

export default function Zakat(): JSX.Element {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('calc');
  return (
    <div className="mx-auto max-w-5xl animate-fade-up">
      <PageHeader
        title={t('zakat.title')}
        actions={<Segmented value={tab} onChange={setTab} options={[{ value: 'calc', label: t('zakat.tabCalc') }, { value: 'channels', label: t('zakat.tabChannels') }, { value: 'history', label: t('zakat.tabHistory') }]} />}
      />
      {tab === 'calc' && <Calculator />}
      {tab === 'channels' && <Channels />}
      {tab === 'history' && <History />}
    </div>
  );
}

function Calculator(): JSX.Element {
  const { t } = useTranslation();
  const s = useS();
  const patch = useSettings((st) => st.patch);
  const [input, setInput] = useState<ZakatInput>(BLANK);
  const [result, setResult] = useState<ZakatResult | null>(null);
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof ZakatInput>(k: K, v: ZakatInput[K]): void => {
    setInput((i) => ({ ...i, [k]: v }));
    setSaved(false);
  };

  useEffect(() => {
    let live = true;
    void call('zakat:calculate', input).then((r) => live && setResult(r));
    return () => {
      live = false;
    };
  }, [input, s.zakat]);

  const money = (n: number): string => fmtMoney(n, s.zakat.currency, s.language);
  const status = useMemo(() => {
    if (!result) return null;
    if (result.missingPrices.length > 0) return { tone: 'gold' as const, text: t('zakat.statusPrices', { metals: result.missingPrices.map((m) => t(`zakat.${m}`)).join(' / ') }) };
    if (result.due) return { tone: 'accent' as const, text: t('zakat.statusDue') };
    if (result.reachedNisab) return { tone: 'gold' as const, text: t('zakat.statusHawl') };
    return { tone: 'muted' as const, text: t('zakat.statusBelow') };
  }, [result, t]);

  const price = (k: 'goldPricePerGram' | 'silverPricePerGram', v: number): void => void patch({ zakat: { [k]: v > 0 ? v : null, pricesUpdatedAt: Date.now() } });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <section className="card">
          <h2 className="mb-4 font-semibold">{t('zakat.wealth')}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('zakat.cash')}><NumberInput value={input.cash} min={0} onChange={(v) => set('cash', v)} /></Field>
            <Field label={t('zakat.tradeGoods')}><NumberInput value={input.tradeGoods} min={0} onChange={(v) => set('tradeGoods', v)} /></Field>
            <Field label={t('zakat.monthlyIncome')}><NumberInput value={input.monthlyIncome} min={0} onChange={(v) => set('monthlyIncome', v)} /></Field>
            <Field label={t('zakat.monthlyExpenses')}><NumberInput value={input.monthlyExpenses} min={0} onChange={(v) => set('monthlyExpenses', v)} /></Field>
            <Field label={t('zakat.monthsHeld')}><NumberInput value={input.monthsHeld} min={0} max={12} onChange={(v) => set('monthsHeld', v)} /></Field>
            <Field label={t('zakat.receivables')}><NumberInput value={input.receivables} min={0} onChange={(v) => set('receivables', v)} /></Field>
            <Field label={t('zakat.goldGrams')}><NumberInput value={input.goldGrams} min={0} step={0.1} onChange={(v) => set('goldGrams', v)} /></Field>
            <Field label={t('zakat.goldKarat')}>
              <select className="input" value={input.goldKarat} onChange={(e) => set('goldKarat', Number(e.target.value))}>
                {[24, 22, 21, 18, 14].map((k) => <option key={k} value={k}>{k}k</option>)}
              </select>
            </Field>
            <Field label={t('zakat.silverGrams')}><NumberInput value={input.silverGrams} min={0} step={0.1} onChange={(v) => set('silverGrams', v)} /></Field>
            <Field label={t('zakat.debts')}><NumberInput value={input.debts} min={0} onChange={(v) => set('debts', v)} /></Field>
          </div>
          <div className="mt-3 border-t border-line pt-2"><Toggle checked={input.hawlCompleted} onChange={(v) => set('hawlCompleted', v)} label={t('zakat.hawl')} /></div>
        </section>

        <section className="card">
          <h2 className="mb-1 font-semibold">{t('zakat.prices')}</h2>
          <p className="mb-4 text-xs text-muted">{t('zakat.pricesHint')}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('zakat.currency')}><input className="input" maxLength={4} value={s.zakat.currency} onChange={(e) => void patch({ zakat: { currency: e.target.value.toUpperCase() } })} /></Field>
            <Field label={t('zakat.goldPriceKarat')}>
              <select className="input" value={s.zakat.goldPriceKarat} onChange={(e) => void patch({ zakat: { goldPriceKarat: Number(e.target.value) } })}>
                {[24, 22, 21, 18].map((k) => <option key={k} value={k}>{k}k</option>)}
              </select>
            </Field>
            <Field label={t('zakat.goldPrice')}><NumberInput value={s.zakat.goldPricePerGram ?? 0} min={0} step={0.01} onChange={(v) => price('goldPricePerGram', v)} /></Field>
            <Field label={t('zakat.silverPrice')}><NumberInput value={s.zakat.silverPricePerGram ?? 0} min={0} step={0.01} onChange={(v) => price('silverPricePerGram', v)} /></Field>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm text-muted">{t('zakat.basis')}</span>
            <Segmented value={s.zakat.nisabBasis} onChange={(v) => void patch({ zakat: { nisabBasis: v } })} options={[{ value: 'gold', label: t('zakat.basisGold') }, { value: 'silver', label: t('zakat.basisSilver') }]} />
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-0 lg:self-start">
        <section className="card">
          <h2 className="mb-4 font-semibold">{t('zakat.result')}</h2>
          {result && (
            <>
              <dl className="space-y-2 text-sm">
                <Row label={t('zakat.nisab')} value={result.missingPrices.includes(result.nisabBasis) ? '—' : `${money(result.nisabValue)} (${result.nisabGrams} g${result.nisabBasis === 'gold' ? ` · ${result.goldPriceKarat}k` : ''})`} />
                <Row label={t('zakat.totalAssets')} value={money(result.totalAssets)} />
                <Row label={t('zakat.debts')} value={`− ${money(result.debts)}`} />
                <Row label={t('zakat.netWealth')} value={money(result.netWealth)} strong />
              </dl>
              <div className={`mt-5 rounded-2xl border p-5 text-center ${result.due ? 'border-accent bg-accent/10' : 'border-line bg-surface-2'}`}>
                <div className="text-xs text-muted">{t('zakat.zakatDue')}</div>
                <div className={`mt-1 text-3xl font-bold tabular-nums ${result.due ? 'text-accent' : ''}`} dir="ltr">{money(result.zakat)}</div>
              </div>
              {status && <div className="mt-3 text-center"><Badge tone={status.tone}>{status.text}</Badge></div>}
              <button
                type="button" className="btn btn-primary mt-5 w-full" disabled={saved || result.missingPrices.length > 0}
                onClick={() => void call('zakat:save', input).then(() => setSaved(true))}
              >
                {saved ? t('common.saved') : t('zakat.saveCalc')}
              </button>
            </>
          )}
        </section>
      </aside>
    </div>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }): JSX.Element {
  return (
    <div className={`flex items-center justify-between gap-3 ${strong ? 'border-t border-line pt-2 font-semibold' : ''}`}>
      <dt className="text-muted">{label}</dt>
      <dd className="tabular-nums" dir="ltr">{value}</dd>
    </div>
  );
}

function Channels(): JSX.Element {
  const { t, i18n } = useTranslation();
  const ar = i18n.language === 'ar';
  const [cc, setCc] = useState<string>('all');
  const list = useAsync(() => call('zakat:channels', cc === 'all' ? undefined : cc), [cc]);
  const countries = ['all', 'EG', 'SA'];
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {countries.map((c) => <button key={c} type="button" className={`chip ${cc === c ? 'chip-on' : ''}`} onClick={() => setCc(c)}>{c === 'all' ? t('zakat.countryAll') : t(`zakat.countries.${c as 'EG' | 'SA'}`)}</button>)}
      </div>
      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm"><Icon name="info" className="mt-0.5 h-5 w-5 shrink-0 text-gold" /><p>{t('zakat.verify')}</p></div>
      {(list.data ?? []).length === 0 && !list.loading && <p className="py-10 text-center text-sm text-muted">{t('zakat.noChannels')}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {(list.data ?? []).map((c) => (
          <article key={c.id} className="card">
            <div className="mb-2 flex flex-wrap gap-2">
              <Badge tone="gold">{t(`zakat.countries.${(c.countryCode === 'SA' ? 'SA' : 'EG')}`)}</Badge>
              <Badge tone="accent">{t(`zakat.kind.${c.kind}`)}</Badge>
            </div>
            <h3 className="font-semibold leading-7">{ar ? c.nameAr : c.nameEn}</h3>
            {(ar ? c.notesAr : c.notesEn) && <p className="mt-1 text-sm leading-6 text-muted">{ar ? c.notesAr : c.notesEn}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              {c.phone && <span className="text-muted">{t('zakat.phone')}: <span dir="ltr" className="tabular-nums text-fg">{c.phone}</span></span>}
              {c.website && <button type="button" className="btn !px-2.5 !py-1 text-xs" onClick={() => void call('app:open-external', c.website!)}><Icon name="external" className="h-3.5 w-3.5" />{t('zakat.website')}</button>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function History(): JSX.Element {
  const { t } = useTranslation();
  const s = useS();
  const list = useAsync(() => call('zakat:history'), []);
  const items = list.data ?? [];
  if (!list.loading && items.length === 0) return <p className="py-14 text-center text-sm text-muted">{t('zakat.noHistory')}</p>;
  return (
    <ul className="space-y-3">
      {items.map((r) => (
        <li key={r.id} className="card flex flex-wrap items-center gap-4 !py-4">
          <div className="min-w-0 flex-1">
            <div className="text-sm text-muted">{new Date(r.createdAt).toLocaleDateString(`${s.language}-u-nu-latn`)}</div>
            <div className="text-lg font-bold tabular-nums" dir="ltr">{fmtMoney(r.result.zakat, r.currency, s.language)}</div>
            <div className="text-xs text-muted">{t('zakat.netWealth')}: {fmtMoney(r.result.netWealth, r.currency, s.language)}</div>
          </div>
          {r.paid ? <Badge tone="accent">{t('zakat.paid')}</Badge> : null}
          {!r.paid && <button type="button" className="btn" onClick={() => void call('zakat:mark-paid', r.id, true).then(list.setData)}>{t('zakat.markPaid')}</button>}
        </li>
      ))}
    </ul>
  );
}
