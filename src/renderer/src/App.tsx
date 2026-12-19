import { lazy, Suspense, type LazyExoticComponent } from 'react';
import { Sidebar } from './components/Sidebar';
import { Loading } from './components/ui';
import { useRoute, type Page } from './lib/router';

const PAGES: Record<Page, LazyExoticComponent<() => JSX.Element>> = {
  dashboard: lazy(() => import('./pages/Dashboard')),
  quran: lazy(() => import('./pages/Quran')),
  hadith: lazy(() => import('./pages/Hadith')),
  stories: lazy(() => import('./pages/Stories')),
  zakat: lazy(() => import('./pages/Zakat')),
  fatwa: lazy(() => import('./pages/Fatwa')),
  prayers: lazy(() => import('./pages/Prayers')),
  radio: lazy(() => import('./pages/Radio')),
  settings: lazy(() => import('./pages/Settings')),
  about: lazy(() => import('./pages/About')),
};

export default function App(): JSX.Element {
  const page = useRoute();
  const Current = PAGES[page];
  return (
    <div className="flex h-full">
      <Sidebar page={page} />
      <main className="min-w-0 flex-1 overflow-y-auto p-6 lg:p-8">
        <Suspense fallback={<Loading />}>
          <Current />
        </Suspense>
      </main>
    </div>
  );
}
