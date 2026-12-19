import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { CALC_METHODS, LANGS, type DeepPartial, type Settings as SettingsType, type TimelineName } from '@shared/types';
import { call, useAsync } from '../lib/api';
import { useS, useSettings } from '../store/settings';
import { Field, NumberInput, PageHeader, Segmented, Toggle } from '../components/ui';

const LANG_NAMES: Record<(typeof LANGS)[number], string> = {
  ar: 'العربية', en: 'English', es: 'Español', fr: 'Français', ur: 'اردو', id: 'Bahasa Indonesia', tr: 'Türkçe', de: 'Deutsch',
};
const TIMELINE: TimelineName[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

function Section({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  return (
    <section className="card">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export default function Settings(): JSX.Element {
  const { t, i18n } = useTranslation();
  const s = useS();
  const patchStore = useSettings((st) => st.patch);
  const patch = (p: DeepPartial<SettingsType>): void => void patchStore(p);
  const cities = useAsync(() => call('location:cities'), []);
  const [detecting, setDetecting] = useState(false);
  const [detectFailed, setDetectFailed] = useState(false);
  const ar = i18n.language === 'ar';

  const detect = (): void => {
    setDetecting(true);
    setDetectFailed(false);
    call('location:detect')
      .then((d) => patch({ location: { mode: 'auto', cityId: null, name: d.city || `${d.latitude.toFixed(2)}, ${d.longitude.toFixed(2)}`, latitude: d.latitude, longitude: d.longitude, timezone: d.timezone } }))
      .catch(() => setDetectFailed(true))
      .finally(() => setDetecting(false));
  };

  const pickAdhan = (): void => {
    void call('dialog:pick-audio').then((path) => {
      if (path) patch({ adhan: { customPath: path } });
    });
  };

  return (
    <div className="mx-auto max-w-4xl animate-fade-up">
      <PageHeader title={t('settings.title')} />
      <div className="grid gap-6 md:grid-cols-2">
        <Section title={t('settings.general')}>
          <Field label={t('settings.language')}>
            <select className="input" value={s.language} onChange={(e) => patch({ language: e.target.value as SettingsType['language'] })}>
              {LANGS.map((l) => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}
            </select>
          </Field>
          <p className="text-xs text-muted">{t('settings.langNote')}</p>
          <Field label={t('settings.theme')}>
            <Segmented value={s.theme} onChange={(v) => patch({ theme: v })} options={[{ value: 'system', label: t('settings.themeSystem') }, { value: 'dark', label: t('settings.themeDark') }, { value: 'light', label: t('settings.themeLight') }]} />
          </Field>
        </Section>

        <Section title={t('settings.location')}>
          <Field label={t('settings.city')}>
            <select
              className="input" value={s.location.cityId ?? ''}
              onChange={(e) => {
                const c = cities.data?.find((x) => x.id === Number(e.target.value));
                if (c) patch({ location: { mode: 'manual', cityId: c.id, name: ar ? c.nameAr : c.nameEn, latitude: c.latitude, longitude: c.longitude, timezone: c.timezone } });
              }}
            >
              <option value="" disabled>{s.location.name}</option>
              {(cities.data ?? []).map((c) => <option key={c.id} value={c.id}>{ar ? c.nameAr : c.nameEn}</option>)}
            </select>
          </Field>
          <button type="button" className="btn" onClick={detect} disabled={detecting}>{detecting ? t('settings.detecting') : t('settings.detect')}</button>
          {detectFailed && <p className="text-sm text-danger">{t('settings.detectFail')}</p>}
          <p className="text-xs tabular-nums text-muted" dir="ltr">{s.location.name} · {s.location.latitude.toFixed(4)}, {s.location.longitude.toFixed(4)} · {s.location.timezone}</p>
        </Section>

        <Section title={t('settings.prayerCalc')}>
          <Field label={t('settings.method')}>
            <select className="input" value={s.prayer.method} onChange={(e) => patch({ prayer: { method: e.target.value as SettingsType['prayer']['method'] } })}>
              {CALC_METHODS.map((m) => <option key={m} value={m}>{t(`settings.methods.${m}`)}</option>)}
            </select>
          </Field>
          <Field label={t('settings.madhab')}>
            <Segmented value={s.prayer.madhab} onChange={(v) => patch({ prayer: { madhab: v } })} options={[{ value: 'shafi', label: t('settings.shafi') }, { value: 'hanafi', label: t('settings.hanafi') }]} />
          </Field>
          <Field label={t('settings.hijriOffset')}><NumberInput value={s.prayer.hijriOffset} min={-2} max={2} onChange={(v) => patch({ prayer: { hijriOffset: v } })} /></Field>
          <Field label={t('settings.adjustments')}>
            <div className="grid grid-cols-3 gap-2">
              {TIMELINE.map((n) => (
                <label key={n} className="text-xs text-muted">{t(`prayer.${n}`)}
                  <NumberInput className="mt-1" value={s.prayer.adjustments[n]} min={-60} max={60} onChange={(v) => patch({ prayer: { adjustments: { [n]: v } } })} />
                </label>
              ))}
            </div>
          </Field>
        </Section>

        <Section title={t('settings.adhan')}>
          <Toggle checked={s.adhan.enabled} onChange={(v) => patch({ adhan: { enabled: v } })} label={t('settings.adhanEnabled')} />
          <Field label={t('settings.adhanVolume')}>
            <input type="range" min={0} max={1} step={0.05} className="w-full accent-[rgb(var(--accent))]" value={s.adhan.volume} onChange={(e) => patch({ adhan: { volume: Number(e.target.value) } })} />
          </Field>
          <Field label={t('settings.snooze')}><NumberInput value={s.adhan.snoozeMinutes} min={1} max={60} onChange={(v) => patch({ adhan: { snoozeMinutes: v } })} /></Field>
          <Field label={t('settings.customAdhan')}>
            <div className="flex items-center gap-2">
              <button type="button" className="btn" onClick={pickAdhan}>{t('settings.pickFile')}</button>
              {s.adhan.customPath && <button type="button" className="btn" onClick={() => patch({ adhan: { customPath: null } })}>{t('settings.useDefault')}</button>}
            </div>
            {s.adhan.customPath && <p className="mt-1 truncate text-xs text-muted" dir="ltr">{s.adhan.customPath}</p>}
          </Field>
          <hr className="border-line" />
          <Toggle checked={s.preAlert.enabled} onChange={(v) => patch({ preAlert: { enabled: v } })} label={t('settings.preAlertEnabled')} />
          <Field label={t('settings.preAlertMinutes')}><NumberInput value={s.preAlert.minutes} min={1} max={180} onChange={(v) => patch({ preAlert: { minutes: v } })} /></Field>
        </Section>

        <Section title={t('settings.periodic')}>
          <Toggle checked={s.periodic.enabled} onChange={(v) => patch({ periodic: { enabled: v } })} label={t('settings.periodicEnabled')} />
          <Field label={t('settings.interval')}>
            <select className="input" value={s.periodic.intervalMinutes} onChange={(e) => patch({ periodic: { intervalMinutes: Number(e.target.value) } })}>
              {[15, 30, 60, 90, 120].map((m) => <option key={m} value={m}>{m} {t('common.min')}</option>)}
            </select>
          </Field>
          <Field label={t('settings.mode')}>
            <Segmented value={s.periodic.mode} onChange={(v) => patch({ periodic: { mode: v } })} options={[{ value: 'salawat', label: t('settings.modeSalawat') }, { value: 'dua', label: t('settings.modeDua') }, { value: 'mixed', label: t('settings.modeMixed') }]} />
          </Field>
          <Toggle checked={s.periodic.playAudio} onChange={(v) => patch({ periodic: { playAudio: v } })} label={t('settings.playAudio')} />
          <Field label={t('settings.periodicVolume')}>
            <input type="range" min={0} max={1} step={0.05} className="w-full accent-[rgb(var(--accent))]" value={s.periodic.volume} onChange={(e) => patch({ periodic: { volume: Number(e.target.value) } })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('settings.activeFrom')}><input type="time" className="input" value={s.periodic.activeFrom} onChange={(e) => e.target.value && patch({ periodic: { activeFrom: e.target.value } })} /></Field>
            <Field label={t('settings.activeTo')}><input type="time" className="input" value={s.periodic.activeTo} onChange={(e) => e.target.value && patch({ periodic: { activeTo: e.target.value } })} /></Field>
          </div>
          <Field label={t('settings.toastSeconds')}><NumberInput value={s.periodic.toastSeconds} min={3} max={60} onChange={(v) => patch({ periodic: { toastSeconds: v } })} /></Field>
        </Section>

        <Section title={t('settings.idle')}>
          <Toggle checked={s.idle.enabled} onChange={(v) => patch({ idle: { enabled: v } })} label={t('settings.idleEnabled')} />
          <Field label={t('settings.idleMinutes')}><NumberInput value={s.idle.thresholdMinutes} min={1} max={180} onChange={(v) => patch({ idle: { thresholdMinutes: v } })} /></Field>
          <Toggle checked={s.idle.interactive} onChange={(v) => patch({ idle: { interactive: v } })} label={t('settings.idleInteractive')} hint={t('settings.idleHint')} />
        </Section>

        <Section title={t('settings.dhikrBar')}>
          <Toggle checked={s.dhikrBar.enabled} onChange={(v) => patch({ dhikrBar: { enabled: v } })} label={t('settings.barEnabled')} />
          <Field label={t('settings.barOpacity')}>
            <input type="range" min={0.2} max={1} step={0.05} className="w-full accent-[rgb(var(--accent))]" value={s.dhikrBar.opacity} onChange={(e) => patch({ dhikrBar: { opacity: Number(e.target.value) } })} />
          </Field>
          <Toggle checked={s.dhikrBar.hotkeysEnabled} onChange={(v) => patch({ dhikrBar: { hotkeysEnabled: v } })} label={t('settings.hotkeys')} />
        </Section>

        <Section title={t('settings.occasions')}>
          <Toggle checked={s.occasions.enabled} onChange={(v) => patch({ occasions: { enabled: v } })} label={t('settings.occasionsEnabled')} />
          <Field label={t('settings.notifyHour')}><NumberInput value={s.occasions.notifyHour} min={0} max={23} onChange={(v) => patch({ occasions: { notifyHour: v } })} /></Field>
        </Section>

        <Section title={t('settings.system')}>
          <Toggle checked={s.system.autoStart} onChange={(v) => patch({ system: { autoStart: v } })} label={t('settings.autoStart')} />
          <Toggle checked={s.system.startHidden} onChange={(v) => patch({ system: { startHidden: v } })} label={t('settings.startHidden')} />
          <Toggle checked={s.system.closeToTray} onChange={(v) => patch({ system: { closeToTray: v } })} label={t('settings.closeToTray')} />
        </Section>
      </div>
    </div>
  );
}
