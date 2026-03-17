import AsyncStorage from '@react-native-async-storage/async-storage';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export const CURRENCIES: Record<CurrencyCode, { code: CurrencyCode; symbol: string; name: string }> = {
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound' },
};

const FX_KEY_PREFIX = 'fx_rate_INR_';

export function getCurrencySymbol(code: string | null | undefined) {
  const c = (code || 'INR') as CurrencyCode;
  return (CURRENCIES[c]?.symbol ?? '₹');
}

/**
 * Convert an amount stored in INR into the selected currency.
 * - If currency is INR, returns the same amount.
 * - For others, uses a user-provided FX rate: 1 INR = rate <currency>
 */
export function convertFromINR(amountInInr: number, currency: string, inrToCurrencyRate: number | null) {
  if (!currency || currency === 'INR') return amountInInr;
  const rate = inrToCurrencyRate ?? 0;
  if (!Number.isFinite(rate) || rate <= 0) return amountInInr; // fallback to INR amount if rate not set
  return amountInInr * rate;
}

export async function getInrFxRate(targetCurrency: string): Promise<number | null> {
  if (!targetCurrency || targetCurrency === 'INR') return null;
  const raw = await AsyncStorage.getItem(`${FX_KEY_PREFIX}${targetCurrency}`);
  if (!raw) return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

export async function setInrFxRate(targetCurrency: string, rate: number) {
  if (!targetCurrency || targetCurrency === 'INR') return;
  if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid FX rate');
  await AsyncStorage.setItem(`${FX_KEY_PREFIX}${targetCurrency}`, String(rate));
}

export function formatMoney(amountInInr: number, currency: string, inrToCurrencyRate: number | null, decimals = 0) {
  const symbol = getCurrencySymbol(currency);
  const converted = convertFromINR(amountInInr, currency, inrToCurrencyRate);
  const fixed = Number.isFinite(converted) ? converted.toFixed(decimals) : amountInInr.toFixed(decimals);
  return `${symbol}${fixed}`;
}


