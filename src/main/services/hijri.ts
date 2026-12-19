const fmts = new Map<string, Intl.DateTimeFormat>();

export interface HijriDate { year: number; month: number; day: number }

/** Umm al-Qura calendar via ICU. offsetDays compensates for local moon-sighting differences. */
export function hijriDate(at: number | Date, timeZone: string, offsetDays = 0): HijriDate {
  let f = fmts.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone, day: 'numeric', month: 'numeric', year: 'numeric' });
    fmts.set(timeZone, f);
  }
  const t = (typeof at === 'number' ? at : at.getTime()) + offsetDays * 86_400_000;
  const get = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(f!.formatToParts(t).find((p) => p.type === type)?.value ?? 0);
  return { year: get('year'), month: get('month'), day: get('day') };
}
