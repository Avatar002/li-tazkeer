import type { LangCode } from '@shared/types';

const locale = (lang: LangCode): string => `${lang}-u-nu-latn`;

export function fmtTime(ms: number, timeZone: string, lang: LangCode, seconds = false): string {
  return new Intl.DateTimeFormat(locale(lang), {
    hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}), hour12: false, timeZone,
  }).format(ms);
}

export function fmtDate(ms: number, timeZone: string, lang: LangCode): string {
  return new Intl.DateTimeFormat(locale(lang), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone }).format(ms);
}

export function fmtHijri(ms: number, timeZone: string, lang: LangCode, offsetDays: number): string {
  return new Intl.DateTimeFormat(`${lang}-u-ca-islamic-umalqura-nu-latn`, { day: 'numeric', month: 'long', year: 'numeric', timeZone }).format(
    ms + offsetDays * 86_400_000,
  );
}

export function fmtCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

export function fmtMoney(n: number, currency: string, lang: LangCode): string {
  try {
    return new Intl.NumberFormat(locale(lang), { style: 'currency', currency, maximumFractionDigits: 2 }).format(n);
  } catch {
    return `${new Intl.NumberFormat(locale(lang), { maximumFractionDigits: 2 }).format(n)} ${currency}`;
  }
}

export function fmtNumber(n: number, lang: LangCode, max = 1): string {
  return new Intl.NumberFormat(locale(lang), { maximumFractionDigits: max }).format(n);
}
