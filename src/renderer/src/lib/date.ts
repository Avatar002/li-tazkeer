export function addDaysKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

export function weekdayShort(key: string, lang: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Intl.DateTimeFormat(`${lang}-u-nu-latn`, { weekday: 'short', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d));
}
