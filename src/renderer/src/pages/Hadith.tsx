import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { HadithItem } from '@shared/types';
import { call, useAsync } from '../lib/api';
import { Badge, Loading, NoContent, PageHeader, SearchInput, Segmented } from '../components/ui';

const PAGE = 30;

export default function Hadith(): JSX.Element {
  const { t, i18n } = useTranslation();
  const ar = i18n.language === 'ar';
  const cats = useAsync(() => call('hadith:categories'), []);
  const cols = useAsync(() => call('hadith:collections'), []);
  const [kind, setKind] = useState<'hadith' | 'athar'>('hadith');
  const [cat, setCat] = useState<string | null>(null);
  const [col, setCol] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [extraPages, setExtraPages] = useState<HadithItem[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setQ(query.trim()), 250);
    return () => window.clearTimeout(id);
  }, [query]);

  const list = useAsync(
    () => (q ? call('hadith:search', q) : call('hadith:list', { kind, categoryId: cat ?? undefined, collectionId: col ?? undefined, limit: PAGE, offset: 0 })),
    [q, kind, cat, col, i18n.language],
  );
  useEffect(() => setExtraPages([]), [q, kind, cat, col]);

  const items = [...(list.data ?? []), ...extraPages].filter((h) => !q || h.kind === kind);
  const loadMore = (): void => {
    void call('hadith:list', { kind, categoryId: cat ?? undefined, collectionId: col ?? undefined, limit: PAGE, offset: (list.data?.length ?? 0) + extraPages.length }).then((more) => setExtraPages((p) => [...p, ...more]));
  };
  const empty = !list.loading && !q && (list.data ?? []).length === 0 && !cat && !col && (cols.data ?? []).length === 0;

  return (
    <div className="mx-auto max-w-4xl animate-fade-up">
      <PageHeader
        title={t('hadith.title')} subtitle={t('hadith.subtitle')}
        actions={<Segmented value={kind} onChange={setKind} options={[{ value: 'hadith', label: t('hadith.tabHadith') }, { value: 'athar', label: t('hadith.tabSahaba') }]} />}
      />
      {empty ? <NoContent /> : (
        <>
          <div className="mb-4 space-y-3">
            <SearchInput value={query} onChange={setQuery} placeholder={t('hadith.searchPlaceholder')} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={`chip ${cat === null ? 'chip-on' : ''}`} onClick={() => setCat(null)}>{t('common.all')}</button>
              {(cats.data ?? []).map((c) => <button key={c.id} type="button" className={`chip ${cat === c.id ? 'chip-on' : ''}`} onClick={() => setCat(c.id)}>{ar ? c.nameAr : c.nameEn}</button>)}
            </div>
            {(cols.data ?? []).length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted">{t('hadith.collection')}:</span>
                <button type="button" className={`chip ${col === null ? 'chip-on' : ''}`} onClick={() => setCol(null)}>{t('common.all')}</button>
                {(cols.data ?? []).map((c) => <button key={c.id} type="button" className={`chip ${col === c.id ? 'chip-on' : ''}`} onClick={() => setCol(c.id)}>{ar ? c.nameAr : c.nameEn}</button>)}
              </div>
            )}
          </div>

          {list.loading && <Loading />}
          <div className="space-y-4">
            {items.map((h) => {
              const expanded = open === h.id;
              return (
                <article key={h.id} className="card">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <Badge tone={h.grade === 'sahih' ? 'accent' : 'gold'}>{t(`hadith.grade.${h.grade}`)}</Badge>
                    <Badge>{h.collectionName} · {h.number}</Badge>
                    {h.categoryIds.slice(0, 2).map((id) => {
                      const c = cats.data?.find((x) => x.id === id);
                      return c ? <Badge key={id}>{ar ? c.nameAr : c.nameEn}</Badge> : null;
                    })}
                  </div>
                  <p className="font-quran text-2xl leading-[2.2]" dir="rtl">{h.textAr}</p>
                  {h.text && !ar && <p className="mt-3 text-sm leading-7"><span className="font-medium text-muted">{t('hadith.translation')}: </span>{h.text}</p>}
                  {h.narrator && <p className="mt-2 text-xs text-muted">{t('hadith.narrator')}: {h.narrator}</p>}
                  <p className="mt-1 text-xs text-muted">{t('common.source')}: {h.sourceRef}</p>
                  {h.explanation && (
                    <div className="mt-3 border-t border-line pt-3">
                      <button type="button" className="text-sm font-medium text-accent" onClick={() => setOpen(expanded ? null : h.id)} aria-expanded={expanded}>
                        {t('hadith.explanation')} {expanded ? '−' : '+'}
                      </button>
                      {expanded && <p className="mt-2 whitespace-pre-line text-sm leading-7 text-muted">{h.explanation}</p>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          {!list.loading && items.length === 0 && <p className="py-10 text-center text-sm text-muted">{t('common.noResults')}</p>}
          {!q && (list.data?.length ?? 0) >= PAGE && (list.data!.length + extraPages.length) % PAGE === 0 && (
            <div className="mt-6 text-center"><button type="button" className="btn" onClick={loadMore}>{t('hadith.loadMore')}</button></div>
          )}
        </>
      )}
    </div>
  );
}
