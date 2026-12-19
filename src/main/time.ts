const dateFmt = new Map<string, Intl.DateTimeFormat>();

/** YYYY-MM-DD of an instant as seen in the given IANA time zone. */
export function dateKey(at: number | Date, timeZone: string): string {
  let f = dateFmt.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    dateFmt.set(timeZone, f);
  }
  return f.format(at);
}

export function addDaysKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

/** Local-midnight Date whose local Y/M/D equal the key (what `adhan` expects). */
export function keyToLocalDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function minutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}
