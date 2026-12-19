import type { Settings, ZakatInput, ZakatResult } from '@shared/types';

export const GOLD_NISAB_GRAMS = 85;
export const SILVER_NISAB_GRAMS = 595;
export const ZAKAT_RATE = 0.025;

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
const nonNeg = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);

/**
 * Zakat al-mal on savings and trade wealth: 2.5% of net wealth once it reaches the nisab and a lunar year
 * (hawl) has passed. Prices are entered by the user so the app stays fully offline.
 * The gold price is entered for a chosen carat (21 by default, as quoted in Egypt); jewellery of another carat is converted
 * to that carat, and the gold nisab is 85 g of that carat — the formulation used by Egypt's Dar Al-Ifta (85 g of 21k gold).
 * With a 24k price this is the classical pure-gold nisab. Only debts due now are deducted.
 */
export function calculateZakat(input: ZakatInput, cfg: Settings['zakat']): ZakatResult {
  const goldGrams = nonNeg(input.goldGrams);
  const karat = Math.min(24, Math.max(1, Number.isFinite(input.goldKarat) ? input.goldKarat : 24));
  const pureGoldGrams = round2((goldGrams * karat) / 24);
  const silverGrams = nonNeg(input.silverGrams);

  const missing: ('gold' | 'silver')[] = [];
  if ((pureGoldGrams > 0 || cfg.nisabBasis === 'gold') && cfg.goldPricePerGram == null) missing.push('gold');
  if ((silverGrams > 0 || cfg.nisabBasis === 'silver') && cfg.silverPricePerGram == null) missing.push('silver');

  const priceKarat = cfg.goldPriceKarat > 0 ? cfg.goldPriceKarat : 24;
  const goldValue = round2(goldGrams * (karat / priceKarat) * (cfg.goldPricePerGram ?? 0));
  const silverValue = round2(silverGrams * (cfg.silverPricePerGram ?? 0));
  const incomeSurplus = round2(
    Math.max(0, nonNeg(input.monthlyIncome) - nonNeg(input.monthlyExpenses)) * Math.min(12, Math.max(0, Math.round(nonNeg(input.monthsHeld)))),
  );
  const cash = round2(nonNeg(input.cash));
  const tradeGoods = round2(nonNeg(input.tradeGoods));
  const receivables = round2(nonNeg(input.receivables));
  const debts = round2(nonNeg(input.debts));

  const totalAssets = round2(cash + incomeSurplus + goldValue + silverValue + tradeGoods + receivables);
  const netWealth = round2(Math.max(0, totalAssets - debts));

  const nisabGrams = cfg.nisabBasis === 'gold' ? GOLD_NISAB_GRAMS : SILVER_NISAB_GRAMS;
  const unit = cfg.nisabBasis === 'gold' ? cfg.goldPricePerGram : cfg.silverPricePerGram;
  const nisabValue = round2(nisabGrams * (unit ?? 0));

  const priced = missing.length === 0;
  const reachedNisab = priced && netWealth >= nisabValue;
  const due = reachedNisab && input.hawlCompleted;

  return {
    currency: cfg.currency,
    nisabBasis: cfg.nisabBasis,
    nisabGrams,
    nisabValue,
    pureGoldGrams,
    goldPriceKarat: priceKarat,
    goldValue,
    silverValue,
    cash,
    incomeSurplus,
    tradeGoods,
    receivables,
    totalAssets,
    debts,
    netWealth,
    reachedNisab,
    hawlCompleted: input.hawlCompleted,
    due,
    rate: ZAKAT_RATE,
    zakat: due ? round2(netWealth * ZAKAT_RATE) : 0,
    missingPrices: missing,
  };
}
