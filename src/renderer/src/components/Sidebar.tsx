import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate, PAGES, type Page } from '../lib/router';
import { useS, useSettings } from '../store/settings';
import { Icon, type IconName } from './Icon';

const ICONS: Record<Page, IconName> = {
  dashboard: 'home', quran: 'quran', hadith: 'hadith', stories: 'stories', zakat: 'zakat', fatwa: 'fatwa', prayers: 'prayers', radio: 'radio', settings: 'settings', about: 'info',
};

export function Sidebar({ page }: { page: Page }): JSX.Element {
  const { t } = useTranslation();
  const s = useS();
  const patch = useSettings((st) => st.patch);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sidebar') === '1';
    } catch {
      return false;
    }
  });
  const toggle = (): void => {
    setCollapsed((c) => {
      try {
        localStorage.setItem('sidebar', c ? '0' : '1');
      } catch {
        /* storage unavailable */
      }
      return !c;
    });
  };
  const isDark = document.documentElement.classList.contains('dark');

  return (
    <aside className={`flex shrink-0 flex-col border-e border-line bg-surface transition-[width] duration-300 ${collapsed ? 'w-[72px]' : 'w-64'}`}>
      <div className="flex h-16 items-center gap-3 overflow-hidden px-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-lg font-bold text-accent-fg">ذ</div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-base font-bold leading-tight">{t('app.name')}</div>
            <div className="truncate text-xs text-muted">{t('app.tagline')}</div>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Main">
        {PAGES.map((p) => {
          const active = p === page;
          return (
            <button
              key={p} type="button" onClick={() => navigate(p)} title={t(`nav.${p}`)} aria-current={active ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active ? 'bg-accent/15 text-accent' : 'text-muted hover:bg-surface-2 hover:text-fg'
              } ${collapsed ? 'justify-center' : ''}`}
            >
              <Icon name={ICONS[p]} className="h-5 w-5 shrink-0" />
              {!collapsed && <span className="truncate">{t(`nav.${p}`)}</span>}
            </button>
          );
        })}
      </nav>

      <div className={`flex gap-2 border-t border-line p-3 ${collapsed ? 'flex-col items-center' : 'items-center justify-between'}`}>
        <button
          type="button" className="btn !px-2.5" title={isDark ? t('nav.toLight') : t('nav.toDark')} aria-label={isDark ? t('nav.toLight') : t('nav.toDark')}
          onClick={() => void patch({ theme: isDark ? 'light' : 'dark' })}
        >
          <Icon name={isDark ? 'sun' : 'moon'} />
          {!collapsed && <span className="text-xs">{isDark ? t('settings.themeLight') : t('settings.themeDark')}</span>}
        </button>
        <button type="button" className="btn !px-2.5" onClick={toggle} title={collapsed ? t('nav.expand') : t('nav.collapse')} aria-label={collapsed ? t('nav.expand') : t('nav.collapse')} data-theme={s.theme}>
          <Icon name="chevron" className={`h-5 w-5 transition-transform ${collapsed ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'}`} />
        </button>
      </div>
    </aside>
  );
}
