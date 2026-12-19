import { useEffect, useState } from 'react';

export const PAGES = ['dashboard', 'quran', 'hadith', 'stories', 'zakat', 'fatwa', 'prayers', 'radio', 'settings', 'about'] as const;
export type Page = (typeof PAGES)[number];

const parse = (): Page => {
  const h = location.hash.replace(/^#\/?/, '');
  return (PAGES as readonly string[]).includes(h) ? (h as Page) : 'dashboard';
};

export function navigate(page: Page): void {
  location.hash = `/${page}`;
}

export function useRoute(): Page {
  const [page, setPage] = useState<Page>(parse);
  useEffect(() => {
    const on = (): void => setPage(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return page;
}
