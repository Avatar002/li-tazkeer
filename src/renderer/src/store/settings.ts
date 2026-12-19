import { create } from 'zustand';
import { RTL_LANGS, type DeepPartial, type Settings } from '@shared/types';
import i18n from '../i18n';
import { call } from '../lib/api';

interface State {
  settings: Settings | null;
  load: () => Promise<void>;
  patch: (p: DeepPartial<Settings>) => Promise<void>;
}

let mediaQuery: MediaQueryList | null = null;

export function applyEnvironment(s: Settings): void {
  const root = document.documentElement;
  const dark = s.theme === 'dark' || (s.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', dark);
  root.lang = s.language;
  root.dir = RTL_LANGS.includes(s.language) ? 'rtl' : 'ltr';
  if (i18n.language !== s.language) void i18n.changeLanguage(s.language);
}

export const useSettings = create<State>((set, get) => ({
  settings: null,
  async load() {
    const s = await call('settings:get');
    set({ settings: s });
    applyEnvironment(s);
    window.api.on('settings:changed', (next) => {
      set({ settings: next });
      applyEnvironment(next);
    });
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', () => {
      const cur = get().settings;
      if (cur?.theme === 'system') applyEnvironment(cur);
    });
  },
  async patch(p) {
    const next = await call('settings:patch', p);
    set({ settings: next });
    applyEnvironment(next);
  },
}));

/** For components rendered after bootstrap, where settings are guaranteed to exist. */
export function useS(): Settings {
  const s = useSettings((st) => st.settings);
  if (!s) throw new Error('settings not loaded');
  return s;
}
