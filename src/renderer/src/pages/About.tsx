import { useTranslation } from 'react-i18next';
import { call, useAsync } from '../lib/api';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/ui';

const ITEMS = ['quran', 'tafsir', 'translations', 'hadith', 'fatwa', 'stories', 'zakat', 'radio', 'font', 'libs'] as const;
type ItemId = (typeof ITEMS)[number];

const LINKS: Partial<Record<ItemId, string>> = {
  quran: 'https://tanzil.net',
  tafsir: 'https://tanzil.net',
  translations: 'https://tanzil.net',
  hadith: 'https://github.com/fawazahmed0/hadith-api',
  fatwa: 'https://www.dar-alifta.org',
  font: 'https://openfontlicense.org',
};

export default function About(): JSX.Element {
  const { t } = useTranslation();
  const version = useAsync(() => call('app:version'), []);
  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <PageHeader title={t('about.title')} />

      <section className="card mb-6 flex items-center gap-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-accent text-3xl font-bold text-accent-fg">ذ</div>
        <div className="min-w-0">
          <div className="text-xl font-bold">{t('app.name')}</div>
          <div className="text-sm text-muted">{t('about.subtitle')}</div>
          <div className="mt-1 text-xs tabular-nums text-muted" dir="ltr">{t('about.version', { v: version.data ?? '…' })}</div>
        </div>
      </section>

      <h2 className="mb-3 font-semibold">{t('about.sources')}</h2>
      <div className="mb-6 space-y-3">
        {ITEMS.map((id) => (
          <article key={id} className="card !p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold">{t(`about.items.${id}.title`)}</h3>
                <p className="mt-1 text-sm leading-7 text-muted">{t(`about.items.${id}.body`)}</p>
              </div>
              {LINKS[id] && (
                <button type="button" className="btn shrink-0 !px-2.5 !py-1 text-xs" title={LINKS[id]} onClick={() => void call('app:open-external', LINKS[id]!)}>
                  <Icon name="external" className="h-3.5 w-3.5" />{t('about.openLink')}
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      <section className="card border-gold/40 bg-gold/5">
        <h2 className="mb-2 flex items-center gap-2 font-semibold"><Icon name="info" className="h-5 w-5 text-gold" />{t('about.notesTitle')}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm leading-7">
          <li>{t('about.notes.notFatwa')}</li>
          <li>{t('about.notes.verify')}</li>
          <li>{t('about.notes.errors')}</li>
        </ul>
      </section>
    </div>
  );
}
