const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u08D3-\u08FF\u0640]/g;

/** Zero-width/joiner/hair-space characters the Uthmani text embeds *inside* words; they must vanish, not split tokens. */
const INVISIBLE = /[\u200a-\u200f\u2060\ufeff]/g;

/** Strips tashkeel/tatweel and folds letter variants so search ignores diacritics and spelling variants. */
export function normalizeText(input: string): string {
  return input
    .normalize('NFKC')
    .replace(INVISIBLE, '')
    .replace(MARKS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىی]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Each Arabic token also matches with/without the definite article, so "بتكوين" finds "البتكوين" and vice versa. */
function variants(token: string): string {
  const v = new Set<string>([`"${token}"*`]);
  if (/^[\u0621-\u064A]+$/.test(token)) {
    if (token.startsWith('ال') && token.length > 4) v.add(`"${token.slice(2)}"*`);
    else v.add(`"ال${token}"*`);
  }
  return v.size > 1 ? `(${[...v].join(' OR ')})` : [...v][0];
}

/** Builds a safe FTS5 prefix query from free user input; null when nothing searchable. */
export function toFtsQuery(input: string): string | null {
  const tokens = normalizeText(input).split(' ').filter(Boolean).slice(0, 8);
  return tokens.length ? tokens.map(variants).join(' AND ') : null;
}
