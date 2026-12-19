import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { FatwaVerdict } from '@shared/types';
import { call, useAsync } from '../lib/api';
import { Icon } from '../components/Icon';
import { Badge, Loading, NoContent, PageHeader, SearchInput } from '../components/ui';

const TONE: Record<FatwaVerdict, 'accent' | 'danger' | 'gold' | 'muted'> = {
  halal: 'accent', wajib: 'accent', mustahabb: 'accent', haram: 'danger', makruh: 'gold', 'permissible-with-conditions': 'gold', 'scholars-differ': 'muted',
};

export default function Fatwa(): JSX.Element {
  const { t, i18n } = useTranslation();
  const ar = i18n.language === 'ar';
  const cats = useAsync(() => call('fatwa:categories'), []);
  const [cat, setCat] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setQ(query.trim()), 250);
    return () => window.clearTimeout(id);
  }, [query]);

  const list = useAsync(() => (q ? call('fatwa:search', q) : call('fatwa:list', cat)), [q, cat, i18n.language]);
  const items = (list.data ?? []).filter((f) => !q || !cat || f.categoryId === cat);

  return (
    <div className="mx-auto max-w-4xl animate-fade-up">
      <PageHeader title={t('fatwa.title')} subtitle={t('fatwa.subtitle')} />
      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm">
        <Icon name="info" className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
        <p>{t('fatwa.disclaimer')}</p>
      </div>
      <div className="mb-4 space-y-3">
        <SearchInput value={query} onChange={setQuery} placeholder={t('fatwa.searchPlaceholder')} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`chip ${cat === null ? 'chip-on' : ''}`} onClick={() => setCat(null)}>{t('common.all')}</button>
          {(cats.data ?? []).map((c) => <button key={c.id} type="button" className={`chip ${cat === c.id ? 'chip-on' : ''}`} onClick={() => setCat(c.id)}>{ar ? c.nameAr : c.nameEn}</button>)}
        </div>
      </div>
      {list.loading && <Loading />}
      {!list.loading && items.length === 0 && (q || cat ? <p className="py-10 text-center text-sm text-muted">{t('common.noResults')}</p> : <NoContent />)}
      <div className="space-y-3">
        {items.map((f) => {
          const expanded = open === f.id;
          return (
            <article key={f.id} className="card !p-0 overflow-hidden">
              <button type="button" onClick={() => setOpen(expanded ? null : f.id)} aria-expanded={expanded} className="flex w-full items-start gap-3 p-5 text-start">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap gap-2">
                    <Badge tone={TONE[f.verdict]}>{t(`fatwa.verdict.${f.verdict}`)}</Badge>
                    <Badge>{t(`fatwa.authority.${f.authority}`)}</Badge>
                  </div>
                  <h3 className="font-semibold leading-7">{f.question}</h3>
                </div>
                <Icon name="chevron" className={`mt-1 h-5 w-5 shrink-0 text-muted transition-transform ${expanded ? '-rotate-90' : 'rotate-180 rtl:rotate-0'}`} />
              </button>
              {expanded && (
                <div className="border-t border-line bg-surface-2/50 p-5">
                  <div className="mb-1 text-xs font-medium text-muted">{t('fatwa.answer')}</div>
                  <p className="whitespace-pre-line leading-8">{f.answer}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted">
                    <span>{t('common.source')}: {f.sourceRef}</span>
                    {f.issuedAt && <span>· {f.issuedAt}</span>}
                    {f.sourceUrl && (
                      <button type="button" className="btn !px-2.5 !py-1 text-xs" onClick={() => void call('app:open-external', f.sourceUrl!)}>
                        <Icon name="external" className="h-3.5 w-3.5" />{t('fatwa.openSource')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
