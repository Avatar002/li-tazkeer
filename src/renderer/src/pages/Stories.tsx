import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EncyclopediaCategory } from '@shared/types';
import { call, useAsync } from '../lib/api';
import { Icon } from '../components/Icon';
import { Badge, Loading, NoContent, PageHeader, SearchInput, Segmented } from '../components/ui';

export default function Stories(): JSX.Element {
  const { t, i18n } = useTranslation();
  /** Entries carry Arabic metadata plus `<key>_en`; non-Arabic UIs use the English variant when present. */
  const meta = (m: Record<string, string>, key: string): string | undefined => (i18n.language === 'ar' ? m[key] : m[`${key}_en`] ?? m[key]);
  const [cat, setCat] = useState<EncyclopediaCategory>('prophets');
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setQ(query.trim()), 250);
    return () => window.clearTimeout(id);
  }, [query]);

  const list = useAsync(async () => {
    if (q) return (await call('encyclopedia:search', q)).filter((i) => i.category === cat);
    return call('encyclopedia:list', cat);
  }, [cat, q, i18n.language]);
  const detail = useAsync(() => (openId ? call('encyclopedia:get', openId) : Promise.resolve(null)), [openId, i18n.language]);

  useEffect(() => setOpenId(null), [cat]);
  const items = list.data ?? [];

  return (
    <div className="mx-auto max-w-6xl animate-fade-up">
      <PageHeader
        title={t('stories.title')}
        actions={<Segmented value={cat} onChange={setCat} options={[{ value: 'prophets', label: t('stories.prophets') }, { value: 'sahaba', label: t('stories.sahaba') }, { value: 'scholars', label: t('stories.scholars') }]} />}
      />
      <div className="mb-4"><SearchInput value={query} onChange={setQuery} placeholder={t('stories.searchPlaceholder')} /></div>
      {list.loading && <Loading />}
      {!list.loading && items.length === 0 && !q ? <NoContent /> : (
        <div className="grid gap-6 md:grid-cols-[320px_1fr]">
          <ul className="space-y-2 md:max-h-[calc(100vh-18rem)] md:overflow-y-auto md:pe-1">
            {items.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => setOpenId(i.id)} className={`w-full rounded-2xl border p-4 text-start transition ${openId === i.id ? 'border-accent bg-accent/10' : 'border-line bg-surface hover:border-accent/40'}`}>
                  <div className="font-semibold">{i.title}</div>
                  {i.summary && <div className="mt-1 line-clamp-2 text-sm text-muted">{i.summary}</div>}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {meta(i.meta, 'era') && <Badge>{t('stories.era')}: {meta(i.meta, 'era')}</Badge>}
                    {meta(i.meta, 'country') && <Badge>{meta(i.meta, 'country')}</Badge>}
                  </div>
                </button>
              </li>
            ))}
            {!list.loading && items.length === 0 && q && <p className="p-6 text-center text-sm text-muted">{t('common.noResults')}</p>}
          </ul>
          <article className="card min-h-[240px]">
            {!openId || !detail.data ? (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-2 text-muted"><Icon name="stories" className="h-8 w-8" /><p className="text-sm">{t('stories.selectHint')}</p></div>
            ) : (
              <>
                <h2 className="text-xl font-bold">{detail.data.title}</h2>
                {detail.data.summary && <p className="mt-1 text-sm text-gold">{detail.data.summary}</p>}
                <p className="mt-4 whitespace-pre-line text-base leading-8">{detail.data.body}</p>
              </>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
