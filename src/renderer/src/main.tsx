import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './i18n';
import './index.css';
import App from './App';
import DhikrBar from './overlays/DhikrBar';
import IdleWindow from './overlays/IdleWindow';
import ToastWindow from './overlays/ToastWindow';
import { useSettings } from './store/settings';

const route = location.hash.replace(/^#/, '');
const OVERLAYS: Partial<Record<string, () => JSX.Element | null>> = { '/toast': ToastWindow, '/idle': IdleWindow, '/dhikr-bar': DhikrBar };

async function boot(): Promise<void> {
  await useSettings.getState().load();
  const Overlay = OVERLAYS[route];
  if (Overlay) document.body.classList.add('overlay');
  createRoot(document.getElementById('root') as HTMLElement).render(<StrictMode>{Overlay ? <Overlay /> : <App />}</StrictMode>);
}

void boot();
