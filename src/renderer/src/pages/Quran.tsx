import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Ayah, Surah } from '@shared/types';
import { call, useAsync } from '../lib/api';
import { Icon } from '../components/Icon';
import { Badge, Loading, NoContent, PageHeader, ProgressRing, SearchInput } from '../components/ui';

type Selection = { kind: 'surah' | 'juz'; n: number };

// Identical to verse 1:1 in the bundled data; shown as a heading because the data stores verses without it.
const BASMALA = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِیمِ';
const INDIC = '٠١٢٣٤٥٦٧٨٩';
/** U+06DD (end of ayah) encloses the following digits in Quran fonts such as Amiri Quran. */
const ayahMark = (n: number): string => `\u06DD${String(n).replace(/\d/g, (d) => INDIC[Number(d)])}`;
const hasBasmala = (surah: number): boolean => surah !== 1 && surah !== 9;
type Tab = 'surahs' | 'juz' | 'bookmarks';

export default function Quran(): JSX.Element {
  const { t, i18n } = useTranslation();
  const ar = i18n.language === 'ar';
  const surahs = useAsync(() => call('quran:surahs'), []);
  const sources = useAsync(() => call('quran:sources'), []);
  const bookmarks = useAsync(() => call('quran:bookmarks'), []);
  const khatma = useAsync(() => call('quran:khatma-get'), []);

  const [tab, setTab] = useState<Tab>('surahs');
  const [sel, setSel] = useState<Selection | null>(null);
  const [focusId, setFocusId] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [sourceId, setSourceId] = useState('');
  const readerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(query.trim()), 250);
    return () => window.clearTimeout(id);
  }, [query]);

  const results = useAsync(() => (debounced ? call('quran:search', debounced, 60) : Promise.resolve([])), [debounced]);
  const ayahs = useAsync(() => (sel ? call('quran:ayahs', sel.kind === 'surah' ? { surah: sel.n } : { juz: sel.n }) : Promise.resolve<Ayah[]>([])), [sel?.kind, sel?.n]);
  const extra = useAsync(async () => {
    const list = ayahs.data ?? [];
    if (!sourceId || list.length === 0) return {} as Record<number, string>;
    const nums = [...new Set(list.map((a) => a.surah))];
    const parts = await Promise.all(nums.map((n) => call('quran:texts', sourceId, n)));
    return Object.assign({}, ...parts) as Record<number, string>;
  }, [sourceId, ayahs.data]);

  const surahName = useMemo(() => {
    const m = new Map<number, Surah>((surahs.data ?? []).map((s) => [s.number, s]));
    return (n: number): string => {
      const s = m.get(n);
      return s ? (ar ? s.nameAr : s.nameEn) : String(n);
    };
  }, [surahs.data, ar]);

  const marked = useMemo(() => new Set((bookmarks.data ?? []).map((b) => b.ayahId)), [bookmarks.data]);
  const k = khatma.data;

  useEffect(() => {
    if (focusId == null || !ayahs.data?.some((a) => a.id === focusId)) return;
    document.getElementById(`ayah-${focusId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [focusId, ayahs.data]);

  const open = (s: Selection, ayahId: number | null = null): void => {
    setSel(s);
    setFocusId(ayahId);
    if (ayahId == null) readerRef.current?.scrollTo({ top: 0 });
  };

  if (surahs.loading) return <Loading />;
  if ((surahs.data ?? []).length === 0) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title={t('quran.title')} />
        <NoContent />
      </div>
    );
  }

  const toggleMark = (id: number): void => void call('quran:bookmark-toggle', id, undefined).then(() => bookmarks.reload());
  const markHere = (id: number): void => void call('quran:khatma-set', id).then(khatma.setData);

  let lastSurah = -1;
  return (
    <div className="mx-auto flex h-full max-w-7xl animate-fade-up flex-col">
      <PageHeader title={t('quran.title')} />
      <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="card flex min-h-0 flex-col !p-3">
          <SearchInput value={query} onChange={setQuery} placeholder={t('quran.searchPlaceholder')} />
          {debounced ? (
            <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pe-1">
              <p className="px-1 text-xs text-muted">{t('quran.results', { count: results.data?.length ?? 0 })}</p>
              {(results.data ?? []).map((r) => (
                <button key={r.id} type="button" onClick={() => { open({ kind: 'surah', n: r.surah }, r.id); setQuery(''); }} className="w-full rounded-xl border border-line p-3 text-start transition hover:border-accent/50">
                  <div className="mb-1 text-xs text-gold">{surahName(r.surah)} · {r.ayah}</div>
                  <div className="line-clamp-2 font-quran text-lg leading-loose" dir="rtl">{r.text}</div>
                </button>
              ))}
              {!results.loading && (results.data ?? []).length === 0 && <p className="p-4 text-center text-sm text-muted">{t('common.noResults')}</p>}
            </div>
          ) : (
            <>
              <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1 text-sm">
                {(['surahs', 'juz', 'bookmarks'] as const).map((x) => (
                  <button key={x} type="button" onClick={() => setTab(x)} className={`rounded-lg py-1.5 transition ${tab === x ? 'bg-accent text-accent-fg' : 'text-muted hover:text-fg'}`}>{t(`quran.${x === 'surahs' ? 'surahs' : x === 'juz' ? 'juz' : 'bookmarks'}`)}</button>
                ))}
              </div>
              <div className="mt-3 min-h-0 flex-1 overflow-y-auto pe-1">
                {tab === 'surahs' && (surahs.data ?? []).map((s) => (
                  <button key={s.number} type="button" onClick={() => open({ kind: 'surah', n: s.number })} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start transition ${sel?.kind === 'surah' && sel.n === s.number ? 'bg-accent/15 text-accent' : 'hover:bg-surface-2'}`}>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line text-xs tabular-nums">{s.number}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{ar ? s.nameAr : s.nameEn}</span>
                      <span className="block text-xs text-muted">{t(`quran.${s.revelation}`)} · {t('quran.verses', { count: s.ayahCount })}</span>
                    </span>
                    {k?.surah === s.number && <Icon name="flag" className="h-4 w-4 text-gold" />}
                  </button>
                ))}
                {tab === 'juz' && Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" onClick={() => open({ kind: 'juz', n })} className={`w-full rounded-xl px-3 py-2.5 text-start text-sm transition ${sel?.kind === 'juz' && sel.n === n ? 'bg-accent/15 text-accent' : 'hover:bg-surface-2'}`}>{t('quran.juzN', { n })}</button>
                ))}
                {tab === 'bookmarks' && ((bookmarks.data ?? []).length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted">{t('quran.noBookmarks')}</p>
                ) : (bookmarks.data ?? []).map((b) => (
                  <button key={b.ayahId} type="button" onClick={() => open({ kind: 'surah', n: Math.floor(b.ayahId / 1000) }, b.ayahId)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition hover:bg-surface-2">
                    <Icon name="bookmark" filled className="h-4 w-4 text-gold" />
                    {surahName(Math.floor(b.ayahId / 1000))} : {b.ayahId % 1000}
                  </button>
                )))}
              </div>
            </>
          )}
        </aside>

        <section className="flex min-h-0 flex-col gap-4">
          {k && (
            <div className="card flex flex-wrap items-center gap-5 !py-4">
              <ProgressRing percent={k.percent} size={72} stroke={7}><span className="text-sm font-bold tabular-nums">{k.percent}%</span></ProgressRing>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{t('quran.progress')}</div>
                <div className="text-sm text-muted">{t('quran.stoppedAt', { surah: surahName(k.surah), ayah: k.ayah })}</div>
                <div className="text-xs text-muted">{t('quran.completions', { count: k.completions })}</div>
              </div>
              <button type="button" className="btn" onClick={() => open({ kind: 'surah', n: k.surah }, k.ayahId)}>{t('quran.continue')}</button>
            </div>
          )}

          <div ref={readerRef} className="card min-h-0 flex-1 overflow-y-auto">
            {!sel ? (
              <p className="py-20 text-center text-muted">{t('quran.selectHint')}</p>
            ) : (
              <>
                <div className="sticky top-0 z-10 -mx-5 -mt-5 mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface/95 px-5 py-3 backdrop-blur">
                  <h2 className="text-lg font-bold">{sel.kind === 'surah' ? surahName(sel.n) : t('quran.juzN', { n: sel.n })}</h2>
                  <select className="input !w-auto" value={sourceId} onChange={(e) => setSourceId(e.target.value)} aria-label={t('quran.translation')}>
                    <option value="">{t('quran.noExtra')}</option>
                    {(sources.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.kind === 'tafsir' ? t('quran.tafsir') : t('quran.translation')}: {s.name}</option>)}
                  </select>
                </div>
                {ayahs.loading && <Loading />}
                {(ayahs.data ?? []).map((a) => {
                  const header = a.surah !== lastSurah && sel.kind === 'juz';
                  lastSurah = a.surah;
                  const isHere = k?.ayahId === a.id;
                  return (
                    <div key={a.id}>
                      {header && <h3 className="mb-2 mt-6 border-b border-line pb-1 text-base font-semibold text-gold">{surahName(a.surah)}</h3>}
                      {a.ayah === 1 && hasBasmala(a.surah) && <p className="quran-text py-2 text-center text-3xl" dir="rtl">{BASMALA}</p>}
                      <article id={`ayah-${a.id}`} className={`group rounded-xl px-3 py-2 transition ${focusId === a.id ? 'bg-gold/10' : ''} ${isHere ? 'ring-1 ring-accent/50' : ''}`}>
                        <p className="quran-text" dir="rtl">{a.text}<span className="ayah-end">{ayahMark(a.ayah)}</span></p>
                        {sourceId && extra.data?.[a.id] && <p className="mt-1 whitespace-pre-line text-sm leading-7 text-muted">{extra.data[a.id]}</p>}
                        <div className="mt-1 flex items-center gap-2 opacity-60 transition group-hover:opacity-100">
                          <button type="button" className="btn !px-2 !py-1 text-xs" onClick={() => toggleMark(a.id)} aria-label={marked.has(a.id) ? t('quran.removeBookmark') : t('quran.bookmark')}>
                            <Icon name="bookmark" filled={marked.has(a.id)} className={`h-4 w-4 ${marked.has(a.id) ? 'text-gold' : ''}`} />
                          </button>
                          <button type="button" className="btn !px-2 !py-1 text-xs" onClick={() => markHere(a.id)}><Icon name="flag" className="h-4 w-4" />{t('quran.markHere')}</button>
                          {isHere && <Badge tone="accent">{a.surah}:{a.ayah}</Badge>}
                          <span className="ms-auto text-xs text-muted">{t('quran.page', { n: a.page })}</span>
                        </div>
                      </article>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
